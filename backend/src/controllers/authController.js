import User from "../models/User.js";
import Pending from "../models/EmailVerification.js";
import bcrypt from "bcryptjs";
import generateToken from "../utils/generateToken.js";
import { randomBytes, randomInt, createHash, createHmac } from "node:crypto";
import { sendCode } from "../services/signupMail.js";

const hash = value => createHash("sha256").update(value).digest("hex");
// The browser retains the random challenge. MongoDB holds only its digest.
const digest = (challenge, code) => createHmac("sha256", challenge).update(code).digest("hex");
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const wait = res => fail(res, 429, "Wait 60 seconds before requesting another code.");
const invalid = res => fail(res, 400, "Incorrect or expired code. After five attempts, request a new code.");
const registered = res => fail(res, 409, "Email already registered. Please log in.");

function startSession(res, user, status, message) {
  generateToken(res, user._id);
  return res.status(status).json({
    success: true, message,
    user: { id: user._id, name: user.name, email: user.email, avatar: user.avatar }
  });
}

export const signup = async (req, res, next) => {
  try {
    const { name, email, password } = req.body ?? {};
    if (typeof name !== "string" || !name.trim() || name.trim().length > 100)
      return fail(res, 400, "Enter a name of up to 100 characters.");
    const address = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (address.length > 254 || !/^[a-z0-9_+%'-]+(?:\.[a-z0-9_+%'-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(address))
      return fail(res, 400, "Invalid email address");
    if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72)
      return fail(res, 400, "Password must be at least 8 characters and at most 72 bytes");
    if (await User.exists({ email: address })) return registered(res);

    const minutes = Number(process.env.OTP_EXPIRY_MINUTES || 5);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10)
      throw Error("Set OTP_EXPIRY_MINUTES between 1 and 10");
    await Pending.init();
    const passwordHash = await bcrypt.hash(password, 12);
    const challenge = randomBytes(32).toString("hex");
    const challengeHash = hash(challenge);
    const code = String(randomInt(1000000)).padStart(6, "0");
    const now = Date.now();
    try {
      // A unique email index rejects a second upsert during cooldown.
      await Pending.findOneAndUpdate({
        email: address, lastSentAt: { $lte: new Date(now - 60000) }
      }, { $set: {
        name: name.trim(), email: address, passwordHash, challengeHash,
        otpHash: digest(challenge, code), attempts: 0,
        lastSentAt: new Date(now), expiresAt: new Date(now + minutes * 60000)
      } }, { upsert: true, runValidators: true });
    } catch (err) {
      if (err.code === 11000) return wait(res);
      throw err;
    }
    try {
      await sendCode(address, code, minutes);
    } catch (err) {
      console.error("Signup mail failed", err.code || "SMTP");
      await Pending.deleteOne({ challengeHash });
      return fail(res, 503, "Could not send email. Please try again.");
    }
    res.set("Cache-Control", "no-store");
    return res.status(202).json({ success: true, challenge, minutes, message: "Verification code sent" });
  } catch (error) { next(error); }
};

export const verifySignup = async (req, res, next) => {
  try {
    const { challenge, otp } = req.body ?? {};
    if (typeof challenge !== "string" || !/^[a-f0-9]{64}$/.test(challenge) ||
        typeof otp !== "string" || !/^\d{6}$/.test(otp)) return invalid(res);
    const filter = { challengeHash: hash(challenge), attempts: { $lt: 5 }, expiresAt: { $gt: new Date() } };
    const otpHash = digest(challenge, otp);
    const pending = await Pending.findOneAndDelete({ ...filter, otpHash }).select("+passwordHash");
    if (!pending) {
      await Pending.updateOne({ ...filter, otpHash: { $ne: otpHash } }, { $inc: { attempts: 1 } });
      return invalid(res);
    }
    const user = await User.create({
      name: pending.name, email: pending.email, password: pending.passwordHash
    });
    return startSession(res, user, 201, "Email verified. Account created successfully");
  } catch (error) {
    if (error.code === 11000) return registered(res);
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password)
      return fail(res, 400, "Email and password are required");
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password)))
      return fail(res, 401, "Invalid email or password");
    return startSession(res, user, 200, "Login successful");
  } catch (error) { next(error); }
};

export const logout = (req, res) => {
  res.clearCookie("token", {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/"
  });
  res.status(200).json({ success: true, message: "Logout successful" });
};

export const getMe = (req, res) => res.status(200).json({ success: true, user: req.user });
