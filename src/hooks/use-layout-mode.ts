import { useEffect, useSyncExternalStore } from "react";

/** Which table layout the player wants: the phone layout or the desktop one. */
export type LayoutMode = "mobile" | "pc";

const KEY = "magnat_layout_mode_v1";
const DEFAULT_VIEWPORT = "width=device-width, initial-scale=1";
const DESKTOP_VIEWPORT = "width=1280";

const listeners = new Set<() => void>();
let current: LayoutMode | null = null;

export function isSmallScreen(): boolean {
  // screen.width stays the device width even after the viewport is widened for the PC format.
  return Math.min(window.screen.width, window.screen.height) < 768;
}

function read(): LayoutMode {
  if (current) return current;
  let saved: string | null = null;
  try {
    saved = window.localStorage.getItem(KEY);
  } catch {
    // ignore storage errors
  }
  current = saved === "mobile" || saved === "pc" ? saved : isSmallScreen() ? "mobile" : "pc";
  return current;
}

export function setLayoutMode(mode: LayoutMode) {
  current = mode;
  try {
    window.localStorage.setItem(KEY, mode);
  } catch {
    // ignore storage errors
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Server and first client render use "pc" so hydration matches; the saved choice follows right after. */
export function useLayoutMode(): LayoutMode {
  return useSyncExternalStore(subscribe, read, () => "pc");
}

/**
 * On a phone, the PC format widens the page to a desktop-sized viewport so the
 * desktop layout shows as-is (zoomed out), like a browser's "desktop site" option.
 */
export function useApplyLayoutViewport() {
  const mode = useLayoutMode();
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (!meta) return;
    meta.content = mode === "pc" && isSmallScreen() ? DESKTOP_VIEWPORT : DEFAULT_VIEWPORT;
  }, [mode]);
}
