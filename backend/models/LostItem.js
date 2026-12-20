const mongoose = require('mongoose');

const LostItemSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    itemName: {
      type: String,
      required: [true, 'Item name is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['Electronics', 'Books', 'Accessories', 'Clothing', 'ID/Cards', 'Keys', 'Bags', 'Other'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: 500,
    },
    color: {
      type: String,
      trim: true,
    },
    brand: {
      type: String,
      trim: true,
    },
    lostLocation: {
      type: String,
      required: [true, 'Lost location is required'],
      trim: true,
    },
    lostDate: {
      type: Date,
      required: [true, 'Lost date is required'],
    },
    image: {
      type: String,
      default: '',
    },
    contactInfo: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['Searching', 'Recovered', 'Closed'],
      default: 'Searching',
    },
    // Hidden verification answers — not returned to public
    verificationAnswers: {
      type: Map,
      of: String,
      select: false,
    },
  },
  { timestamps: true }
);

LostItemSchema.index({ itemName: 'text', description: 'text', category: 'text' });

module.exports = mongoose.model('LostItem', LostItemSchema);
