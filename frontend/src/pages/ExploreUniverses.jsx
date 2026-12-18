import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import "./ExploreUniverses.css";
import { portalArt, cardArt } from "./UniverseArt.js";

// The order matches the four columns and two rows in cardArt.
const worlds = [
  "Anime", "Superhero", "Fantasy", "Horror",
  "Sci-Fi", "Romance", "Detective", "Adventure",
];

export default function ExploreUniverses() {
  return (
    <section className="eu-page" aria-labelledby="eu-title">
      <div className="eu-banner">
        <img src={portalArt} className="eu-sky" alt="" />
        <p>Story worlds</p>
        <h1 id="eu-title">Explore Universes</h1>
        <span>Choose a world for your next story.</span>
      </div>
      <div className="eu-grid">
        {worlds.map((name, index) => (
          <Link
            key={name}
            to={"/create?universe=" + encodeURIComponent(name)}
            className="eu-card"
            aria-label={"Create a story in " + name}
          >
            <span className="eu-picture" aria-hidden="true">
              <img
                src={cardArt}
                alt=""
                style={{
                  left: -(index % 4) * 100 + "%",
                  top: -Math.floor(index / 4) * 100 + "%",
                }}
              />
            </span>
            <h2>{name}</h2>
            <span className="eu-action">Create Story <ArrowRight size={18} /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}
