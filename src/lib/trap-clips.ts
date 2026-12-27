// What a trap's clip says, on the board in the app and in the video people share
// (scripts/make-trap-clips.mts). The moves are the trap's own, from traps.ts.
import { Chess } from "chess.js";
import { plyLabel, trapKey, trapLine, type Trap } from "./traps";

/** `tempt` is said while the trap is laid, `end` over its last position. */
export type ClipWords = { tempt: string; end: string };

/** A row of the video holds this many letters, and there is room for two rows. */
export const CLIP_ROW = 23;

/** Words broken into the video's rows. */
export function clipRows(words: string) {
  const rows: string[] = [];
  for (const word of words.split(" ")) {
    const row = rows.at(-1);
    if (row !== undefined && `${row} ${word}`.length <= CLIP_ROW) rows[rows.length - 1] = `${row} ${word}`;
    else rows.push(word);
  }
  return rows;
}

export const CLIP_WORDS: Record<string, ClipWords> = {
  legal: { tempt: "Would you take this queen?", end: "The queen was bait. Checkmate." },
  "blackburne-shilling": { tempt: "Fork the queen and the rook?", end: "Black ignored the fork. Checkmate." },
  "fishing-pole": { tempt: "A free knight on g4?", end: "Now the h-file points at the king" },
  "noahs-ark": { tempt: "The queen looks great in the centre", end: "The bishop on b3 is trapped" },
  petrov: { tempt: "The knight is attacked. Move it back?", end: "Check, and the queen is lost" },
  stafford: { tempt: "Pin the knight to the queen?", end: "Black gave up the queen. Checkmate." },
  "scholars-mate": { tempt: "Hit the queen with the knight?", end: "Checkmate on move 4" },
  "kings-gambit-declined": { tempt: "A free pawn on e5?", end: "That pawn cost a rook" },
  "wayward-queen-fork": { tempt: "Chase the queen away with a pawn?", end: "That pawn move cost a rook" },
  "berlin-discovered-check": { tempt: "A free bishop on b5?", end: "That bishop cost the queen" },
  "exchange-ruy-h-file": { tempt: "A piece up, and a pawn for free?", end: "Now mate on h1 is coming" },
  "petrov-pinned-knight": { tempt: "Guard the knight with the bishop?", end: "The pinned knight can’t be saved" },
  "ponziani-check": { tempt: "Kick the knight with the d-pawn?", end: "The kick opened a check. White wins." },
  siberian: { tempt: "Ask the knight to leave with h3?", end: "The knight stayed. Checkmate on h2." },
  "magnus-smith": { tempt: "Take the pawn on e5?", end: "That pawn cost the queen" },
  "caro-kann-smothered-mate": { tempt: "The most natural knight move?", end: "Checkmate. The king can’t move." },
  "scandinavian-pin": { tempt: "Is the queen safe on c6?", end: "She was pinned, and now she’s gone" },
  "dragon-knight-raid": { tempt: "Go after the bishop with the knight?", end: "One check, and the knight falls" },
  "sicilian-queen-check": { tempt: "A free pawn on e4?", end: "One check, and the knight falls" },
  "wing-gambit-fork": { tempt: "Win the pawn back on b4?", end: "One check wins the rook on a1" },
  "morra-queen-snatch": { tempt: "Take the pawn with the knight?", end: "The queen on d8 falls next" },
  "french-advance-queen-trap": { tempt: "Is the pawn on d4 free?", end: "The check wins the queen on d4" },
  "caro-kann-greedy-pawn": { tempt: "A free queen on h5?", end: "Checkmate. The queen was a decoy." },
  "caro-kann-f7-sacrifice": { tempt: "Time to develop the last knight?", end: "White gave up a knight. Checkmate." },
  "modern-smothered-queen": { tempt: "A quiet knight move to d7?", end: "The queen is trapped, or it’s mate" },
  elephant: { tempt: "The knight is pinned. Take on d5?", end: "The pin wasn’t real. Black is ahead." },
  "queens-gambit-accepted": { tempt: "Take back and stay a pawn up?", end: "The rook on a8 has no good defence" },
  lasker: { tempt: "A free bishop on b4?", end: "The pawn became a knight, with check" },
  englund: { tempt: "Hit the queen and save the rook?", end: "Checkmate on c1" },
  kieninger: { tempt: "Take the bishop for free?", end: "Checkmate. The king can’t move." },
  "dutch-hopton": { tempt: "Guard the pawn with the rook?", end: "The queen was bait. Checkmate." },
  "trompowsky-loose-bishop": { tempt: "A normal pawn move to e3?", end: "One check wins the bishop" },
  "dutch-early-mate": { tempt: "The bishop is trapped. Take it?", end: "Checkmate on move 5" },
  "london-poisoned-pawn": { tempt: "Did White forget this pawn?", end: "The queen is too far away to help" },
  "cambridge-springs": { tempt: "The bishop’s usual square?", end: "White can’t save both bishops" },
  rubinstein: { tempt: "Support the knight with the f-pawn?", end: "The queen has nowhere to go" },
  fajarowicz: { tempt: "Make room for the bishop with g3?", end: "Check, and White’s queen falls next" },
  "froms-gambit": { tempt: "A harmless knight move?", end: "Checkmate on move 6" },
  halosar: { tempt: "Attack the queen with the bishop?", end: "White let the queen go. Checkmate." },
  "fools-mate": { tempt: "Another pawn move, what’s the harm?", end: "Checkmate on move 2" },
};

/** "Play 5…dxe5 instead": what the clip ends on. */
export function clipDodge(t: Trap) {
  const l = trapLine(t);
  return t.instead ? `Play ${plyLabel(l.ply, t.instead)} instead` : "Leave the knight alone";
}

export type ClipMove = { san: string; uci: string; label: string; before: string; after: string };

/** Every move of the trap, from the first to the end of its line. The mistake is the last of `lead`. */
export function clipMoves(t: Trap): { moves: ClipMove[]; lead: number } {
  const l = trapLine(t);
  const c = new Chess();
  const sans = [...l.sans, ...[...l.punish, ...l.then].map((m) => m.san)];
  const moves = sans.map((san, i) => {
    const m = c.move(san);
    return { san: m.san, uci: m.lan, label: plyLabel(i + 1, m.san), before: m.before, after: m.after };
  });
  return { moves, lead: l.ply };
}

/** What a video was made from: one whose key changes must be made again (`npm run clips`). */
export const clipKey = (t: Trap) => [trapKey(t), t.name, t.opening, CLIP_WORDS[t.id].tempt, CLIP_WORDS[t.id].end, clipDodge(t)].join("|");
