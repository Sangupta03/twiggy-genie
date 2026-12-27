import { expect, test } from "vitest";
import { isSilent, toWav } from "./wav";

test("makes a WAV file with the right header and sound", async () => {
  const view = new DataView(await toWav(new Float32Array([0, 1, -1, 5]), 16000).arrayBuffer());
  const text = (at: number) => String.fromCharCode(...[0, 1, 2, 3].map((i) => view.getUint8(at + i)));

  expect(text(0)).toBe("RIFF");
  expect(text(8)).toBe("WAVE");
  expect(view.getUint32(24, true)).toBe(16000);
  expect(view.byteLength).toBe(44 + 4 * 2);
  expect([44, 46, 48, 50].map((at) => view.getInt16(at, true))).toEqual([0, 32767, -32767, 32767]); // too loud is limited
});

test("knows silence from speech", () => {
  expect(isSilent(new Float32Array(1000))).toBe(true);
  expect(isSilent(new Float32Array(0))).toBe(true);
  expect(isSilent(new Float32Array(1000).fill(0.001))).toBe(true); // a quiet hiss
  expect(isSilent(new Float32Array(1000).map((_, i) => Math.sin(i) * 0.1))).toBe(false);
});
