import { forgotPassword, resetPassword } from "../controllers/passwordResetController.js";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { signup, verifySignup, login, logout, getMe } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();
const limiter = limit => rateLimit({
  windowMs: 15 * 60 * 1000, limit, standardHeaders: true, legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Try again later." }
});
router.post("/signup", limiter(10), signup);
router.post("/verify-otp", limiter(20), verifySignup);
router.post("/login", limiter(20), login);
router.post("/logout", logout);
router.get("/me", protect, getMe);
router.post("/forgot-password", limiter(6), forgotPassword);
router.post("/reset-password", limiter(20), resetPassword);
export default router;
