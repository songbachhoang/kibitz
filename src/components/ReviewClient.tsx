"use client";
import { AlertTriangle, ChevronLeft, ChevronLeftDouble, ChevronRight, ChevronRightDouble, LinkExternal01, Target04 } from "@untitledui/icons";
import Link from "next/link";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CLASS_LABEL, formatEval, reviewGame, uciToSan } from "@/lib/analysis";
import { createWebEngine, type Engine } from "@/lib/engine";
import { parseGame } from "@/lib/pgn";
import { saveGame, useStoredGame } from "@/lib/storage";
import type { MoveReview, PositionEval, Review, Side, StoredGame } from "@/lib/types";
import { formatDate } from "@/lib/useGames";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { ProgressBar } from "@/components/base/progress-indicators/progress-indicators";
import { Toggle } from "@/components/base/toggle/toggle";
import { cx } from "@/utils/cx";
import { ARROW, Board, lastMoveStyles, uciArrow } from "./Board";
import { EvalBar, EvalGraph } from "./EvalViews";
import { FixSession, fixTargets } from "./FixSession";

const DEPTH = 14;
const FLAGGED = new Set(["inaccuracy", "mistake", "blunder"]);
const SYMBOL: Partial<Record<MoveReview["cls"], string>> = { inaccuracy: "?!", mistake: "?", blunder: "??", best: "★", great: "!", brilliant: "!!" };

function praise(m: MoveReview) {
  if (m.explanation) return m.explanation; // great and brilliant moves carry their own note
  if (m.cls === "book") return "Opening theory: a well-known move in this position.";
  if (m.cls === "best") return "The engine's top choice.";
  if (m.cls === "excellent") return "Excellent: practically as strong as the engine's choice.";
  return m.bestSan && m.bestSan !== m.san ? `A good move. ${m.bestSan} was slightly more precise.` : "A good move.";
}

/** Lines are only needed while writing the explanations, so the saved copy drops them to save space. */
function trimForStorage(r: Review): Review {
  const threats = r.threats && Object.fromEntries(Object.entries(r.threats).map(([ply, e]) => [ply, { ...e, pv: [] }]));
  return { ...r, evals: r.evals.map((e) => ({ ...e, pv: [] })), threats };
}

const STORAGE_FULL = "This browser's storage for Matewise is full, so this review won't be kept after you leave. Older reviews take the most space.";

export function ReviewClient({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const game = useStoredGame(decodeURIComponent(id));
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [unsaved, setUnsaved] = useState<Review | null>(null);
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
  const needsReview = !!game && !!parsed && !game.review && !unsaved;
  useEffect(() => {
    if (!needsReview || !game) return;
    let cancelled = false;
    let engine: Engine | null = null;
    Promise.resolve()
      .then(() => {
        try {
          engine = createWebEngine(2);
        } catch {
          throw new Error("Your browser couldn't start the chess engine. Try a recent Chrome, Safari or Firefox.");
        }
        return reviewGame(game.pgn, engine, DEPTH, (done, total) => {
          if (!cancelled) setProgress({ done, total });
        });
      })
      .then((review) => {
        if (cancelled) return;
        const trimmed = trimForStorage(review);
        if (!saveGame({ ...game, review: trimmed })) {
          setUnsaved(trimmed);
          setSaveError(STORAGE_FULL);
        }
        setProgress(null);
        const firstBad = review.moves.find((m) => (!game.userColor || m.color === game.userColor) && (m.cls === "mistake" || m.cls === "blunder"));
        setPly(firstBad?.ply ?? 0);
      })
      .catch((e: Error) => {
        if (cancelled) return;
        setProgress(null);
        setEngineError(
          e.message.startsWith("Your browser")
            ? e.message
            : e.message === "engine-timeout"
              ? "The chess engine took too long to start. Reload the page to try again."
              : "The engine stopped unexpectedly. Reload the page to try again.",
        );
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

  if (game === undefined) return <div className="mx-auto max-w-7xl px-4 py-10 text-md text-tertiary md:px-8">Loading game…</div>;
  if (game === null || !parsed)
    return (
      <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center">
        <h1 className="text-display-xs font-semibold text-primary">{game === null ? "Game not found" : "This game couldn't be read"}</h1>
        <p className="mt-2 text-md text-tertiary">
          {game === null
            ? "Games are saved in the browser you imported them in. Import it again here to review it."
            : "The PGN looks damaged. Try importing it again."}
        </p>
        <Button href="/" size="lg" className="mt-8">
          Back to your games
        </Button>
      </div>
    );

  const review = game.review ?? unsaved ?? undefined;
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

  const save = (patch: Partial<StoredGame>) => setSaveError(saveGame({ ...game, review, ...patch }) ? null : STORAGE_FULL);
  const setColor = (c: Side) => save({ userColor: c });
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
          if (fixes) save({ fixes: [...(game.fixes ?? []).filter((f) => !fixes.some((x) => x.ply === f.ply)), ...fixes] });
          setMode("review");
        }}
      />
    );

  const player = (side: Side) => {
    const name = side === "w" ? game.white : game.black;
    const elo = side === "w" ? game.whiteElo : game.blackElo;
    return (
      <div className="flex items-center justify-between gap-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cx(
              "flex size-8 flex-none items-center justify-center rounded-full text-xs font-semibold ring-1 ring-secondary ring-inset",
              side === "w" ? "bg-primary text-secondary" : "bg-primary-solid text-white",
            )}
            aria-hidden
          >
            {name.slice(0, 2).toUpperCase()}
          </span>
          <span className="truncate text-sm font-semibold text-primary">{name}</span>
          {elo && <span className="text-sm text-tertiary tabular-nums">{elo}</span>}
          {userColor === side && (
            <Badge type="pill-color" color="brand" size="sm">
              You
            </Badge>
          )}
        </div>
        {review && review.accuracy[side] !== null && <span className="text-sm text-tertiary tabular-nums">{review.accuracy[side]}% accuracy</span>}
      </div>
    );
  };

  const meta = [formatDate(game.endTime), game.timeClass && game.timeClass[0].toUpperCase() + game.timeClass.slice(1), game.opening, game.result.replace("1/2-1/2", "½–½")].filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">
      <nav className="flex items-center gap-1.5 text-sm font-semibold" aria-label="Breadcrumb">
        <Link href="/" className="rounded-sm text-tertiary hover:text-tertiary_hover">
          Games
        </Link>
        <ChevronRight className="size-4 text-fg-quaternary" aria-hidden />
        <span className="text-brand-secondary">Review</span>
      </nav>

      <div className="mt-4 flex flex-col gap-4 border-b border-secondary pb-5 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <h1 className="truncate text-display-xs font-semibold text-primary">
            {game.white} vs {game.black}
          </h1>
          <p className="mt-1 text-md text-tertiary">{meta.join(" · ")}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {game.url && (
            <Button href={game.url} target="_blank" rel="noreferrer" color="secondary" iconTrailing={LinkExternal01}>
              Original game
            </Button>
          )}
          {review && userColor && targets.length > 0 && (
            <Button iconLeading={Target04} onClick={() => setMode("fix")}>
              Fix it now · {targets.length} {targets.length === 1 ? "position" : "positions"}
            </Button>
          )}
        </div>
      </div>

      {saveError && (
        <div className="mt-6 flex items-start gap-3 rounded-xl bg-warning-primary p-4 ring-1 ring-utility-yellow-200 ring-inset" role="alert">
          <AlertTriangle className="mt-0.5 size-5 flex-none text-fg-warning-primary" aria-hidden />
          <p className="text-sm text-warning-primary">{saveError}</p>
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,560px)_minmax(0,1fr)]">
        <div>
          {player(orientation === "white" ? "b" : "w")}
          <div className="flex gap-2">
            <EvalBar e={evalHere} flipped={orientation === "black"} />
            <div className="flex-1 overflow-hidden rounded-lg shadow-xs ring-1 ring-secondary">
              <Board
                fen={fen}
                orientation={orientation}
                arrows={arrows}
                squareStyles={{
                  ...lastMoveStyles(move?.lan),
                  ...(flagged && move ? { [move.to]: { boxShadow: "inset 0 0 0 4px #f04438" } } : {}),
                }}
              />
            </div>
          </div>
          {player(orientation === "white" ? "w" : "b")}
          <div className="mt-2 flex items-center gap-2">
            <Button color="secondary" iconLeading={ChevronLeftDouble} onClick={() => go(0)} aria-label="First move" />
            <Button color="secondary" iconLeading={ChevronLeft} onClick={() => go(ply - 1)} aria-label="Previous move" />
            <span className="flex-1 text-center text-sm text-tertiary tabular-nums">
              {ply === 0 ? "Start" : `Move ${Math.ceil(ply / 2)}${ply % 2 ? "" : "…"}`} · {ply}/{total}
            </span>
            <Button color="secondary" iconLeading={ChevronRight} onClick={() => go(ply + 1)} aria-label="Next move" />
            <Button color="secondary" iconLeading={ChevronRightDouble} onClick={() => go(total)} aria-label="Last move" />
          </div>
        </div>

        <div className="flex flex-col gap-5">
          {!review ? (
            <section className="rounded-xl bg-primary p-5 shadow-xs ring-1 ring-secondary ring-inset" role="status">
              {engineError ? (
                <p className="text-md font-medium text-error-primary">{engineError}</p>
              ) : (
                <>
                  <h2 className="text-lg font-semibold text-primary">Reviewing on your device</h2>
                  <p className="mt-1 text-sm text-tertiary">
                    Stockfish is checking every position. {progress ? `${progress.done} of ${progress.total} done.` : "Starting the engine…"}
                  </p>
                  <ProgressBar className="mt-4" labelPosition="right" value={progress ? (progress.done / progress.total) * 100 : 0} />
                </>
              )}
            </section>
          ) : (
            <>
              <section className="overflow-hidden rounded-xl bg-primary shadow-xs ring-1 ring-secondary ring-inset">
                {!userColor ? (
                  <div className="flex flex-wrap items-center gap-3 p-5">
                    <span className="mr-1 text-md font-semibold text-primary">Which side were you?</span>
                    <Button color="secondary" size="sm" onClick={() => setColor("w")}>
                      White · {game.white}
                    </Button>
                    <Button color="secondary" size="sm" onClick={() => setColor("b")}>
                      Black · {game.black}
                    </Button>
                  </div>
                ) : (
                  <dl className="grid grid-cols-2 divide-secondary xl:grid-cols-4 xl:divide-x">
                    <Metric label="Accuracy" value={review.accuracy[userColor] === null ? "–" : `${review.accuracy[userColor]}%`} />
                    <Metric label="Blunders" value={count("blunder")} tone={count("blunder") ? "text-error-primary" : undefined} />
                    <Metric label="Mistakes" value={count("mistake")} tone={count("mistake") ? "text-warning-primary" : undefined} />
                    <Metric label={missedWins ? "Missed wins" : "Inaccuracies"} value={missedWins || count("inaccuracy")} />
                  </dl>
                )}
              </section>

              <section className="rounded-xl bg-primary shadow-xs ring-1 ring-secondary ring-inset" aria-live="polite">
                <div className="px-5 pt-4 pb-4">
                  {mr && move ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-lg font-semibold text-primary tabular-nums">
                          {Math.ceil(mr.ply / 2)}
                          {mr.color === "w" ? "." : "…"} {mr.san}
                        </span>
                        <Badge type="pill-color" color={BADGE[mr.cls]} size="sm">
                          {CLASS_LABEL[mr.cls]}
                        </Badge>
                        <span className="ml-auto text-sm font-medium text-tertiary tabular-nums">{formatEval(evalHere)}</span>
                      </div>
                      {flagged && mr.bestSan && (
                        <p className="mt-1 text-sm font-medium text-success-primary">Best was {mr.bestSan}</p>
                      )}
                      <p className="mt-2 text-md text-secondary">{flagged ? mr.explanation : praise(mr)}</p>
                    </>
                  ) : (
                    <p className="text-md text-tertiary">Start of the game. Use the arrow keys, pick a move, or click the graph.</p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-secondary px-5 py-3">
                  <Toggle size="sm" label="Show the engine's next move" isSelected={showEngine} onChange={setShowEngine} />
                  {showEngine && evalHere?.best && !flagged && <span className="text-sm font-semibold text-primary">{uciToSan(fen, evalHere.best)}</span>}
                </div>
              </section>

              <EvalGraph evals={review.evals} moves={review.moves} ply={ply} onPick={go} />

              <section className="rounded-xl bg-primary shadow-xs ring-1 ring-secondary ring-inset">
                <div className="flex items-center justify-between border-b border-secondary px-5 py-3">
                  <h2 className="text-sm font-semibold text-primary">Moves</h2>
                  <span className="text-sm text-tertiary">{total} plies</span>
                </div>
                <div ref={moveListRef} className="max-h-80 overflow-y-auto p-2">
                  <div className="grid grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-y-0.5 text-sm tabular-nums">
                    {Array.from({ length: Math.ceil(total / 2) }, (_, i) => (
                      <MoveRow key={i} n={i + 1} moves={review.moves} ply={ply} onPick={go} />
                    ))}
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const BADGE = {
  book: "gray",
  brilliant: "sky",
  great: "blue",
  best: "success",
  excellent: "success",
  good: "gray",
  inaccuracy: "warning",
  mistake: "orange",
  blunder: "error",
} as const;

function Metric({ label, value, tone }: { label: string; value: number | string; tone?: string }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-sm font-medium text-tertiary">{label}</dt>
      <dd className={cx("mt-1 text-display-xs font-semibold text-primary tabular-nums", tone)}>{value}</dd>
    </div>
  );
}

function MoveRow({ n, moves, ply, onPick }: { n: number; moves: MoveReview[]; ply: number; onPick: (p: number) => void }) {
  const cell = (m?: MoveReview) =>
    m ? (
      <button
        data-ply={m.ply}
        onClick={() => onPick(m.ply)}
        className={cx(
          "flex items-center gap-1.5 rounded-md px-2 py-1.5 text-left font-medium text-secondary outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover focus-visible:outline-2",
          ply === m.ply && "bg-secondary text-primary",
        )}
      >
        {m.san}
        {SYMBOL[m.cls] && (
          <Badge type="color" color={BADGE[m.cls]} size="sm" className="px-1.5">
            {SYMBOL[m.cls]}
          </Badge>
        )}
      </button>
    ) : (
      <span />
    );
  return (
    <>
      <span className="px-2 py-1.5 text-quaternary">{n}</span>
      {cell(moves[(n - 1) * 2])}
      {cell(moves[(n - 1) * 2 + 1])}
    </>
  );
}
