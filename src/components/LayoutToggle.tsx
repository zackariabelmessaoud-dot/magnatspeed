import { Monitor, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { isSmallScreen, setLayoutMode, useLayoutMode } from "@/hooks/use-layout-mode";

/** Small icon that switches the game between its phone and PC formats. */
export function LayoutToggle({ className = "" }: { className?: string }) {
  const mode = useLayoutMode();
  const [phone, setPhone] = useState(false);
  useEffect(() => setPhone(isSmallScreen()), []);
  const next = mode === "mobile" ? "pc" : "mobile";
  // Only phones get the switch; computers always use the PC format.
  if (!phone) return null;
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
