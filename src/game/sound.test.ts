import { afterEach, expect, it, vi } from "vitest";
import counterRevolutionAsset from "@/assets/music/colors_flying_high_refrain.mp3.asset.json";
import revolutionAsset from "@/assets/music/last_surprise_refrain.mp3.asset.json";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

it("plays I Believe fifth without removing other tracks", async () => {
  const { SOUNDTRACKS } = await import("./sound");
  expect(SOUNDTRACKS.map((track) => track.id)).toEqual([
    "track-1",
    "track-2",
    "no-more-what-ifs",
    "mother-was-there",
    "i-believe",
    "life-will-change",
  ]);
});

it("plays Colors Flying High immediately on counter-revolution, replacing Last Surprise and restarting the refrain", async () => {
  vi.useFakeTimers();
  const play = vi.fn().mockResolvedValue(undefined);
  const pause = vi.fn();
  const samples: Array<{ src: string; currentTime: number }> = [];
  vi.stubGlobal("Audio", class {
    src = "";
    currentTime = 0;
    duration = NaN;
    volume = 1;
    preload = "";
    play = play;
    pause = pause;
    addEventListener = vi.fn();
    constructor() { samples.push(this); }
  });
  vi.stubGlobal("AudioContext", class {
    state = "running";
    currentTime = 0;
    destination = {};
    createGain() { return { gain: { value: 1 }, connect: vi.fn() }; }
  });
  const { soundEngine } = await import("./sound");
  soundEngine.playSfx("revolution", true);
  expect(samples[0]?.src).toBe(revolutionAsset.url);
  soundEngine.playSfx("contre-revolution", true);
  expect(samples[0]?.src).toBe(counterRevolutionAsset.url);
  expect(play).toHaveBeenCalledTimes(2);
  expect(pause).toHaveBeenCalledTimes(2);
  const sample = samples[0];
  if (!sample) throw new Error("Missing event sample");
  sample.currentTime = 7;
  soundEngine.playSfx("contre-revolution", true);
  expect(sample.currentTime).toBe(0);
  expect(play).toHaveBeenCalledTimes(3);
  soundEngine.playSfx("contre-revolution", false);
  expect(play).toHaveBeenCalledTimes(3);
});
it("stops the revolution refrain when asked", async () => {
  const pause = vi.fn();
  vi.stubGlobal("Audio", class {
    src = ""; currentTime = 0; duration = NaN; volume = 1; preload = ""; paused = false;
    play = vi.fn().mockResolvedValue(undefined); pause = pause; addEventListener = vi.fn();
  });
  vi.stubGlobal("AudioContext", class {
    state = "running"; currentTime = 0; destination = {};
    createGain() { return { gain: { value: 1 }, connect: vi.fn() }; }
  });
  const { soundEngine } = await import("./sound");
  soundEngine.playSfx("revolution", true);
  const before = pause.mock.calls.length;
  soundEngine.stopEventSample();
  expect(pause.mock.calls.length).toBe(before + 1);
});
