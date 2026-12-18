import mongoose from "mongoose";

const schema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  name: { type: String, required: true, maxlength: 100 },
  passwordHash: { type: String, required: true, select: false },
  challengeHash: { type: String, required: true, unique: true },
  otpHash: { type: String, required: true, select: false },
  attempts: { type: Number, default: 0 },
  lastSentAt: Date,
  expiresAt: { type: Date, required: true }
}, { timestamps: true });
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export default mongoose.model("EmailVerification", schema);
