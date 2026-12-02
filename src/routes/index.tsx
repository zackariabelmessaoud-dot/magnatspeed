import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CharacterSelect } from "@/components/CharacterSelect";
import { HomeScreen } from "@/components/HomeScreen";
import { MultiplayerLobby } from "@/components/MultiplayerLobby";
import { SoloGame } from "@/components/SoloGame";
import { SettingsModal } from "@/components/SettingsModal";
import { SoundtrackBar } from "@/components/SoundtrackBar";
import { CHARACTERS, type Character, type CustomLook } from "@/data/characters";
import { DEFAULT_SETTINGS, type GameSettings } from "@/game/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MAGNAT — Le club des souverains" },
      {
        name: "description",
        content: "Jouez au Magnat (Tycoon) avec les 10 Voleurs Fantômes de Persona 5 Royal : mode solo, multijoueur, collection et règles complètes.",
      },
      { property: "og:title", content: "MAGNAT — Le club des souverains" },
      {
        property: "og:description",
        content: "Jouez au Magnat (Tycoon) avec les 10 Voleurs Fantômes de Persona 5 Royal.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type View = "home" | "select-solo" | "select-multi" | "collection" | "lobby" | "game";

const SETTINGS_KEY = "magna_settings_v1";
const CUSTOM_KEY = "magna_custom_character_v1";

function Index() {
  const [view, setView] = useState<View>("home");
  const [selectedChar, setSelectedChar] = useState<Character>(CHARACTERS[0]!);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customLook, setCustomLook] = useState<CustomLook | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CUSTOM_KEY);
      if (raw) setCustomLook(JSON.parse(raw) as CustomLook);
    } catch {
      // ignore storage errors
    }
  }, []);

  const saveCustom = (look: CustomLook) => {
    setCustomLook(look);
    try {
      window.localStorage.setItem(CUSTOM_KEY, JSON.stringify(look));
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GameSettings>;
        setSettings((prev) => ({ ...prev, ...parsed }));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const saveSettings = (next: GameSettings) => {
    setSettings(next);
    try {
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  return (
    <>
      {view === "home" && (
        <HomeScreen
          onPlaySolo={() => setView("select-solo")}
          onPlayMulti={() => setView("select-multi")}
          onCollection={() => setView("collection")}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {view === "select-solo" && (
        <CharacterSelect
          mode="solo"
          selectedId={selectedChar.id}
          onSelect={setSelectedChar}
          customLook={customLook}
          onCustomChange={saveCustom}
          onBack={() => setView("home")}
          onConfirm={(c) => {
            setSelectedChar(c);
            setView("game");
          }}
        />
      )}

      {view === "select-multi" && (
        <CharacterSelect
          mode="multi"
          selectedId={selectedChar.id}
          onSelect={setSelectedChar}
          customLook={customLook}
          onCustomChange={saveCustom}
          onBack={() => setView("home")}
          onConfirm={(c) => {
            setSelectedChar(c);
            setView("lobby");
          }}
        />
      )}

      {view === "collection" && (
        <CharacterSelect
          mode="collection"
          selectedId={selectedChar.id}
          onSelect={setSelectedChar}
          customLook={customLook}
          onCustomChange={saveCustom}
          onBack={() => setView("home")}
        />
      )}

      {view === "lobby" && (
        <MultiplayerLobby
          playerCharacter={selectedChar}
          settings={settings}
          onBack={() => setView("select-multi")}
          onOpenSettings={() => setSettingsOpen(true)}
          onExit={() => setView("home")}
        />
      )}

      {view === "game" && (
        <SoloGame
          playerCharacter={selectedChar}
          settings={settings}
          onOpenSettings={() => setSettingsOpen(true)}
          onExit={() => setView("home")}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onSave={saveSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      <SoundtrackBar />
    </>
  );
}
