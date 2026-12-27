"use client";

import { ArrowRight, CheckCircle, Download01 } from "@untitledui/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/base/badges/badges";
import { ButtonGroup, ButtonGroupItem } from "@/components/base/button-group/button-group";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { TextArea } from "@/components/base/textarea/textarea";
import { LICHESS_RESERVED, metaFromPgn } from "@/lib/pgn";
import { BASE_PATH } from "@/lib/site";
import { getSettings, saveSettings, upsertImported, upsertMany, useSettings } from "@/lib/storage";
import type { GameMeta, Source } from "@/lib/types";
import { formatDate, useGames, userResult } from "@/lib/useGames";
import { cx } from "@/utils/cx";

type Site = Exclude<Source, "pgn" | "matewise">;
const SITE_NAME: Record<Site, string> = { chesscom: "Chess.com", lichess: "Lichess" };

async function fetchGames(path: string): Promise<GameMeta[]> {
  const res = await fetch(`${BASE_PATH}${path}`);
  let body: { games?: GameMeta[]; error?: string };
  try {
    body = await res.json();
  } catch {
    throw new Error("Import failed. Try again in a minute.");
  }
  if (!res.ok || !body.games) throw new Error(body.error ?? "Import failed. Try again in a minute.");
  return body.games;
}

/** A bare Lichess game link (not a PGN that merely mentions lichess.org in its headers). */
function lichessGameId(text: string) {
  if (text.includes("[") || /\d+\.\s*[a-hKQRBNO]/.test(text)) return null;
  const m = /lichess\.org\/(?:game\/)?([A-Za-z0-9]{8})/.exec(text);
  return m && !LICHESS_RESERVED.has(m[1].toLowerCase()) ? m[1] : null;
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
  const [pasting, setPasting] = useState(false);
  // Returning players (games already saved when the page opened) see the list before the forms on a
  // phone. Decided once, so the list doesn't jump above the form right after a first import.
  const [listFirst, setListFirst] = useState<boolean | null>(null);
  if (listFirst === null && games !== null) setListFirst(games.length > 0);

  async function importFor(s: Site, u: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const list = await fetchGames(`/api/import/${s}?u=${encodeURIComponent(u)}`);
      saveSettings({ ...getSettings(), [s]: u });
      upsertMany(list);
      setNotice(
        list.length > 0
          ? `${list.length} ${list.length === 1 ? "game" : "games"} from ${SITE_NAME[s]} ready to review.`
          : `No finished games for ${u} on ${SITE_NAME[s]} yet. Play one there, then import again.`,
      );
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
      if (u) fetchGames(`/api/import/${site}?u=${encodeURIComponent(u)}`).then(upsertMany, () => undefined);
    }
  }, []);

  async function onPaste(e: React.FormEvent) {
    e.preventDefault();
    setPasteError(null);
    const text = paste.trim();
    if (!text) return setPasteError("Paste a PGN or a Lichess game link first.");
    try {
      const id = lichessGameId(text);
      if (id) {
        setPasting(true);
        try {
          const [g] = await fetchGames(`/api/import/lichess-game?id=${id}`);
          router.push(`/review/${upsertImported(g).id}`);
        } finally {
          setPasting(false);
        }
        return;
      }
      if (/chess\.com\/(game|analysis)/.test(text) && !text.includes("[")) {
        return setPasteError("Chess.com links can't be read directly. Import by username, or in the game choose Share → PGN → Copy and paste it here.");
      }
      router.push(`/review/${upsertImported(metaFromPgn(text)).id}`);
    } catch (err) {
      setPasteError((err as Error).message);
    }
  }

  const connected = (Object.keys(SITE_NAME) as Site[]).filter((s) => settings[s]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-10">
      <div className="border-b border-secondary pb-5">
        <h1 className="text-display-xs font-semibold text-primary md:text-display-sm">Your games</h1>
        <p className="mt-1 text-md text-tertiary">Review every game for free, with no daily limit. Your games stay in this browser.</p>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside id="import" className="flex scroll-mt-4 flex-col gap-6">
          <form
            className="rounded-xl bg-primary p-5 shadow-xs ring-1 ring-secondary ring-inset"
            onSubmit={(e) => {
              e.preventDefault();
              if (username.trim()) void importFor(site, username.trim());
            }}
          >
            <h2 className="text-md font-semibold text-primary">Import by username</h2>
            <p className="mt-0.5 text-sm text-tertiary">New games arrive each time you open Matewise.</p>
            <ButtonGroup
              className="mt-4"
              size="sm"
              aria-label="Where you play"
              selectedKeys={new Set([site])}
              disallowEmptySelection
              onSelectionChange={(keys) => {
                const next = [...keys][0] as Site | undefined;
                if (next) {
                  setSite(next);
                  setUsername(null);
                }
              }}
            >
              <ButtonGroupItem id="chesscom">Chess.com</ButtonGroupItem>
              <ButtonGroupItem id="lichess">Lichess</ButtonGroupItem>
            </ButtonGroup>
            <Input
              className="mt-4"
              label={`${SITE_NAME[site]} username`}
              placeholder={site === "chesscom" ? "e.g. hikaru" : "e.g. DrNykterstein"}
              value={username}
              onChange={setUsername}
              autoComplete="off"
              spellCheck="false"
              isInvalid={!!error}
              hint={error ?? undefined}
            />
            <Button type="submit" className="mt-4 w-full" iconLeading={Download01} isLoading={busy} isDisabled={busy || !username.trim()}>
              {busy ? "Importing…" : "Import games"}
            </Button>
            {notice && !error && (
              <p className="mt-3 flex items-center gap-1.5 text-sm text-success-primary" role="status">
                <CheckCircle className="size-4 flex-none" aria-hidden />
                {notice}
              </p>
            )}
            {connected.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2 border-t border-secondary pt-4">
                {connected.map((s) => (
                  <Badge key={s} type="modern" color="gray" size="sm">
                    {SITE_NAME[s]} · {settings[s]}
                  </Badge>
                ))}
              </div>
            )}
          </form>

          <form className="rounded-xl bg-primary p-5 shadow-xs ring-1 ring-secondary ring-inset" onSubmit={onPaste}>
            <h2 className="text-md font-semibold text-primary">Review one game</h2>
            <p className="mt-0.5 text-sm text-tertiary">Paste a PGN, or a Lichess game link.</p>
            <TextArea
              className="mt-4"
              aria-label="PGN or Lichess link"
              placeholder={'[Event "Live Chess"]\n1. e4 e5 2. Nf3 Nc6 …'}
              rows={5}
              value={paste}
              onChange={setPaste}
              textAreaClassName="font-mono text-sm"
              isInvalid={!!pasteError}
              hint={pasteError ?? undefined}
            />
            <Button type="submit" color="secondary" className="mt-4 w-full" isLoading={pasting} isDisabled={pasting}>
              {pasting ? "Fetching the game…" : "Review this game"}
            </Button>
          </form>
        </aside>

        <section className={cx("min-w-0", listFirst && "order-first lg:order-none")} aria-labelledby="games-h">
          <div className="overflow-hidden rounded-xl bg-primary shadow-xs ring-1 ring-secondary ring-inset">
            <div className="flex items-center gap-2 border-b border-secondary px-5 py-4">
              <h2 id="games-h" className="text-lg font-semibold text-primary">
                Recent games
              </h2>
              {games && games.length > 0 && (
                <Badge type="pill-color" color="gray" size="sm">
                  {games.length}
                </Badge>
              )}
              {listFirst && (
                <a href="#import" className="ml-auto text-sm font-semibold text-brand-secondary hover:text-brand-secondary_hover lg:hidden">
                  Add games
                </a>
              )}
            </div>
            {games === null ? (
              <ul aria-hidden>
                {[0, 1, 2, 3, 4].map((i) => (
                  <li key={i} className="flex items-center gap-3 border-b border-secondary px-5 py-4 last:border-0">
                    <span className="size-9 animate-pulse rounded-full bg-secondary" />
                    <span className="h-4 w-48 animate-pulse rounded bg-secondary" />
                  </li>
                ))}
              </ul>
            ) : games.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-16 text-center">
                <span className="flex size-12 items-center justify-center rounded-lg bg-primary text-fg-secondary shadow-xs ring-1 ring-secondary ring-inset">
                  <Download01 className="size-6" aria-hidden />
                </span>
                <p className="mt-4 text-md font-semibold text-primary">No games yet</p>
                <p className="mt-1 max-w-sm text-sm text-tertiary">Import your games from Chess.com or Lichess, or paste a PGN. They&apos;ll show up here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-secondary">
                {games.map((g) => {
                  const r = userResult(g);
                  const opp = g.userColor === "w" ? g.black : g.userColor === "b" ? g.white : null;
                  const oppElo = g.userColor === "w" ? g.blackElo : g.whiteElo;
                  const acc = g.review ? (g.userColor ? g.review.accuracy[g.userColor] : null) : undefined;
                  return (
                    <li key={g.id}>
                      <Link href={`/review/${g.id}`} className="group flex items-center gap-4 px-5 py-3.5 outline-focus-ring transition duration-100 ease-linear hover:bg-primary_hover focus-visible:outline-2 focus-visible:-outline-offset-2">
                        <span
                          className={cx(
                            "flex size-9 flex-none items-center justify-center rounded-full text-sm font-semibold ring-1 ring-inset",
                            r === "win" && "bg-success-primary text-success-primary ring-utility-green-200",
                            r === "loss" && "bg-error-primary text-error-primary ring-utility-red-200",
                            (r === "draw" || !r) && "bg-secondary text-tertiary ring-secondary",
                          )}
                          aria-label={r ?? "result"}
                        >
                          {r === "win" ? "W" : r === "loss" ? "L" : r === "draw" ? "D" : "–"}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-primary">
                            {opp ? `vs ${opp}` : `${g.white} vs ${g.black}`}
                            {opp && oppElo ? <span className="font-normal text-tertiary"> · {oppElo}</span> : null}
                          </span>
                          <span className="block truncate text-sm text-tertiary">
                            {[formatDate(g.endTime), g.timeClass && g.timeClass[0].toUpperCase() + g.timeClass.slice(1), g.opening].filter(Boolean).join(" · ")}
                          </span>
                        </span>
                        {acc !== undefined ? (
                          <span className="flex-none text-right">
                            <span className="block text-sm font-semibold text-primary tabular-nums">{acc === null ? "Reviewed" : `${acc}%`}</span>
                            {acc !== null && <span className="block text-xs text-tertiary">accuracy</span>}
                          </span>
                        ) : (
                          <span className="flex flex-none items-center gap-1 text-sm font-semibold text-brand-secondary">
                            Review
                            <ArrowRight className="size-4 transition-transform duration-100 group-hover:translate-x-0.5" aria-hidden />
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
