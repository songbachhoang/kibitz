// When to remind you about review-deck cards: at most one local notification a day, in the morning
// of each day cards fall due. The phone schedules these with the OS and redoes the plan whenever the
// deck changes, so a reminder for cards you already reviewed is cancelled before it fires.
import { addMonths, monthName, monthOf, monthStart } from "./report";
import { dayAfter, type Card } from "./srs";

export const REMINDER_HOUR = 9;
/** iOS keeps 64 pending local notifications per app; a week ahead is plenty and leaves room. */
export const REMINDER_DAYS = 7;

export type Reminder = { at: number; count: number; title: string; body: string };

/**
 * One reminder for each of the next `days` mornings on which cards are due, counting every card due
 * by then (cards stay due until reviewed). Cards already due today get a reminder only if the
 * morning hasn't passed yet; otherwise the next one comes when more cards fall due.
 */
export function planReminders(deck: Card[], now: number, hour = REMINDER_HOUR, days = REMINDER_DAYS): Reminder[] {
  const out: Reminder[] = [];
  for (let d = 0; d < days; d++) {
    const morning = new Date(dayAfter(now, d));
    morning.setHours(hour); // not midnight + 9 h, which is 10:00 on the day clocks go forward
    const at = morning.getTime();
    if (at <= now) continue;
    const endOfDay = dayAfter(now, d + 1);
    const count = deck.filter((c) => c.due < endOfDay).length;
    const fresh = deck.some((c) => c.due < endOfDay && c.due >= dayAfter(now, d));
    // Later mornings only when cards newly fall due that day, so an ignored deck doesn't nag daily.
    if (!count || (!fresh && d > 0)) continue;
    out.push({ at, count, ...reminderText(count) });
  }
  return out;
}

export function reminderText(count: number) {
  return {
    title: count === 1 ? "1 mistake to review" : `${count} mistakes to review`,
    body: "Replay the moments from your games that are due today. It takes a minute.",
  };
}

export function newGamesText(count: number) {
  return {
    title: count === 1 ? "1 new game ready" : `${count} new games ready`,
    body: count === 1 ? "Open Matewise to review it and replay the moments that mattered." : "Open Matewise to review them and replay the moments that mattered.",
  };
}

/** "Your December is ready", on the morning of the 1st: this month's report, if there will be anything in it. */
export function monthReminder(now: number, active: boolean, hour = REMINDER_HOUR) {
  if (!active) return undefined;
  const month = monthOf(now);
  const at = new Date(monthStart(addMonths(month, 1)));
  at.setHours(hour);
  return { month, at: at.getTime(), title: `Your ${monthName(month)} is ready`, body: "How your games went, what cost you most, and a plan for the week." };
}
