"use client";
import { Chess } from "chess.js";
import { ChevronRight, Eye } from "@untitledui/icons";
import { useState } from "react";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { cx } from "@/utils/cx";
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
      // No promotion picker yet: if the engine's move promotes on these squares, use its piece.
      const promo = before.best?.startsWith(from + to) && before.best.length === 5 ? before.best[4] : "q";
      m = c.move({ from, to, promotion: promo });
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
      <div className="mx-auto max-w-xl px-4 py-12 md:py-16">
        <div className="text-center">
          <h1 className="text-display-xs font-semibold text-primary md:text-display-sm">
            You found {found} of {targets.length}
          </h1>
          <p className="mt-2 text-md text-tertiary">
            {found === targets.length
              ? "Every one. These patterns are saved to your progress so we can see whether they come back."
              : "The ones you missed are saved to your progress, so we can bring them back later."}
          </p>
        </div>
        <ul className="mt-8 divide-y divide-secondary overflow-hidden rounded-xl bg-primary shadow-xs ring-1 ring-secondary ring-inset">
          {targets.map((m, k) => {
            const o = results[k]?.outcome;
            return (
              <li key={m.ply} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm">
                <span className="text-secondary">
                  Move {Math.ceil(m.ply / 2)}: you played <b className="font-semibold text-primary">{m.san}</b>, best was{" "}
                  <b className="font-semibold text-primary">{m.bestSan}</b>
                </span>
                <Badge type="pill-color" size="sm" color={o === "revealed" ? "error" : o ? "success" : "gray"}>
                  {o === "first-try" ? "First try" : o === "solved" ? "Found" : o === "revealed" ? "Shown" : "Skipped"}
                </Badge>
              </li>
            );
          })}
        </ul>
        <div className="mt-8 flex justify-center">
          <Button size="lg" onClick={() => onExit(results)}>
            Back to the review
          </Button>
        </div>
      </div>
    );
  }

  const hintSquare = attempts >= 2 && status === "trying" && before.best ? before.best.slice(0, 2) : null;
  const squareStyles: Record<string, React.CSSProperties> = {};
  if (hintSquare) squareStyles[hintSquare] = { boxShadow: "inset 0 0 0 4px #17b26a" };
  if (selected) squareStyles[selected] = { backgroundColor: "rgba(46, 144, 250, 0.45)" };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <div className="flex flex-col gap-4 border-b border-secondary pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-display-xs font-semibold text-primary">Fix it now</h1>
          <p className="mt-1 text-md text-tertiary">
            Position {i + 1} of {targets.length} · {game.white} vs {game.black}
          </p>
        </div>
        <Button color="secondary" onClick={() => onExit(results.length ? results : undefined)}>
          Stop and go back
        </Button>
      </div>
      <div className="mt-5 flex gap-1.5" aria-hidden>
        {targets.map((m, k) => (
          <span
            key={m.ply}
            className={cx(
              "h-1.5 flex-1 rounded-full",
              k < i ? (results[k]?.outcome === "revealed" ? "bg-error-solid" : "bg-success-solid") : k === i ? "bg-brand-solid" : "bg-quaternary",
            )}
          />
        ))}
      </div>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-lg shadow-xs ring-1 ring-secondary">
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
        </div>
        <div className="flex flex-col gap-4">
          <section className="rounded-xl bg-primary shadow-xs ring-1 ring-secondary ring-inset">
            <div className="p-5">
              <p className="text-sm font-medium text-tertiary">
                Move {Math.ceil(t.ply / 2)} · {t.color === "w" ? "White" : "Black"} to play
              </p>
              <h2 className="mt-1 text-xl font-semibold text-primary">
                {status === "trying" ? "Find a better move than the one you played" : status === "solved" ? "That's the move" : `The move was ${t.bestSan}`}
              </h2>
              <p className="mt-3 flex flex-wrap items-center gap-2 text-md text-secondary">
                In the game you played <b className="font-semibold text-primary">{t.san}</b>
                <Badge type="pill-color" size="sm" color={t.cls === "blunder" ? "error" : t.cls === "mistake" ? "orange" : "warning"}>
                  {CLASS_LABEL[t.cls]}
                </Badge>
              </p>
              {message && (
                <p className={cx("mt-3 text-md font-medium", status === "solved" ? "text-success-primary" : "text-error-primary")} role="status">
                  {message}
                </p>
              )}
              {status !== "trying" && (
                <div className="mt-4 space-y-2 rounded-lg bg-secondary p-4 text-sm">
                  <p className="font-medium text-primary">{describeUci(before.fen, before.best)}</p>
                  {/* Reviews saved before notes had a separate problem part: cut the better move off the whole note. */}
                  {(t.problem ?? t.explanation) && (
                    <p className="text-tertiary">Why {t.san} was a problem: {t.problem ?? t.explanation!.replace(/ \S+ was better: .*$/, "")}</p>
                  )}
                </div>
              )}
            </div>
            <div className="flex justify-end gap-3 border-t border-secondary px-5 py-4">
              {status === "trying" ? (
                <Button color="secondary" iconLeading={Eye} onClick={reveal}>
                  Show me
                </Button>
              ) : (
                <Button iconTrailing={ChevronRight} onClick={next}>
                  {i + 1 < targets.length ? "Next position" : "See how you did"}
                </Button>
              )}
            </div>
          </section>
          <p className="text-sm text-tertiary">Drag a piece, or click it and then click where it should go.</p>
        </div>
      </div>
    </div>
  );
}
