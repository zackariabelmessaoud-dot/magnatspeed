import { ArrowRight, Crown, SlidersHorizontal, Users } from "lucide-react";
import homeBgVideo from "@/assets/home-bg-video.mp4.asset.json";
import homeBgPoster from "@/assets/home-bg-poster.webp.asset.json";
import menuArt from "@/assets/persona-royal-ensemble.jpg.asset.json";

interface HomeScreenProps {
  onPlaySolo: () => void;
  onPlayMulti: () => void;
  onCollection: () => void;
  onOpenSettings: () => void;
}

export function HomeScreen({ onPlaySolo, onPlayMulti, onCollection, onOpenSettings }: HomeScreenProps) {
  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-background pb-14">
      {/* Full-bleed Persona 5 Royal video background (menu only) */}
      <video
        src={homeBgVideo.url}
        poster={homeBgPoster.url}
        width={960}
        height={540}
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />
      {/* Directional dark scrim for guaranteed readability over moving video */}
      <div className="p5-home-scrim pointer-events-none absolute inset-0" />

      {/* Top metadata bar */}
      <header className="relative z-10 flex items-center justify-between border-b-2 border-primary bg-background/90 px-5 py-3.5 text-[10px] font-bold tracking-[0.2em] text-foreground sm:px-8 sm:text-xs">
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 text-primary" />
          <span>LE CLUB DES SOUVERAINS</span>
        </div>
        <span className="hidden text-muted-foreground sm:inline">TYCOON / ÉDITION MAGNAT</span>
        <span className="hidden text-accent md:inline">VOL. 01 — THE CROWN IS YOURS</span>
      </header>

      {/* Main split */}
      <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-10 px-6 py-4 lg:grid-cols-12 lg:px-10">
        {/* Left column: Title + slanted menu */}
        <div className="flex flex-col items-start lg:col-span-5">
          <div className="p5-badge border-l-4 border-primary bg-background/95 px-3.5 py-1 text-[10px] font-bold tracking-[0.22em] text-foreground">
            UNE TABLE. DIX DESTINS.
          </div>

          <h1 className="font-display p5-home-title mt-3 -rotate-3 text-7xl leading-[0.88] tracking-tight text-foreground sm:text-8xl lg:text-[6.75rem]">
            MAGNAT
          </h1>
          <p className="p5-badge mt-3 border border-primary/80 bg-background/95 px-3 py-1 text-xs font-bold tracking-[0.26em] text-accent">
            THE CROWN IS YOURS
          </p>

          <nav className="mt-8 flex w-full max-w-sm flex-col gap-3" aria-label="Menu principal">
            <button
              type="button"
              onClick={onPlaySolo}
              className="p5-menu-btn p5-menu-btn-primary flex w-full items-center justify-between border-2 border-foreground bg-primary px-5 py-3.5 text-left text-primary-foreground hover:border-primary hover:bg-foreground hover:text-background"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-[11px] font-bold opacity-85">01</span>
                <div>
                  <div className="font-display text-2xl leading-none tracking-wide">JOUER</div>
                  <div className="mt-0.5 text-[10px] font-bold tracking-widest opacity-85">MODE NORMAL</div>
                </div>
              </div>
              <ArrowRight className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={onPlayMulti}
              className="p5-menu-btn p5-menu-btn-secondary flex w-full items-center justify-between border-2 border-foreground/85 bg-background/95 px-5 py-3 text-left text-foreground hover:border-foreground hover:bg-primary hover:text-primary-foreground"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-[11px] font-bold text-primary">02</span>
                <div>
                  <div className="font-display text-xl leading-none tracking-wide">MULTIJOUEUR</div>
                  <div className="mt-0.5 text-[10px] font-bold tracking-widest opacity-80">JUSQU’À 6 JOUEURS</div>
                </div>
              </div>
              <Users className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onCollection}
              className="p5-menu-btn p5-menu-btn-secondary flex w-full items-center justify-between border-2 border-foreground/85 bg-background/95 px-5 py-3 text-left text-foreground hover:border-foreground hover:bg-primary hover:text-primary-foreground"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-[11px] font-bold text-primary">03</span>
                <div className="font-display text-lg leading-tight tracking-wide">COLLECTION DES PERSONNAGES</div>
              </div>
              <Crown className="h-4 w-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="p5-menu-btn p5-menu-btn-secondary flex w-full items-center justify-between border-2 border-foreground/85 bg-background/95 px-5 py-3 text-left text-foreground hover:border-foreground hover:bg-primary hover:text-primary-foreground"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-[11px] font-bold text-primary">04</span>
                <div className="font-display text-lg leading-none tracking-wide">PARAMÈTRES</div>
              </div>
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </nav>
        </div>

        {/* Compact ensemble illustration leaves the video and menu in focus. */}
        <div className="relative hidden min-h-[500px] items-center justify-center lg:col-span-7 lg:flex">
          <div className="relative w-full max-w-[400px]">
            <img
              src={menuArt.url}
              alt="Les Voleurs Fantômes de Persona 5 Royal"
              width={1200}
              height={675}
              decoding="async"
              className="block aspect-video w-full object-contain"
            />
            <div aria-hidden="true" className="mt-2 h-0.5 w-12 bg-accent/80" />
          </div>
        </div>
      </main>

      {/* Bottom tagline */}
      <div className="relative z-10 flex flex-wrap items-end justify-between gap-3 px-6 pb-4 text-[10px] font-bold tracking-[0.2em] sm:px-8">
        <div className="border-l-4 border-primary bg-background/90 px-3 py-1.5">
          <div className="text-muted-foreground">LE HASARD DISTRIBUE.</div>
          <div className="text-xs text-foreground">VOUS PRENEZ LE POUVOIR.</div>
        </div>
        <div className="border-2 border-foreground/75 bg-background/90 px-3 py-1.5 text-foreground">
          10 PERSONNAGES / 3 MANCHES / 1 COURONNE
        </div>
      </div>
    </div>
  );
}