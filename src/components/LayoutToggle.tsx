import { Monitor, Smartphone } from "lucide-react";
import { setLayoutMode, useLayoutMode } from "@/hooks/use-layout-mode";

/** Small icon that switches the game between its phone and PC formats. */
export function LayoutToggle({ className = "" }: { className?: string }) {
  const mode = useLayoutMode();
  const next = mode === "mobile" ? "pc" : "mobile";
  return (
    <button
      type="button"
      onClick={() => setLayoutMode(next)}
      aria-label={mode === "mobile" ? "Passer au format PC" : "Passer au format mobile"}
      title={mode === "mobile" ? "Format mobile actif — passer au format PC" : "Format PC actif — passer au format mobile"}
      className={`flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground ${className}`}
    >
      {mode === "mobile" ? <Smartphone className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
    </button>
  );
}
