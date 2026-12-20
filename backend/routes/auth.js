const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    const err = new Error('Server auth secret (JWT_SECRET) is not configured.');
    err.status = 503;
    throw err;
  }
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
};

// POST /api/auth/register  — student registration (role always = 'student')
router.post(
  '/register',
  [
    body('username').trim().isLength({ min: 3 }).withMessage('Username must be at least 3 characters.'),
    body('email').isEmail().withMessage('Please enter a valid email.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { username, password } = req.body;
    const email = req.body.email.trim().toLowerCase();

    try {
      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(400).json({ message: 'An account with this email already exists.' });
      }

      // Role is always 'student' — cannot be overridden via this endpoint
      const user = await User.create({ username, email, password, role: 'student' });

      return res.status(201).json({
        token: generateToken(user._id),
        user: { id: user._id, username: user.username, email: user.email, role: user.role },
      });
    } catch (err) {
      if (err.status === 503) return res.status(503).json({ message: err.message });
      return res.status(500).json({ message: 'Server error during registration.' });
    }
  }
);

// POST /api/auth/register-admin  — admin registration, requires ADMIN_SECRET in body
router.post(
  '/register-admin',
  [
    body('username').trim().isLength({ min: 3 }).withMessage('Username must be at least 3 characters.'),
    body('email').isEmail().withMessage('Please enter a valid email.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
    body('adminSecret').notEmpty().withMessage('Admin secret key is required.'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { username, password, adminSecret } = req.body;
    const email = req.body.email.trim().toLowerCase();

    // Verify the secret key (require ADMIN_SECRET in production)
    const correctSecret =
      process.env.ADMIN_SECRET || (process.env.NODE_ENV !== 'production' ? 'campus-admin-2024' : '');
    if (!correctSecret) {
      return res.status(503).json({ message: 'Admin registration is not configured on this server.' });
    }
    if (adminSecret !== correctSecret) {
      return res.status(403).json({ message: 'Invalid admin secret key. Contact your system administrator.' });
    }

    try {
      const existing = await User.findOne({ email });
      if (existing) {
        return res.status(400).json({ message: 'An account with this email already exists.' });
      }

      const user = await User.create({ username, email, password, role: 'admin' });

      return res.status(201).json({
        token: generateToken(user._id),
        user: { id: user._id, username: user.username, email: user.email, role: user.role },
      });
    } catch (err) {
      if (err.status === 503) return res.status(503).json({ message: err.message });
      return res.status(500).json({ message: 'Server error during admin registration.' });
    }
  }
);

// POST /api/auth/login
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Please enter a valid email.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: errors.array()[0].msg });
    }

    const { password } = req.body;
    const email = req.body.email.trim().toLowerCase();

    try {
      const user = await User.findOne({ email }).select('+password');
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      const isMatch = await user.matchPassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid email or password.' });
      }

      return res.json({
        token: generateToken(user._id),
        user: { id: user._id, username: user.username, email: user.email, role: user.role },
      });
    } catch (err) {
      if (err.status === 503) return res.status(503).json({ message: err.message });
      return res.status(500).json({ message: 'Server error during login.' });
    }
  }
);

// GET /api/auth/me
router.get('/me', require('../middleware/auth').protect, async (req, res) => {
  return res.json({
    user: { id: req.user._id, username: req.user.username, email: req.user.email, role: req.user.role },
  });
});

module.exports = router;
