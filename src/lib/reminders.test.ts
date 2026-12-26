import { describe, expect, it } from "vitest";
import { monthReminder, newGamesText, planReminders } from "./reminders";
import { dayAfter, type Card } from "./srs";

// Times are local, like the deck's due dates.
const at = (y: number, m: number, d: number, h = 0) => new Date(y, m - 1, d, h).getTime();
const card = (id: string, due: number): Card =>
  ({ id, puzzle: {} as Card["puzzle"], label: id, game: "", box: 0, due, added: 0, reps: 1, lapses: 0 });

describe("planReminders", () => {
  it("reminds at 9:00 on each morning cards fall due, counting everything due by then", () => {
    const now = at(2026, 12, 8, 20); // Tuesday evening
    const deck = [card("a", dayAfter(now, 1)), card("b", dayAfter(now, 1)), card("c", dayAfter(now, 3))];
    const plan = planReminders(deck, now);
    expect(plan.map((r) => r.at)).toEqual([at(2026, 12, 9, 9), at(2026, 12, 11, 9)]);
    expect(plan.map((r) => r.count)).toEqual([2, 3]);
    expect(plan[0].title).toBe("2 mistakes to review");
  });

  it("reminds this morning about cards already due if 9:00 hasn't passed", () => {
    const now = at(2026, 12, 8, 7);
    const plan = planReminders([card("a", at(2026, 12, 6))], now);
    expect(plan).toHaveLength(1);
    expect(plan[0]).toMatchObject({ at: at(2026, 12, 8, 9), count: 1, title: "1 mistake to review" });
  });

  it("doesn't nag every day about cards left unreviewed", () => {
    const now = at(2026, 12, 8, 12); // past this morning's reminder
    expect(planReminders([card("a", at(2026, 12, 6))], now)).toEqual([]);
  });

  it("plans a week ahead at most, and nothing for an empty deck", () => {
    const now = at(2026, 12, 8, 20);
    expect(planReminders([], now)).toEqual([]);
    expect(planReminders([card("far", dayAfter(now, 16))], now)).toEqual([]);
  });

  it("keeps local mornings across a daylight-saving change", () => {
    const now = at(2027, 3, 13, 20); // the night before clocks go forward in North America
    const plan = planReminders([card("a", dayAfter(now, 1))], now);
    expect(new Date(plan[0].at).getHours()).toBe(9);
  });
});

describe("newGamesText", () => {
  it("counts the new games", () => {
    expect(newGamesText(1).title).toBe("1 new game ready");
    expect(newGamesText(4).title).toBe("4 new games ready");
  });
});

describe("the month's report", () => {
  it("is announced at 9:00 on the 1st, when there's something in it", () => {
    const r = monthReminder(new Date(2026, 11, 26, 18).getTime(), true)!;
    expect([r.month, r.title, r.at]).toEqual(["2026-12", "Your December is ready", new Date(2027, 0, 1, 9).getTime()]);
    expect(monthReminder(Date.now(), false)).toBeUndefined();
  });
});
