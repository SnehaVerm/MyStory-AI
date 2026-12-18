import { useState, useEffect } from "react";

import { useAuth } from "../context/AuthContext";
import ExploreUniverses from "./ExploreUniverses";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import "./Dashboard.css";
import { welcomeArt, completeArt } from "./DashboardArt.js";
import { LayoutDashboard, Home, Globe, Menu, X, ChevronLeft, ChevronRight } from "lucide-react";

import {
  Sparkles,
  BookOpen,
  Plus,
  LogOut,
  Trash2,
  FileText,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Search,
  ImageIcon,
  Filter, MoreVertical,
} from "lucide-react";

import {
  getMyStories,
  deleteStory,
  getPrivatePageImage,
} from "../services/storyService.js";

// Display normal and private story cover images
const StoryCover = ({ story, fallbackIcon }) => {
  const [privateCover, setPrivateCover] = useState(null);
  const [coverLoading, setCoverLoading] = useState(false);
  const [coverError, setCoverError] = useState(false);
  const [retry, setRetry] = useState(0);

  const isPrivate = Boolean(
    story.isPersonalizedCover && story.coverImagePublicId,
  );

  const coverKey = `${story._id}:${story.coverImagePublicId}`;

  const displayCover = isPrivate
    ? privateCover?.key === coverKey
      ? privateCover.url
      : ""
    : story.coverImage || "";

  useEffect(() => {
    let active = true;
    let objectUrl = "";

    setPrivateCover(null);
    setCoverLoading(false);
    setCoverError(false);

    if (!isPrivate) return;

    setCoverLoading(true);

    getPrivatePageImage(story._id, 1)
      .then((blob) => {
        if (!active) return;

        if (!blob.type?.startsWith("image/")) {
          throw new Error("Invalid cover image");
        }

        objectUrl = URL.createObjectURL(blob);

        setPrivateCover({
          key: coverKey,
          url: objectUrl,
        });
      })
      .catch(() => {
        if (active) {
          setCoverError(true);
        }
      })
      .finally(() => {
        if (active) {
          setCoverLoading(false);
        }
      });

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [story._id, coverKey, isPrivate, retry]);

  if (coverLoading) {
    return (
      <div className="flex flex-col items-center gap-3">
        <Loader2 size={32} className="animate-spin text-purple-400" />

        <p className="text-xs text-purple-300">Loading cover...</p>
      </div>
    );
  }

  if (coverError) {
    return (
      <div className="text-center">
        <ImageIcon size={36} className="mx-auto text-purple-400 mb-2" />

        <p className="text-xs text-gray-400 mb-3">Cover unavailable</p>

        <button
          type="button"
          onClick={() => setRetry((value) => value + 1)}
          className="text-xs text-purple-300 underline"
        >
          Retry
        </button>
      </div>
    );
  }

  if (displayCover) {
    return (
      <img
        src={displayCover}
        alt={story.title}
        className="w-full h-full object-cover"
        onError={() => setCoverError(true)}
      />
    );
  }

  return <span className="text-7xl">{fallbackIcon || "📖"}</span>;
};

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const exploring = location.pathname.replace(/\/+$/, "") === "/universes";

  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [loggingOut, setLoggingOut] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem("mystory.sidebar") === "compact"; }
    catch { return false; }
  });
  useEffect(() => {
    try { localStorage.setItem("mystory.sidebar", collapsed ? "compact" : "full"); }
    catch { /* Storage may be disabled. */ }
  }, [collapsed]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [view, setView] = useState(location.state?.readerView || "all");

  function openLibrary(next) {
    setView(next);
    setSearchQuery("");
    setSelectedUniverse("All");
    setMenuOpen(false);
    if (exploring) navigate("/dashboard", { state: { readerView: next } });
  }
  const [selectedUniverse, setSelectedUniverse] = useState("All");
  // Fetch saved stories
  const fetchStories = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getMyStories();
      setStories(data.stories || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load stories.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStories();
  }, []);

  // Logout
  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
      navigate("/login", { replace: true });
    } catch (err) {
      setError("Logout failed. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  };

  // Delete story
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this story? This action cannot be undone.",
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");

      await deleteStory(id);

      setStories((previous) => previous.filter((story) => story._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete story.");
    } finally {
      setDeletingId(null);
    }
  };

  const totalPages = stories.reduce(
    (total, story) => total + Number(story.storyLength || 0),
    0,
  );

  const completedStories = stories.filter(
    (story) => story.status === "completed",
  ).length;

  const totalIllustrations = stories.reduce(
    (total, story) => total + Number(story.illustratedPages || 0),
    0,
  );

  const pending = stories.filter(story => Number(story.illustratedPages || 0) < Number(story.storyLength || 0));
  const unfinished = view === "unfinished";
  const complete = unfinished && !pending.length && stories.length > 0;
  const reset = () => { setSearchQuery(""); setSelectedUniverse("All"); };
  const filteredStories = (unfinished ? pending : stories).filter((story) => {
    const query = searchQuery.trim().toLowerCase();

    const matchesSearch =
      (story.title || "").toLowerCase().includes(query) ||
      (story.summary || "").toLowerCase().includes(query);

    const matchesUniverse =
      selectedUniverse === "All" || story.universe === selectedUniverse;

    return matchesSearch && matchesUniverse;
  }).sort((a,b) => sort === "title" ? (a.title || "").localeCompare(b.title || "") : sort === "oldest" ? new Date(a.createdAt)-new Date(b.createdAt) : new Date(b.createdAt)-new Date(a.createdAt));

  const stats = [
    {
      title: "Total Stories",
      value: stories.length,
      icon: BookOpen,
      color: "text-purple-400",
    },
    {
      title: "Total Pages",
      value: totalPages,
      icon: FileText,
      color: "text-blue-400",
    },
    {
      title: "AI Illustrations",
      value: totalIllustrations,
      icon: ImageIcon,
      color: "text-pink-400",
    },
    {
      title: "Completed Stories",
      value: completedStories,
      icon: CheckCircle2,
      color: "text-green-400",
    },
  ];

  const universeIcons = {
    Superhero: "⚡",
    Anime: "🌸",
    Fantasy: "🔮",
    "Sci-Fi": "🚀",
    Horror: "👻",
    Detective: "🔍",
    Romance: "💖",
    Adventure: "🌍",
  };

  return (
    <div className={collapsed ? "mdash md-compact" : "mdash"}>
      <button className="md-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation" aria-expanded={menuOpen}>{menuOpen ? <X/> : <Menu/>}</button>
      {menuOpen && <button className="md-overlay" aria-label="Close navigation" onClick={() => setMenuOpen(false)}/>}
      <aside id="story-sidebar" className={`md-side ${menuOpen ? "open" : ""}`}>
        <div className="md-brand-row">
          <div className="md-brand"><BookOpen size={24}/> MyStory <span>AI</span></div>
          <button type="button" className="md-toggle" aria-controls="story-sidebar"
            aria-expanded={!collapsed} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed(value => !value)}>
            {collapsed ? <ChevronRight size={19}/> : <ChevronLeft size={19}/>}
          </button>
        </div>
        <div className="md-profile"><div className="md-avatar">{user?.name?.[0]?.toUpperCase() || "U"}</div><div><strong>{user?.name || "Creator"}</strong><small>Creative workspace</small></div></div>
        <small className="md-label">WORKSPACE</small>
        <button title="My Stories" aria-label="My Stories" className={!exploring && view === "all" ? "active" : ""} onClick={() => openLibrary("all")}><LayoutDashboard size={19}/> <span>My Stories</span></button>
        <button title="Continue illustrating" aria-label="Continue illustrating" className={!exploring && view === "unfinished" ? "active" : ""} onClick={() => openLibrary("unfinished")}><BookOpen size={19}/> <span>Continue illustrating</span></button>
        <button title="Create Story" aria-label="Create Story" onClick={() => navigate("/create")}><Plus size={19}/> <span>Create Story</span></button>
        <button title="Universes" aria-label="Universes" className={exploring ? "active" : ""}
          aria-current={exploring ? "page" : undefined}
          onClick={() => {
            setMenuOpen(false);
            if (!exploring) navigate("/universes");
          }}><Globe size={19}/> <span>Universes</span></button>
        <button title="Home" aria-label="Home" onClick={() => navigate("/")}><Home size={19}/> <span>Home</span></button>
        <small className="md-label">YOUR LIBRARY</small>
        <div className="md-stats">{stats.map(({title,value,icon:Icon}) => <div key={title}><Icon size={17}/><span>{title}</span><strong>{loading ? "—" : value}</strong></div>)}</div>
        <button title="Logout" aria-label="Logout" className="md-logout" onClick={handleLogout} disabled={loggingOut}><LogOut size={19}/> <span>{loggingOut ? "Signing out…" : "Logout"}</span></button>
      </aside>
      <main className="md-main">
        <header className="md-top">
          <span>Workspace / {exploring ? "Universes" : unfinished ? "Continue illustrating" : "Story Library"}</span>
          <button title="Create Story" aria-label="Create Story" className="md-create" onClick={() => navigate("/create")}><Plus size={18}/> <span>Create Story</span></button>
        </header>
        {exploring ? <ExploreUniverses /> : (
          <>
            {!unfinished && <div className="md-intro">
              <img className="md-art" src={welcomeArt} alt="" />
              <p>YOUR CREATIVE SPACE</p>
              <h1>Welcome, {user?.name?.trim().split(" ")[0] || "Creator"}!</h1>
              <span>Every imagination deserves a story.</span>
            </div>}
            <div className="md-heading">
              <h2>{unfinished ? "Continue illustrating" : "My Story Library"}</h2>
              {!loading && !error && <span>{unfinished ? pending.length + " pending" : filteredStories.length + " of " + stories.length + " Stories"}</span>}
            </div>
            {!loading && !complete && stories.length > 0 && <div className="md-tools">
              <label><Search size={19}/><input type="search" aria-label="Search stories" placeholder="Search your stories..." value={searchQuery} onChange={e=>setSearchQuery(e.target.value)}/></label>
              <label><Filter size={18}/><select aria-label="Universe" value={selectedUniverse} onChange={e=>setSelectedUniverse(e.target.value)}>
                <option value="All">All Universes</option>
                {[...new Set(stories.map(s=>s.universe).filter(Boolean))].map(u=><option key={u}>{u}</option>)}
              </select></label>
              <label><select aria-label="Sort stories" value={sort} onChange={e=>setSort(e.target.value)}>
                <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="title">Title A–Z</option>
              </select></label>
            </div>}
            {loading ? <p role="status">Loading your stories…</p> : error ? (
              <div role="alert">{error} <button onClick={fetchStories}>Reload stories</button></div>
            ) : complete || !stories.length ? (
              <motion.section className="md-finish" initial={{opacity:0}} animate={{opacity:1}}>
                <img className="md-art" src={completeArt} alt="" />
                {complete ? <CheckCircle2 size={70}/> : <BookOpen size={70}/>}
                <p>ILLUSTRATION WORKSPACE</p>
                <h3>{complete ? "All illustrations completed!" : "Your adventure begins here"}</h3>
                <span>{complete ? "Explore your library or start a new magical adventure with AI-powered illustrations." : "Create your first story and bring it to life with AI illustrations."}</span>
                <div>
                  <button className="md-create" onClick={()=>navigate("/create")}><Sparkles size={19}/> Create New Story <ArrowRight size={18}/></button>
                  {complete && <button onClick={()=>{reset(); setView("all");}}><BookOpen size={19}/> View My Stories</button>}
                </div>
              </motion.section>
            ) : !filteredStories.length ? (
              <div className="md-none"><h3>No matching stories found</h3><button onClick={reset}>Clear Filters</button></div>
            ) : (
              <div className="md-grid">
                {filteredStories.map(story=>{
                  const pages = Number(story.storyLength || 0);
                  const done = Number(story.illustratedPages || 0);
                  return <motion.article key={story._id} className="md-card" initial={{opacity:0}} animate={{opacity:1}}>
                    <div className="md-cover">
                      <StoryCover story={story} fallbackIcon={universeIcons[story.universe]}/>
                      <span className="md-genre">{story.universe || "Story"}</span>
                      <details onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open=false;}}
                        onKeyDown={e=>{if(e.key==="Escape") e.currentTarget.open=false;}}>
                        <summary aria-label={`Options for ${story.title}`}><MoreVertical size={20}/></summary>
                        <button disabled={deletingId!==null} onClick={()=>handleDelete(story._id)}>
                          <Trash2 size={16}/> Delete story
                        </button>
                      </details>
                    </div>
                    <section>
                      <h3 title={story.title}>{story.title}</h3>
                      <div className="md-meta">
                        <span><BookOpen size={17}/> {pages} {pages===1?"Page":"Pages"}</span>
                        <span><ImageIcon size={17}/> {done}/{pages} Illustrated {pages>0 && done>=pages && <CheckCircle2 size={17} color="#6cf9dc"/>}</span>
                      </div>
                      {done<pages && <progress value={done} max={pages} aria-label="Illustration progress"/>}
                      <button className="md-create" onClick={()=>navigate(`/story/${story._id}`)}>
                        {unfinished ? "Continue Illustrating" : "Read Story"} <ArrowRight size={18}/>
                      </button>
                    </section>
                  </motion.article>;
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
export default Dashboard;
