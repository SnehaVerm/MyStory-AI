import express from "express";
import { rateLimit } from "express-rate-limit";

import {
  createStory,
  getMyStories,
  getStoryById,
  deleteStory,
  generatePageImage,
  getPrivatePageImage
} from "../controllers/storyController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Story generation rate limiter
const storyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: {
    success: false,
    message: "Too many story requests. Try again later."
  }
});

// Image generation rate limiter
const imageLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: {
    success: false,
    message: "Too many image requests. Try again later."
  }
});

router.post(
  "/generate",
  protect,
  storyLimiter,
  createStory
);

router.get(
  "/my-stories",
  protect,
  getMyStories
);

router.post(
  "/:id/pages/:pageNumber/image",
  protect,
  imageLimiter,
  generatePageImage
);
router.get(
    "/:id/pages/:pageNumber/illustration",
    protect,
    getPrivatePageImage
);

router.get(
  "/:id",
  protect,
  getStoryById
);

router.delete(
  "/:id",
  protect,
  deleteStory
);

export default router;