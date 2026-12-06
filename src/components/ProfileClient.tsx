"use client";

import { BarChartSquare02 } from "@untitledui/icons";
import { Badge } from "@/components/base/badges/badges";
import { Button } from "@/components/base/buttons/button";
import { winPct } from "@/lib/analysis";
import type { MoveReview, StoredGame } from "@/lib/types";
import { formatDate, useGames, userResult } from "@/lib/useGames";
import { cx } from "@/utils/cx";

type Reviewed = StoredGame & Required<Pick<StoredGame, "review" | "userColor">>;
const PHASES: MoveReview["phase"][] = ["opening", "middlegame", "endgame"];
const PHASE_LABEL = { opening: "Opening", middlegame: "Middlegame", endgame: "Endgame" };
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const CARD = "rounded-xl bg-primary shadow-xs ring-1 ring-secondary ring-inset";

function monthKey(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string) {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "short", year: "numeric" });
}

export function ProfileClient() {
  const games = useGames();
  if (games === null)
    return (
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-10" aria-busy>
        <div className="h-8 w-80 max-w-full animate-pulse rounded bg-secondary" />
        <div className="mt-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-secondary" />
          ))}
        </div>
      </div>
    );

  const reviewed = games.filter((g): g is Reviewed => !!g.review && !!g.userColor).sort((a, b) => a.endTime - b.endTime);
  if (reviewed.length === 0)
    return (
      <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-20 text-center">
        <span className="flex size-12 items-center justify-center rounded-lg bg-primary text-fg-secondary shadow-xs ring-1 ring-secondary ring-inset">
          <BarChartSquare02 className="size-6" aria-hidden />
        </span>
        <h1 className="mt-4 text-display-xs font-semibold text-primary">Your progress starts with one review</h1>
        <p className="mt-2 text-md text-tertiary">
          Every game you review adds to this page: accuracy month by month, where in the game you lose points, which openings work for
          you, and how many of your mistakes you can fix yourself.
        </p>
        <Button href="/" className="mt-6">
          Review a game
        </Button>
      </div>
    );

  const accOf = (g: Reviewed) => g.review.accuracy[g.userColor];
  const accs = (gs: Reviewed[]) => gs.map(accOf).filter((a): a is number => a !== null);
  const mine = (g: Reviewed) => g.review.moves.filter((m) => m.color === g.userColor);

  // Accuracy by month
  const months = new Map<string, Reviewed[]>();
  reviewed.forEach((g) => months.set(monthKey(g.endTime), [...(months.get(monthKey(g.endTime)) ?? []), g]));
  const monthRows = [...months.entries()]
    .map(([k, gs]) => ({ k, xs: accs(gs) }))
    .filter((r) => r.xs.length)
    .map((r) => ({ k: r.k, acc: Math.round(avg(r.xs)), n: r.xs.length }));

  // Recent vs earlier
  const recent = reviewed.slice(-10);
  const earlier = reviewed.slice(0, -10);
  const recentAccs = accs(recent);
  const earlierAccs = accs(earlier);
  const recentAcc = recentAccs.length ? Math.round(avg(recentAccs)) : null;
  const earlierAcc = earlierAccs.length ? Math.round(avg(earlierAccs)) : null;

  // Accuracy and mistakes by phase of the game
  const byPhase = PHASES.map((p) => {
    const moves = reviewed.flatMap((g) => mine(g).filter((m) => m.phase === p));
    return {
      p,
      moves: moves.length,
      acc: Math.round(avg(moves.map((m) => m.accuracy))),
      errors: moves.filter((m) => m.cls === "mistake" || m.cls === "blunder").length / reviewed.length,
    };
  });
  const played = byPhase.filter((x) => x.moves >= 5);
  const sortedPhases = [...played].sort((a, b) => a.acc - b.acc);
  const best = sortedPhases.at(-1);
  const worst = best && sortedPhases.length >= 2 && best.acc - sortedPhases[0].acc >= 5 ? sortedPhases[0] : null;

  const blundersPerGame = avg(reviewed.map((g) => mine(g).filter((m) => m.cls === "blunder").length));

  // Won positions not converted
  const hadWin = reviewed.filter((g) =>
    g.review.evals.some((e) => {
      const w = winPct(e);
      return (g.userColor === "w" ? w : 100 - w) >= 85;
    }),
  );
  const slipped = hadWin.filter((g) => userResult(g) !== "win");

  // Openings
  const openings = new Map<string, Reviewed[]>();
  reviewed.forEach((g) => {
    const name = g.opening ?? "Unknown opening";
    openings.set(name, [...(openings.get(name) ?? []), g]);
  });
  const openingRows = [...openings.entries()]
    .map(([name, gs]) => {
      const score = gs.reduce((a, g) => a + (userResult(g) === "win" ? 1 : userResult(g) === "draw" ? 0.5 : 0), 0);
      const xs = accs(gs);
      return { name, n: gs.length, score: Math.round((score / gs.length) * 100), acc: xs.length ? Math.round(avg(xs)) : null };
    })
    .sort((a, b) => b.n - a.n)
    .slice(0, 8);

  // Fix-it record
  const fixes = reviewed.flatMap((g) => g.fixes ?? []);
  const found = fixes.filter((f) => f.outcome !== "revealed").length;
  const firstTry = fixes.filter((f) => f.outcome === "first-try").length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-10">
      <div className="border-b border-secondary pb-5">
        <h1 className="text-display-xs font-semibold text-primary md:text-display-sm">
          {worst ? `${PHASE_LABEL[worst.p]} is where your games slip away` : "No clear weak spot yet"}
        </h1>
        <p className="mt-1 max-w-3xl text-md text-tertiary">
          From {reviewed.length} reviewed {reviewed.length === 1 ? "game" : "games"} since {formatDate(reviewed[0].endTime)}.{" "}
          {worst && best
            ? `Your accuracy in the ${worst.p} is ${worst.acc}%, against ${best.acc}% in the ${best.p}.`
            : "Your accuracy is about even across the game so far. Review more games and a pattern will show."}
          {reviewed.length < 10 ? " Patterns get reliable after about 10 games." : ""}
        </p>
      </div>

      <dl className="mt-8 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Figure
          n={recentAcc === null ? "–" : `${recentAcc}%`}
          l={recent.length === 1 ? "Accuracy, your one game" : `Accuracy, last ${recent.length} games`}
          sub={earlierAcc !== null ? `${earlierAcc}% before that` : undefined}
        />
        <Figure n={blundersPerGame.toFixed(1)} l="Blunders per game" />
        <Figure n={hadWin.length ? `${slipped.length} of ${hadWin.length}` : "–"} l="Winning positions you didn't win" />
        <Figure
          n={fixes.length ? `${Math.round((found / fixes.length) * 100)}%` : "–"}
          l="Mistakes you fixed yourself"
          sub={fixes.length ? `${firstTry} first try, ${fixes.length} tried` : "Try Fix it now after a review"}
        />
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className={cx(CARD, "p-5")} aria-labelledby="month-h">
          <h2 id="month-h" className="text-lg font-semibold text-primary">
            Accuracy by month
          </h2>
          <p className="mt-0.5 text-sm text-tertiary">Bar length is accuracy out of 100%. Every reviewed game counts.</p>
          <div className="mt-5 flex flex-col gap-3">
            {monthRows.map((r) => (
              <div key={r.k} className="grid grid-cols-[5.5rem_minmax(0,1fr)_3rem] items-center gap-3 text-sm">
                <span className="text-tertiary">{monthLabel(r.k)}</span>
                <div className="h-2 overflow-hidden rounded-full bg-quaternary" title={`${r.n} ${r.n === 1 ? "game" : "games"}`}>
                  <div className="h-full rounded-full bg-brand-solid" style={{ width: `${r.acc}%` }} />
                </div>
                <span className="text-right font-medium text-primary tabular-nums">{r.acc}%</span>
              </div>
            ))}
          </div>
        </section>

        <section className={cx(CARD, "p-5")} aria-labelledby="phase-h">
          <h2 id="phase-h" className="text-lg font-semibold text-primary">
            Accuracy by phase of the game
          </h2>
          <p className="mt-0.5 text-sm text-tertiary">Opening is your first 10 moves; endgame starts once most pieces are traded.</p>
          <div className="mt-5 flex flex-col gap-4">
            {byPhase.map((x) => (
              <div key={x.p} className="text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 font-medium text-primary">
                    {PHASE_LABEL[x.p]}
                    {worst?.p === x.p && (
                      <Badge type="pill-color" color="error" size="sm">
                        Weakest
                      </Badge>
                    )}
                  </span>
                  <span className="text-tertiary tabular-nums">{x.moves ? `${x.acc}% · ${x.errors.toFixed(1)} mistakes per game` : "Not reached yet"}</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-quaternary">
                  <div className={cx("h-full rounded-full", worst?.p === x.p ? "bg-error-solid" : "bg-brand-solid")} style={{ width: `${x.moves ? x.acc : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className={cx(CARD, "mt-6 overflow-hidden")} aria-labelledby="open-h">
        <div className="border-b border-secondary px-5 py-4">
          <h2 id="open-h" className="text-lg font-semibold text-primary">
            Your openings
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-secondary bg-secondary text-left text-xs font-medium text-quaternary">
                <th className="px-5 py-3 font-medium">Opening</th>
                <th className="px-5 py-3 text-right font-medium">Games</th>
                <th className="px-5 py-3 text-right font-medium">Score</th>
                <th className="px-5 py-3 text-right font-medium">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary">
              {openingRows.map((r) => (
                <tr key={r.name}>
                  <td className="px-5 py-3.5 font-medium text-primary capitalize">{r.name}</td>
                  <td className="px-5 py-3.5 text-right text-tertiary tabular-nums">{r.n}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end">
                      <Badge type="pill-color" size="sm" color={r.score < 40 ? "error" : r.score >= 60 ? "success" : "gray"}>
                        {r.score}%
                      </Badge>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-right text-tertiary tabular-nums">{r.acc === null ? "–" : `${r.acc}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Figure({ n, l, sub }: { n: string; l: string; sub?: string }) {
  return (
    <div className={cx(CARD, "flex flex-col p-5")}>
      <dt className="order-2 mt-1 text-sm font-medium text-tertiary">{l}</dt>
      <dd className="order-1 text-display-sm font-semibold text-primary tabular-nums">{n}</dd>
      {sub && <dd className="order-3 mt-1 text-sm text-quaternary">{sub}</dd>}
    </div>
  );
}
