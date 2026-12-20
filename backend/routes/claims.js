const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Claim = require('../models/Claim');
const FoundItem = require('../models/FoundItem');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { createNotification } = require('./notifications');

// Helper: calculate truth score by comparing claimant's answers to the found item's details
function calculateTruthScore(answers, foundItem) {
  const checks = [];

  // Brand match (case-insensitive partial) — only score when the found item has a recorded brand
  if (answers.brand && foundItem.brand) {
    const match = foundItem.brand.toLowerCase().includes(answers.brand.toLowerCase()) ||
                  answers.brand.toLowerCase().includes(foundItem.brand.toLowerCase());
    checks.push({ weight: 20, passed: match });
  }

  // Color match — only score when the found item has a recorded color
  if (answers.color && foundItem.color) {
    const match = foundItem.color.toLowerCase().includes(answers.color.toLowerCase()) ||
                  answers.color.toLowerCase().includes(foundItem.color.toLowerCase());
    checks.push({ weight: 20, passed: match });
  }

  // Location match
  if (answers.lostLocation && foundItem.foundLocation) {
    const match = foundItem.foundLocation.toLowerCase().includes(answers.lostLocation.toLowerCase()) ||
                  answers.lostLocation.toLowerCase().includes(foundItem.foundLocation.toLowerCase());
    checks.push({ weight: 25, passed: match });
  } else if (answers.lostLocation) {
    checks.push({ weight: 25, passed: false });
  }

  // Description match (check combined description/additionalDetails against item description)
  const answerDesc = [answers.description, answers.additionalDetails].filter(Boolean).join(' ').trim();
  if (answerDesc && foundItem.description) {
    const itemWords = foundItem.description.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const answerText = answerDesc.toLowerCase();
    const matchCount = itemWords.filter(w => answerText.includes(w)).length;
    const match = itemWords.length > 0 && matchCount / itemWords.length >= 0.2;
    checks.push({ weight: 20, passed: match });
  }

  // Answered at least 3 fields (shows genuine knowledge)
  const filledFields = Object.values(answers).filter(v => typeof v === 'string' && v.trim()).length;
  checks.push({ weight: 15, passed: filledFields >= 3 });

  if (checks.length === 0) return 0;

  const totalWeight = checks.reduce((sum, c) => sum + c.weight, 0);
  const earnedWeight = checks.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
  return Math.round((earnedWeight / totalWeight) * 100);
}

// POST /api/claims  — submit a claim for a found item
router.post('/', protect, async (req, res) => {
  try {
    const { foundItemId, verificationAnswers, proofDescription } = req.body;

    if (!foundItemId || !mongoose.Types.ObjectId.isValid(foundItemId)) {
      return res.status(400).json({ message: 'Invalid found item ID.' });
    }

    const foundItem = await FoundItem.findById(foundItemId);
    if (!foundItem) return res.status(404).json({ message: 'Found item not found.' });
    if (foundItem.status !== 'Unclaimed') {
      return res.status(400).json({ message: 'This item has already been claimed or returned.' });
    }

    // Prevent the reporter from claiming their own found item
    if (foundItem.reporter.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot claim an item you reported as found.' });
    }

    const existing = await Claim.findOne({ claimant: req.user._id, foundItem: foundItemId });
    if (existing) {
      return res.status(400).json({ message: 'You have already submitted a claim for this item.' });
    }

    // Calculate truth score before saving
    const truthScore = calculateTruthScore(verificationAnswers || {}, foundItem);

    const claim = await Claim.create({
      claimant: req.user._id,
      foundItem: foundItemId,
      verificationAnswers,
      proofDescription,
      truthScore,
    });

    // Notify admins that a new ownership claim is awaiting review
    User.find({ role: 'admin' }).select('_id').then((admins) => {
      admins.forEach((admin) => {
        createNotification(
          admin._id,
          `📝 New claim submitted by ${req.user.username} for "${foundItem.itemName}" (Truth Score: ${truthScore}%).`,
          'general'
        );
      });
    }).catch(() => {});

    return res.status(201).json(claim);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to submit claim.' });
  }
});

// GET /api/claims/my-claims  — get claims submitted by the logged-in user
router.get('/my-claims', protect, async (req, res) => {
  try {
    const claims = await Claim.find({ claimant: req.user._id })
      .populate('foundItem')
      .sort({ createdAt: -1 });
    return res.json(claims);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch your claims.' });
  }
});

// GET /api/claims/:id
router.get('/:id', protect, async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: 'Invalid claim ID.' });
  }
  try {
    const claim = await Claim.findById(req.params.id)
      .populate('foundItem')
      .populate('claimant', 'username email');
    if (!claim) return res.status(404).json({ message: 'Claim not found.' });
    if (claim.claimant._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized.' });
    }
    return res.json(claim);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch claim.' });
  }
});

module.exports = router;
