import cardsSpriteAsset from "@/assets/illustrated-deck.webp.asset.json";
import { Button } from "@/components/ui/button";
import { rankLabel, suitSymbol } from "@/game/engine";
import type { Card } from "@/game/types";
import { useLayoutMode } from "@/hooks/use-layout-mode";

interface PlayingCardProps {
  card: Card;
  selected?: boolean;
  disabled?: boolean;
  compact?: boolean;
  inHand?: boolean;
  onClick?: () => void;
}

function getSpriteIndex(card: Card): number {
  if (card.suit === "joker") {
    return card.id === "joker-2" ? 53 : 52;
  }
  const suitOffset: Record<string, number> = {
    hearts: 0,
    diamonds: 13,
    spades: 26,
    clubs: 39,
  };
  const base = suitOffset[card.suit] ?? 0;
  if (card.rank === 14) return base; // Ace
  if (card.rank === 15) return base + 1; // 2
  return base + (card.rank - 1); // 3..K -> 2..12
}

export function PlayingCard({ card, selected = false, disabled = false, compact = false, inHand = false, onClick }: PlayingCardProps) {
  const mobile = useLayoutMode() === "mobile";
  const idx = getSpriteIndex(card);
  const col = idx % 9;
  const row = Math.floor(idx / 9);
  const posX = (col / 8) * 100;
  const posY = (row / 5) * 100;
  const label = rankLabel(card.rank);
  const symbol = suitSymbol(card.suit);

  const sizeClasses = inHand
    ? mobile
      ? "h-14 w-auto aspect-[100/136]"
      : "h-20 w-auto aspect-[100/136] sm:h-24 xl:h-28"
    : compact
      ? mobile
        ? "h-[4.5rem] w-auto aspect-[100/136]"
        : "h-24 w-auto aspect-[100/136]"
      : mobile
        ? "h-16 w-auto aspect-[100/136]"
        : "h-32 w-auto aspect-[100/136] sm:h-40";

  return (
    <Button
      type="button"
      variant="ghost"
      disabled={disabled || !onClick}
      onClick={onClick}
      aria-label={`${label} ${symbol}`}
      className={`playing-card group relative shrink-0 overflow-hidden rounded-[3px] border-2 p-0 transition-transform duration-150 select-none ${sizeClasses} ${
        selected
          ? `${mobile ? "-translate-y-1.5" : "-translate-y-5"} border-electric-yellow ring-2 ring-electric-yellow`
          : `border-foreground/80 ${mobile ? "" : "hover:-translate-y-2"}`
      } ${
        disabled ? "cursor-default opacity-80" : "cursor-pointer"
      }`}
      style={{
        backgroundImage: `url(${cardsSpriteAsset.url})`,
        backgroundSize: "900% 600%",
        backgroundPosition: `${posX}% ${posY}%`,
        boxShadow: selected ? "var(--playing-card-selected-shadow)" : "var(--playing-card-shadow)",
      }}
    />
  );
}