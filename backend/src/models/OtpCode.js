import mongoose from 'mongoose';

const otpCodeSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    purpose: {
      type: String,
      enum: ['register', 'reset'],
      default: 'register',
    },
    codeHash: {
      type: String,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
  },
  {
    collection: 'otp_codes',
    timestamps: true,
  }
);

otpCodeSchema.index({ email: 1, purpose: 1 });

export const OtpCode = mongoose.models.OtpCode || mongoose.model('OtpCode', otpCodeSchema);

