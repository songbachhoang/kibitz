"use client";
import { useMemo, useSyncExternalStore } from "react";
import type { GameMeta, Side, StoredGame } from "./types";

// v0.1 keeps everything in this browser. Accounts and a server copy come later (see PLAN.md).
const GAME = "kibitz:game:";
const INDEX = "kibitz:index";
const SETTINGS = "kibitz:settings";

export type Settings = { chesscom?: string; lichess?: string };

function read<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("kibitz:change"));
  } catch {
    // Storage full or blocked: the review still works for this visit.
  }
}

export const getSettings = () => read<Settings>(SETTINGS, {});
export const saveSettings = (s: Settings) => write(SETTINGS, s);

export function getGame(id: string): StoredGame | undefined {
  return read<StoredGame | undefined>(GAME + id, undefined);
}

export function listGames(): StoredGame[] {
  return read<string[]>(INDEX, [])
    .map((id) => getGame(id))
    .filter((g): g is StoredGame => !!g)
    .sort((a, b) => b.endTime - a.endTime);
}

export function saveGame(g: StoredGame) {
  const index = read<string[]>(INDEX, []);
  if (!index.includes(g.id)) write(INDEX, [g.id, ...index]);
  write(GAME + g.id, g);
}

/** Works out which side the user played from their saved usernames. */
export function guessUserColor(g: GameMeta, s = getSettings()): Side | undefined {
  const names = [s.chesscom, s.lichess].filter(Boolean).map((n) => n!.toLowerCase());
  if (names.includes(g.white.toLowerCase())) return "w";
  if (names.includes(g.black.toLowerCase())) return "b";
  return undefined;
}

export function upsertImported(g: GameMeta): StoredGame {
  const existing = getGame(g.id);
  const stored: StoredGame = { ...g, ...existing, userColor: existing?.userColor ?? guessUserColor(g) };
  saveGame(stored);
  return stored;
}

// React bindings: subscribe to localStorage so components re-render when games or settings change.

function subscribe(onChange: () => void) {
  window.addEventListener("kibitz:change", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("kibitz:change", onChange);
    window.removeEventListener("storage", onChange);
  };
}

function rawItem(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** undefined while rendering on the server, null if the game isn't saved in this browser. */
export function useStoredGame(id: string): StoredGame | null | undefined {
  const raw = useSyncExternalStore(subscribe, () => rawItem(GAME + id) ?? "", () => undefined);
  return useMemo(() => (raw === undefined ? undefined : raw ? (JSON.parse(raw) as StoredGame) : null), [raw]);
}

export function useSettings(): Settings {
  const raw = useSyncExternalStore(subscribe, () => rawItem(SETTINGS) ?? "", () => "");
  return useMemo(() => (raw ? (JSON.parse(raw) as Settings) : {}), [raw]);
}
