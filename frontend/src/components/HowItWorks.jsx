import { motion, useReducedMotion } from "framer-motion";
import {
  Compass,
  UserRound,
  Sparkles,
  BookOpen,
  ArrowRight,
} from "lucide-react";
import "./HowItWorks.css";

const steps = [
  [
    Compass,
    "Choose your universe",
    "Pick one of eight worlds, from a fantasy kingdom to a distant planet.",
  ],
  [
    UserRound,
    "Create your character",
    "Give your hero a name, a personality and a mission. Add a photo if you like.",
  ],
  [
    Sparkles,
    "Generate your story",
    "Choose a language, art style and story length. Let AI write the chapters.",
  ],
  [
    BookOpen,
    "Read or listen",
    "Watch each scene appear as you turn the page. Save the finished book as a PDF.",
  ],
];

export default function HowItWorks() {
  const reduced = useReducedMotion();
  return (
    <section
      id="how-it-works"
      className="ms-journey"
      aria-labelledby="journey-title"
    >
      <h2 id="journey-title">
        How It <em>Works</em>
      </h2>
      <ol>
        {steps.map(([Icon, title, description], index) => (
          <motion.li
            key={title}
            initial={reduced ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.4, delay: index * 0.08 }}
          >
            <span className="mj-orb" aria-hidden="true">
              <Icon size={31} strokeWidth={1.5} />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          </motion.li>
        ))}
      </ol>
      <a href="#universes">
        Choose your universe <ArrowRight size={18} aria-hidden="true" />
      </a>
    </section>
  );
}
