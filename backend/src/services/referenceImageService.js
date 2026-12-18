import cloudinary from "../config/cloudinary.js";
import CharacterImage from "../models/CharacterImage.js";
import mongoose from "mongoose";

// Securely retrieve the user's reference photo
export const getReferenceImage = async (
  characterImageId,
  userId
) => {
  if (!mongoose.isValidObjectId(characterImageId)) {
    throw new Error("Invalid character image ID");
  }

  // Verify image ownership and storage consent
  const characterImage = await CharacterImage.findOne({
    _id: characterImageId,
    user: userId,
    consent: true
  });

  if (!characterImage) {
    throw new Error(
      "Character image not found or access denied"
    );
  }

  // Create temporary private download URL
  const signedUrl = cloudinary.utils.private_download_url(
    characterImage.publicId,
    characterImage.format,
    {
      resource_type: "image",
      type: "authenticated",
      expires_at: Math.floor(Date.now() / 1000) + 300
    }
  );

  // Download reference image securely
  const response = await fetch(signedUrl, {
    signal: AbortSignal.timeout(30000)
  });

  if (!response.ok) {
    throw new Error(
      `Reference photo download failed: ${response.status}`
    );
  }

  const buffer = Buffer.from(
    await response.arrayBuffer()
  );

  if (
    !buffer.length ||
    buffer.length > 5 * 1024 * 1024
  ) {
    throw new Error("Invalid reference image size");
  }

  console.log("Reference image retrieved successfully");

  return buffer;
};