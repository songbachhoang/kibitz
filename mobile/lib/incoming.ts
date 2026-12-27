import { addGames, getAccount, getGame, listGames, openGuest, type MyGame } from '@/lib/my-games';
import { tellFrom } from '@/lib/replay';
import { fetchLichessGame, findChesscomGame, ImportError, SITE_NAME, userSide, type ChesscomRef, type Site } from '@lib/importers';
import { pgnUuid, siteGameId } from '@lib/pgn';
import type { GameMeta, Side } from '@lib/types';
import { clearSharedPayloads, getSharedPayloads } from 'expo-sharing';

// Getting from what another app shared (read by src/lib/incoming.ts) to a game on the phone.

/** The text last shared with the app: a link with the words around it, or a game's moves. */
export function sharedText(): string {
  try {
    return getSharedPayloads()
      .map((p) => p.value)
      .join('\n');
  } catch {
    return ''; // a build without the share extension
  }
}

/** Forgets it, so it can't come back the next time the app opens. */
export function clearSharedText() {
  try {
    clearSharedPayloads();
  } catch {
    // Same as above: there's nothing to forget.
  }
}

/** One of your games, on the phone already or added now; or somebody's, to look at first. */
export type Arrived = { game: MyGame; yours: boolean; from?: Side };

/** A game on the phone by its site's id, also one that came as a PGN first. */
const saved = (id: string) => getGame(id) ?? listGames().find((g) => siteGameId(g) === id);

export function arrive(meta: GameMeta, from?: Side): Arrived {
  const uuid = pgnUuid(meta.pgn);
  const here = saved(meta.id) ?? (uuid && listGames().find((g) => pgnUuid(g.pgn) === uuid));
  if (here) return { game: here, yours: true };
  const account = getAccount();
  if (userSide(meta, account)) {
    // `shared` tells the next sync that the games before this one may not be here yet.
    addGames([meta.source === 'pgn' ? meta : { ...meta, shared: true }]);
    return { game: getGame(meta.id)!, yours: true };
  }
  const known = meta.source === 'chesscom' || meta.source === 'lichess' ? !!account[meta.source] : false;
  if (from) tellFrom(meta.id, from);
  return { game: openGuest(meta, !known), yours: false, from };
}

const unreachable = (site: Site) => new Error(`${SITE_NAME[site]} couldn’t be reached. Check your connection.`);

export async function fromLichess(id: string, from?: Side): Promise<Arrived> {
  const here = saved(`lichess-${id}`);
  if (here) return { game: here, yours: true };
  try {
    return arrive(await fetchLichessGame(id), from);
  } catch (e) {
    throw e instanceof ImportError ? e : unreachable('lichess');
  }
}

/** Looks among the games of these players in turn. Undefined when none has it. `typed`: the name was asked for, so say when it's nobody's. */
export async function fromChesscom(ref: ChesscomRef, names: string[], typed = false): Promise<Arrived | undefined> {
  const here = saved(`chesscom-${ref.type}-${ref.id}`);
  if (here) return { game: here, yours: true };
  for (const name of names) {
    try {
      const meta = await findChesscomGame(name, ref);
      if (meta) return arrive(meta, meta.black.toLowerCase() === name.toLowerCase() ? 'b' : 'w');
    } catch (e) {
      if (!(e instanceof ImportError)) throw unreachable('chesscom');
      if (e.status !== 404 || typed) throw e;
    }
  }
  return undefined;
}
