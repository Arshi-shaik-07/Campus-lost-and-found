const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

// In-memory store is fine for a class project.
// Each notification: { _id, userId, message, type, read, createdAt }
// We'll use MongoDB via a simple inline schema-free approach using the User model
// — but to keep it simple we store in a separate collection via inline mongoose.

const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  message:   { type: String, required: true },
  type:      { type: String, enum: ['claim_approved', 'claim_rejected', 'item_match', 'general'], default: 'general' },
  read:      { type: Boolean, default: false },
}, { timestamps: true });

const Notification = mongoose.models.Notification || mongoose.model('Notification', NotificationSchema);

// Helper used by other routes to create notifications
async function createNotification(userId, message, type = 'general') {
  try {
    await Notification.create({ userId, message, type });
  } catch (_) {}
}

// GET /api/notifications  — get current user's notifications
router.get('/', protect, async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50);
    const unreadCount = await Notification.countDocuments({ userId: req.user._id, read: false });
    return res.json({ notifications, unreadCount });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch notifications.' });
  }
});

// PUT /api/notifications/mark-all-read
router.put('/mark-all-read', protect, async (req, res) => {
  try {
    await Notification.updateMany({ userId: req.user._id, read: false }, { read: true });
    return res.json({ message: 'All notifications marked as read.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to mark notifications.' });
  }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', protect, async (req, res) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { read: true }
    );
    return res.json({ message: 'Marked as read.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to mark notification.' });
  }
});

module.exports = router;
module.exports.createNotification = createNotification;
module.exports.Notification = Notification;
