import "dotenv/config";
import cloudinary from "../config/cloudinary.js";

import { fileTypeFromBuffer } from "file-type";

// Generate AI image using Pollinations
export const generateImage = async (prompt) => {
  try {
    if (!process.env.POLLINATIONS_API_KEY) {
      throw new Error("Pollinations API key is missing");
    }

    if (!process.env.POLLINATIONS_IMAGE_MODEL) {
      throw new Error("Pollinations image model is missing");
    }

    if (typeof prompt !== "string" || !prompt.trim()) {
      throw new Error("Image prompt is required");
    }

    const url = new URL(
      `https://gen.pollinations.ai/image/${encodeURIComponent(prompt.trim())}`
    );

    url.searchParams.set(
      "model",
      process.env.POLLINATIONS_IMAGE_MODEL
    );

    url.searchParams.set("width", "1024");
    url.searchParams.set("height", "1024");

    console.log("Generating AI image...");

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${process.env.POLLINATIONS_API_KEY}`
      },
      signal: AbortSignal.timeout(120000)
    });

    if (!response.ok) {
      throw new Error(
        `Pollinations API error: ${response.status}`
      );
    }

    const contentType = response.headers.get("content-type");

    if (!contentType?.startsWith("image/")) {
      throw new Error("API did not return an image");
    }

    const buffer = Buffer.from(
      await response.arrayBuffer()
    );

    console.log("AI image generated successfully");

    return buffer;

  } catch (error) {
    console.error("Image Generation Error:", error.message);
    throw error;
  }
};



// Generate personalized AI image using reference photo
export const generateReferenceImage = async (
  prompt,
  referenceBuffer
) => {
  try {
    if (!process.env.POLLINATIONS_API_KEY) {
      throw new Error("Pollinations API key is missing");
    }

    if (!process.env.POLLINATIONS_REFERENCE_MODEL) {
      throw new Error("Reference image model is missing");
    }

    if (typeof prompt !== "string" || !prompt.trim()) {
      throw new Error("Image prompt is required");
    }

    if (
      !Buffer.isBuffer(referenceBuffer) ||
      !referenceBuffer.length ||
      referenceBuffer.length > 5 * 1024 * 1024
    ) {
      throw new Error("Invalid reference image");
    }

    const fileType = await fileTypeFromBuffer(
      referenceBuffer
    );

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!fileType || !allowedTypes.includes(fileType.mime)) {
      throw new Error("Unsupported reference image format");
    }

    const formData = new FormData();

    formData.append(
      "model",
      process.env.POLLINATIONS_REFERENCE_MODEL
    );

    formData.append(
  "prompt",
  `
  Create a high-quality personalized cinematic
  storybook illustration.

  STORY SCENE:
  ${prompt.trim()}

  CHARACTER IDENTITY REQUIREMENTS:

  1. Use the uploaded reference image as the
     primary visual identity of the protagonist.

  2. Preserve recognizable facial features,
     face shape, eye shape, nose, lips and
     natural skin tone.

  3. Maintain the original hairstyle, hair color
     and distinctive facial characteristics.

  4. Keep the protagonist recognizable throughout
     the entire story.

  5. Adapt clothing, accessories and surroundings
     according to the story universe.

  6. Follow the selected art style while preserving
     the protagonist's visual identity.

  7. Match facial expressions and body posture
     to the emotions of the current scene.

  8. Do not replace the protagonist with a
     different character.

  9. Apply the reference identity only to the
     main protagonist, not supporting characters.

  10. Maintain consistent character appearance
      across all illustrations.

  VISUAL QUALITY:

  - Detailed cinematic lighting
  - Natural anatomical proportions
  - Expressive facial features
  - Immersive storytelling
  - High-quality professional illustration
  - No unwanted text
  - No watermark
  - No distorted facial features
  - No duplicate protagonist
  `
);

    formData.append("size", "1024x1024");

    formData.append(
      "image",
      new Blob([referenceBuffer], {
        type: fileType.mime
      }),
      `character.${fileType.ext}`
    );

    console.log("Generating personalized AI image...");

    const response = await fetch(
      "https://gen.pollinations.ai/v1/images/edits",
      {
        method: "POST",
        headers: {
          Authorization:
            `Bearer ${process.env.POLLINATIONS_API_KEY}`
        },
        body: formData,
        signal: AbortSignal.timeout(120000)
      }
    );

    if (!response.ok) {
      throw new Error(
        `Reference image API error: ${response.status}`
      );
    }

    const result = await response.json();

    const base64Image = result.data?.[0]?.b64_json;

    if (!base64Image) {
      throw new Error("AI did not return image data");
    }

    const buffer = Buffer.from(base64Image, "base64");

    const generatedType = await fileTypeFromBuffer(buffer);

    if (!generatedType ||
        !allowedTypes.includes(generatedType.mime)) {
      throw new Error("Invalid generated image");
    }

    console.log(
      "Personalized AI image generated successfully"
    );

    return buffer;

  } catch (error) {
    console.error(
      "Reference Image Generation Error:",
      error.message
    );

    throw error;
  }
};

// Upload generated image to Cloudinary
export const uploadGeneratedImage = async (buffer) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        asset_folder: "MyStory_AI/stories",
        resource_type: "image",
        overwrite: false
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        console.log("Image uploaded to Cloudinary");

        resolve({
          imageUrl: result.secure_url,
          publicId: result.public_id
        });
      }
    );

    uploadStream.end(buffer);
  });
};


// Generate and upload image
export const generateAndUploadImage = async (prompt) => {
  const buffer = await generateImage(prompt);
  const image = await uploadGeneratedImage(buffer);

  return image;
};
// Generate personalized illustration
export const generatePersonalizedImage = async (
  prompt,
  referenceBuffer
) => {
  const buffer = await generateReferenceImage(
    prompt,
    referenceBuffer
  );

  return buffer;
};
// Upload personalized illustration privately
export const uploadPersonalizedImage = async (buffer) => {
  if (!Buffer.isBuffer(buffer) || !buffer.length) {
    throw new Error("Invalid personalized image buffer");
  }

  const fileType = await fileTypeFromBuffer(buffer);

  if (
    !fileType ||
    !["image/jpeg", "image/png", "image/webp"]
      .includes(fileType.mime)
  ) {
    throw new Error("Invalid personalized image format");
  }

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        asset_folder: "MyStory_AI/personalized_stories",
        resource_type: "image",
        type: "authenticated",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        overwrite: false
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        console.log(
          "Personalized image uploaded privately"
        );

        resolve({
          publicId: result.public_id,
          format: result.format,
          isPersonalized: true
        });
      }
    );

    uploadStream.end(buffer);
  });
};
// Generate and privately store personalized illustration
export const generateAndUploadPersonalizedImage = async (
  prompt,
  referenceBuffer
) => {
  const buffer = await generatePersonalizedImage(
    prompt,
    referenceBuffer
  );

  const image = await uploadPersonalizedImage(buffer);

  return image;
};