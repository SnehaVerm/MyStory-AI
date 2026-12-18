import mongoose from "mongoose";

const characterImageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    publicId: {
      type: String,
      required: true,
      unique: true
    },

    format: {
      type: String,
      required: true
    },

    width: {
      type: Number
    },

    height: {
      type: Number
    },

    consent: {
      type: Boolean,
      required: true,
      default: false
    },

    consentAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

const CharacterImage = mongoose.model(
  "CharacterImage",
  characterImageSchema
);

export default CharacterImage;