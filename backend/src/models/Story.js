
import mongoose from "mongoose";

const pageSchema = new mongoose.Schema(
  {
    pageNumber: {
      type: Number,
      required: true,
      min: 1
    },

    title: {
      type: String,
      required: true
    },

    content: {
      type: String,
      required: true
    },

    imagePrompt: {
      type: String,
      required: true
    },

    imageUrl: {
  type: String,
  default: ""
},

imagePublicId: {
  type: String,
  default: ""
},

imageFormat: {
  type: String,
  default: ""
},

isPersonalized: {
  type: Boolean,
  default: false
}
  },
  { _id: false }
);

const storySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    summary: {
      type: String,
      required: true
    },

    character: {
      name: {
        type: String,
        required: true,
        trim: true
      },

      age: {
        type: Number,
        required: true,
        min: 1,
        max: 150
      },

      personality: {
        type: String,
        required: true
      },

      power: {
        type: String,
        default: ""
      },

      location: {
        type: String,
        default: ""
      },

      goal: {
        type: String,
        required: true
      },

      imagePublicId: {
        type: String,
        default: ""
      },
  characterImageId: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "CharacterImage",
  default: null
},

aiPhotoConsent: {
  type: Boolean,
  default: false
},

aiPhotoConsentAt: {
  type: Date,
  default: null
},
      
    },

    universe: {
      type: String,
      required: true,
      enum: [
        "Superhero",
        "Anime",
        "Fantasy",
        "Sci-Fi",
        "Horror",
        "Detective",
        "Romance",
        "Adventure"
      ]
    },

    artStyle: {
      type: String,
      required: true
    },

    language: {
      type: String,
      default: "English"
    },

    storyLength: {
      type: Number,
      enum: [5, 10, 20],
      required: true
    },

    pages: {
      type: [pageSchema],
      validate: {
        validator: function (pages) {
          return (
            pages.length === this.storyLength &&
            pages.every(
              (page, index) =>
                page.pageNumber === index + 1
            )
          );
        },
        message: "Invalid story pages"
      }
    },

   coverImage: {
  type: String,
  default: ""
},

coverImagePublicId: {
  type: String,
  default: ""
},

coverImageFormat: {
  type: String,
  default: ""
},

isPersonalizedCover: {
  type: Boolean,
  default: false
},

    status: {
      type: String,
      enum: ["generating", "completed", "failed"],
      default: "completed"
    },

    isPublic: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

storySchema.index({ user: 1, createdAt: -1 });

const Story = mongoose.model("Story", storySchema);

export default Story;
