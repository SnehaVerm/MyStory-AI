import { useState, useEffect, useRef } from "react";
import { useSearchParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import "./CharacterStudio.css";
import StoryLoading from "../components/StoryLoading";

import {
  UploadCloud,
  Sparkles,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Swords,
  BookOpen,
  Moon,
  Heart,
  Compass,
  Shield,
} from "lucide-react";

import { uploadCharacterImage } from "../services/uploadService.js";
import { generateStory } from "../services/storyService.js";

const universes = [
  "Superhero",
  "Anime",
  "Fantasy",
  "Sci-Fi",
  "Horror",
  "Detective",
  "Romance",
  "Adventure",
];

const personalities = [
  {
    name: "Brave",
    icon: Swords,
    description: "A courageous warrior who never backs down.",
  },
  {
    name: "Intelligent",
    icon: BookOpen,
    description: "A brilliant mind with extraordinary wisdom.",
  },
  {
    name: "Mysterious",
    icon: Moon,
    description: "A mysterious soul with hidden powers.",
  },
  {
    name: "Kind",
    icon: Heart,
    description: "A compassionate hero with a magical heart.",
  },
  {
    name: "Adventurous",
    icon: Compass,
    description: "An explorer who discovers unknown worlds.",
  },
  {
    name: "Fearless",
    icon: Shield,
    description: "A legendary hero who faces every challenge.",
  },
];

function Portrait({ hero }) {
  return (
    <img
      className="studio-art"
      src={`/images/characters/${hero.name.toLowerCase()}.png`}
      alt={hero.name + " .png"}
      width={1254}
      height={1254}
    />
  );
}

export default function CreateStory() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const busy = useRef(false);
  const [generating, setGenerating] = useState(false);

  const selectedUniverse = searchParams.get("universe");

  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadedImage, setUploadedImage] = useState(null);

  const [form, setForm] = useState({
    name: "",
    age: "",
    personality: "Brave",
    universe: universes.includes(selectedUniverse)
      ? selectedUniverse
      : "Superhero",
    power: "",
    location: "",
    goal: "",
    artStyle: "Anime",
    language: "English",
    storyLength: "5",
    consent: false,
    aiPhotoConsent: false,
  });

  useEffect(() => {
    if (!photo) return;

    const url = URL.createObjectURL(photo);
    setPreview(url);

    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handlePhoto = (e) => {
    const file = e.target.files[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please select a JPG, PNG or WebP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be less than 5 MB.");
      return;
    }

    setError("");
    setUploadedImage(null);

    setForm((previous) => ({
      ...previous,
      aiPhotoConsent: false,
    }));

    setPhoto(file);
    e.target.value = "";
  };

  const handleUpload = async () => {
    if (busy.current) return;
    setError("");

    if (!form.consent) {
      setError("Please confirm your consent.");
      return;
    }
    if (!photo) {
      setError("Please select a character photo.");
      return;
    }
    if (uploadedImage) return;

    busy.current = true;
    setUploading(true);
    try {
      const data = await uploadCharacterImage(photo, form.consent);
      if (!data.success || !data.image?.publicId || !data.image?.id) {
        throw new Error(data.message || "Image upload failed.");
      }
      setUploadedImage(data.image);
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || "Image upload failed.",
      );
    } finally {
      busy.current = false;
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy.current) return;
    setError("");
    if (!form.personality) {
      setError("Please select your character personality.");
      return;
    }
    if (!form.consent) {
      setError("Please confirm your consent.");
      return;
    }
    busy.current = true;
    setGenerating(true);
    try {
      const data = await generateStory({
        ...form,
        age: Number(form.age),
        storyLength: Number(form.storyLength),
        characterImageId: uploadedImage?.id || null,

        aiPhotoConsent: Boolean(
          uploadedImage?.id && form.consent && form.aiPhotoConsent,
        ),
      });
      if (!data.success || !data.story?._id) {
        throw new Error(data.message || "Story generation failed.");
      }
      navigate(`/story/${data.story._id}`);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Story generation failed.",
      );
    } finally {
      busy.current = false;
      setGenerating(false);
    }
  };
  const selectedCharacter = personalities.find(
    (character) => character.name === form.personality,
  );

  const inputClass =
    "w-full bg-[#151020] border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-purple-500";

  return (
    <div
      className="ms-studio min-h-screen px-4 py-6 text-white
    bg-[radial-gradient(ellipse_at_top,#29134b,#080611_70%)]"
    >
      <div className="max-w-6xl mx-auto">
        <Link
          to="/dashboard"
          className="flex items-center gap-2 text-gray-400 mb-8"
        >
          <ArrowLeft size={20} />
          Back to Dashboard
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-7"
        >
          <h1>
            Character <span>Studio</span>
          </h1>
        </motion.div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-6"
        >
          {/* Photo Upload Section */}

          <div
            className="studio-side min-w-0 lg:order-2
             lg:sticky lg:top-6 self-start"
          >
            <div
              className="studio-panel bg-white/5 border border-white/10
            rounded-3xl p-6"
            >
              <h2
                className="text-xs font-semibold tracking-[0.2em]
                     text-purple-300 mb-5"
              >
                CHARACTER PREVIEW
              </h2>

              {selectedCharacter && (
                <motion.div
                  key={selectedCharacter.name}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4 }}
                  className="relative overflow-hidden rounded-2xl
    border border-purple-400/50 mb-6
    shadow-[0_0_30px_#9333ea40]"
                >
                  {preview ? (
                    <img
                      src={preview}
                      className="w-full aspect-square object-cover"
                      alt="Your sample"
                    />
                  ) : (
                    <Portrait hero={selectedCharacter} />
                  )}

                  <div
                    className="studio-caption
    bg-gradient-to-t from-[#080611] via-[#080611]/90
    to-transparent p-4"
                  >
                    <p className="text-purple-300 text-xs tracking-widest">
                      {preview ? "SAMPLE PREVIEW" : "PERSONALITY PREVIEW"}
                    </p>

                    <h3
                      className="text-3xl font-bold text-[#fff0d8] mt-2"
                      style={{ fontFamily: "Georgia, serif" }}
                    >
                      {form.name.trim() || selectedCharacter.name}
                    </h3>

                    <p className="text-purple-300 mt-2">
                      {form.name.trim() && selectedCharacter.name}
                    </p>

                    <p className="text-gray-300 text-sm mt-3">
                      {selectedCharacter.description}
                    </p>

                    <div className="flex flex-wrap gap-2 mt-4">
                      <span
                        className="px-3 py-1 rounded-full
        bg-purple-500/20 border border-purple-400/30
        text-xs"
                      >
                        {form.universe}
                      </span>

                      <span
                        className="px-3 py-1 rounded-full
        bg-purple-500/20 border border-purple-400/30
        text-xs"
                      >
                        {form.artStyle}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}

              <h3 className="text-sm font-semibold mb-3 text-gray-300">
                Customize With Your Photo (Optional)
              </h3>

              <label
                className="flex flex-col items-center justify-center
              border-2 border-dashed border-purple-500/40
              rounded-2xl gap-1 py-4 focus-within:ring-2 cursor-pointer overflow-hidden"
              >
                <UploadCloud size={23} />
                <span>
                  {uploadedImage
                    ? "Uploaded"
                    : photo
                      ? "Change photo"
                      : "Choose photo"}
                </span>
                <small>JPG, PNG, WebP · Max 5 MB</small>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  aria-label="Choose sample photo"
                  onChange={handlePhoto}
                  disabled={uploading || generating || !!uploadedImage}
                />
              </label>

              {photo && !uploadedImage && (
                <button
                  type="button"
                  disabled={uploading || generating}
                  onClick={() => {
                    setPhoto(null);
                    setPreview("");
                    setError("");
                    setUploadedImage(null);

                    setForm((previous) => ({
                      ...previous,
                      aiPhotoConsent: false,
                    }));
                  }}
                  className="text-red-400 mt-4 text-sm"
                >
                  Remove Photo
                </button>
              )}

              <p className="text-gray-400 text-sm mt-5">
                Upload a fictional sample photo to personalize your character
                illustrations. AI photo processing requires separate consent.
                Avoid personal photos during testing.
              </p>
            </div>
          </div>

          {/* Character Form */}

          <div
            className="studio-panel min-w-0 lg:order-1 bg-white/5
          border border-white/10 rounded-3xl p-6 md:p-8"
          >
            <h2 className="text-2xl font-bold mb-6">Create your character</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block mb-2">Character Name</label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Your character name"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="block mb-2">Character Age</label>
                <input
                  type="number"
                  name="age"
                  min="1"
                  max="150"
                  value={form.age}
                  onChange={handleChange}
                  placeholder="Enter age"
                  className={inputClass}
                  required
                />
              </div>

              <div className="md:col-span-2">
                <h3 className="mb-3 font-semibold">Choose a personality</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {personalities.map((character) => {
                    const Icon = character.icon;
                    const selected = form.personality === character.name;

                    return (
                      <button
                        key={character.name}
                        type="button"
                        aria-pressed={selected}
                        disabled={uploading || generating}
                        onClick={() =>
                          setForm((previous) => ({
                            ...previous,
                            personality: character.name,
                          }))
                        }
                        aria-label={character.name}
                        className={`character-card ${
                          selected ? "selected" : ""
                        }`}
                      >
                        <Portrait hero={character} />

                        {selected && (
                          <div className="character-selected-icon">
                            <CheckCircle2 size={17} />
                          </div>
                        )}

                        <div className="character-nameplate">
                          <div className="character-nameplate-inner">
                            <Icon />
                            <span>{character.name}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <h2 className="md:col-span-2 mt-4">Story settings</h2>
              <div>
                <label className="block mb-2">Universe</label>
                <select
                  name="universe"
                  value={form.universe}
                  onChange={handleChange}
                  className={inputClass}
                >
                  {universes.map((universe) => (
                    <option key={universe}>{universe}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-2">Special Ability</label>
                <input
                  name="power"
                  value={form.power}
                  onChange={handleChange}
                  placeholder="Magic, AI, time travel..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block mb-2">Story Location</label>
                <input
                  name="location"
                  value={form.location}
                  onChange={handleChange}
                  placeholder="Mars, Futuristic City, Magical Kingdom..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block mb-2">Art Style</label>
                <select
                  name="artStyle"
                  value={form.artStyle}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option>Anime</option>
                  <option>Comic Book</option>
                  <option>Realistic Cinematic</option>
                  <option>3D Animation</option>
                  <option>Watercolor</option>
                  <option>Manga</option>
                </select>
              </div>

              <div>
                <label className="block mb-2">Story Language</label>
                <select
                  name="language"
                  value={form.language}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option>English</option>
                  <option>Hindi</option>
                  <option>Japanese</option>
                  <option>French</option>
                  <option>Spanish</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block mb-2">Your Dream or Mission</label>

                <textarea
                  name="goal"
                  value={form.goal}
                  onChange={handleChange}
                  placeholder="Describe what you want to achieve in your story..."
                  rows="4"
                  className={inputClass}
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="block mb-3">Story Length</label>

                <div className="grid grid-cols-3 gap-3">
                  {["5", "10", "20"].map((length) => (
                    <button
                      key={length}
                      type="button"
                      onClick={() =>
                        setForm((previous) => ({
                          ...previous,
                          storyLength: length,
                        }))
                      }
                      className={`py-4 rounded-xl border transition ${
                        form.storyLength === length
                          ? "border-purple-500 bg-purple-500/20"
                          : "border-white/10 bg-white/5"
                      }`}
                    >
                      {length} Pages
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="flex items-start gap-3 mt-6 text-sm text-gray-400">
              <input
                type="checkbox"
                name="consent"
                checked={form.consent}
                onChange={handleChange}
                className="mt-1 accent-purple-600"
                required
              />
              I consent to AI processing of my character details and, if I
              choose to upload a sample photo, to storing it in Cloudinary. I
              confirm I have permission to use it.
            </label>

            {/* AI Photo Processing Consent */}

            {uploadedImage && (
              <div
                className="mt-5 p-4 rounded-xl
    bg-purple-500/10 border border-purple-500/30"
              >
                <h3 className="font-semibold text-purple-300 mb-3">
                  Personalized AI Illustrations
                </h3>

                <label
                  className="flex items-start gap-3
      text-sm text-gray-300"
                >
                  <input
                    type="checkbox"
                    name="aiPhotoConsent"
                    checked={form.aiPhotoConsent}
                    onChange={handleChange}
                    disabled={!form.consent || uploading || generating}
                    className="mt-1 accent-purple-600"
                  />

                  <span>
                    I consent to sending my uploaded sample photo to
                    Pollinations AI for generating personalized story
                    illustrations.
                  </span>
                </label>

                <p className="text-xs text-gray-400 mt-3">
                  This is optional. You can generate normal AI illustrations
                  without sharing your photo with the AI provider.
                </p>

                <p className="text-xs text-yellow-400 mt-2">
                  Experimental feature. Use fictional sample images only during
                  testing.
                </p>
              </div>
            )}

            {error && (
              <p role="alert" className="text-red-400 mt-4">
                {error}
              </p>
            )}

            {uploadedImage && (
              <div
                role="status"
                className="mt-4 p-4 rounded-xl bg-green-500/10 text-green-400 border border-green-500/30"
              >
                <p className="flex items-center gap-2">
                  <CheckCircle2 size={20} /> Character image uploaded
                  successfully!
                </p>
                <p className="text-sm mt-2 break-all">
                  Image ID: {uploadedImage.publicId}
                </p>
                <p className="text-sm mt-2">
                  Photo uploaded and ready to link with your story.
                </p>
              </div>
            )}

            <button
              type="button"
              hidden={!photo}
              onClick={handleUpload}
              disabled={uploading || generating || !!uploadedImage}
              className="w-full mt-5 py-3 rounded-xl border border-purple-500/50 flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {uploading ? (
                <>
                  <Loader2 className="animate-spin" />
                  Uploading Photo...
                </>
              ) : uploadedImage ? (
                <>
                  <CheckCircle2 />
                  Photo Uploaded
                </>
              ) : (
                <>
                  <UploadCloud />
                  Upload Sample Photo (Optional)
                </>
              )}
            </button>
            <button
              type="submit"
              disabled={uploading || generating}
              className="w-full mt-4 py-4 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 flex items-center justify-center gap-3 font-bold text-lg disabled:opacity-50"
            >
              {generating ? (
                <>
                  <Loader2 className="animate-spin" />
                  Generating your story...
                </>
              ) : (
                <>
                  <Sparkles />
                  Generate My Story
                </>
              )}
            </button>
            {generating && (
              <StoryLoading name={form.name} universe={form.universe} />
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
