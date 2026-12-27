"use client";

// Ears and a mouth for Genie, using what the browser already has. Genie itself
// still only reads and writes text.

import { useRef, useState, useSyncExternalStore } from "react";

// TypeScript does not know this browser feature yet, so we describe the parts
// that we use.
type Recogniser = {
  lang: string;
  onresult: (event: { results: { 0: { 0: { transcript: string } } } }) => void;
  onerror: (event: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
};

// The browser listens for one language at a time, so the user chooses.
export type VoiceLanguage = "en-IN" | "hi-IN";

function findRecogniser(): (new () => Recogniser) | null {
  const browser = window as unknown as Record<string, new () => Recogniser>;
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition ?? null;
}

// Hears one sentence and hands over the text.
export function useVoiceInput(language: VoiceLanguage, onHeard: (text: string) => void) {
  const recogniser = useRef<Recogniser | null>(null);
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState("");
  // Firefox, for example, has no speech recognition. Then we hide the button.
  const supported = useSyncExternalStore(() => () => {}, () => findRecogniser() !== null, () => false);

  function start() {
    const Recogniser = findRecogniser();
    if (!Recogniser) return;
    stopSpeaking(); // or Genie would hear itself

    const ear = new Recogniser();
    ear.lang = language;
    ear.onresult = (event) => onHeard(event.results[0][0].transcript);
    ear.onerror = ({ error }) => setProblem(explain(error));
    ear.onend = () => setListening(false);
    recogniser.current = ear;
    setProblem("");
    setListening(true);
    ear.start();
  }

  return { supported, listening, problem, start, stop: () => recogniser.current?.stop() };
}

function explain(error: string): string {
  if (error === "not-allowed") return "Allow the microphone in your browser to speak to Genie.";
  if (error === "no-speech") return "I did not hear anything. Please try again.";
  return "I could not hear you. You can type instead.";
}

export function speak(text: string) {
  stopSpeaking();
  const speech = new SpeechSynthesisUtterance(toSpeech(text));
  speech.lang = isHindi(text) ? "hi-IN" : "en-IN";
  window.speechSynthesis?.speak(speech);
}

export function stopSpeaking() {
  window.speechSynthesis?.cancel();
}

// Hindi script needs a Hindi voice.
function isHindi(text: string): boolean {
  return /\p{Script=Devanagari}/u.test(text);
}

// Written text sounds strange when read aloud, so tidy it first.
export function toSpeech(text: string): string {
  return text
    .replace(/(order id|id is|id):?\s*[0-9a-f]{8}-[0-9a-f-]{27}\.?/gi, "") // nobody wants to hear a long code
    .replace(/(?:₹|Rs\.?)\s*(\d+)/g, isHindi(text) ? "$1 रुपये" : "$1 rupees")
    .replace(/\bmins\b/g, "minutes")
    .replace(/\*\*|^\s*[-*]\s+/gm, "")
    .replace(/\s*\n+\s*/g, ". ")
    .replace(/([.:?!,])\.\s/g, "$1 ")
    .trim();
}
