import track1Asset from "@/assets/music/track_1.mp3.asset.json";
import track2Asset from "@/assets/music/track_2.mp3.asset.json";
import iBelieveAsset from "@/assets/music/i_believe.mp3.asset.json";
import noMoreWhatIfsAsset from "@/assets/music/no_more_what_ifs.mp3.asset.json";
import motherWasThereAsset from "@/assets/music/the_days_when_my_mother_was_there.mp3.asset.json";
import lifeWillChangeAsset from "@/assets/music/life_will_change.mp3.asset.json";
import revolutionSampleAsset from "@/assets/music/last_surprise_refrain.mp3.asset.json";
import counterRevolutionSampleAsset from "@/assets/music/colors_flying_high_refrain.mp3.asset.json";

export interface Track {
  id: string;
  title: string;
  url: string;
}

export const SOUNDTRACKS: Track[] = [
  { id: "track-1", title: "Le Magnat — Thème I", url: track1Asset.url },
  { id: "track-2", title: "Le Magnat — Thème II", url: track2Asset.url },
  { id: "no-more-what-ifs", title: "No More What Ifs", url: noMoreWhatIfsAsset.url },
  {
    id: "mother-was-there",
    title: "The Days When My Mother Was There",
    url: motherWasThereAsset.url,
  },
  { id: "i-believe", title: "I Believe", url: iBelieveAsset.url },
  { id: "life-will-change", title: "Life Will Change", url: lifeWillChangeAsset.url },
];

export type SfxName =
  | "pose"
  | "passe"
  | "tour"
  | "distribution"
  | "revolution"
  | "contre-revolution"
  | "victoire"
  | "magnat"
  | "defaite"
  | "fin";

const BIG_DUCK: Partial<Record<SfxName, number>> = {
  victoire: 0.8,
  magnat: 1.8,
  defaite: 1.0,
  fin: 1.8,
};

const NOTES = { C4: 261.6, E4: 329.6, G4: 392, C5: 523.3, E5: 659.3, G5: 784, C6: 1046.5 };

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private audio: HTMLAudioElement | null = null;
  private sample: HTMLAudioElement | null = null;
  private duck = 1;
  private duckTimer: number | null = null;
  private onTrackEndCb: (() => void) | null = null;
  private musicWanted = false;
  private unlockAttached = false;
  public sfxVolume = 0.7;
  public musicVolume = 0.5;

  private detachUnlock() {
    if (!this.unlockAttached || typeof window === "undefined") return;
    this.unlockAttached = false;
    window.removeEventListener("pointerdown", this.handleUserUnlock, true);
    window.removeEventListener("keydown", this.handleUserUnlock, true);
  }

  private handleUserUnlock = () => {
    this.detachUnlock();
    if (this.musicWanted && this.audio && this.audio.paused) {
      this.applyMusicVolume();
      void this.audio.play().catch(() => {});
    }
  };

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.sfxVolume;
        this.master.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume();
    }
    if (this.master) {
      this.master.gain.value = this.sfxVolume;
    }
    return this.ctx;
  }

  private applyMusicVolume() {
    if (this.audio) {
      this.audio.volume = Math.max(0, Math.min(1, this.musicVolume * 0.7 * this.duck));
    }
  }

  setMusicVolume(v: number) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this.applyMusicVolume();
  }

  setSfxVolume(v: number) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.sfxVolume;
  }

  private duckMusic(sec: number, level = 0) {
    this.duck = level;
    this.applyMusicVolume();
    if (this.duckTimer !== null) window.clearTimeout(this.duckTimer);
    this.duckTimer = window.setTimeout(() => {
      this.duck = 1;
      this.applyMusicVolume();
    }, Math.max(0.3, sec) * 1000 + 250);
  }

  private ensureSample(url: string): HTMLAudioElement | null {
    if (typeof window === "undefined") return null;
    if (!this.sample) {
      const a = new Audio();
      a.preload = "auto";
      a.addEventListener("ended", () => {
        this.duck = 1;
        this.applyMusicVolume();
      });
      this.sample = a;
    }
    if (!this.sample.src.endsWith(url)) {
      this.sample.pause();
      this.sample.src = url;
    }
    return this.sample;
  }

  // Refrains start immediately and replace any previously playing event sample.
  private playRevolutionSample(counterRevolution = false) {
    const a = this.ensureSample(counterRevolution ? counterRevolutionSampleAsset.url : revolutionSampleAsset.url);
    if (!a) return;
    a.currentTime = 0;
    a.volume = Math.max(0, Math.min(1, this.sfxVolume));
    const dur = Number.isFinite(a.duration) && a.duration > 0 ? a.duration : counterRevolution ? 16.72 : 18.5;
    this.duckMusic(dur, 0.12);
    void a.play().catch(() => {});
  }

  /** Stops any event refrain and restores the music volume. */
  stopEventSample() {
    if (this.sample && !this.sample.paused) this.sample.pause();
    if (this.duckTimer !== null && typeof window !== "undefined") window.clearTimeout(this.duckTimer);
    this.duckTimer = null;
    this.duck = 1;
    this.applyMusicVolume();
  }

  private tone(f: number, t: number, d: number, type: OscillatorType, v: number, to?: number) {
    if (!this.ctx || !this.master) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + d + 0.05);
  }

  private noise(t: number, d: number, v: number, f: number, type: BiquadFilterType = "highpass", f2?: number) {
    if (!this.ctx || !this.master) return;
    if (!this.noiseBuf) {
      this.noiseBuf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const a = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    }
    const s = this.ctx.createBufferSource();
    const fl = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    s.buffer = this.noiseBuf;
    fl.type = type;
    fl.frequency.setValueAtTime(f, t);
    if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl);
    fl.connect(g);
    g.connect(this.master);
    s.start(t, Math.random() * 0.5);
    s.stop(t + d + 0.05);
  }

  playSfx(name: SfxName, enabled: boolean, opts?: { count?: number; rank?: number }) {
    if (!enabled || this.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const duckSec = BIG_DUCK[name];
    if (duckSec) this.duckMusic(duckSec);

    if (name === "pose") {
      const k = Math.min(opts?.count ?? 1, 4);
      const up = opts?.rank ? (opts.rank - 3) / 13 : 0.3;
      for (let i = 0; i < k; i++) {
        const u = t + i * 0.045;
        this.noise(u, 0.07, 0.5, 1500 + up * 1500, "highpass");
        this.tone(150 + up * 60, u, 0.12, "sine", 0.5, 55);
      }
      if (k >= 3) this.tone(90, t, 0.25, "triangle", 0.5, 40);
    } else if (name === "passe") {
      this.tone(260, t, 0.09, "triangle", 0.18, 180);
    } else if (name === "tour") {
      this.tone(880, t, 0.12, "sine", 0.25);
      this.tone(1318, t + 0.09, 0.2, "sine", 0.22);
    } else if (name === "distribution") {
      for (let i = 0; i < 9; i++) this.noise(t + i * 0.055, 0.05, 0.28, 2500, "bandpass");
    } else if (name === "revolution") {
      this.playRevolutionSample();
    } else if (name === "contre-revolution") {
      this.playRevolutionSample(true);
    } else if (name === "victoire") {
      [NOTES.C5, NOTES.E5, NOTES.G5].forEach((f, i) => this.tone(f, t + i * 0.1, 0.35, "triangle", 0.3));
    } else if (name === "magnat" || name === "fin") {
      [NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C6].forEach((f, i) => {
        this.tone(f, t + i * 0.11, 0.5, "square", 0.16);
        this.tone(f * 2, t + i * 0.11, 0.5, "sine", 0.12);
      });
      [NOTES.C5, NOTES.E5, NOTES.G5, NOTES.C6].forEach((f) => this.tone(f, t + 0.5, 1.1, "triangle", 0.22));
      this.noise(t + 0.5, 0.6, 0.18, 6000, "highpass");
    } else if (name === "defaite") {
      [NOTES.G4, 311, 261.6, 196].forEach((f, i) => this.tone(f, t + i * 0.16, 0.4, "sawtooth", 0.14, f * 0.97));
    }
  }

  startMusic(track: Track, onEnded?: () => void) {
    if (typeof window === "undefined") return;
    this.musicWanted = true;
    this.onTrackEndCb = onEnded ?? null;
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = "metadata";
      this.audio.addEventListener("ended", () => {
        if (this.onTrackEndCb) this.onTrackEndCb();
      });
    }
    if (!this.audio.src.endsWith(track.url)) {
      this.audio.src = track.url;
    }
    this.applyMusicVolume();
    void this.audio.play().catch(() => {
      if (this.musicWanted && !this.unlockAttached) {
        this.unlockAttached = true;
        window.addEventListener("pointerdown", this.handleUserUnlock, true);
        window.addEventListener("keydown", this.handleUserUnlock, true);
      }
    });
  }

  stopMusic() {
    this.musicWanted = false;
    this.detachUnlock();
    if (this.audio) {
      this.audio.pause();
    }
  }
}

export const soundEngine = new SoundEngine();