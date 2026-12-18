import "dotenv/config";
import { randomBytes, randomInt, createHash, createHmac } from "node:crypto";
import bcrypt from "bcryptjs";
import nodemailer from "nodemailer";
import User from "../models/User.js";
import PasswordReset from "../models/PasswordReset.js";

const hash = value => createHash("sha256").update(value).digest("hex");
const digest = (key, otp) => createHmac("sha256", key).update("reset:" + otp).digest("hex");
const fail = (res, message) => res.status(400).json({ success: false, message });
const invalid = res => fail(res, "Incorrect or expired code. After five attempts, request a new code.");

function mail(to, subject, text) {
  const { EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS } = process.env;
  const client = nodemailer.createTransport({
    host: EMAIL_HOST, port: Number(EMAIL_PORT), secure: Number(EMAIL_PORT) === 465,
    requireTLS: true, connectionTimeout: 12000, greetingTimeout: 12000, socketTimeout: 20000,
    auth: { user: EMAIL_USER, pass: EMAIL_PASS.replace(/\s/g, "") }
  });
  return client.sendMail({
    from: { name: "MyStory AI", address: EMAIL_USER },
    to: { name: "", address: to }, subject, text
  });
}

// Return the same public response for all addresses before looking up the user.
async function issueCode(email, challenge, minutes) {
  const user = await User.findOne({ email }).select("_id email");
  if (!user) return;
  await PasswordReset.init();
  const code = String(randomInt(1000000)).padStart(6, "0");
  const now = Date.now();
  const challengeHash = hash(challenge);
  try {
    await PasswordReset.findOneAndUpdate({
      user: user._id, lastSentAt: { $lte: new Date(now - 60000) }
    }, { $set: {
      user: user._id, challengeHash, otpHash: digest(challenge, code),
      attempts: 0, lastSentAt: new Date(now), expiresAt: new Date(now + minutes * 60000)
    } }, { upsert: true, runValidators: true });
  } catch (err) {
    if (err.code === 11000) return;
    throw err;
  }
  try {
    await mail(user.email, "Reset your MyStory AI password",
      "Your password reset code is " + code + ". It expires in " + minutes +
      " minutes. Enter it only on the reset page where you requested it. Never share it. If you did not request this, ignore this email.");
  } catch (err) {
    await PasswordReset.deleteOne({ challengeHash });
    throw err;
  }
}

export function forgotPassword(req, res) {
  const value = req.body?.email;
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email))
    return fail(res, "Enter a valid email address.");
  const minutes = Number(process.env.OTP_EXPIRY_MINUTES || 5);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10 ||
      !process.env.EMAIL_USER || !process.env.EMAIL_PASS || !process.env.EMAIL_HOST || !process.env.EMAIL_PORT)
    return res.status(503).json({ success: false, message: "Check server email configuration." });
  const challenge = randomBytes(32).toString("hex");
  res.set("Cache-Control", "no-store");
  res.status(202).json({ success: true, challenge, minutes,
    message: "If this email is registered, check your inbox and spam folder." });
  void issueCode(email, challenge, minutes).catch(err =>
    console.error("Password reset request failed", err.code || err.name));
}

export async function resetPassword(req, res, next) {
  try {
    const { challenge, otp, newPassword } = req.body ?? {};
    if (typeof challenge !== "string" || !/^[a-f0-9]{64}$/.test(challenge) ||
        typeof otp !== "string" || !/^\d{6}$/.test(otp)) return invalid(res);
    if (typeof newPassword !== "string" || newPassword.length < 8 || Buffer.byteLength(newPassword) > 72)
      return fail(res, "Use at least 8 characters and at most 72 bytes.");
    const filter = { challengeHash: hash(challenge), attempts: { $lt: 5 }, expiresAt: { $gt: new Date() } };
    const otpHash = digest(challenge, otp);
    const ticket = await PasswordReset.findOneAndDelete({ ...filter, otpHash });
    if (!ticket) {
      await PasswordReset.updateOne({ ...filter, otpHash: { $ne: otpHash } }, { $inc: { attempts: 1 } });
      return invalid(res);
    }
    const password = await bcrypt.hash(newPassword, 12);
    const user = await User.findByIdAndUpdate(ticket.user, { $set: { password } },
      { new: true, runValidators: true }).select("email");
    if (!user) return invalid(res);
    res.clearCookie("token", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" });
    res.json({ success: true, message: "Password updated. Log in with your new password." });
    void mail(user.email, "MyStory AI password changed",
      "Your password was changed. If this was not you, secure your email and reset your password immediately.")
      .catch(err => console.error("Change notification failed", err.code || err.name));
  } catch (err) { next(err); }
}
