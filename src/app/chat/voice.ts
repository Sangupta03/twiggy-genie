"use client";

// Ears and a mouth for Genie. The ear records your voice, and Gemini writes it
// down, because browsers cannot follow Hinglish. The mouth is the browser's own.

import { useRef, useState } from "react";
import { isSilent, toWav } from "./wav";

const LONGEST = 30_000; // milliseconds
const SAMPLES_PER_SECOND = 16_000; // enough for speech, and small to send

// Records one message and hands over the words.
export function useVoiceInput(onHeard: (text: string) => void) {
  const recorder = useRef<MediaRecorder | null>(null);
  const [status, setStatus] = useState<"idle" | "listening" | "writing">("idle");
  const [problem, setProblem] = useState("");

  async function start() {
    stopSpeaking(); // or Genie would hear itself
    setProblem("");
    try {
      const microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ear = new MediaRecorder(microphone);
      const pieces: Blob[] = [];
      ear.ondataavailable = (event) => pieces.push(event.data);
      ear.onstop = () => {
        microphone.getTracks().forEach((track) => track.stop()); // the red recording light goes off
        void writeDown(new Blob(pieces));
      };
      ear.start();
      recorder.current = ear;
      setStatus("listening");
      setTimeout(() => ear.state === "recording" && ear.stop(), LONGEST);
    } catch {
      setProblem("Allow the microphone in your browser to speak to Genie.");
    }
  }

  async function writeDown(recording: Blob) {
    setStatus("writing");
    try {
      const samples = await prepare(recording);
      const text = isSilent(samples) ? "" : await askGemini(toWav(samples, SAMPLES_PER_SECOND));
      if (text) onHeard(text);
      else setProblem("I did not hear anything. Please try again.");
    } catch {
      setProblem("I could not hear you. Try again, or type instead.");
    }
    setStatus("idle");
  }

  return { status, problem, start, stop: () => recorder.current?.stop() };
}

// Changes any browser's recording into one small, simple format.
async function prepare(recording: Blob): Promise<Float32Array> {
  const audio = new AudioContext();
  const sound = await audio.decodeAudioData(await recording.arrayBuffer());
  await audio.close();

  const converter = new OfflineAudioContext(1, Math.ceil(sound.duration * SAMPLES_PER_SECOND), SAMPLES_PER_SECOND);
  const source = converter.createBufferSource();
  source.buffer = sound;
  source.connect(converter.destination);
  source.start();
  return (await converter.startRendering()).getChannelData(0);
}

async function askGemini(sound: Blob): Promise<string> {
  const response = await fetch("/api/listen", { method: "POST", body: sound });
  if (!response.ok) throw new Error();
  return (await response.json()).text;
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
