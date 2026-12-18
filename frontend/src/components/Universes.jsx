import { motion, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowUpRight, Compass } from "lucide-react";
import "./Universes.css";

const worlds = [
  ["Superhero", "A city needs a hero.", "#92caff"],
  ["Anime", "Follow the falling petals.", "#ffb0da"],
  ["Fantasy", "Wake a sleeping dragon.", "#92efca"],
  ["Sci-Fi", "Step beyond Earth.", "#97e4ff"],
  ["Horror", "Enter the house at dusk.", "#ff938f"],
  ["Detective", "Follow a midnight clue.", "#ffd089"],
  ["Romance", "Meet beneath the lanterns.", "#ffb5dd"],
  ["Adventure", "Find the lost temple.", "#ffdd92"],
];
function art(i) {
  return {
    "--ux": ((i % 4) * 100) / 3 + "%",
    "--uy": i < 4 ? "0%" : "100%",
    "--tint": worlds[i][2],
  };
}
export default function Universes() {
  const reduced = useReducedMotion();
  return (
    <section
      id="universes"
      className="ms-worlds"
      aria-labelledby="ms-world-title"
    >
      <div className="mw-shell">
        <header className="mw-hero">
          {[2, 0, 5, 1].map((i, k) => (
            <span
              key={i}
              aria-hidden="true"
              className={"mw-scene mw-s" + k}
              style={art(i)}
            />
          ))}
          <div className="mw-intro">
            <div className="mw-kicker">
              <Compass size={16} /> Explore infinite possibilities
            </div>
            <h2 id="ms-world-title">
              Choose Your <em>Universe</em>
            </h2>
            <p>
              Every universe has a story waiting for you. Which one will you
              enter?
            </p>
          </div>
        </header>
        <div className="mw-list">
          {worlds.map(([name, line], i) => (
            <motion.div
              key={name}
              style={art(i)}
              initial={reduced ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{ duration: 0.38, delay: (i % 4) * 0.055 }}
            >
              <Link
                className="mw-card"
                aria-label={"Enter " + name + " universe"}
                to={"/create?universe=" + encodeURIComponent(name)}
              >
                <span className="mw-paint" aria-hidden="true" />
                <span className="mw-number">0{i + 1}</span>
                <div className="mw-info">
                  <h3>{name}</h3>
                  <p>{line}</p>
                  <span className="mw-go">
                    Enter Universe <ArrowUpRight size={17} />
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
