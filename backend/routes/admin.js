const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const Claim = require('../models/Claim');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');
const { createNotification } = require('./notifications');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// All admin routes require authentication + admin role
router.use(protect, adminOnly);

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const [totalLost, totalFound, totalClaims, totalUsers, lostRecovered, foundReturned] = await Promise.all([
      LostItem.countDocuments(),
      FoundItem.countDocuments(),
      Claim.countDocuments(),
      User.countDocuments({ role: 'student' }),
      LostItem.countDocuments({ status: 'Recovered' }),
      FoundItem.countDocuments({ status: 'Returned' }),
    ]);
    return res.json({
      totalLost,
      totalFound,
      totalClaims,
      totalUsers,
      recovered: lostRecovered + foundReturned,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch stats.' });
  }
});

// GET /api/admin/lost  — all lost items
router.get('/lost', async (req, res) => {
  try {
    const items = await LostItem.find().populate('reporter', 'username email').sort({ createdAt: -1 });
    return res.json(items);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch lost items.' });
  }
});

// GET /api/admin/found  — all found items
router.get('/found', async (req, res) => {
  try {
    const items = await FoundItem.find().populate('reporter', 'username email').sort({ createdAt: -1 });
    return res.json(items);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch found items.' });
  }
});

// GET /api/admin/claims  — all claims
router.get('/claims', async (req, res) => {
  try {
    const claims = await Claim.find()
      .populate('claimant', 'username email')
      .populate('foundItem')
      .sort({ createdAt: -1 });
    return res.json(claims);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch claims.' });
  }
});

// PUT /api/admin/claims/:id  — update claim status
router.put('/claims/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid claim ID.' });
  try {
    const { status, adminNote } = req.body;
    const validStatuses = ['Approved', 'Rejected', 'Returned', 'Record Submitted'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${validStatuses.join(', ')}.` });
    }

    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ message: 'Claim not found.' });

    claim.status = status;
    if (adminNote) claim.adminNote = adminNote;
    await claim.save();

    // Update found item status and send notification based on claim decision
    if (status === 'Approved') {
      await FoundItem.findByIdAndUpdate(claim.foundItem, { status: 'Claimed' });
      await createNotification(
        claim.claimant,
        `✅ Your claim has been approved! You can collect your item. ${adminNote ? 'Note: ' + adminNote : ''}`,
        'claim_approved'
      );
    } else if (status === 'Rejected') {
      await createNotification(
        claim.claimant,
        `❌ Your claim was rejected. ${adminNote ? 'Reason: ' + adminNote : 'Please contact the admin for details.'}`,
        'claim_rejected'
      );
    } else if (status === 'Returned') {
      await FoundItem.findByIdAndUpdate(claim.foundItem, { status: 'Returned' });
      await createNotification(
        claim.claimant,
        `📦 Your item has been marked as Returned. ${adminNote ? 'Message: ' + adminNote : 'Thank you for using Campus Lost & Found!'}`,
        'general'
      );
    } else if (status === 'Record Submitted') {
      await createNotification(
        claim.claimant,
        `📋 Your claim record has been submitted for final processing. ${adminNote ? 'Note: ' + adminNote : ''}`,
        'general'
      );
    }

    return res.json(claim);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update claim.' });
  }
});

// PUT /api/admin/lost/:id/status  — update lost item status
router.put('/lost/:id/status', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid item ID.' });
  try {
    const { status } = req.body;
    const validStatuses = ['Searching', 'Recovered', 'Closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${validStatuses.join(', ')}.` });
    }
    const item = await LostItem.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!item) return res.status(404).json({ message: 'Lost item not found.' });
    return res.json(item);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update status.' });
  }
});

// PUT /api/admin/found/:id/status  — update found item status
router.put('/found/:id/status', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid item ID.' });
  try {
    const { status } = req.body;
    const validStatuses = ['Unclaimed', 'Claimed', 'Returned'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: `Status must be one of: ${validStatuses.join(', ')}.` });
    }
    const item = await FoundItem.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!item) return res.status(404).json({ message: 'Found item not found.' });
    return res.json(item);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to update status.' });
  }
});

// PUT /api/admin/found/:id/mark-returned  — mark item as returned and notify claimant
router.put('/found/:id/mark-returned', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid item ID.' });
  try {
    const { returnNote } = req.body;

    const item = await FoundItem.findByIdAndUpdate(
      req.params.id,
      { status: 'Returned' },
      { new: true }
    );
    if (!item) return res.status(404).json({ message: 'Found item not found.' });

    // Find the approved claim for this item, mark it Returned, and notify the claimant
    const approvedClaim = await Claim.findOne({ foundItem: req.params.id, status: 'Approved' });
    if (approvedClaim) {
      approvedClaim.status = 'Returned';
      if (returnNote) approvedClaim.adminNote = returnNote;
      await approvedClaim.save();

      const msg = returnNote
        ? `📦 Your item "${item.itemName}" has been marked as returned. Message from admin: ${returnNote}`
        : `📦 Your item "${item.itemName}" has been successfully returned. Thank you for using Campus Lost & Found!`;
      await createNotification(approvedClaim.claimant, msg, 'general');
    }

    return res.json(item);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to mark item as returned.' });
  }
});

// DELETE /api/admin/lost/:id
router.delete('/lost/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid item ID.' });
  try {
    const deleted = await LostItem.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Lost item not found.' });
    return res.json({ message: 'Lost item deleted.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete item.' });
  }
});

// DELETE /api/admin/found/:id
router.delete('/found/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid item ID.' });
  try {
    const deleted = await FoundItem.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Found item not found.' });
    await Claim.deleteMany({ foundItem: req.params.id });
    return res.json({ message: 'Found item deleted.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete item.' });
  }
});

module.exports = router;
