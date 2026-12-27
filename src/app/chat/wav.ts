// Packs recorded sound into a WAV file. Every browser records in its own
// format, but a WAV is simple and understood everywhere.

const HEADER = 44; // bytes

// Is there anything to hear? Without this check, the AI may "hear" words in
// a silent recording.
export function isSilent(samples: Float32Array): boolean {
  const loudness = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length);
  return !(loudness > 0.005); // also true for an empty recording
}

export function toWav(samples: Float32Array, samplesPerSecond: number): Blob {
  const view = new DataView(new ArrayBuffer(HEADER + samples.length * 2));
  const write = (at: number, text: string) =>
    [...text].forEach((letter, i) => view.setUint8(at + i, letter.charCodeAt(0)));

  // The header tells the listener how to read the sound that follows.
  write(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  write(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // plain, uncompressed sound
  view.setUint16(22, 1, true); // one channel
  view.setUint32(24, samplesPerSecond, true);
  view.setUint32(28, samplesPerSecond * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true); // 16 bits for each sample
  write(36, "data");
  view.setUint32(40, samples.length * 2, true);

  samples.forEach((sample, i) => {
    const limited = Math.max(-1, Math.min(1, sample));
    view.setInt16(HEADER + i * 2, limited * 32767, true);
  });
  return new Blob([view], { type: "audio/wav" });
}
