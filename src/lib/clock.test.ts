import { describe, expect, it } from "vitest";
import { clockNote, clockOf, countPace, paceOf, paceStory, timeText, unusedStory } from "./clock";

const clk = (s: number) => `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}:${(s % 60).toFixed(1).padStart(4, "0")}`;
/** A PGN with these clocks; the moves themselves aren't read. */
const pgn = (left: number[], control = "180") => `[TimeControl "${control}"]\n\n${left.map((s, i) => `${i % 2 ? "" : `${i / 2 + 1}. `}a4 {[%clk ${clk(s)}]}`).join(" ")} 1-0`;
/** Ten opening plies at a second each, then what's given. */
const game = (rest: number[], control = "180") => {
  const start = [179, 179, 178, 178, 177, 177, 176, 176, 175, 175];
  return clockOf(pgn([...start, ...rest], control), 10 + rest.length)!;
};
/** White then takes six seconds a move for a while; the last one is at `last` seconds left. */
const steady = (last: number) => game([169, 174, 163, 173, 157, 172, 151, 171, last]);
const LAST = 18;

describe("clockOf", () => {
  it("reads what each move took", () => {
    const c = game([173, 125.5]);
    expect(c).toMatchObject({ base: 180, inc: 0 });
    expect(c.spent.slice(0, 2)).toEqual([1, 1]);
    expect(c.spent.slice(-2)).toEqual([2, 49.5]);
  });
  it("counts the seconds you get back", () => {
    const c = clockOf(pgn([181, 180, 178, 182], "180+2"), 4)!;
    expect(c.spent).toEqual([0, 0, 5, 0]);
  });
  it("needs a clock for every move, and a game of one sitting", () => {
    expect(clockOf(pgn([179, 179]), 3)).toBeUndefined();
    expect(clockOf(pgn([179, 179], "1/86400"), 2)).toBeUndefined();
    expect(clockOf("1. e4 e5 *", 2)).toBeUndefined();
  });
});

describe("pace", () => {
  it("tells a rushed move from one with no time left, and from a long think", () => {
    expect(paceOf(steady(149), LAST)).toBe("rushed");
    expect(paceOf(steady(147.5), LAST)).toBeUndefined(); // quick, but not for this player
    expect(paceOf(game([165]), 10)).toBeUndefined();
    expect(paceOf(game([125]), 10)).toBe("long");
    expect(paceOf(game([12, 175, 11]), 12)).toBe("short");
  });
  it("leaves the first moves alone", () => {
    expect(paceOf(game([173]), 4)).toBeUndefined();
  });
  it("says it in a sentence", () => {
    expect(clockNote(steady(149), LAST)).toBe("You played this in 2 seconds, with 2:31 on your clock.");
    expect(clockNote(game([12, 175, 11]), 12)).toBe("You had 12 seconds left here.");
    expect(clockNote(game([125]), 10)).toBe("You thought about this for 50 seconds.");
  });
  it("writes times", () => {
    expect([0.2, 1, 59, 60, 151, 3725].map(timeText)).toEqual(["less than a second", "1 second", "59 seconds", "1:00", "2:31", "1:02:05"]);
  });
});

describe("a game's mistakes", () => {
  it("counts how they were played", () => {
    expect(countPace(steady(149), [12, LAST])).toMatchObject({ mistakes: 2, rushed: 1, short: 0 });
    expect(countPace(steady(149), [LAST]).haste).toBeCloseTo(2 / 6); // the ninth ply took a second too
  });
  it("has nothing to say about haste in bullet", () => {
    const c = clockOf(pgn([59, 59, 58, 58, 57, 57, 56, 56, 50, 55, 44, 54, 43], "60"), 13)!;
    expect(paceOf(c, 12)).toBeUndefined();
  });
  it("speaks up only when most have one cause", () => {
    expect(paceStory({ mistakes: 4, rushed: 3, short: 0, haste: 0.2 })).toBe("3 of your 4 mistakes came within seconds, with plenty of time on your clock. Before you move, look at what their last move does.");
    expect(paceStory({ mistakes: 2, rushed: 2, short: 0, haste: 0.2 })).toMatch(/^Both of your mistakes came within seconds/);
    expect(paceStory({ mistakes: 3, rushed: 0, short: 3, haste: 0.2 })).toMatch(/^All 3 of your mistakes came when you were almost out of time\./);
    expect(paceStory({ mistakes: 5, rushed: 2, short: 1, haste: 0.2 })).toBeUndefined();
    expect(paceStory({ mistakes: 4, rushed: 3, short: 0, haste: 0.5 })).toBeUndefined(); // most of your moves were like that
    expect(paceStory({ mistakes: 1, rushed: 1, short: 0, haste: 0.2 })).toBeUndefined();
  });
});

describe("time never used", () => {
  it("says so when more than half was left and there were mistakes", () => {
    expect(unusedStory(steady(107), [12, LAST])).toBe("You lost with 1:47 of your 3:00 still on the clock. There was time to look twice at each big decision.");
  });
  it("reads the clock of the side that made them", () => {
    expect(unusedStory(steady(20), [13, 17])).toMatch(/^You lost with 2:51 of your 3:00/);
    expect(unusedStory(steady(20), [12, LAST])).toBeUndefined();
  });
  it("stays quiet after one mistake, and in bullet", () => {
    expect(unusedStory(steady(107), [LAST])).toBeUndefined();
    expect(unusedStory(game([50, 50, 49, 49], "60"), [10, 12])).toBeUndefined();
  });
});
