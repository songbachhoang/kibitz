"use client";
import Link from "next/link";
import { winPct } from "@/lib/analysis";
import type { MoveReview, StoredGame } from "@/lib/types";
import { formatDate, useGames, userResult } from "@/lib/useGames";

type Reviewed = StoredGame & Required<Pick<StoredGame, "review" | "userColor">>;
const PHASES: MoveReview["phase"][] = ["opening", "middlegame", "endgame"];
const PHASE_LABEL = { opening: "Opening", middlegame: "Middlegame", endgame: "Endgame" };
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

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
  if (games === null) return <div className="mx-auto max-w-[1240px] px-4 py-10 text-soft">Loading your progress…</div>;

  const reviewed = games.filter((g): g is Reviewed => !!g.review && !!g.userColor).sort((a, b) => a.endTime - b.endTime);
  if (reviewed.length === 0)
    return (
      <div className="mx-auto max-w-[640px] px-4 py-16 text-center">
        <h1 className="text-3xl font-bold">Your progress starts with one review</h1>
        <p className="mt-3 text-soft">
          Every game you review adds to this page: accuracy month by month, where in the game you lose points, which openings work for
          you, and how many of your mistakes you can fix yourself.
        </p>
        <Link href="/" className="btn btn-pri mt-6">
          Review a game
        </Link>
      </div>
    );

  const accOf = (g: Reviewed) => g.review.accuracy[g.userColor];
  const mine = (g: Reviewed) => g.review.moves.filter((m) => m.color === g.userColor);

  // Accuracy by month
  const months = new Map<string, number[]>();
  reviewed.forEach((g) => months.set(monthKey(g.endTime), [...(months.get(monthKey(g.endTime)) ?? []), accOf(g)]));
  const monthRows = [...months.entries()].map(([k, xs]) => ({ k, acc: Math.round(avg(xs)), n: xs.length }));

  // Recent vs earlier
  const recent = reviewed.slice(-10);
  const earlier = reviewed.slice(0, -10);
  const recentAcc = Math.round(avg(recent.map(accOf)));
  const earlierAcc = earlier.length ? Math.round(avg(earlier.map(accOf))) : null;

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
  const worst = sortedPhases.length >= 2 && sortedPhases.at(-1)!.acc - sortedPhases[0].acc >= 5 ? sortedPhases[0] : null;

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
      return { name, n: gs.length, score: Math.round((score / gs.length) * 100), acc: Math.round(avg(gs.map(accOf))) };
    })
    .sort((a, b) => b.n - a.n)
    .slice(0, 8);

  // Fix-it record
  const fixes = reviewed.flatMap((g) => g.fixes ?? []);
  const found = fixes.filter((f) => f.outcome !== "revealed").length;
  const firstTry = fixes.filter((f) => f.outcome === "first-try").length;

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-[clamp(30px,4.6vw,46px)] font-bold">
        {worst ? `${PHASE_LABEL[worst.p]} is where your games slip away` : "No clear weak spot yet"}
      </h1>
      <p className="mt-3 max-w-[66ch] text-[17px] text-soft">
        From {reviewed.length} reviewed {reviewed.length === 1 ? "game" : "games"} since {formatDate(reviewed[0].endTime)}.{" "}
        {worst
          ? `Your accuracy in the ${worst.p} is ${worst.acc}%, against ${sortedPhases.at(-1)!.acc}% in the ${sortedPhases.at(-1)!.p}.`
          : "Your accuracy is about even across the game so far. Review more games and a pattern will show."}
        {reviewed.length < 10 ? " Patterns get reliable after about 10 games." : ""}
      </p>

      <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(10em,1fr))] gap-3">
        <Figure n={`${recentAcc}%`} l={recent.length === 1 ? "Accuracy, your one game" : `Accuracy, last ${recent.length} games`} sub={earlierAcc !== null ? `${earlierAcc}% before that` : undefined} />
        <Figure n={blundersPerGame.toFixed(1)} l="Blunders per game" />
        <Figure n={hadWin.length ? `${slipped.length} of ${hadWin.length}` : "–"} l="Winning positions you didn't win" />
        <Figure n={fixes.length ? `${Math.round((found / fixes.length) * 100)}%` : "–"} l="Mistakes you fixed yourself" sub={fixes.length ? `${firstTry} first try, ${fixes.length} tried` : "Try Fix it now after a review"} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-card p-5">
          <h2 className="text-xl font-bold">Accuracy by month</h2>
          <div className="mt-4 space-y-2">
            {monthRows.map((r) => (
              <div key={r.k} className="grid grid-cols-[5.5em_minmax(0,1fr)_3em] items-center gap-3 text-[15px]">
                <span className="text-soft">{monthLabel(r.k)}</span>
                <div className="h-6 overflow-hidden rounded-md bg-panel">
                  <div className="h-full rounded-md bg-deep" style={{ width: `${r.acc}%` }} title={`${r.n} games`} />
                </div>
                <span className="text-right font-semibold tabular-nums">{r.acc}%</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-soft">Bar length is accuracy out of 100%. Every reviewed game counts.</p>
        </section>

        <section className="rounded-2xl border border-line bg-card p-5">
          <h2 className="text-xl font-bold">Accuracy by phase of the game</h2>
          <div className="mt-4 space-y-3">
            {byPhase.map((x) => (
              <div key={x.p} className="text-[15px]">
                <div className="flex justify-between gap-3">
                  <span className="font-semibold">{PHASE_LABEL[x.p]}</span>
                  <span className="tabular-nums text-soft">
                    {x.moves ? `${x.acc}% · ${x.errors.toFixed(1)} mistakes per game` : "Not reached yet"}
                  </span>
                </div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-panel">
                  <div className={`h-full rounded-full ${worst?.p === x.p ? "bg-coral" : "bg-deep"}`} style={{ width: `${x.moves ? x.acc : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-soft">Opening is your first 10 moves; endgame starts once most pieces are traded.</p>
        </section>
      </div>

      <section className="mt-6 rounded-2xl border border-line bg-card p-5">
        <h2 className="text-xl font-bold">Your openings</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-[15px]">
            <thead>
              <tr className="border-b border-line text-left text-sm text-soft">
                <th className="py-2 pr-3 font-semibold">Opening</th>
                <th className="py-2 pr-3 text-right font-semibold">Games</th>
                <th className="py-2 pr-3 text-right font-semibold">Score</th>
                <th className="py-2 text-right font-semibold">Accuracy</th>
              </tr>
            </thead>
            <tbody>
              {openingRows.map((r) => (
                <tr key={r.name} className="border-b border-line last:border-0">
                  <td className="py-2 pr-3 capitalize">{r.name}</td>
                  <td className="py-2 pr-3 text-right tabular-nums">{r.n}</td>
                  <td className={`py-2 pr-3 text-right tabular-nums ${r.score < 40 ? "text-coral" : r.score >= 60 ? "text-leaf" : ""}`}>{r.score}%</td>
                  <td className="py-2 text-right tabular-nums">{r.acc}%</td>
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
    <div className="rounded-2xl bg-panel p-4">
      <div className="font-display text-[clamp(26px,3vw,34px)] font-bold tabular-nums">{n}</div>
      <div className="text-[15px] font-medium">{l}</div>
      {sub && <div className="mt-0.5 text-sm text-soft">{sub}</div>}
    </div>
  );
}
