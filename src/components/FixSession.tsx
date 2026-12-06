"use client";
import { Chess } from "chess.js";
import { useState } from "react";
import { acceptsMove, CLASS_LABEL, describeUci } from "@/lib/analysis";
import type { FixResult, MoveReview, Review, Side, StoredGame } from "@/lib/types";
import { ARROW, Board, uciArrow } from "./Board";

const MAX_TARGETS = 6;

/** The user's worst moves in this game, in game order. Falls back to inaccuracies if there are no mistakes. */
export function fixTargets(review: Review, userColor?: Side): MoveReview[] {
  if (!userColor) return [];
  const mine = review.moves.filter((m) => m.color === userColor);
  let picked = mine.filter((m) => m.cls === "mistake" || m.cls === "blunder");
  if (!picked.length) picked = mine.filter((m) => m.cls === "inaccuracy");
  return picked
    .sort((a, b) => b.loss - a.loss)
    .slice(0, MAX_TARGETS)
    .sort((a, b) => a.ply - b.ply);
}

type Status = "trying" | "solved" | "revealed";

export function FixSession({
  game,
  review,
  targets,
  onExit,
}: {
  game: StoredGame;
  review: Review;
  targets: MoveReview[];
  onExit: (fixes?: FixResult[]) => void;
}) {
  const [i, setI] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [status, setStatus] = useState<Status>("trying");
  const [message, setMessage] = useState<string | null>(null);
  const [shownFen, setShownFen] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [results, setResults] = useState<FixResult[]>([]);

  const done = i >= targets.length;
  const t = targets[Math.min(i, targets.length - 1)];
  const before = review.evals[t.ply - 1];
  const orientation = game.userColor === "b" ? "black" : "white";

  function finish(outcome: FixResult["outcome"]) {
    setResults((r) => [...r, { ply: t.ply, outcome, at: Date.now() }]);
  }

  function tryMove(from: string, to: string): boolean {
    if (status !== "trying") return false;
    const c = new Chess(before.fen);
    let m;
    try {
      m = c.move({ from, to, promotion: "q" });
    } catch {
      return false;
    }
    setSelected(null);
    if (acceptsMove(before, m.lan)) {
      setStatus("solved");
      setShownFen(m.after);
      setMessage(attempts === 0 ? "Found it first time." : "That's it.");
      finish(attempts === 0 ? "first-try" : "solved");
      return true;
    }
    const n = attempts + 1;
    setAttempts(n);
    setMessage(
      m.lan === t.uci
        ? `${m.san} is the move you played in the game. Look for something better.`
        : `${m.san} isn't it. ${n >= 2 ? "Hint: the piece to move is highlighted." : "Try again."}`,
    );
    return false;
  }

  function reveal() {
    setStatus("revealed");
    const c = new Chess(before.fen);
    try {
      const m = c.move({ from: before.best!.slice(0, 2), to: before.best!.slice(2, 4), promotion: before.best![4] });
      setShownFen(m.after);
    } catch {
      setShownFen(null);
    }
    setMessage(null);
    finish("revealed");
  }

  function next() {
    setI(i + 1);
    setAttempts(0);
    setStatus("trying");
    setMessage(null);
    setShownFen(null);
    setSelected(null);
  }

  function onSquare(sq: string) {
    if (status !== "trying") return;
    const c = new Chess(before.fen);
    const piece = c.get(sq as Parameters<typeof c.get>[0]);
    if (selected && selected !== sq && !(piece && piece.color === c.turn())) {
      tryMove(selected, sq);
      return;
    }
    setSelected(piece && piece.color === c.turn() ? sq : null);
  }

  if (done) {
    const found = results.filter((r) => r.outcome !== "revealed").length;
    return (
      <div className="mx-auto max-w-[720px] px-4 py-12 text-center">
        <h1 className="text-[clamp(28px,4vw,40px)] font-bold">
          You found {found} of {targets.length}
        </h1>
        <p className="mt-3 text-soft">
          {found === targets.length
            ? "Every one. These patterns are saved to your progress so we can see if they come back."
            : "The ones you missed are saved to your progress. When the trainers arrive, they'll come back as drills."}
        </p>
        <ul className="mx-auto mt-6 max-w-[420px] divide-y divide-line rounded-2xl border border-line bg-card text-left">
          {targets.map((m, k) => (
            <li key={m.ply} className="flex items-center justify-between gap-3 px-4 py-3">
              <span>
                Move {Math.ceil(m.ply / 2)}: you played <b>{m.san}</b>, best was <b>{m.bestSan}</b>
              </span>
              <span className={`tag ${results[k]?.outcome === "revealed" ? "t-blunder" : "t-best"}`}>
                {results[k]?.outcome === "first-try" ? "First try" : results[k]?.outcome === "solved" ? "Found" : "Shown"}
              </span>
            </li>
          ))}
        </ul>
        <button className="btn btn-pri mt-6" onClick={() => onExit(results)}>
          Back to the review
        </button>
      </div>
    );
  }

  const hintSquare = attempts >= 2 && status === "trying" && before.best ? before.best.slice(0, 2) : null;
  const squareStyles: Record<string, React.CSSProperties> = {};
  if (hintSquare) squareStyles[hintSquare] = { boxShadow: "inset 0 0 0 4px var(--leaf)" };
  if (selected) squareStyles[selected] = { backgroundColor: "rgba(111,143,214,0.6)" };

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-6 sm:px-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[clamp(24px,3.4vw,34px)] font-bold">Fix it now</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-soft">
            Position {i + 1} of {targets.length}
          </span>
          <button className="btn" onClick={() => onExit(results.length ? results : undefined)}>
            Stop
          </button>
        </div>
      </div>
      <div className="mb-4 flex gap-1.5" aria-hidden>
        {targets.map((m, k) => (
          <span
            key={m.ply}
            className={`h-2 flex-1 rounded-full ${k < i ? (results[k]?.outcome === "revealed" ? "bg-coral" : "bg-leaf") : k === i ? "bg-deep" : "bg-panel"}`}
          />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        <Board
          id="fix-board"
          fen={shownFen ?? before.fen}
          orientation={orientation}
          draggable={status === "trying"}
          onMove={tryMove}
          onSquareClick={onSquare}
          squareStyles={squareStyles}
          arrows={status === "revealed" ? uciArrow(before.best, ARROW.best) : []}
        />
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl border border-line bg-card p-5">
            <p className="text-sm font-semibold text-soft">
              Move {Math.ceil(t.ply / 2)}, {t.color === "w" ? "White" : "Black"} to play
            </p>
            <h2 className="mt-1 text-2xl font-bold">
              {status === "trying" ? "Find a better move than the one you played" : status === "solved" ? "Yes!" : `The move was ${t.bestSan}`}
            </h2>
            <p className="mt-2 text-[15px]">
              In the game you played <b>{t.san}</b> <span className={`tag t-${t.cls}`}>{CLASS_LABEL[t.cls]}</span>
            </p>
            {message && (
              <p className={`mt-3 font-medium ${status === "solved" ? "text-leaf" : "text-coral"}`} role="status">
                {message}
              </p>
            )}
            {status !== "trying" && (
              <div className="mt-3 space-y-2 text-[15px] leading-relaxed">
                <p>{describeUci(before.fen, before.best)}</p>
                {t.explanation && <p className="text-soft">Why {t.san} was a problem: {t.explanation.replace(/ \S+ was better: .*$/, "")}</p>}
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {status === "trying" ? (
                <button className="btn" onClick={reveal}>
                  Show me
                </button>
              ) : (
                <button className="btn btn-pri" onClick={next}>
                  {i + 1 < targets.length ? "Next position" : "See how you did"}
                </button>
              )}
            </div>
          </div>
          <p className="text-sm text-soft">Drag a piece, or click it and then click where it should go.</p>
        </div>
      </div>
    </div>
  );
}
