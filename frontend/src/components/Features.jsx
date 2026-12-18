import featureArt from "./features-art.png";
import { motion, useReducedMotion } from "framer-motion";
import { Brain, Image, Mic, Compass, BookOpen, Download } from "lucide-react";
import "./Features.css";

const features = [
  {
    icon: Brain,
    title: "AI Story Generation",
    description:
      "Turn your character, dreams and imagination into a unique story.",
    color: "#eec78a",
  },
  {
    icon: Image,
    title: "AI Illustration Generation",
    description:
      "Discover a new illustration for each chapter of your adventure.",
    color: "#b7d4ff",
  },
  {
    icon: Mic,
    title: "Voice Narration",
    description:
      "Listen to your story with adjustable voices, speed and sentence highlighting.",
    color: "#e4b6ff",
  },
  {
    icon: Compass,
    title: "Personalized Adventures",
    description:
      "Create your own character and explore eight extraordinary fictional universes.",
    color: "#92e6e0",
  },
  {
    icon: BookOpen,
    title: "Immersive Story Reader",
    description:
      "Enjoy animated page turns, reading themes, bookmarks and ambient music.",
    color: "#eec78a",
  },
  {
    icon: Download,
    title: "Download Your Story",
    description:
      "Save your completed illustrated adventure as a personalized PDF storybook.",
    color: "#e4b6ff",
  },
];

export default function Features() {
  const reduced = useReducedMotion();
  return (
    <section
      id="features"
      className="ms-features"
      aria-labelledby="ms-features-heading"
    >
      <div className="mf-container">
        <header className="mf-header">
          <h2 id="ms-features-heading">
            Imagination Meets <em>AI</em>
          </h2>
          <p>Everything you need to bring your universe to life.</p>
        </header>
        <div className="mf-grid">
          {features.map((feature, index) => (
            <motion.article
              key={feature.title}
              initial={reduced ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.45, delay: (index % 3) * 0.08 }}
              className="mf-card"
              style={{
                "--glow": feature.color,
              }}
            >
              <div className="mf-art" aria-hidden="true">
                <img
                  src={featureArt}
                  alt=""
                  className="mf-paint"
                  style={{
                    transformOrigin: ((index % 3) + 0.5) * 100 / 3 + "% " + (index < 3 ? "25%" : "75%"),
                    left: -100 * (index % 3) + "%",
                    top: index < 3 ? "0%" : "-100%",
                  }}
                />
              </div>
              <div className="mf-content">
                <span className="mf-icon" aria-hidden="true">
                  <feature.icon size={22} strokeWidth={1.65} />
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
