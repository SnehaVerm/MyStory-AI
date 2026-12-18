import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpenText, Sparkles, Menu, X } from "lucide-react";
import "./Storyworld.css";

const sections = [["features","Features"],["universes","Universes"],["how-it-works","How It Works"]];
export default function Navbar(){
  const [open,setOpen]=useState(false);
  const [active,setActive]=useState("home");
  useEffect(()=>{
    function update(){
      let current="home";
      for(const [id] of sections){
        const node=document.getElementById(id);
        if(node && node.getBoundingClientRect().top <= 110) current=id;
      }
      setActive(current);
    }
    update();
    window.addEventListener("scroll",update,{passive:true});
    return ()=>window.removeEventListener("scroll",update);
  },[]);
  function top(){
    setOpen(false);
    window.scrollTo({top:0,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
  }
  return <nav className="sw-nav" aria-label="Main" onKeyDown={e=>{if(e.key==="Escape")setOpen(false)}}>
    <Link className="sw-logo" to="/" onClick={top}><BookOpenText/><span>MyStory <b>AI</b></span></Link>
    <button type="button" aria-label="Toggle navigation" aria-expanded={open} aria-controls="sw-links" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button>
    <div id="sw-links" className={open?"sw-open":""} onClick={()=>setOpen(false)}>
      <div className="sw-pages">
        <Link to="/" onClick={top} aria-current={active==="home"?"location":undefined}>Home</Link>
        {sections.map(([id,label])=><a key={id} href={"#"+id} aria-current={active===id?"location":undefined}>{label}</a>)}
      </div>
      <div className="sw-account">
        <Link to="/login">Login</Link>
        <Link to="/create"><Sparkles/>Create Story</Link>
      </div>
    </div>
  </nav>;
}
