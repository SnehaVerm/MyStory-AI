
import "dotenv/config";
import { InferenceClient } from "@huggingface/inference";
import fs from "node:fs";

const client = new InferenceClient(process.env.HF_TOKEN);

const testImage = async () => {
  try {
    console.log("Generating AI image...");

    const image = await client.textToImage({
      model: process.env.HF_IMAGE_MODEL,
      provider: "auto",
      inputs: `
        A brave fictional female magician standing
        in an enchanted magical kingdom,
        glowing purple magic, beautiful anime style,
        cinematic lighting, detailed illustration,
        no text, no watermark
      `
    });

    const buffer = Buffer.from(await image.arrayBuffer());

    fs.writeFileSync("test-image.jpg", buffer);

    console.log("Image generated successfully!");
    console.log("Saved as test-image.jpg");

  } catch (error) {
    console.error("Image generation failed:", error.message);
  }
};

testImage();
