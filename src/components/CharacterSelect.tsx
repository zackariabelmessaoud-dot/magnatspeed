import { ArrowLeft, ArrowRight, ImagePlus, Sparkles } from "lucide-react";
import { useState } from "react";
import { CHARACTERS, CUSTOM_ID, makeCustomCharacter, type Character, type CustomLook } from "@/data/characters";

export type SelectMode = "solo" | "multi" | "collection";

interface CharacterSelectProps {
  mode: SelectMode;
  selectedId: string;
  onSelect: (character: Character) => void;
  onBack: () => void;
  onConfirm?: (character: Character) => void;
  customLook: CustomLook | null;
  onCustomChange: (look: CustomLook) => void;
}

/** Shrinks any picture to a small portrait so it stays light to save and share. */
function toPortrait(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const w = 300;
      const h = 540;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("canvas"));
      const scale = Math.max(w / img.width, h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });
}

export function CharacterSelect({ mode, selectedId, onSelect, onBack, onConfirm, customLook, onCustomChange }: CharacterSelectProps) {
  const [victoryPose, setVictoryPose] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const roster = [...CHARACTERS, makeCustomCharacter(customLook)];
  const active = roster.find((c) => c.id === selectedId) ?? roster[0]!;
  const isCustom = active.id === CUSTOM_ID;

  const updateCustom = (look: CustomLook) => {
    onCustomChange(look);
    onSelect(makeCustomCharacter(look));
  };

  const pickImage = async (file: File | undefined) => {
    if (!file) return;
    setImageError(null);
    try {
      const portrait = await toPortrait(file);
      updateCustom({ name: customLook?.name ?? "", portrait });
    } catch {
      setImageError("Cette image n’a pas pu être lue, essayez-en une autre.");
    }
  };

  const headerLabel =
    mode === "solo"
      ? "MAGNAT / MODE NORMAL"
      : mode === "multi"
        ? "MAGNAT / MODE MULTIJOUEUR"
        : "MAGNAT / LE CLUB DES DIX";

  const eyebrow = mode === "collection" ? "DOSSIER DU CLUB" : "CHOISISSEZ VOTRE ALLIÉ";
  const ctaLabel = mode === "solo" ? "À LA TABLE" : mode === "multi" ? "ENTRER DANS LE CLUB" : null;

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-background pb-14">
      {/* Diagonal crimson left background */}
      <div
        className="p5-stripes pointer-events-none absolute inset-0 bg-primary"
        style={{ clipPath: "polygon(0 0, 56% 0, 32% 100%, 0 100%)" }}
      />

      {/* Top bar */}
      <header className="relative z-10 flex items-center justify-between px-5 py-4 text-xs font-bold tracking-[0.18em] sm:px-8">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-primary-foreground transition-opacity hover:opacity-80"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>RETOUR</span>
        </button>
        <span className="hidden text-foreground sm:inline">{headerLabel}</span>
        <span className="text-foreground">PERSONNAGE {active.number} / {roster.length}</span>
      </header>

      {/* Main showcase */}
      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center gap-8 px-6 py-4 lg:grid-cols-12">
        {/* Portrait column */}
        <div className="relative flex items-center justify-center lg:col-span-6">
          <span className="font-display p5-text-outline pointer-events-none absolute -top-6 left-2 hidden text-[9rem] leading-none italic select-none sm:block">
            {active.name}
          </span>
          <div
            className={`p5-card-shadow relative z-10 aspect-[8/9] w-64 overflow-hidden border-2 border-foreground bg-background transition-transform duration-300 lg:w-96 ${
              victoryPose ? "scale-105 -rotate-3 ring-4 ring-electric-yellow" : "rotate-0"
            }`}
          >
            <img src={active.portrait} alt={active.name} decoding="async" className="h-full w-full object-cover object-top" />
            {victoryPose && (
              <div className="absolute inset-x-0 bottom-0 bg-background/95 p-3 text-center">
                <div className="text-[10px] font-bold tracking-widest text-electric-yellow">POSE DE VICTOIRE</div>
                <div className="mt-0.5 text-xs font-semibold text-foreground">« {active.victoryLine} »</div>
              </div>
            )}
          </div>
        </div>

        {/* Info column */}
        <div className="flex flex-col items-start lg:col-span-6">
          <div className="-rotate-2 bg-foreground px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-primary">
            {eyebrow}
          </div>
          <h1 className="font-display mt-3 -rotate-2 text-6xl leading-none text-foreground sm:text-7xl">
            {active.name}
          </h1>
          <p className="mt-1 text-lg font-bold text-foreground">{active.title}</p>
          <p className="text-xs font-medium tracking-wider text-muted-foreground">
            {active.fullName} · Nom de code : {active.codeName}
          </p>

          <blockquote className="mt-5 text-base font-semibold italic text-foreground">{active.quote}</blockquote>
          <p className="mt-2 text-xs font-medium tracking-wider text-muted-foreground">{active.traits}</p>

          {isCustom && (
            <div className="mt-5 w-full max-w-sm space-y-3 border-2 border-foreground bg-background/90 p-4">
              <label className="block text-[10px] font-bold tracking-[0.2em] text-electric-yellow">
                PSEUDO
                <input
                  type="text"
                  maxLength={16}
                  value={customLook?.name ?? ""}
                  placeholder="Votre pseudo"
                  onChange={(e) => updateCustom({ name: e.target.value, portrait: customLook?.portrait ?? "" })}
                  className="mt-1 block w-full border border-border bg-card px-3 py-2 text-base font-bold tracking-normal text-foreground outline-hidden focus:border-primary"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-center gap-2 bg-primary px-4 py-2.5 text-xs font-bold tracking-[0.18em] text-primary-foreground hover:opacity-90">
                <ImagePlus className="h-4 w-4" />
                {customLook?.portrait ? "CHANGER L’IMAGE" : "CHOISIR UNE IMAGE"}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    void pickImage(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              {imageError && <p className="text-xs font-bold text-primary">{imageError}</p>}
            </div>
          )}

          {mode === "collection" && (
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">{active.bio}</p>
          )}

          <button
            type="button"
            onClick={() => setVictoryPose((v) => !v)}
            className={`mt-6 flex items-center gap-2 border-b-2 pb-1.5 text-xs font-bold tracking-[0.18em] transition-colors ${
              victoryPose
                ? "border-electric-yellow text-electric-yellow"
                : "border-foreground text-foreground hover:border-primary hover:text-primary"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>POSE DE VICTOIRE</span>
          </button>
        </div>
      </main>

      {/* Bottom character roster strip */}
      <div className="relative z-10 border-t border-foreground/80 bg-background/95 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 lg:flex-row">
          <div className="flex w-full items-start gap-2 overflow-x-auto pt-2 pb-1 lg:w-auto">
            {roster.map((char) => {
              const isSelected = char.id === active.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => {
                    onSelect(char);
                    setVictoryPose(false);
                  }}
                  className={`group relative flex w-16 shrink-0 flex-col overflow-hidden border-2 transition-transform sm:w-20 lg:w-[88px] ${
                    isSelected ? "-translate-y-1 border-foreground ring-2 ring-primary" : "border-border opacity-75 hover:opacity-100"
                  }`}
                >
                  <span className="absolute top-0.5 left-1 z-10 bg-background/85 px-1 text-[9px] font-bold text-foreground">
                    {char.number}
                  </span>
                  <div className="aspect-[8/9] w-full bg-background">
                    <img src={char.portrait} alt={char.name} loading="lazy" decoding="async" className="h-full w-full object-cover object-top" />
                  </div>
                  <div className="bg-background py-1 text-center text-[10px] font-bold tracking-wider text-foreground">
                    {char.name}
                  </div>
                </button>
              );
            })}
          </div>

          {ctaLabel && onConfirm && (
            <button
              type="button"
              onClick={() => onConfirm(active)}
              className="font-display flex shrink-0 items-center gap-2 bg-primary px-7 py-3.5 text-xl italic tracking-wider text-primary-foreground shadow-[5px_5px_0_oklch(1_0_0/90%)] transition-transform hover:scale-105"
            >
              {ctaLabel}
              <ArrowRight className="h-5 w-5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}