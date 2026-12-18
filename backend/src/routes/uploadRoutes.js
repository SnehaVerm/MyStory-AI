import express from "express";
import { rateLimit } from "express-rate-limit";

import { uploadCharacterImage } from "../controllers/uploadController.js";
import upload from "../middleware/uploadMiddleware.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20
});

router.post(
  "/character",
  protect,
  uploadLimiter,
  upload.single("image"),
  uploadCharacterImage
);

export default router;