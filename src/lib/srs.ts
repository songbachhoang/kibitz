// Spaced repetition for the turning points of your games: a Leitner schedule. Found it first try →
// next box (longer gap); needed help → back to tomorrow. Dates are local days, so a card due
// "tomorrow" shows up in the morning, not 24 hours later.
import { sanWords } from "./levels";
import type { Theme } from "./positional";
import type { Puzzle } from "./practice";

/** Days until the next review, per box. */
export const INTERVALS = [1, 3, 7, 16, 35, 90];

export type Grade = "first-try" | "solved" | "revealed";

export type Card = {
  id: string;
  puzzle: Puzzle;
  /** "26…e5?" */
  label: string;
  /** "Hikaru vs ColinFederer, 2026-12-06" */
  game: string;
  /** The annotation from the lesson, shown after solving. */
  note?: string;
  theme?: Theme;
  /** "opening": a position from the opening trainer, where any book move counts. Otherwise a turning point. */
  kind?: "opening";
  box: number;
  due: number;
  added: number;
  reps: number;
  lapses: number;
};

/** Local midnight `days` days after `now`. */
export function dayAfter(now: number, days: number) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

export function schedule(card: Card, grade: Grade, now: number): Card {
  const box = grade === "first-try" ? Math.min(card.box + 1, INTERVALS.length - 1) : 0;
  return { ...card, box, due: dayAfter(now, INTERVALS[box]), reps: card.reps + 1, lapses: card.lapses + (grade === "first-try" ? 0 : 1) };
}

/** A new card, scheduled from how it went the first time (in the lesson). */
export function newCard(fields: Pick<Card, "id" | "puzzle" | "label" | "game" | "note" | "theme" | "kind">, grade: Grade, now: number): Card {
  return schedule({ ...fields, box: 0, due: now, added: now, reps: 0, lapses: 0 }, grade, now);
}

/** Adds cards the deck doesn't have yet. A lesson replayed doesn't reset a card's schedule. */
export function addCards(deck: Card[], cards: Card[]) {
  const have = new Set(deck.map((c) => c.id));
  return [...deck, ...cards.filter((c) => !have.has(c.id))];
}

/**
 * A position you got wrong outside a lesson (an opening drill): a new card due tomorrow, or the card you
 * already have for it sent back to tomorrow.
 */
export function recordMiss(deck: Card[], fields: Parameters<typeof newCard>[0], now: number) {
  if (!deck.some((c) => c.id === fields.id)) return [...deck, newCard(fields, "revealed", now)];
  return deck.map((c) => (c.id === fields.id ? schedule(c, "revealed", now) : c));
}

export function deckStatus(deck: Card[], now: number) {
  const due = deck.filter((c) => c.due <= now).sort((a, b) => a.due - b.due);
  const upcoming = deck.filter((c) => c.due > now).sort((a, b) => a.due - b.due);
  return { due, upcoming, next: upcoming[0]?.due };
}

/** "today", "tomorrow", "in 3 days" */
export function whenDue(due: number, now: number) {
  const days = Math.round((dayAfter(due, 0) - dayAfter(now, 0)) / 86_400_000);
  return days <= 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
}

/** What a card asks. One from your openings doesn't name the move you played: shown the answer, that move is the answer. */
export function cardAsk(card: Card, words = false): { title: string; task: string } {
  if (card.id.startsWith("line:")) return { title: "What do you play here?", task: "Play the move you go for here." };
  // "9.Be3??" for a player just starting is "bishop to e3".
  const played = words ? sanWords(card.label.replace(/^\d+(\.\s*|…)/, "").replace(/[?!]+$/, "")) : card.label;
  return { title: `You played ${played} here`, task: card.kind === "opening" ? "Play the book move." : "Find the better move." };
}
