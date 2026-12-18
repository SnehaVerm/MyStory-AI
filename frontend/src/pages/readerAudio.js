import { useEffect, useState, useRef, useCallback } from "react";
export const languages = {
  English: "en",
  Hindi: "hi",
  Japanese: "ja",
  French: "fr",
  Spanish: "es",
};
export function useVoice() {
  const synth = window.speechSynthesis;
  const [voices, list] = useState([]),
    [voice, choose] = useState(""),
    [rate, speed] = useState(1),
    [active, highlight] = useState(-1),
    [paused, setPaused] = useState(false),
    [error, warn] = useState("");
  const current = useRef(null);
  const stop = useCallback(() => {
    if (current.current) {
      current.current = null;
      synth.cancel();
      synth.resume();
    }
    highlight(-1);
    setPaused(false);
  }, [synth]);
  useEffect(() => {
    if (!synth) return;
    const refresh = () => list(synth.getVoices());
    refresh();
    synth.addEventListener("voiceschanged", refresh);
    return () => {
      synth.removeEventListener("voiceschanged", refresh);
      stop();
    };
  }, [synth, stop]);
  function play(parts, lang) {
    if (current.current) {
      if (paused) synth.resume();
      else synth.pause();
      setPaused(!paused);
      return;
    }
    warn("");
    function next(i) {
      while (i < parts.length && !parts[i].trim()) i++;
      if (i === parts.length) {
        current.current = null;
        highlight(-1);
        setPaused(false);
        return;
      }
      const u = new SpeechSynthesisUtterance(parts[i]);
      current.current = u;
      u.voice = voices.find((v) => v.voiceURI === voice) || null;
      u.lang = u.voice?.lang || lang;
      u.rate = rate;
      highlight(i);
      u.onend = () => {
        if (current.current === u) next(i + 1);
      };
      u.onerror = () => {
        if (current.current === u) {
          stop();
          warn("Voice unavailable. Try another system voice.");
        }
      };
      synth.speak(u);
    }
    next(0);
  }
  return {
    supported: !!synth && !!window.SpeechSynthesisUtterance,
    voices,
    voice,
    choose,
    rate,
    speed,
    active,
    paused,
    play,
    stop,
    error,
  };
}
const scores = {
  Fantasy: [57, 1.1, 0, 7, 12, 15, 10, 7, 3, 7],
  Romance: [60, 1.25, 0, 4, 7, 11, 9, 7, 4, 2],
  Horror: [45, 1.7, 0, 1, 7, 6, 0, 8, 7, 1],
  Detective: [50, 0.9, 0, 3, 7, 10, 6, 7, 3, 2],
  Superhero: [53, 0.72, 0, 7, 12, 16, 14, 12, 7, 9],
  Anime: [62, 0.65, 0, 4, 9, 12, 16, 14, 9, 7],
  Adventure: [55, 0.8, 0, 5, 7, 12, 9, 14, 12, 7],
  "Sci-Fi": [49, 1.32, 0, 7, 14, 18, 16, 11, 7, 2],
};
export function useMusic(universe) {
  const audio = useRef(null),
    [on, set] = useState(false),
    [error, warn] = useState("");
  function close() {
    const a = audio.current;
    if (a) {
      clearInterval(a.timer);
      a.ctx.close();
      audio.current = null;
    }
  }
  useEffect(() => close, []);
  async function toggle() {
    if (audio.current) {
      close();
      set(false);
      return;
    }
    warn("");
    try {
      const ctx = new AudioContext();
      audio.current = { ctx };
      await ctx.resume();
      if (audio.current?.ctx !== ctx) return;
      const [root, beat, ...notes] = scores[universe] || scores.Fantasy;
      let i = 0;
      function tick() {
        const now = ctx.currentTime;
        for (const [n, g] of [
          [root + notes[i % notes.length], 0.045],
          [root - 12 + (i % 16 < 8 ? 0 : 5), 0.024],
        ]) {
          const osc = ctx.createOscillator(),
            env = ctx.createGain();
          osc.frequency.value = 440 * 2 ** ((n - 69) / 12);
          env.gain.setValueAtTime(0, now);
          env.gain.linearRampToValueAtTime(g, now + 0.14);
          env.gain.exponentialRampToValueAtTime(0.0001, now + beat * 3);
          osc.connect(env).connect(ctx.destination);
          osc.start();
          osc.stop(now + beat * 3);
        }
        i++;
      }
      tick();
      audio.current.timer = setInterval(tick, beat * 1000);
      set(true);
    } catch {
      close();
      warn("Music unavailable in this browser.");
    }
  }
  return { on, toggle, error };
}
