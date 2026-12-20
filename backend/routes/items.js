const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const LostItem = require('../models/LostItem');
const FoundItem = require('../models/FoundItem');
const Claim = require('../models/Claim');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { createNotification } = require('./notifications');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

function fileToImageValue(file) {
  if (!file) return '';
  if (file.buffer) {
    return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
  }
  return `/uploads/${file.filename}`;
}

const LOST_STATUSES = ['Searching', 'Recovered', 'Closed'];
const FOUND_STATUSES = ['Unclaimed', 'Claimed', 'Returned'];

// Notify users when a newly reported item may match an existing opposite report
async function notifyPotentialMatches(item, type) {
  try {
    const words = (item.itemName || '')
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 3);
    if (words.length === 0) return;

    const nameRegex = new RegExp(words.map(escapeRegex).join('|'), 'i');
    const query = {
      category: item.category,
      itemName: nameRegex,
      reporter: { $ne: item.reporter },
    };

    if (type === 'lost') {
      const matches = await FoundItem.find({ ...query, status: 'Unclaimed' }).limit(5);
      for (const m of matches) {
        await createNotification(
          item.reporter,
          `🔎 Possible match found! Someone reported finding "${m.itemName}" at ${m.foundLocation}. Check Search Items to verify and claim.`,
          'item_match'
        );
      }
    } else {
      const matches = await LostItem.find({ ...query, status: 'Searching' }).limit(5);
      for (const m of matches) {
        await createNotification(
          m.reporter,
          `🔎 Possible match for your lost "${m.itemName}"! Someone just reported finding "${item.itemName}" at ${item.foundLocation}.`,
          'item_match'
        );
      }
    }
  } catch (_) {}
}

// ── LOST ITEMS ─────────────────────────────────────────────

// GET /api/items/lost  — public, with optional search/filter
router.get('/lost', async (req, res) => {
  try {
    const { q, category, status } = req.query;
    const filter = {};
    if (q && q.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [
        { itemName: regex },
        { description: regex },
        { category: regex },
        { brand: regex },
        { color: regex },
        { lostLocation: regex },
      ];
    }
    if (category) filter.category = category;
    if (status) filter.status = status;

    const items = await LostItem.find(filter)
      .populate('reporter', 'username email')
      .sort({ createdAt: -1 });
    return res.json(items);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch lost items.' });
  }
});

// GET /api/items/lost/:id  — public
router.get('/lost/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid item ID.' });
  try {
    const item = await LostItem.findById(req.params.id).populate('reporter', 'username email');
    if (!item) return res.status(404).json({ message: 'Lost item not found.' });
    return res.json(item);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch lost item.' });
  }
});

// POST /api/items/lost  — protected
router.post('/lost', protect, upload.single('image'), async (req, res) => {
  try {
    const { itemName, category, description, color, brand, lostLocation, lostDate, contactInfo } = req.body;
    const image = fileToImageValue(req.file);

    const item = await LostItem.create({
      reporter: req.user._id,
      itemName,
      category,
      description,
      color,
      brand,
      lostLocation,
      lostDate,
      image,
      contactInfo,
    });

    notifyPotentialMatches(item, 'lost');

    return res.status(201).json(item);
  } catch (err) {
    const status = err.name === 'ValidationError' ? 400 : 500;
    return res.status(status).json({ message: err.message || 'Failed to create lost item report.' });
  }
});

// PUT /api/items/lost/:id  — owner only
router.put('/lost/:id', protect, upload.single('image'), async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid item ID.' });
  try {
    const item = await LostItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Lost item not found.' });
    if (item.reporter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to edit this report.' });
    }

    if (req.body.status !== undefined && !LOST_STATUSES.includes(req.body.status)) {
      return res.status(400).json({ message: `Status must be one of: ${LOST_STATUSES.join(', ')}.` });
    }

    const fields = ['itemName', 'category', 'description', 'color', 'brand', 'lostLocation', 'lostDate', 'contactInfo', 'status'];
    fields.forEach((f) => { if (req.body[f] !== undefined) item[f] = req.body[f]; });
    if (req.file) item.image = fileToImageValue(req.file);

    await item.save();
    return res.json(item);
  } catch (err) {
    const status = err.name === 'ValidationError' ? 400 : 500;
    return res.status(status).json({ message: err.message || 'Failed to update lost item.' });
  }
});

// DELETE /api/items/lost/:id  — owner only
router.delete('/lost/:id', protect, async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid item ID.' });
  try {
    const item = await LostItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Lost item not found.' });
    if (item.reporter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this report.' });
    }
    await item.deleteOne();
    return res.json({ message: 'Lost item report deleted.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete lost item.' });
  }
});

// ── FOUND ITEMS ────────────────────────────────────────────

// GET /api/items/found  — public
router.get('/found', async (req, res) => {
  try {
    const { q, category, status } = req.query;
    const filter = {};
    if (q && q.trim()) {
      const regex = new RegExp(escapeRegex(q.trim()), 'i');
      filter.$or = [
        { itemName: regex },
        { description: regex },
        { category: regex },
        { brand: regex },
        { color: regex },
        { foundLocation: regex },
      ];
    }
    if (category) filter.category = category;
    if (status) filter.status = status;

    const items = await FoundItem.find(filter)
      .populate('reporter', 'username email')
      .sort({ createdAt: -1 });
    return res.json(items);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch found items.' });
  }
});

// GET /api/items/found/:id  — public
router.get('/found/:id', async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid item ID.' });
  try {
    const item = await FoundItem.findById(req.params.id).populate('reporter', 'username email');
    if (!item) return res.status(404).json({ message: 'Found item not found.' });
    return res.json(item);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch found item.' });
  }
});

// POST /api/items/found  — protected
router.post('/found', protect, upload.single('image'), async (req, res) => {
  try {
    const { itemName, category, description, color, brand, foundLocation, foundDate, contactInfo } = req.body;
    const image = fileToImageValue(req.file);

    const item = await FoundItem.create({
      reporter: req.user._id,
      itemName,
      category,
      description,
      color,
      brand,
      foundLocation,
      foundDate,
      image,
      contactInfo,
    });

    notifyPotentialMatches(item, 'found');

    return res.status(201).json(item);
  } catch (err) {
    const status = err.name === 'ValidationError' ? 400 : 500;
    return res.status(status).json({ message: err.message || 'Failed to create found item report.' });
  }
});

// PUT /api/items/found/:id  — owner only
router.put('/found/:id', protect, upload.single('image'), async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid item ID.' });
  try {
    const item = await FoundItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Found item not found.' });
    if (item.reporter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to edit this report.' });
    }

    if (req.body.status !== undefined && !FOUND_STATUSES.includes(req.body.status)) {
      return res.status(400).json({ message: `Status must be one of: ${FOUND_STATUSES.join(', ')}.` });
    }

    const fields = ['itemName', 'category', 'description', 'color', 'brand', 'foundLocation', 'foundDate', 'contactInfo', 'status'];
    fields.forEach((f) => { if (req.body[f] !== undefined) item[f] = req.body[f]; });
    if (req.file) item.image = fileToImageValue(req.file);

    await item.save();
    return res.json(item);
  } catch (err) {
    const status = err.name === 'ValidationError' ? 400 : 500;
    return res.status(status).json({ message: err.message || 'Failed to update found item.' });
  }
});

// DELETE /api/items/found/:id  — owner only
router.delete('/found/:id', protect, async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(400).json({ message: 'Invalid item ID.' });
  try {
    const item = await FoundItem.findById(req.params.id);
    if (!item) return res.status(404).json({ message: 'Found item not found.' });
    if (item.reporter.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this report.' });
    }
    await Claim.deleteMany({ foundItem: item._id });
    await item.deleteOne();
    return res.json({ message: 'Found item report deleted.' });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to delete found item.' });
  }
});

// ── MY REPORTS ─────────────────────────────────────────────

// GET /api/items/my-reports  — protected
router.get('/my-reports', protect, async (req, res) => {
  try {
    const [lostItems, foundItems] = await Promise.all([
      LostItem.find({ reporter: req.user._id }).sort({ createdAt: -1 }),
      FoundItem.find({ reporter: req.user._id }).sort({ createdAt: -1 }),
    ]);
    return res.json({ lostItems, foundItems });
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch your reports.' });
  }
});

module.exports = router;
