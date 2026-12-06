"use client";
import Link from "next/link";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CLASS_LABEL, formatEval, reviewGame, uciToSan } from "@/lib/analysis";
import { Engine } from "@/lib/engine";
import { parseGame } from "@/lib/pgn";
import { saveGame, useStoredGame } from "@/lib/storage";
import type { MoveReview, PositionEval, Review, Side } from "@/lib/types";
import { formatDate } from "@/lib/useGames";
import { ARROW, Board, lastMoveStyles, uciArrow } from "./Board";
import { EvalBar, EvalGraph } from "./EvalViews";
import { FixSession, fixTargets } from "./FixSession";

const DEPTH = 14;
const FLAGGED = new Set(["inaccuracy", "mistake", "blunder"]);
const SYMBOL: Partial<Record<MoveReview["cls"], string>> = { inaccuracy: "?!", mistake: "?", blunder: "??", best: "★" };

function praise(m: MoveReview) {
  if (m.cls === "best") return "The engine's top choice.";
  if (m.cls === "excellent") return "Excellent: practically as strong as the engine's choice.";
  return m.bestSan && m.bestSan !== m.san ? `A good move. ${m.bestSan} was slightly more precise.` : "A good move.";
}

function trimForStorage(r: Review): Review {
  return { ...r, evals: r.evals.map((e) => ({ ...e, pv: e.pv.slice(0, 10) })) };
}

export function ReviewClient({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const game = useStoredGame(decodeURIComponent(id));
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [ply, setPly] = useState(0);
  const [showEngine, setShowEngine] = useState(false);
  const [mode, setMode] = useState<"review" | "fix">("review");
  const moveListRef = useRef<HTMLDivElement>(null);

  const parsed = useMemo(() => {
    if (!game) return null;
    try {
      return parseGame(game.pgn);
    } catch {
      return null;
    }
  }, [game]);

  // Run the review on this device the first time a game is opened.
  const needsReview = !!game && !!parsed && !game.review;
  useEffect(() => {
    if (!needsReview || !game) return;
    let cancelled = false;
    let engine: Engine | null = null;
    Promise.resolve()
      .then(() => {
        try {
          engine = new Engine(2);
        } catch {
          throw new Error("Your browser couldn't start the chess engine. Try a recent Chrome, Safari or Firefox.");
        }
        return reviewGame(game.pgn, engine, DEPTH, (done, total) => {
          if (!cancelled) setProgress({ done, total });
        });
      })
      .then((review) => {
        if (cancelled) return;
        saveGame({ ...game, review: trimForStorage(review) });
        setProgress(null);
        const firstBad = review.moves.find((m) => (!game.userColor || m.color === game.userColor) && (m.cls === "mistake" || m.cls === "blunder"));
        setPly(firstBad?.ply ?? 0);
      })
      .catch((e: Error) => {
        if (!cancelled) setEngineError(e.message.startsWith("Your browser") ? e.message : "The engine stopped unexpectedly. Reload the page to try again.");
      });
    return () => {
      cancelled = true;
      engine?.terminate();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needsReview]);

  const total = parsed ? parsed.moves.length : 0;
  const go = useCallback((p: number) => setPly(Math.max(0, Math.min(total, p))), [total]);

  useEffect(() => {
    if (mode !== "review") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input, textarea")) return;
      if (e.key === "ArrowLeft") go(ply - 1);
      else if (e.key === "ArrowRight") go(ply + 1);
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(total);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, ply, total, mode]);

  useEffect(() => {
    moveListRef.current?.querySelector<HTMLElement>(`[data-ply="${ply}"]`)?.scrollIntoView({ block: "nearest" });
  }, [ply]);

  if (game === undefined) return <div className="mx-auto max-w-[1240px] px-4 py-10 text-soft">Loading game…</div>;
  if (game === null || !parsed)
    return (
      <div className="mx-auto max-w-[640px] px-4 py-16 text-center">
        <h1 className="text-3xl font-bold">{game === null ? "Game not found" : "This game couldn't be read"}</h1>
        <p className="mt-3 text-soft">
          {game === null
            ? "Games are saved in the browser you imported them in. Import it again here to review it."
            : "The PGN looks damaged. Try importing it again."}
        </p>
        <Link href="/" className="btn btn-pri mt-6">
          Back to your games
        </Link>
      </div>
    );

  const review = game.review;
  const userColor = game.userColor;
  const orientation = userColor === "b" ? "black" : "white";
  const fen = parsed.fens[ply];
  const move = ply > 0 ? parsed.moves[ply - 1] : undefined;
  const mr = review?.moves[ply - 1];
  const evalHere: PositionEval | undefined = review?.evals[ply];
  const flagged = mr && FLAGGED.has(mr.cls);

  const arrows = [
    ...(flagged ? uciArrow(review?.evals[ply - 1]?.best, ARROW.best) : []),
    ...(showEngine && !flagged ? uciArrow(evalHere?.best, ARROW.best) : []),
  ];

  const setColor = (c: Side) => saveGame({ ...game, userColor: c });

  const players = (side: Side) => (
    <div className="flex items-center justify-between gap-2 py-2 text-[15px]">
      <span className="flex min-w-0 items-center gap-2">
        <span className={`h-3.5 w-3.5 flex-none rounded-sm border border-line ${side === "w" ? "bg-white" : "bg-[#1d2333]"}`} />
        <span className="truncate font-semibold">{side === "w" ? game.white : game.black}</span>
        {(side === "w" ? game.whiteElo : game.blackElo) && <span className="text-soft">({side === "w" ? game.whiteElo : game.blackElo})</span>}
        {userColor === side && <span className="tag t-good">You</span>}
      </span>
      {review && <span className="tabular-nums text-soft">{review.accuracy[side]}% accuracy</span>}
    </div>
  );

  const targets = review ? fixTargets(review, userColor) : [];
  const userMoves = review?.moves.filter((m) => !userColor || m.color === userColor) ?? [];
  const count = (c: MoveReview["cls"]) => userMoves.filter((m) => m.cls === c).length;
  const missedWins = userMoves.filter((m) => m.winBefore >= 70 && m.winAfter <= 50).length;

  if (mode === "fix" && review)
    return (
      <FixSession
        game={game}
        review={review}
        targets={targets}
        onExit={(fixes) => {
          if (fixes) saveGame({ ...game, fixes: [...(game.fixes ?? []).filter((f) => !fixes.some((x) => x.ply === f.ply)), ...fixes] });
          setMode("review");
        }}
      />
    );

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-6 sm:px-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-[clamp(24px,3.4vw,34px)] font-bold">
          {game.white} vs {game.black}
        </h1>
        <p className="text-sm text-soft">
          {[formatDate(game.endTime), game.timeClass, game.opening, game.result.replace("1/2-1/2", "½–½")].filter(Boolean).join(" · ")}
          {game.url && (
            <>
              {" · "}
              <a href={game.url} target="_blank" rel="noreferrer" className="underline">
                Original game
              </a>
            </>
          )}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        <div>
          {players(orientation === "white" ? "b" : "w")}
          <div className="flex gap-2">
            <EvalBar e={evalHere} flipped={orientation === "black"} />
            <div className="flex-1">
              <Board
                fen={fen}
                orientation={orientation}
                arrows={arrows}
                squareStyles={{
                  ...lastMoveStyles(move?.lan),
                  ...(flagged && move ? { [move.to]: { boxShadow: "inset 0 0 0 4px var(--coral)" } } : {}),
                }}
              />
            </div>
          </div>
          {players(orientation === "white" ? "w" : "b")}
          <div className="mt-2 grid grid-cols-4 gap-2" aria-label="Move navigation">
            <button className="btn" onClick={() => go(0)} aria-label="First move">⏮</button>
            <button className="btn" onClick={() => go(ply - 1)} aria-label="Previous move">◀</button>
            <button className="btn" onClick={() => go(ply + 1)} aria-label="Next move">▶</button>
            <button className="btn" onClick={() => go(total)} aria-label="Last move">⏭</button>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {!review ? (
            <div className="rounded-2xl border border-line bg-card p-5" role="status">
              {engineError ? (
                <p className="font-medium text-coral">{engineError}</p>
              ) : (
                <>
                  <h2 className="text-xl font-bold">Reviewing on your device…</h2>
                  <p className="mt-1 text-soft">
                    Stockfish is checking every position. {progress ? `${progress.done} of ${progress.total} positions.` : "Starting the engine."}
                  </p>
                  <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-panel">
                    <div
                      className="h-full rounded-full bg-deep transition-[width]"
                      style={{ width: `${progress ? (progress.done / progress.total) * 100 : 2}%` }}
                    />
                  </div>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="rounded-2xl border border-line bg-card p-4 sm:p-5">
                {!userColor ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-2 font-semibold">Which side were you?</span>
                    <button className="btn" onClick={() => setColor("w")}>White ({game.white})</button>
                    <button className="btn" onClick={() => setColor("b")}>Black ({game.black})</button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-x-6 gap-y-3">
                    <Stat n={`${review.accuracy[userColor]}%`} l="Your accuracy" />
                    <Stat n={count("blunder")} l="Blunders" tone="text-coral" />
                    <Stat n={count("mistake")} l="Mistakes" tone="text-[#e07a1f]" />
                    <Stat n={count("inaccuracy")} l="Inaccuracies" />
                    {missedWins > 0 && <Stat n={missedWins} l={missedWins === 1 ? "Missed win" : "Missed wins"} />}
                  </div>
                )}
                {targets.length > 0 && userColor && (
                  <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
                    <button className="btn btn-pri" onClick={() => setMode("fix")}>
                      Fix it now · {targets.length} {targets.length === 1 ? "position" : "positions"}
                    </button>
                    <span className="text-sm text-soft">
                      {game.fixes?.length
                        ? `Last time you found ${game.fixes.filter((f) => f.outcome !== "revealed").length} of ${game.fixes.length}.`
                        : "Find the better move yourself. About 3 minutes."}
                    </span>
                  </div>
                )}
                {targets.length === 0 && userColor && <p className="mt-3 text-sm text-leaf">No mistakes to fix in this game. Nicely played.</p>}
              </div>

              <div className="rounded-2xl border border-line bg-card p-4 sm:p-5" aria-live="polite">
                {mr && move ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-xl font-bold">
                        {Math.ceil(mr.ply / 2)}
                        {mr.color === "w" ? "." : "…"} {mr.san}
                      </span>
                      <span className={`tag t-${mr.cls}`}>{CLASS_LABEL[mr.cls]}</span>
                      {flagged && mr.bestSan && <span className="tag t-best">Best was {mr.bestSan}</span>}
                      <span className="ml-auto tabular-nums text-sm text-soft">{formatEval(evalHere)}</span>
                    </div>
                    <p className="mt-2 text-[15px] leading-relaxed">{flagged ? mr.explanation : praise(mr)}</p>
                  </>
                ) : (
                  <p className="text-[15px] text-soft">Start of the game. Use the arrow keys, click a move, or click the graph.</p>
                )}
                <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-soft">
                  <input type="checkbox" className="h-4 w-4" checked={showEngine} onChange={(e) => setShowEngine(e.target.checked)} />
                  Show the engine&apos;s next move
                  {showEngine && evalHere?.best && !flagged && <b className="text-ink">{uciToSan(fen, evalHere.best)}</b>}
                </label>
              </div>

              <EvalGraph evals={review.evals} moves={review.moves} ply={ply} onPick={go} />

              <div ref={moveListRef} className="max-h-[340px] overflow-y-auto rounded-2xl border border-line bg-card p-3">
                <div className="grid grid-cols-[2.4em_minmax(0,1fr)_minmax(0,1fr)] gap-y-0.5 text-[15px] tabular-nums">
                  {Array.from({ length: Math.ceil(total / 2) }, (_, i) => (
                    <MoveRow key={i} n={i + 1} moves={review.moves} ply={ply} onPick={go} />
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ n, l, tone = "" }: { n: number | string; l: string; tone?: string }) {
  return (
    <div>
      <div className={`font-display text-2xl font-bold tabular-nums ${tone}`}>{n}</div>
      <div className="text-sm text-soft">{l}</div>
    </div>
  );
}

function MoveRow({ n, moves, ply, onPick }: { n: number; moves: MoveReview[]; ply: number; onPick: (p: number) => void }) {
  const cell = (m?: MoveReview) =>
    m ? (
      <button
        data-ply={m.ply}
        onClick={() => onPick(m.ply)}
        className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-left hover:bg-panel ${ply === m.ply ? "bg-panel font-semibold ring-1 ring-line" : ""}`}
      >
        {m.san}
        {SYMBOL[m.cls] && <span className={`tag t-${m.cls} px-1.5! text-[12px]`}>{SYMBOL[m.cls]}</span>}
      </button>
    ) : (
      <span />
    );
  return (
    <>
      <span className="py-1 text-soft">{n}.</span>
      {cell(moves[(n - 1) * 2])}
      {cell(moves[(n - 1) * 2 + 1])}
    </>
  );
}
