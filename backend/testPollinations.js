
import "dotenv/config";
import fs from "node:fs";

const generateImage = async () => {
  try {
    if (!process.env.POLLINATIONS_API_KEY) {
      throw new Error("Pollinations API key is missing");
    }

    const prompt = `
      A brave fictional female magician standing
      in an enchanted magical kingdom,
      glowing purple magic, beautiful anime style,
      cinematic lighting, detailed illustration,
      no text, no watermark
    `;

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
        `${response.status}: ${await response.text()}`
      );
    }

    const contentType = response.headers.get("content-type");

    if (!contentType?.startsWith("image/")) {
      throw new Error("API did not return an image");
    }

    const buffer = Buffer.from(
      await response.arrayBuffer()
    );

    const extension = contentType.includes("png")
      ? "png"
      : contentType.includes("webp")
      ? "webp"
      : "jpg";

    const filename = `pollinations-test.${extension}`;

    fs.writeFileSync(filename, buffer);

    console.log("Image generated successfully!");
    console.log(`Saved as ${filename}`);

  } catch (error) {
    console.error(
      "Image generation failed:",
      error.message
    );
  }
};

generateImage();
