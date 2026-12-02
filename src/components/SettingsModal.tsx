import { ArrowRight, Check, Volume2, X } from "lucide-react";
import { useState } from "react";
import type { Difficulty, GameSettings } from "@/game/types";

interface SettingsModalProps {
  settings: GameSettings;
  onSave: (next: GameSettings) => void;
  onClose: () => void;
}

export function SettingsModal({ settings, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState<GameSettings>(settings);

  const toggle = (key: keyof Pick<GameSettings, "jokers" | "revolution" | "eightStop" | "threeOfSpades" | "animations" | "soundEffects">) => {
    setDraft((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const difficulties: { id: Difficulty; label: string; description: string }[] = [
    { id: "facile", label: "FACILE", description: "Des choix impulsifs, parfois hasardeux." },
    { id: "normal", label: "NORMAL", description: "Des combinaisons solides et des atouts mieux gardés." },
    { id: "difficile", label: "DIFFICILE", description: "Les bots préservent leurs jeux, contrôlent les plis et préparent leurs Révolutions." },
  ];

  const toggles: { key: "jokers" | "revolution" | "eightStop" | "threeOfSpades" | "animations" | "soundEffects"; label: string; icon?: boolean }[] = [
    { key: "jokers", label: "Jokers" },
    { key: "revolution", label: "Révolution" },
    { key: "eightStop", label: "Stop du 8" },
    { key: "threeOfSpades", label: "3 de pique" },
    { key: "animations", label: "Animations" },
    { key: "soundEffects", label: "Effets sonores", icon: true },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md border-2 border-foreground bg-background p-6 shadow-[8px_8px_0_var(--crimson)] sm:p-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer les paramètres"
          className="absolute top-4 right-4 text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>

        <p className="text-[11px] font-bold tracking-[0.2em] text-emerald-teal">VOTRE CLUB. VOS RÈGLES.</p>
        <h2 className="font-display mt-1 text-4xl italic tracking-wide text-foreground">PARAMÈTRES</h2>

        <div className="mt-6">
          <div className="text-xs font-bold tracking-widest text-muted-foreground">JOUEURS</div>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {([3, 4, 5, 6] as const).map((count) => (
              <button
                key={count}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, playerCount: count }))}
                className={`border py-2.5 text-sm font-bold transition-colors ${
                  draft.playerCount === count
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-secondary text-foreground hover:border-foreground"
                }`}
              >
                {count}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <div className="text-xs font-bold tracking-widest text-muted-foreground">NOMBRE DE MANCHES</div>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {([1, 3, 5, 7] as const).map((rounds) => (
              <button
                key={rounds}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, totalRounds: rounds }))}
                className={`border py-2 text-xs font-bold transition-colors ${
                  draft.totalRounds === rounds
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-secondary text-foreground hover:border-foreground"
                }`}
              >
                {rounds} {rounds === 1 ? "manche" : "manches"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <div className="text-xs font-bold tracking-widest text-muted-foreground">DIFFICULTÉ</div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {difficulties.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, difficulty: d.id }))}
                className={`border py-2.5 text-xs font-bold tracking-wider transition-colors ${
                  draft.difficulty === d.id
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-secondary text-foreground hover:border-foreground"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          <p className="mt-2 min-h-8 text-xs leading-snug text-muted-foreground">
            {difficulties.find((d) => d.id === draft.difficulty)?.description}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3.5">
          {toggles.map((item) => {
            const checked = draft[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggle(item.key)}
                className="flex items-center gap-2.5 text-left text-sm font-medium text-foreground"
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center border transition-colors ${
                    checked ? "border-primary bg-primary text-primary-foreground" : "border-foreground bg-foreground text-background"
                  }`}
                >
                  {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                {item.icon && <Volume2 className="h-4 w-4 text-muted-foreground" />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            onSave(draft);
            onClose();
          }}
          className="font-display mt-7 flex w-full items-center justify-center gap-2 bg-primary py-3.5 text-lg italic tracking-wider text-primary-foreground transition-opacity hover:opacity-90"
        >
          ENREGISTRER
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}