
import Story from "../models/Story.js";
import { generateStory } from "../services/aiService.js";
import {
    generateAndUploadImage,
    generateAndUploadPersonalizedImage
} from "../services/imageService.js";

import {
    getReferenceImage
} from "../services/referenceImageService.js";
import mongoose from "mongoose";
import CharacterImage from "../models/CharacterImage.js";
import cloudinary from "../config/cloudinary.js";


// Generate and save AI story
export const createStory = async (req, res, next) => {
    try {

        const {
            name,
            age,
            personality,
            universe,
            power = "",
            location = "",
            goal,
            artStyle,
            language,
            storyLength,
            consent,
            characterImageId,
            aiPhotoConsent = false
        } = req.body;

        const requiredFields = [
            name,
            personality,
            universe,
            goal,
            artStyle,
            language
        ];

        if (
            requiredFields.some(
                (field) =>
                    typeof field !== "string" || !field.trim()
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be filled"
            });
        }

        if (consent !== true) {
            return res.status(400).json({
                success: false,
                message: "User consent is required"
            });
        }

        const characterAge = Number(age);
        const totalPages = Number(storyLength);

        if (
            !Number.isInteger(characterAge) ||
            characterAge < 1 ||
            characterAge > 150
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid character age"
            });
        }

        if (![5, 10, 20].includes(totalPages)) {
            return res.status(400).json({
                success: false,
                message: "Story length must be 5, 10 or 20 pages"
            });
        }

        const allowedUniverses = [
            "Superhero", "Anime", "Fantasy", "Sci-Fi",
            "Horror", "Detective", "Romance", "Adventure"
        ];

        const allowedStyles = [
            "Anime", "Comic Book", "Realistic Cinematic",
            "3D Animation", "Watercolor", "Manga"
        ];

        const allowedLanguages = [
            "English", "Hindi", "Japanese", "French", "Spanish"
        ];

        if (
            !allowedUniverses.includes(universe) ||
            !allowedStyles.includes(artStyle) ||
            !allowedLanguages.includes(language)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid story preferences"
            });
        }

        const textFields = [
            [name, 100],
            [personality, 100],
            [power, 200],
            [location, 200],
            [goal, 2000]
        ];

        if (
            textFields.some(
                ([value, max]) =>
                    typeof value !== "string" || value.length > max
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid character details or text too long"
            });
        }

        // Verify character image ownership

        let characterImage = null;

        if (characterImageId !== undefined && characterImageId !== null) {

            if (
                typeof characterImageId !== "string" ||
                !mongoose.isValidObjectId(characterImageId)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid character image ID"
                });
            }

            characterImage = await CharacterImage.findOne({
                _id: characterImageId,
                user: req.user._id,
                consent: true
            });

            if (!characterImage) {
                return res.status(404).json({
                    success: false,
                    message: "Character image not found or access denied"
                });
            }
        }
        // Verify separate AI photo processing consent
        if (typeof aiPhotoConsent !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Invalid AI photo consent"
            });
        }

        if (aiPhotoConsent && !characterImage) {
            return res.status(400).json({
                success: false,
                message: "Please upload a character photo first"
            });
        }

        const characterData = {
            name: name.trim(),
            age: characterAge,
            personality: personality.trim(),
            universe,
            power: power.trim(),
            location: location.trim(),
            goal: goal.trim(),
            artStyle,
            language,
            storyLength: totalPages
        };

        // Generate story using Gemini AI
        const aiStory = await generateStory(characterData);

        // Save generated story in MongoDB
        const story = await Story.create({
            user: req.user._id,
            title: aiStory.title,
            summary: aiStory.summary,

            character: {
                name: characterData.name,
                age: characterAge,
                personality: characterData.personality,
                power: characterData.power,
                location: characterData.location,
                goal: characterData.goal,

                imagePublicId: characterImage?.publicId || "",
                characterImageId: characterImage?._id || null,

                aiPhotoConsent: Boolean(
                    characterImage && aiPhotoConsent === true
                ),

                aiPhotoConsentAt:
                    characterImage && aiPhotoConsent === true
                        ? new Date()
                        : null
            },

            universe,
            artStyle,
            language,
            storyLength: totalPages,
            pages: aiStory.pages,
            status: "completed",
            isPublic: false
        });

        return res.status(201).json({
            success: true,
            message: "AI story generated successfully",
            story
        });

    } catch (error) {
        next(error);
    }
};


// Get all stories of logged-in user
export const getMyStories = async (req, res, next) => {
    try {
        const stories = await Story.aggregate([
            {
                $match: {
                    user: new mongoose.Types.ObjectId(req.user._id)
                }
            },
            {
                $addFields: {
                    illustratedPages: {
                        $size: {
                            $filter: {
                                input: { $ifNull: ["$pages", []] },
                                as: "page",
                                cond: {
                                    $or: [
                                        {
                                            $ne: [
                                                { $ifNull: ["$$page.imageUrl", ""] },
                                                ""
                                            ]
                                        },
                                        {
                                            $ne: [
                                                { $ifNull: ["$$page.imagePublicId", ""] },
                                                ""
                                            ]
                                        }
                                    ]
                                }
                            }
                        }
                    }
                }
            },
            {
                $project: {
                    pages: 0
                }
            },
            {
                $sort: {
                    createdAt: -1
                }
            }
        ]);

        return res.status(200).json({
            success: true,
            count: stories.length,
            stories
        });

    } catch (error) {
        next(error);
    }
};

// Get a single story
export const getStoryById = async (req, res, next) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid story ID"
            });
        }

        const story = await Story.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!story) {
            return res.status(404).json({
                success: false,
                message: "Story not found"
            });
        }

        return res.status(200).json({
            success: true,
            story
        });

    } catch (error) {
        next(error);
    }
};


// Delete story
export const deleteStory = async (req, res, next) => {
    try {

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid story ID"
            });
        }

        const story = await Story.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!story) {
            return res.status(404).json({
                success: false,
                message: "Story not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Story deleted successfully"
        });

    } catch (error) {
        next(error);
    }

};
// Prevent simultaneous generation for the same page
const activeImageRequests = new Set();

// Generate illustration for a story page
export const generatePageImage = async (req, res, next) => {
    let requestKey;
    let lockAcquired = false;

    try {
        const { id, pageNumber } = req.params;
        const pageNo = Number(pageNumber);

        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid story ID"
            });
        }

        if (!Number.isInteger(pageNo) || pageNo < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid page number"
            });
        }

        // Find story belonging to logged-in user
        const story = await Story.findOne({
            _id: id,
            user: req.user._id
        });

        if (!story) {
            return res.status(404).json({
                success: false,
                message: "Story not found"
            });
        }

        // Find requested page
        const page = story.pages.find(
            (item) => item.pageNumber === pageNo
        );

        if (!page) {
            return res.status(404).json({
                success: false,
                message: "Story page not found"
            });
        }

        // Avoid duplicate image generation
        if (page.imageUrl || page.imagePublicId) {
            return res.status(200).json({
                success: true,
                message: "Image already exists",
                imageUrl: page.imageUrl,
                isPersonalized: page.isPersonalized,
                story
            });
        }

        requestKey = `${id}:${pageNo}`;

        if (activeImageRequests.has(requestKey)) {
            return res.status(409).json({
                success: false,
                message: "Image generation already in progress"
            });
        }

        activeImageRequests.add(requestKey);
        lockAcquired = true;

        // Prepare image prompt
        const prompt = `
      ${page.imagePrompt}

      Art style: ${story.artStyle}
      Universe: ${story.universe}
      High quality storybook illustration,
      consistent fictional character appearance,
      cinematic lighting,
      detailed background,
      no text, no watermark.
    `;

        // Check personalized illustration consent
        const usePersonalizedImage =
            story.character.aiPhotoConsent === true &&
            !!story.character.aiPhotoConsentAt &&
            !!story.character.characterImageId;

        if (usePersonalizedImage) {

            // Securely retrieve reference photo
            const referenceBuffer = await getReferenceImage(
                story.character.characterImageId,
                req.user._id
            );

            // Generate and privately upload illustration
            const image = await generateAndUploadPersonalizedImage(
                prompt,
                referenceBuffer
            );

            // Save private illustration details
            page.imageUrl = "";
            page.imagePublicId = image.publicId;
            page.imageFormat = image.format;
            page.isPersonalized = true;

            // Save private cover image details
            if (pageNo === 1) {
                story.coverImage = "";
                story.coverImagePublicId = image.publicId;
                story.coverImageFormat = image.format;
                story.isPersonalizedCover = true;
            }

        } else {

            // Generate normal AI illustration
            const image = await generateAndUploadImage(prompt);

            page.imageUrl = image.imageUrl;
            page.imagePublicId = image.publicId;
            page.isPersonalized = false;

            // Save normal cover image
            if (pageNo === 1) {
                story.coverImage = image.imageUrl;
                story.coverImagePublicId = image.publicId;
                story.isPersonalizedCover = false;
            }
        }

        await story.save();

        return res.status(200).json({
            success: true,
            message: usePersonalizedImage
                ? "Personalized illustration generated successfully"
                : "Page illustration generated successfully",

            pageNumber: pageNo,
            imageUrl: page.imageUrl,
            isPersonalized: page.isPersonalized,
            story
        });

    } catch (error) {
        console.error(
            "Page Image Generation Error:",
            error.message
        );

        return res.status(502).json({
            success: false,
            message: "Image generation failed. Please try again later."
        });

    } finally {
        if (lockAcquired) {
            activeImageRequests.delete(requestKey);
        }
    }
};
// Securely deliver personalized story illustration
export const getPrivatePageImage = async (req, res, next) => {
    try {
        const { id, pageNumber } = req.params;
        const pageNo = Number(pageNumber);

        // Validate story ID
        if (!mongoose.isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid story ID"
            });
        }

        // Validate page number
        if (!Number.isInteger(pageNo) || pageNo < 1) {
            return res.status(400).json({
                success: false,
                message: "Invalid page number"
            });
        }

        // Verify story ownership
        const story = await Story.findOne({
            _id: id,
            user: req.user._id
        });

        if (!story) {
            return res.status(404).json({
                success: false,
                message: "Story not found"
            });
        }

        // Find requested page
        const page = story.pages.find(
            (item) => item.pageNumber === pageNo
        );

        if (
            !page ||
            !page.isPersonalized ||
            !page.imagePublicId ||
            !page.imageFormat
        ) {
            return res.status(404).json({
                success: false,
                message: "Private illustration not found"
            });
        }

        // Generate temporary signed Cloudinary URL
        const signedUrl = cloudinary.utils.private_download_url(
            page.imagePublicId,
            page.imageFormat,
            {
                resource_type: "image",
                type: "authenticated",
                expires_at: Math.floor(Date.now() / 1000) + 300
            }
        );

        // Retrieve private image
        const response = await fetch(signedUrl, {
            signal: AbortSignal.timeout(30000)
        });

        if (!response.ok) {
            throw new Error("Private image retrieval failed");
        }

        const contentType = response.headers
            .get("content-type")
            ?.split(";")[0];

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(contentType)) {
            throw new Error("Invalid image format");
        }

        const buffer = Buffer.from(
            await response.arrayBuffer()
        );

        // Prevent private image caching
        res.setHeader("Content-Type", contentType);
        res.setHeader("Cache-Control", "private, no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");

        return res.status(200).send(buffer);

    } catch (error) {
        console.error(
            "Private Image Retrieval Error:",
            error.message
        );

        return res.status(502).json({
            success: false,
            message: "Unable to retrieve private illustration"
        });
    }
};