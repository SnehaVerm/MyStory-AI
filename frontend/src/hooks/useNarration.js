import { useState, useEffect } from "react";

const languageCodes = {
  English: "en-US",
  Hindi: "hi-IN",
  Japanese: "ja-JP",
  French: "fr-FR",
  Spanish: "es-ES"
};

const useNarration = () => {
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState("");
  const [rate, setRate] = useState(1);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [error, setError] = useState("");

  const isSupported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window;

  useEffect(() => {
    if (!isSupported) return;

    const synth = window.speechSynthesis;

    const loadVoices = () => {
      setVoices(synth.getVoices());
    };

    loadVoices();

    synth.addEventListener("voiceschanged", loadVoices);

    return () => {
      synth.removeEventListener("voiceschanged", loadVoices);
      synth.cancel();
    };
  }, [isSupported]);

  // Play narration
  const speak = (text, language = "English") => {
    if (!isSupported) {
      setError("Narration is not supported in this browser.");
      return;
    }

    if (!text?.trim()) return;

    const synth = window.speechSynthesis;

    synth.cancel();

    setError("");
    setIsSpeaking(false);
    setIsPaused(false);

    const utterance = new SpeechSynthesisUtterance(text);

    const langCode = languageCodes[language] || "en-US";

    utterance.lang = langCode;
    utterance.rate = rate;
    utterance.pitch = 1;
    utterance.volume = 1;

    const languagePrefix = langCode.split("-")[0];

    const voice =
      voices.find(
        (v) =>
          v.voiceURI === selectedVoice &&
          v.lang.startsWith(languagePrefix)
      ) ||
      voices.find((v) => v.lang === langCode) ||
      voices.find((v) =>
        v.lang.startsWith(languagePrefix)
      );

    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => {
      setIsSpeaking(true);
      setIsPaused(false);
    };

    utterance.onpause = () => {
      setIsPaused(true);
    };

    utterance.onresume = () => {
      setIsPaused(false);
    };

    utterance.onend = () => {
      setIsSpeaking(false);
      setIsPaused(false);
    };

    utterance.onerror = (event) => {
      if (
        event.error === "canceled" ||
        event.error === "interrupted"
      ) {
        return;
      }

      setIsSpeaking(false);
      setIsPaused(false);
      setError("Narration failed: " + event.error);
    };

    synth.speak(utterance);
  };

  // Pause narration
  const pause = () => {
    if (!isSupported) return;

    window.speechSynthesis.pause();
    setIsPaused(true);
  };

  // Resume narration
  const resume = () => {
    if (!isSupported) return;

    window.speechSynthesis.resume();
    setIsPaused(false);
  };

  // Stop narration
  const stop = () => {
    if (!isSupported) return;

    window.speechSynthesis.cancel();

    setIsSpeaking(false);
    setIsPaused(false);
  };

  return {
    voices,
    selectedVoice,
    setSelectedVoice,
    rate,
    setRate,
    isSpeaking,
    isPaused,
    isSupported,
    error,
    speak,
    pause,
    resume,
    stop
  };
};

export default useNarration;