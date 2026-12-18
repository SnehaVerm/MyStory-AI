import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BookOpen, Sparkles, Stars } from "lucide-react";
import "./StoryLoading.css";

const messages = [
  "Imagining your magical universe...",
  "Bringing your character to life...",
  "Crafting your extraordinary adventure...",
  "Creating beautiful illustrations...",
  "Adding a touch of magic...",
  "Preparing your personalized story...",
];

export default function StoryLoading({ name, universe }) {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % messages.length);
    }, 3500);

    return () => clearInterval(timer);
  }, []);

  return (
    <div
      className="story-loading-screen"
      role="status"
      aria-live="polite"
    >
      <div className="story-loading-particles">
        {Array.from({ length: 35 }, (_, i) => (
          <span
            key={i}
            style={{
              "--x": `${(i * 37) % 100}%`,
              "--y": `${(i * 23) % 100}%`,
              "--delay": `${(i % 7) * 0.5}s`,
            }}
          />
        ))}
      </div>

      <motion.div
        className="story-loading-content"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7 }}
      >
        <div className="magic-book-container">
          <div className="magic-ring ring-one" />
          <div className="magic-ring ring-two" />

          <motion.div
            className="magic-book"
            animate={{ y: [0, -15, 0] }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            <BookOpen size={85} strokeWidth={1.2} />
            <Sparkles className="book-sparkle" size={30} />
          </motion.div>
        </div>

        <div className="loading-label">
          <Stars size={16} />
          AI STORY ENGINE
        </div>

        <h1>Every Great Story</h1>
        <h2>Begins With Magic</h2>

        <p className="loading-description">
          Creating an extraordinary adventure for
          <strong> {name || "your hero"} </strong>
          in the {universe || "Fantasy"} universe.
        </p>

        <motion.p
          key={messageIndex}
          className="loading-message"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          {messages[messageIndex]}
        </motion.p>

        <div className="magic-progress">
          <div className="magic-progress-fill" />
        </div>

        <p className="loading-note">
          Your adventure is being created. Please wait...
        </p>
      </motion.div>
    </div>
  );
}