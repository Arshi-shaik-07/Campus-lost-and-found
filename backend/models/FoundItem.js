const mongoose = require('mongoose');

const FoundItemSchema = new mongoose.Schema(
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
    foundLocation: {
      type: String,
      required: [true, 'Found location is required'],
      trim: true,
    },
    foundDate: {
      type: Date,
      required: [true, 'Found date is required'],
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
      enum: ['Unclaimed', 'Claimed', 'Returned'],
      default: 'Unclaimed',
    },
  },
  { timestamps: true }
);

FoundItemSchema.index({ itemName: 'text', description: 'text', category: 'text' });

module.exports = mongoose.model('FoundItem', FoundItemSchema);
