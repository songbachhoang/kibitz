import { describe, expect, it } from "vitest";
import { cardAsk, newCard } from "./srs";

describe("cardAsk", () => {
  const puzzle = { id: "p", fen: "4k3/8/8/8/8/8/8/3QK3 w - - 0 1", line: ["d1d7"] };
  const card = (id: string, kind?: "opening") => newCard({ id, puzzle, label: "2…Nc6", game: "", kind }, "revealed", 0);
  it("never names the move of a card from your openings, which can be the answer", () => {
    const { title, task } = cardAsk(card("line:k:b8c6", "opening"));
    expect(title + task).not.toContain("Nc6");
  });
  it("names the move you played in a game", () => {
    expect(cardAsk(card("g1:12"))).toEqual({ title: "You played 2…Nc6 here", task: "Find the better move." });
    expect(cardAsk({ ...card("g1:12"), label: "2...Nc6?!" }, true).title).toBe("You played knight to c6 here");
    expect(cardAsk(card("g1:12"), true).title).toBe("You played knight to c6 here");
    expect(cardAsk(card("o:1", "opening")).task).toBe("Play the book move.");
  });
});
