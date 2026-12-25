"use client";
import { useMemo, useSyncExternalStore } from "react";
import { refreshAccuracy } from "./analysis";
import { userSide } from "./importers";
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

/** Returns false when the browser refuses (storage full or blocked), so callers can tell the player. */
function write(key: string, value: unknown, notify = true): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    if (notify) window.dispatchEvent(new Event("kibitz:change"));
    return true;
  } catch {
    return false;
  }
}

function notifyChange() {
  window.dispatchEvent(new Event("kibitz:change"));
}

export const getSettings = () => read<Settings>(SETTINGS, {});
export const saveSettings = (s: Settings) => write(SETTINGS, s);

/** A review from an older version shows accuracy counted as today's are, so averages compare like with like. */
const current = (g: StoredGame): StoredGame => (g.review ? { ...g, review: refreshAccuracy(g.review) } : g);

export function getGame(id: string): StoredGame | undefined {
  const g = read<StoredGame | undefined>(GAME + id, undefined);
  return g && current(g);
}

export function listGames(): StoredGame[] {
  return read<string[]>(INDEX, [])
    .map((id) => getGame(id))
    .filter((g): g is StoredGame => !!g)
    .sort((a, b) => b.endTime - a.endTime);
}

/** Saves one game. Returns false if the browser's storage is full. */
export function saveGame(g: StoredGame): boolean {
  if (!write(GAME + g.id, g, false)) return false;
  const index = read<string[]>(INDEX, []);
  if (!index.includes(g.id)) write(INDEX, [g.id, ...index], false);
  notifyChange();
  return true;
}

/** Works out which side the user played from their saved usernames. */
export function guessUserColor(g: GameMeta, s = getSettings()): Side | undefined {
  return userSide(g, s);
}

function merge(g: GameMeta, s: Settings): StoredGame {
  const existing = getGame(g.id);
  return { ...g, ...existing, userColor: existing?.userColor ?? guessUserColor(g, s) };
}

export function upsertImported(g: GameMeta): StoredGame {
  const stored = merge(g, getSettings());
  saveGame(stored);
  return stored;
}

/** Saves a batch of imported games with one index write and one change event. */
export function upsertMany(games: GameMeta[]) {
  const s = getSettings();
  const index = read<string[]>(INDEX, []);
  const added: string[] = [];
  for (const g of games) {
    if (!write(GAME + g.id, merge(g, s), false)) break;
    if (!index.includes(g.id)) added.push(g.id);
  }
  if (added.length) write(INDEX, [...added, ...index], false);
  notifyChange();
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
  return useMemo(() => (raw === undefined ? undefined : raw ? current(JSON.parse(raw) as StoredGame) : null), [raw]);
}

export function useSettings(): Settings {
  const raw = useSyncExternalStore(subscribe, () => rawItem(SETTINGS) ?? "", () => "");
  return useMemo(() => (raw ? (JSON.parse(raw) as Settings) : {}), [raw]);
}
