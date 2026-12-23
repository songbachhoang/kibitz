import { expect, it } from "vitest";
import { forWhite, lineText, scoreText } from "./live";

it("reads scores from White's side", () => {
  expect(scoreText(forWhite({ cp: 34 }, "w"))).toBe("+0.3");
  expect(scoreText(forWhite({ cp: 34 }, "b"))).toBe("−0.3");
  expect(scoreText(forWhite({ cp: -3 }, "b"))).toBe("0.0");
  expect(scoreText(forWhite({ mate: 5 }, "b"))).toBe("−M5");
  expect(scoreText(forWhite({ mate: 2 }, "w"))).toBe("M2");
});

it("writes a line with the game's move numbers", () => {
  expect(lineText("8/8/6p1/3k3p/P7/3K2PP/8/8 b - - 0 40", ["d5c5", "d3c3", "c5d5"])).toBe("40…Kc5 41.Kc3 Kd5");
});
