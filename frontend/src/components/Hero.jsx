import { Link } from "react-router-dom";
import { Sparkles, ArrowRight, Play, ChevronDown, BookOpen, WandSparkles } from "lucide-react";
import "./Storyworld.css";

export default function Hero() {
  return <>
    <section className="sw-hero">
      <div className="sw-copy">
        <p className="sw-intro">ENTER THE</p>
        <h1>WORLD OF<br/><span>YOUR STORIES</span>
          <i aria-hidden="true">✦</i><i aria-hidden="true">✦</i>
        </h1>
        <p className="sw-tag">MyStory AI — Where Imagination Meets AI.</p>
        <p className="sw-desc">Become the hero of your own universe. Create personalized AI stories, stunning comics and extraordinary adventures.</p>
        <div className="sw-actions">
          <Link to="/create" className="sw-start"><Sparkles/>START YOUR JOURNEY<ArrowRight/></Link>
          <a href="#how-it-works"><Play/>See How It Works</a>
        </div>
      </div>
      <a href="#hero-highlights" className="sw-more">Explore More<ChevronDown size={30}/></a>
    </section>
    <section id="hero-highlights" className="sw-perks">
      {[[Sparkles,"AI Powered","Personalized storytelling"],[BookOpen,"Multiple Universes","Explore endless adventures"],[WandSparkles,"Your Own Character","You are the main hero"]].map(([Icon,title,desc])=>
        <article key={title}><Icon/><div><h3>{title}</h3><p>{desc}</p></div></article>)}
    </section>
  </>;
}