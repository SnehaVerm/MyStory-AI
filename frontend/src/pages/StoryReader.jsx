import { useEffect, useState, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Music,
  Sun,
  Moon,
  Maximize,
  Minimize,
  Download,
  Play,
  Pause,
  Square,
  Sparkles,
  Flower2,
  Image as ImageIcon,
} from "lucide-react";
import { useMusic, useVoice, languages } from "./readerAudio.js";
import "./StoryReader.css";
import "./ArtworkLoader.css";
import {
  getStoryById,
  generatePageImage,
  getPrivatePageImage,
} from "../services/storyService.js";

function ArtworkLoader({ pageNumber, generating }) {
  const label = generating ? "Generating artwork…" : "Opening illustration…";
  return (
    <div className="msr-neon" role="status" aria-live="polite" aria-atomic="true">
      <div className="msr-portal" aria-hidden="true">
        <div className="msr-beam" />
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} style={{
            left: ((i * 37 + 3) % 98) + "%",
            animationDelay: -(i * 0.73) + "s",
            animationDuration: (4 + (i % 5)) + "s",
          }} />
        ))}
      </div>
      <div className="msr-neon-title">
        <Sparkles aria-hidden="true" /> MyStory AI · Page {pageNumber}
      </div>
      <div className="msr-meter"><span>{label}</span></div>
      <div className="msr-stages" aria-hidden="true">
        <div><b>✓</b>Page ready</div>
        <div className={generating ? "is-current" : ""}>
          <b>{generating ? <Sparkles /> : "✓"}</b>Artwork
        </div>
        <div className={generating ? "is-waiting" : "is-current"}>
          <b><ImageIcon /></b>Reveal
        </div>
      </div>
    </div>
  );
}

export default function StoryReader() {
  const { id } = useParams();

  return <Book key={id} id={id} />;
}
function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function Book({ id }) {
  const key = "mystory:reading:" + id;
  const voice = useVoice();
  const { stop } = voice;
  const [night, theme] = useState(() => read("ms:night") === "1");
  const [saved, save] = useState(() => Number(read(key)) || 0);
  const [notice, notify] = useState("");
  const [full, expand] = useState(false);
  const [direction, turn] = useState("");
  const [broken, fail] = useState(false);
  const root = useRef(null),
    book = useRef(null);
  const [story, setStory] = useState(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [generatingImage, setGeneratingImage] = useState(false);
  const [imageError, setImageError] = useState("");
  const [privateImage, setPrivateImage] = useState(null);

  const [privateImageLoading, setPrivateImageLoading] = useState(false);

  const [privateImageError, setPrivateImageError] = useState("");

  const [privateImageRetry, setPrivateImageRetry] = useState(0);
  const [downloadingPDF, setDownloadingPDF] = useState(false);
  const [pdfError, setPdfError] = useState("");
  const [pdfSuccess, setPdfSuccess] = useState("");

  const requestVersion = useRef(0);
  const imageRequest = useRef(false);

  // Fetch story
  useEffect(() => {
    let active = true;
    stop();

    requestVersion.current += 1;
    imageRequest.current = false;

    setLoading(true);
    setError("");
    setImageError("");
    setStory(null);

    setGeneratingImage(false);

    getStoryById(id)
      .then((data) => {
        if (!data.success || !data.story?.pages?.length) {
          throw new Error("Story not available.");
        }

        if (active) {
          setStory(data.story);
          const last = Number(read(key));
          if (
            Number.isInteger(last) &&
            last > 0 &&
            last < data.story.pages.length
          )
            setPageIndex(last);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Unable to load story.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      requestVersion.current += 1;
    };
  }, [id, key, stop]);

  const page = story?.pages[pageIndex];
  const hasPrivateImage = Boolean(page?.isPersonalized && page?.imagePublicId);

  const privateImageKey = hasPrivateImage
    ? `${id}:${page.pageNumber}:${page.imagePublicId}`
    : "";

  const displayImageUrl = hasPrivateImage
    ? privateImage?.key === privateImageKey
      ? privateImage.url
      : ""
    : page?.imageUrl || "";

  // Load private personalized illustration
  useEffect(() => {
    let active = true;
    let objectUrl = "";

    setPrivateImage(null);
    setPrivateImageError("");
    setPrivateImageLoading(false);

    if (!hasPrivateImage) return;

    setPrivateImageLoading(true);

    getPrivatePageImage(id, page?.pageNumber)
      .then((blob) => {
        if (!active) return;

        if (!blob.type?.startsWith("image/")) {
          throw new Error("Invalid image response");
        }

        objectUrl = URL.createObjectURL(blob);

        setPrivateImage({
          key: privateImageKey,
          url: objectUrl,
        });
      })
      .catch(() => {
        if (active) {
          setPrivateImageError("Unable to load personalized illustration.");
        }
      })
      .finally(() => {
        if (active) {
          setPrivateImageLoading(false);
        }
      });

    return () => {
      active = false;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [
    id,
    page?.pageNumber,
    hasPrivateImage,
    privateImageKey,
    privateImageRetry,
  ]);
  // Start only when a page is opened. Keep failed attempts manual until retry.
  const [attempt, retry] = useState(0);
  const number = page?.pageNumber;
  const needsArt = !!page && !page.imageUrl && !page.imagePublicId;
  useEffect(() => {
    if (!needsArt || imageRequest.current) return;
    if (number == null) {
      setImageError("This page is missing its page number.");
      return;
    }
    const version = requestVersion.current;
    let active = true;
    const run = async () => {
      imageRequest.current = true;
      setGeneratingImage(true);
      setImageError("");
      try {
        const data = await generatePageImage(id, number);
        const result = data?.story?.pages?.find(
          (p) => String(p.pageNumber) === String(number),
        );
        if (
          !data?.success ||
          (data.story?._id && String(data.story._id) !== String(id)) ||
          !(
            result?.imageUrl ||
            (result?.imagePublicId && result?.isPersonalized)
          )
        ) {
          throw new Error(
            data?.message || "No illustration returned for this page.",
          );
        }
        if (active && version === requestVersion.current) {
          // Merge only the illustration. A stale server snapshot must never replace other pages or text.
          setStory((prev) => ({
            ...prev,
            pages: prev.pages.map((p, i) =>
              i === pageIndex && p.pageNumber === number
                ? {
                    ...p,
                    imageUrl: result.imageUrl || "",
                    imagePublicId: result.imagePublicId || "",
                    isPersonalized: Boolean(result.isPersonalized),
                  }
                : p,
            ),
          }));
        }
      } catch (err) {
        if (active && version === requestVersion.current)
          setImageError(
            err.response?.data?.message ||
              err.message ||
              "Image generation failed.",
          );
      } finally {
        if (version === requestVersion.current) {
          imageRequest.current = false;
          setGeneratingImage(false);
        }
      }
    };
    // Cleanup cancels the preliminary Strict Mode effect before it can send a request.
    const timer = setTimeout(run, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id, number, needsArt, pageIndex, attempt]);
  const preparing = generatingImage || (needsArt && !imageError);
  const illustratedPages =
    story?.pages.filter((item) => item.imageUrl || item.imagePublicId).length ||
    0;
  const music = useMusic(story?.universe);
  useEffect(() => {
    const change = () => expand(document.fullscreenElement === root.current);
    const esc = (e) => {
      if (e.key === "Escape" && !document.fullscreenElement) expand(false);
    };
    document.addEventListener("fullscreenchange", change);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("fullscreenchange", change);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  useEffect(() => {
    if (!full) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, [full]);
  async function fullscreen() {
    if (document.fullscreenElement === root.current) {
      await document.exitFullscreen();
      return;
    }
    if (full) {
      expand(false);
      return;
    }
    try {
      await root.current.requestFullscreen();
      expand(true);
    } catch {
      expand(true);
      notify("Using focus mode. Fullscreen is unavailable.");
    }
  }
  function store(k, v) {
    try {
      localStorage.setItem(k, String(v));
      return true;
    } catch {
      notify("Storage blocked. Changes only last this session.");
      return false;
    }
  }
  async function pdf() {
    if (!pdfReady || downloadingPDF) return;
    setDownloadingPDF(true);
    setPdfError("");
    setPdfSuccess("");
    try {
      const { exportBook } = await import("./readerPDF.js");
      const missing = await exportBook(id, story);
      setPdfSuccess(
        missing
          ? "PDF saved without " + missing + " unavailable illustration(s)."
          : "PDF saved.",
      );
    } catch (e) {
      setPdfError(e.message || "Unable to create PDF.");
    } finally {
      setDownloadingPDF(false);
    }
  }
  function go(i) {
    stop();
    setLoadedArt(null);
    setPdfError("");
    setPdfSuccess("");
    turn(i > pageIndex ? "forward" : "backward");
    setPageIndex(i);
    setImageError("");
    fail(false);
    notify("");
    if (store(key, i)) save(i);
    if (book.current.getBoundingClientRect().top < 0)
      book.current.scrollIntoView({ block: "start" });
  }
  const lang = languages[story?.language] || "en";
  const voices = voice.voices.filter((v) =>
    v.lang.toLowerCase().startsWith(lang),
  );
  const text = String(page?.content || "");
  const sentences =
    typeof Intl.Segmenter === "function"
      ? Array.from(
          new Intl.Segmenter(lang, { granularity: "sentence" }).segment(text),
          (s) => s.segment,
        )
      : text.match(/[^.!?。！？।]*[.!?。！？।]+\s*|[^.!?。！？।]+$/gu) || [
          text,
        ];
  const speaking = voice.active >= 0;
  const count = story?.pages.length || 0;
  const n = pageIndex + 1;
  const [loadedArt, setLoadedArt] = useState(null);
  const expected = Number(story?.storyLength) || count;
  const last = n === count && n >= expected;
  const missingIndex =
    story?.pages.findIndex(
      (p) => !p.imageUrl && !(p.isPersonalized && p.imagePublicId),
    ) ?? -1;
  const showLoader = !broken && !privateImageError && (
    preparing || (displayImageUrl
      ? loadedArt !== displayImageUrl
      : hasPrivateImage || privateImageLoading)
  );
  const pdfReady =
    last &&
    missingIndex === -1 &&
    !preparing &&
    !broken &&
    !privateImageError &&
    !!displayImageUrl &&
    loadedArt === displayImageUrl;
  return (
    <main
      className={"msr" + (night ? " night" : "") + (full ? " full" : "")}
      ref={root}
    >
      <div className="msr-wrap">
        <header>
          <Link to="/dashboard" onClick={stop}>
            <ArrowLeft /> Dashboard
          </Link>
          {page && (
            <div className="msr-bar">
              <button
                title="Save current page"
                onClick={() => {
                  if (store(key, pageIndex)) {
                    save(pageIndex);
                    notify("Page " + n + " bookmarked on this browser.");
                  }
                }}
              >
                <Bookmark
                  fill={
                    saved === pageIndex && read(key) !== null
                      ? "currentColor"
                      : "none"
                  }
                />{" "}
                Bookmark
              </button>
              <button aria-pressed={music.on} onClick={music.toggle}>
                <Music />
                Music {music.on ? "on" : "off"}
              </button>
              <button
                onClick={() => {
                  theme(!night);
                  store("ms:night", night ? 0 : 1);
                }}
              >
                {night ? <Sun /> : <Moon />}
                {night ? "Day" : "Night"}
              </button>
              <button onClick={fullscreen}>
                {full ? <Minimize /> : <Maximize />}
                {full ? "Exit" : "Fullscreen"}
              </button>
            </div>
          )}
        </header>
        {loading ? (
          <p role="status">Opening your book…</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : (
          page && (
            <>
              <div className="msr-heading">
                <small>
                  {[story.universe, story.language, story.artStyle]
                    .filter(Boolean)
                    .join(" · ")}
                </small>
                <h1>{story.title}</h1>
                {story.summary && (
                  <details>
                    <summary>Story summary</summary>
                    {story.summary}
                  </details>
                )}
              </div>
              {(notice || pdfSuccess) && (
                <p role="status">
                  {notice} {pdfSuccess}
                </p>
              )}
              {(pdfError || music.error) && (
                <p role="alert">
                  {pdfError} {music.error}
                </p>
              )}
              <div ref={book} className="msr-book">
                <div className={"msr-pages " + direction} key={pageIndex}>
                  <article lang={lang}>
                    <div className="msr-flowers" aria-hidden="true">
                      <Flower2 />
                      <Flower2 />
                      <Flower2 />
                    </div>
                    <div aria-hidden="true" className="msr-stars">
                      ✧ ☽ ✧
                    </div>
                    <small>Chapter {String(n).padStart(2, "0")}</small>
                    <h2 className={voice.active === 0 ? "lit" : ""}>
                      {page.title}
                    </h2>
                    <div className="msr-rule" aria-hidden="true">
                      ✦
                    </div>
                    <p>
                      {sentences.map((s, i) => (
                        <span
                          key={i}
                          className={voice.active === i + 1 ? "lit" : ""}
                        >
                          {s}
                        </span>
                      ))}
                    </p>
                    <div className="msr-fin">
                      {n === count ? "The End" : "❧"}
                    </div>
                  </article>
                  <figure className={showLoader ? "msr-building" : ""}>
                    {showLoader && (
                      <ArtworkLoader pageNumber={n} generating={preparing} />
                    )}
                    {broken || privateImageError ? (
                      <>
                        <p role="alert">
                          {privateImageError || "Illustration unavailable."}
                        </p>
                        <button
                          onClick={() => {
                            fail(false);
                            setPrivateImageRetry((x) => x + 1);
                          }}
                        >
                          Retry image
                        </button>
                      </>
                    ) : displayImageUrl ? (
                      <>
                        <img
                          key={JSON.stringify([pageIndex, privateImageRetry, displayImageUrl])}
                          className={showLoader ? "msr-unloaded" : "msr-revealed"}
                          onLoad={() => setLoadedArt(displayImageUrl)}
                          onError={() => {
                            setLoadedArt(null);
                            fail(true);
                          }}
                          alt={"Illustration for " + page.title}
                          src={displayImageUrl}
                        />
                        {!showLoader && page.isPersonalized && (
                          <figcaption>Personalized</figcaption>
                        )}
                      </>
                    ) : showLoader ? null : page.imagePublicId ? (
                      <p>Illustration URL unavailable.</p>
                    ) : (
                      <>
                        <Sparkles />
                        <h3>Illustration unavailable</h3>
                        <button
                          className="primary"
                          onClick={() => {
                            setImageError("");
                            retry((x) => x + 1);
                          }}
                          disabled={downloadingPDF}
                        >
                          Retry illustration
                        </button>
                        {imageError && <p role="alert">{imageError}</p>}
                      </>
                    )}
                  </figure>
                </div>
              </div>
              <nav aria-label="Story pages">
                <button
                  disabled={!pageIndex || preparing || downloadingPDF}
                  onClick={() => go(pageIndex - 1)}
                >
                  <ChevronLeft /> Previous
                </button>
                <div aria-live="polite">
                  Page {n} of {count}
                  <progress
                    value={n}
                    max={count}
                    aria-label="Reading progress"
                  />
                </div>
                {pdfReady ? (
                  <button
                    className="primary"
                    onClick={pdf}
                    disabled={downloadingPDF}
                  >
                    <Download />
                    {downloadingPDF ? "Saving…" : "Download PDF"}
                  </button>
                ) : last &&
                  missingIndex >= 0 &&
                  missingIndex < pageIndex &&
                  !preparing ? (
                  <button onClick={() => go(missingIndex)}>
                    Finish page {missingIndex + 1}
                  </button>
                ) : (
                  <button
                    className="primary"
                    disabled={n === count || preparing || downloadingPDF}
                    onClick={() => go(pageIndex + 1)}
                  >
                    Next <ChevronRight />
                  </button>
                )}
              </nav>
              <section aria-label="Narration">
                {voice.supported ? (
                  <>
                    <button
                      className="primary"
                      onClick={() =>
                        voice.play([page.title || "", ...sentences], lang)
                      }
                    >
                      {speaking && !voice.paused ? (
                        <>
                          <Pause /> Pause
                        </>
                      ) : (
                        <>
                          <Play />
                          {voice.paused ? "Resume" : "Listen"}
                        </>
                      )}
                    </button>
                    <button disabled={!speaking} onClick={stop}>
                      <Square />
                      Stop
                    </button>
                    <select
                      aria-label="Voice"
                      disabled={speaking}
                      value={voice.voice}
                      onChange={(e) => voice.choose(e.target.value)}
                    >
                      <option value="">Default voice · {story.language}</option>
                      {voices.map((v) => (
                        <option key={v.voiceURI} value={v.voiceURI}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Reading speed"
                      disabled={speaking}
                      value={voice.rate}
                      onChange={(e) => voice.speed(Number(e.target.value))}
                    >
                      {[0.75, 1, 1.25, 1.5, 2].map((x) => (
                        <option key={x} value={x}>
                          {x}×
                        </option>
                      ))}
                    </select>
                    {voice.error && <p role="alert">{voice.error}</p>}
                  </>
                ) : (
                  <p>Narration unavailable on this browser.</p>
                )}
                <span>
                  {illustratedPages} / {count} illustrations
                </span>
              </section>
            </>
          )
        )}
      </div>
    </main>
  );
}
