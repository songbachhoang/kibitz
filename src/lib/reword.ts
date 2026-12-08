/**
 * Optional on-device rewording: a small language model may make a lesson's sentences read more
 * naturally, but it may only reword facts the engine already checked. Every rewrite passes through
 * `acceptRewording`, which keeps the original unless the rewrite carries exactly the same moves (with
 * their ?/! marks), squares, numbers, pieces, sides and results, keeps a negation where there was one,
 * still speaks to "you", adds no exclamations or filler, and stays about as long. Tested against
 * Apple's on-device model on the sample games' notes: it flips "you" to "I", drops marks and changes
 * results often enough that these checks are needed.
 */

// Measured with scripts/reword-eval on the 27 notes from the sample games (macOS 27.2's model):
// these instructions give 12 accepted rewrites, but 2 of those change the meaning in ways the check
// can't see ("you're setting up a quick mate" for a move that lets the opponent mate you). Stricter
// instructions make the model hand the note back unchanged. Not shipped for that reason.
export const REWORD_INSTRUCTIONS = [
  "You rewrite short chess coaching notes so they read like a friendly human coach wrote them, speaking to the student as \"you\".",
  "Keep every chess move exactly as written with its ?, ??, ! or !! mark, and keep every square, number, piece, colour and result exactly as written, and keep the meaning.",
  "Do not add any new move, square, number, evaluation or advice.",
  "Reply with the rewritten note only: no quotes, no lists, no headings, about the same length.",
].join(" ");

// A move with its check sign dropped and its ?/! mark kept: a mark is a verdict the engine gave.
const SAN = /(O-O(?:-O)?|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h](?:x[a-h])?[1-8](?:=[QRBN])?)[+#]?([?!]{0,2})/g;
const NUMBER = /\d+(?:\.\d+)?/g;
const WORDS = /\b(king|queen|rook|bishop|knight|pawn|white|black|won|lost|drew|draw|mate|winning|losing|equal)s?\b/gi;
const NEGATION = /\b(not|no|never|without|nor)\b|n['’]t\b/i;
// The notes speak to you; a rewrite in the first person has changed who played the moves.
const FIRST_PERSON = /\bI\b|\b(me|my|mine|we|our|ours|us)\b/;
const FILLER = /\b(wow|oops|alright|yikes|ouch|whoa|really)\b/i;

/** The facts a rewrite must keep: moves with their marks, squares, numbers, pieces, sides and results. */
export function factsOf(text: string): Set<string> {
  const facts = new Set<string>();
  // Moves first, then numbers from what's left, so "12.Nf3" gives "12" and "Nf3" but "Nf3" gives no "3".
  const rest = text.replace(SAN, (_m, move: string, mark: string) => {
    facts.add(`move:${move}${mark}`);
    return " ";
  });
  for (const m of rest.match(NUMBER) ?? []) facts.add(`n:${m}`);
  for (const m of text.matchAll(WORDS)) facts.add(`w:${m[1].toLowerCase()}`);
  return facts;
}

/** The rewrite when it keeps every checked fact and adds none, else the original. */
export function acceptRewording(original: string, candidate: string | null | undefined): string {
  if (!candidate) return original;
  const text = candidate.trim().replace(/^["“']+|["”']+$/g, "").trim();
  if (!text || /\n|^\s*[-*•]|\*\*|^#+\s/m.test(text)) return original;
  const ratio = text.length / original.length;
  if (ratio < 0.6 || ratio > 1.5) return original;
  if (NEGATION.test(original) !== NEGATION.test(text)) return original;
  if (FIRST_PERSON.test(text) && !FIRST_PERSON.test(original)) return original;
  // Exclamations and questions: once the moves (and their marks) are out, no ! or ? should be left.
  const prose = (t: string) => t.replace(SAN, " ");
  if (FILLER.test(text) || (/[!?]/.test(prose(text)) && !/[!?]/.test(prose(original)))) return original;
  const a = factsOf(original);
  const b = factsOf(text);
  if (a.size !== b.size || [...a].some((f) => !b.has(f))) return original;
  return text;
}
