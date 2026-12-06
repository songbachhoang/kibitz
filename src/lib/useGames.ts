"use client";
import { useEffect, useState } from "react";
import { listGames } from "./storage";
import type { StoredGame } from "./types";

/** Games saved in this browser, kept fresh when another tab or component changes them. */
export function useGames() {
  const [games, setGames] = useState<StoredGame[] | null>(null);
  useEffect(() => {
    const load = () => setGames(listGames());
    load();
    window.addEventListener("kibitz:change", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("kibitz:change", load);
      window.removeEventListener("storage", load);
    };
  }, []);
  return games;
}

export function userResult(g: StoredGame): "win" | "loss" | "draw" | undefined {
  if (!g.userColor || g.result === "*") return undefined;
  if (g.result === "1/2-1/2") return "draw";
  const whiteWon = g.result === "1-0";
  return whiteWon === (g.userColor === "w") ? "win" : "loss";
}

export function formatDate(ms: number) {
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
