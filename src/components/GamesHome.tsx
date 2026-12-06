"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { metaFromPgn } from "@/lib/pgn";
import { getSettings, saveSettings, upsertImported, useSettings } from "@/lib/storage";
import type { GameMeta, Source } from "@/lib/types";
import { formatDate, useGames, userResult } from "@/lib/useGames";

type Site = Exclude<Source, "pgn">;
const SITE_NAME: Record<Site, string> = { chesscom: "Chess.com", lichess: "Lichess" };

async function fetchGames(path: string): Promise<GameMeta[]> {
  const res = await fetch(path);
  const body = (await res.json()) as { games?: GameMeta[]; error?: string };
  if (!res.ok || !body.games) throw new Error(body.error ?? "Import failed.");
  return body.games;
}

export function GamesHome() {
  const router = useRouter();
  const games = useGames();
  const settings = useSettings();
  const [chosenSite, setSite] = useState<Site | null>(null);
  const site: Site = chosenSite ?? (!settings.chesscom && settings.lichess ? "lichess" : "chesscom");
  const [typed, setUsername] = useState<string | null>(null);
  const username = typed ?? settings[site] ?? "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [paste, setPaste] = useState("");
  const [pasteError, setPasteError] = useState<string | null>(null);

  async function importFor(s: Site, u: string) {
    setBusy(true);
    setError(null);
    try {
      const list = await fetchGames(`/api/import/${s}?u=${encodeURIComponent(u)}`);
      saveSettings({ ...getSettings(), [s]: u });
      list.forEach((g) => upsertImported(g));
      setNotice(`${list.length} games from ${SITE_NAME[s]} are ready to review.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Returning players: pull new games in the background, without touching the form.
  useEffect(() => {
    const s = getSettings();
    for (const site of Object.keys(SITE_NAME) as Site[]) {
      const u = s[site];
      if (u) fetchGames(`/api/import/${site}?u=${encodeURIComponent(u)}`).then((list) => list.forEach((g) => upsertImported(g)), () => undefined);
    }
  }, []);

  async function onPaste(e: React.FormEvent) {
    e.preventDefault();
    setPasteError(null);
    const text = paste.trim();
    if (!text) return setPasteError("Paste a PGN or a Lichess game link first.");
    try {
      const lichess = /lichess\.org\/([A-Za-z0-9]{8})/.exec(text);
      if (lichess) {
        const [g] = await fetchGames(`/api/import/lichess-game?id=${lichess[1]}`);
        router.push(`/review/${upsertImported(g).id}`);
        return;
      }
      if (/chess\.com\/(game|analysis)/.test(text) && !text.includes("[")) {
        return setPasteError(
          "Chess.com links can't be read directly. Add your Chess.com username above, or in the game choose Share → PGN → Copy and paste it here.",
        );
      }
      router.push(`/review/${upsertImported(metaFromPgn(text)).id}`);
    } catch (err) {
      setPasteError((err as Error).message);
    }
  }

  const connected = (Object.keys(SITE_NAME) as Site[]).filter((s) => settings[s]);

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section>
          <h1 className="text-[clamp(32px,5vw,48px)] font-bold">Review every game. Free, no daily limit.</h1>
          <p className="mt-4 max-w-[60ch] text-[17px] text-soft">
            Add your username once and your games arrive here on their own. Each review ends with a short session where you fix your
            mistakes yourself, and every game adds to your long-term progress.
          </p>

          <form
            className="mt-6 rounded-2xl border border-line bg-panel p-4 sm:p-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (username.trim()) void importFor(site, username.trim());
            }}
          >
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Where you play">
              {(Object.keys(SITE_NAME) as Site[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={site === s}
                  onClick={() => {
                    setSite(s);
                    setUsername(null);
                  }}
                  className={`btn ${site === s ? "btn-pri" : ""}`}
                >
                  {SITE_NAME[s]}
                </button>
              ))}
            </div>
            <label htmlFor="username" className="mt-4 block text-sm font-semibold">
              Your {SITE_NAME[site]} username
            </label>
            <div className="mt-1 flex flex-wrap gap-2">
              <input
                id="username"
                className="field flex-1 basis-56"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={site === "chesscom" ? "e.g. hikaru" : "e.g. DrNykterstein"}
              />
              <button className="btn btn-pri" disabled={busy || !username.trim()}>
                {busy ? "Importing…" : "Import my games"}
              </button>
            </div>
            {error && <p className="mt-2 text-sm font-medium text-coral" role="alert">{error}</p>}
            {notice && !error && <p className="mt-2 text-sm text-leaf" role="status">{notice}</p>}
            {connected.length > 0 && (
              <p className="mt-3 text-sm text-soft">
                Connected: {connected.map((s) => `${SITE_NAME[s]} (${settings[s]})`).join(", ")}. New games load each time you open
                Kibitz.
              </p>
            )}
          </form>

          <form className="mt-4 rounded-2xl border border-line p-4 sm:p-5" onSubmit={onPaste}>
            <label htmlFor="paste" className="block text-sm font-semibold">
              Or paste one game: a PGN, or a Lichess game link
            </label>
            <textarea
              id="paste"
              className="field mt-1 min-h-28 font-mono text-[15px]"
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
              placeholder={'[Event "Live Chess"]\n1. e4 e5 2. Nf3 Nc6 …'}
            />
            {pasteError && <p className="mt-2 text-sm font-medium text-coral" role="alert">{pasteError}</p>}
            <button className="btn mt-3">Review this game</button>
          </form>
        </section>

        <section aria-labelledby="games-h">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="games-h" className="text-2xl font-bold">Your games</h2>
            {games && games.length > 0 && <span className="text-sm text-soft">{games.length} saved in this browser</span>}
          </div>
          {games === null ? (
            <div className="mt-4 space-y-2" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-[68px] animate-pulse rounded-xl bg-panel" />
              ))}
            </div>
          ) : games.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-line p-8 text-center text-soft">
              <p className="font-semibold text-ink">No games yet</p>
              <p className="mt-1">Import from Chess.com or Lichess, or paste a PGN, and your games appear here.</p>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-card">
              {games.map((g) => {
                const r = userResult(g);
                const opp = g.userColor === "w" ? g.black : g.userColor === "b" ? g.white : null;
                const oppElo = g.userColor === "w" ? g.blackElo : g.whiteElo;
                return (
                  <li key={g.id}>
                    <Link href={`/review/${g.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-panel">
                      <span
                        className={`grid h-9 w-9 flex-none place-items-center rounded-lg text-sm font-bold ${
                          r === "win" ? "t-best" : r === "loss" ? "t-blunder" : "t-good"
                        }`}
                        aria-label={r ?? "result"}
                      >
                        {r === "win" ? "W" : r === "loss" ? "L" : r === "draw" ? "D" : g.result === "1-0" ? "1–0" : g.result === "0-1" ? "0–1" : "½"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">
                          {opp ? `vs ${opp}` : `${g.white} vs ${g.black}`}
                          {opp && oppElo ? <span className="font-normal text-soft"> ({oppElo})</span> : null}
                        </span>
                        <span className="block truncate text-sm text-soft">
                          {[formatDate(g.endTime), g.timeClass, g.opening].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      {g.review ? (
                        <span className="text-right text-sm">
                          <span className="block font-semibold tabular-nums">
                            {g.userColor ? g.review.accuracy[g.userColor] : Math.max(g.review.accuracy.w, g.review.accuracy.b)}%
                          </span>
                          <span className="text-soft">accuracy</span>
                        </span>
                      ) : (
                        <span className="btn flex-none">Review</span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
