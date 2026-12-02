import { LayoutToggle } from "@/components/LayoutToggle";
import { useApplyLayoutViewport } from "@/hooks/use-layout-mode";
import { Music, Pause, Play, SkipForward } from "lucide-react";
import { useEffect, useState } from "react";
import { SOUNDTRACKS, soundEngine } from "@/game/sound";

export function SoundtrackBar() {
  useApplyLayoutViewport();
  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(true);

  const track = SOUNDTRACKS[trackIndex] ?? SOUNDTRACKS[0]!;

  useEffect(() => {
    if (playing) {
      soundEngine.startMusic(track, () => {
        setTrackIndex((i) => (i + 1) % SOUNDTRACKS.length);
      });
    } else {
      soundEngine.stopMusic();
    }
    return () => soundEngine.stopMusic();
  }, [playing, track]);

  const nextTrack = () => {
    setTrackIndex((i) => (i + 1) % SOUNDTRACKS.length);
  };

  return (
    <footer className="fixed inset-x-0 bottom-0 z-40 flex h-12 items-center justify-center border-t border-border bg-background/95 px-4">
      <LayoutToggle className="absolute right-3 top-1/2 h-8 w-8 -translate-y-1/2 justify-center" />
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Mettre en pause la bande-son" : "Lancer la bande-son"}
          className="flex h-8 w-8 items-center justify-center text-foreground transition-colors hover:text-primary"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="flex items-center gap-2.5 text-left"
        >
          <Music className="h-3.5 w-3.5 text-muted-foreground" />
          <div>
            <div className="text-xs font-semibold leading-tight text-foreground">{track.title}</div>
            <div className="text-[10px] font-medium tracking-widest text-muted-foreground">BANDE-SON</div>
          </div>
        </button>
        <button
          type="button"
          onClick={nextTrack}
          aria-label="Piste suivante"
          className="flex h-8 w-8 items-center justify-center text-foreground transition-colors hover:text-primary"
        >
          <SkipForward className="h-4 w-4" />
        </button>
      </div>
    </footer>
  );
}