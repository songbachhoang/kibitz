"use client";
import { ChevronLeft, ChevronRight } from "@untitledui/icons";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/base/buttons/button";
import { parseGame, pliesBefore } from "@/lib/pgn";
import { whoWon } from "@/lib/share";
import { SHARE_PATH, unpackGame, type Shared } from "@/lib/share-link";
import { getGame, upsertImported } from "@/lib/storage";
import { plyLabel } from "@/lib/traps";
import { Board, lastMoveStyles } from "./Board";

// A shared game for someone without the app: the whole game is in the address, after the "#".

const subscribe = (f: () => void) => {
  window.addEventListener("hashchange", f);
  return () => window.removeEventListener("hashchange", f);
};

export function SharedGame() {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash.slice(1),
    () => null,
  );
  if (hash === null) return <Frame title="Shared game">Loading…</Frame>;
  let shared: Shared;
  try {
    shared = unpackGame(hash);
  } catch (e) {
    return <Frame title="Shared game">{hash && e instanceof Error ? e.message : "There’s no game in this link. Ask for it again."}</Frame>;
  }
  return <Game key={hash} shared={shared} link={hash} />;
}

function Frame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-8 md:py-12">
      <h1 className="text-display-xs font-semibold text-primary">{title}</h1>
      <div className="mt-1 text-md text-tertiary">{children}</div>
    </div>
  );
}

function Game({ shared, link }: { shared: Shared; link: string }) {
  const { game, side, find } = shared;
  const router = useRouter();
  const { moves, fens } = useMemo(() => parseGame(game.pgn), [game.pgn]);
  // A question starts before the move it asks for, and the game stays closed until you've had a look.
  const [asking, setAsking] = useState(find);
  const [ply, setPly] = useState(find ? shared.ply - 1 : shared.ply || moves.length);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>();
  const last = moves[ply - 1];
  const count = Math.ceil(moves.length / 2);
  const facts = [game.opening ?? (game.variant && "Chess960"), count === 1 ? "1 move" : `${count} moves`].filter(Boolean).join(" · ");
  const turn = moves[shared.ply - 1]?.color === "w" ? "White" : "Black";

  useEffect(() => {
    if (asking) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") setPly((p) => Math.max(0, p - 1));
      if (e.key === "ArrowRight") setPly((p) => Math.min(moves.length, p + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [asking, moves.length]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(game.pgn);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setError("Your browser didn’t allow copying.");
    }
  }

  function review() {
    upsertImported(game);
    if (getGame(game.id)) router.push(`/review/${encodeURIComponent(game.id)}`);
    else setError("This browser’s storage is full, so the game can’t be reviewed here.");
  }

  return (
    <Frame title={asking ? `${turn} to move` : whoWon(game)}>
      <p>{asking ? `${game.white} vs ${game.black}. What would you play?` : facts}</p>
      <div className="mt-5">
        <Board fen={fens[ply]} orientation={side === "b" ? "black" : "white"} squareStyles={lastMoveStyles(last?.lan)} />
      </div>
      {asking ? (
        <Button
          color="secondary"
          size="lg"
          className="mt-4 w-full"
          onClick={() => {
            setAsking(false);
            setPly(shared.ply);
          }}>
          See what was played
        </Button>
      ) : (
        <div className="mt-4 flex items-center gap-3">
          <Button color="secondary" size="lg" className="flex-1" iconLeading={ChevronLeft} aria-label="Previous move" isDisabled={ply === 0} onClick={() => setPly(ply - 1)} />
          <span className="min-w-24 text-center text-md font-semibold text-primary" aria-live="polite">
            {last ? plyLabel(pliesBefore(fens[0]) + ply, last.san) : "Start"}
          </span>
          <Button color="secondary" size="lg" className="flex-1" iconLeading={ChevronRight} aria-label="Next move" isDisabled={ply === moves.length} onClick={() => setPly(ply + 1)} />
        </div>
      )}
      <div className="mt-8 flex flex-col gap-3">
        <Button size="lg" onClick={review}>
          Review it in this browser
        </Button>
        <Button color="secondary" size="lg" href={`matewise:/${SHARE_PATH}#${link}`}>
          Have the app? Open it there
        </Button>
        <Button color="tertiary" size="lg" onClick={copy}>
          {copied ? "Copied" : "Copy the moves"}
        </Button>
        {error && <p className="text-center text-sm text-error-primary">{error}</p>}
      </div>
    </Frame>
  );
}
