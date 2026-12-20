const mongoose = require('mongoose');

const ClaimSchema = new mongoose.Schema(
  {
    claimant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    foundItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoundItem',
      required: true,
    },
    // Verification answers submitted by the claimant
    verificationAnswers: {
      brand: String,
      company: String,
      model: String,
      color: String,
      hasStickers: String,
      wallpaperDescription: String,
      hasScratches: String,
      lostLocation: String,
      description: String,
      additionalDetails: String,
    },
    proofDescription: {
      type: String,
      maxlength: 500,
    },
    // Truth score 0–100 calculated from how many verification fields match the found item
    truthScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Rejected', 'Returned', 'Record Submitted'],
      default: 'Pending',
    },
    adminNote: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Claim', ClaimSchema);
