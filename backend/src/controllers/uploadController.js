
import cloudinary from "../config/cloudinary.js";
import { fileTypeFromBuffer } from "file-type";
import CharacterImage from "../models/CharacterImage.js";

export const uploadCharacterImage = async (req, res, next) => {

  let uploadedPublicId = null;
  let ownershipSaved = false;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload an image"
      });
    }

    if (req.body.consent !== "true") {
      return res.status(400).json({
        success: false,
        message: "Photo processing consent is required"
      });
    }

    const fileType = await fileTypeFromBuffer(req.file.buffer);

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!fileType || !allowedTypes.includes(fileType.mime)) {
      return res.status(400).json({
        success: false,
        message: "Invalid image format"
      });
    }

    // Upload private photo to Cloudinary

    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          asset_folder: "MyStory_AI/characters",
          resource_type: "image",
          type: "authenticated",
          allowed_formats: ["jpg", "jpeg", "png", "webp"],
          overwrite: false,
          tags: [`user_${req.user._id}`]
        },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        }
      );

      uploadStream.end(req.file.buffer);
    });

    uploadedPublicId = result.public_id;

    // Save image ownership in MongoDB

    const characterImage = await CharacterImage.create({
      user: req.user._id,
      publicId: result.public_id,
      format: result.format,
      width: result.width,
      height: result.height,
      consent: true,
      consentAt: new Date()
    });

    ownershipSaved = true;

    // Send successful response

    return res.status(201).json({
      success: true,
      message: "Character image uploaded successfully",
      image: {
        id: characterImage._id,
        publicId: result.public_id,
        format: result.format,
        width: result.width,
        height: result.height
      }
    });

  } catch (error) {

    // Cleanup uploaded photo if ownership save fails

    if (uploadedPublicId && !ownershipSaved) {
      try {
        await cloudinary.uploader.destroy(uploadedPublicId, {
          resource_type: "image",
          type: "authenticated",
          invalidate: true
        });
      } catch (cleanupError) {
        console.error("Image Cleanup Error:", cleanupError.message);
      }
    }

    console.error("Character Upload Error:", error.message);
    next(error);
  }
};
