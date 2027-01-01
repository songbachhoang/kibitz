/* eslint-disable react-hooks/immutability, react-hooks/refs -- Shared values are there to be written, from gestures and moves; the refs are read in those too, never while drawing. */
import { Badge, type BoardBadge } from '@/components/board/badge';
import { col, placement, row, squareAt, travel, type PieceCode, type Placement } from '@/components/board/geometry';
import { PromotionPicker } from '@/components/board/promotion';
import { SHEET_ORDER, sheetFor, useSheet } from '@/components/board/sheet';
import { play } from '@/lib/sound';
import { BOARD_COLORS } from '@/lib/theme';
import { castles960, landing } from '@lib/chess960';
import { Canvas, FilterMode, Group, matchFont, MipmapMode, Picture, Rect, Skia, Text as SkiaText, TileMode, type SkCanvas } from '@shopify/react-native-skia';
import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import * as Haptics from 'expo-haptics';
import * as React from 'react';
import { PixelRatio, Platform, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, LayoutAnimationConfig, useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';

// The app's chess board. It keeps its own position (so it can answer a drag at once) and is driven
// through its ref. Any change of position is drawn as pieces sliding from where they were: a move, a step
// back, a wrong try being undone. Everything that moves is drawn on one canvas, on the UI thread.
//
// The handle and the idea of driving a Skia board from chess.js come from react-native-chessboard
// (MIT, Enzo Manuel Mangano), which this replaced.

export type MoveResult = { move: Move };
export type Squares = { from: Square; to: Square };
export type ChessboardRef = {
  /** Plays a legal move; resolves when the pieces have landed (undefined: not legal, or a promotion called off). */
  move: (m: Squares & { promotion?: PieceSymbol }) => Promise<Move | undefined>;
  undo: () => Move | null;
  highlight: (h: { square: Square; color?: string }) => void;
  resetAllHighlightedSquares: () => void;
  /** Puts a position on the board. The pieces that differ slide there, unless too much changed or `still`. */
  resetBoard: (fen?: string, opts?: { lastMove?: Squares | null; slide?: Squares; still?: boolean }) => void;
  getState: () => { fen: string };
  /** Picks a piece up as a tap would: its squares show. */
  pick: (square: Square) => void;
};
export type ChessboardProps = {
  ref?: React.Ref<ChessboardRef>;
  boardSize: number;
  fen?: string;
  flipped?: boolean;
  gestureEnabled?: boolean;
  colors?: Partial<typeof BOARD_COLORS>;
  durations?: { move?: number };
  /** Moves without a sound: a board that runs by itself. */
  silent?: boolean;
  /** A mark on a square's corner: how good a move was, right or wrong. */
  badge?: BoardBadge;
  /** Arrows and the like, over the pieces. Out of the way while a piece is held or on its way. */
  children?: React.ReactNode;
  onMove?: (result: MoveResult) => void;
  onIllegalMove?: (from: Square, to: Square) => void;
};

/** One piece on its way: columns and rows, from `x0,y0` to `x1,y1`. */
type Drawn = { code: PieceCode; x0: number; y0: number; x1: number; y1: number; lift: number; leaves: boolean; comes?: boolean };
/** `swap`: another position altogether. Its pieces come up as the old ones fade, each on its own square. */
type Scene = { swap?: boolean; pieces: Drawn[]; at: Placement; turn: string; last: Squares | null; check: Square | null; mate: boolean };
type Drag = { sq: Square; x: number; y: number };

const LIFT = 1.55; // how much a dragged piece grows
const ABOVE = 0.62; // how far above the finger it's held, in squares
const MOVE_MS = 190;
const DROP_MS = 90;
const SWAP_MS = 220;
const FALL_MS = 520;
const EASE = Easing.bezier(0.3, 0.1, 0.2, 1);
/** Further takes longer, though not in proportion: one square in 165 ms, the whole board in 245. */
const paced = (ms: number, squares: number) => Math.round(ms * (0.8 + 0.07 * Math.min(7, squares)));

const LABEL = matchFont({ fontFamily: Platform.OS === 'ios' ? 'Avenir Next' : 'sans-serif', fontSize: 9.5, fontWeight: '700' });

const RADIUS = 8;

const Checker = React.memo(function Checker({ cell, light, dark }: { cell: number; light: string; dark: string }) {
  return (
    <Group>
      <Rect x={0} y={0} width={cell * 8} height={cell * 8} color={light} />
      {Array.from({ length: 64 }, (_, i) => i)
        .filter((i) => (i + (i >> 3)) % 2)
        .map((i) => (
          <Rect key={i} x={(i % 8) * cell} y={(i >> 3) * cell} width={cell} height={cell} color={dark} />
        ))}
    </Group>
  );
});

/** a to h along the bottom, 1 to 8 up the left side. Left out on boards too small to read them. */
const Labels = React.memo(function Labels({ cell, flipped, light, dark }: { cell: number; flipped: boolean; light: string; dark: string }) {
  if (cell < 26) return null;
  return (
    <Group>
      {Array.from({ length: 8 }, (_, i) => {
        const file = 'abcdefgh'[flipped ? 7 - i : i];
        return (
          <Group key={i}>
            <SkiaText x={3.5} y={i * cell + 11} text={String(flipped ? i + 1 : 8 - i)} font={LABEL} color={i % 2 ? light : dark} />
            <SkiaText x={(i + 1) * cell - LABEL.measureText(file).width - 3.5} y={8 * cell - 4} text={file} font={LABEL} color={i % 2 ? dark : light} />
          </Group>
        );
      })}
    </Group>
  );
});

/** Pieces standing still on their squares. */
const standing = (at: Placement): Drawn[] =>
  (Object.keys(at) as Square[]).map((sq) => ({ code: at[sq]!, x0: col(sq), y0: row(sq), x1: col(sq), y1: row(sq), lift: 1, leaves: false }));

/** From one position to one that has little to do with it: what's on the same square stays, the rest fades. */
const swapped = (before: Placement, at: Placement): Drawn[] => [
  ...standing(before).flatMap((p) => (at[squareAt(p.x1, p.y1)] === p.code ? [] : { ...p, leaves: true })),
  ...standing(at).map((p) => ({ ...p, comes: before[squareAt(p.x1, p.y1)] !== p.code })),
];

/** The sound a move makes. */
const soundOf = (m: Move) =>
  m.san.endsWith('#')
    ? 'mate'
    : m.san.endsWith('+')
      ? 'check'
      : m.isPromotion()
        ? 'promote'
        : m.san.startsWith('O')
          ? 'castle'
          : m.captured
            ? 'capture'
            : 'move';

const kingInCheck = (chess: Chess) => (chess.isCheck() ? chess.findPiece({ type: 'k', color: chess.turn() })[0] : null);

export default function Chessboard({
  ref,
  boardSize,
  fen,
  flipped = false,
  gestureEnabled = true,
  colors,
  durations,
  silent,
  badge,
  children,
  onMove,
  onIllegalMove,
}: ChessboardProps) {
  const cell = boardSize / 8;
  const look = { ...BOARD_COLORS, ...colors };
  const moveMs = durations?.move ?? MOVE_MS;
  const loaded = useSheet();
  // Drawn from pictures big enough for a piece held over the board.
  const sheet = React.useMemo(() => (loaded ? sheetFor(cell * PixelRatio.get() * 1.3) : null), [loaded, cell]);

  const [chess] = React.useState(() => new Chess(fen));
  const [first] = React.useState((): Scene => {
    const at = placement(chess.fen());
    return { pieces: standing(at), at, turn: chess.turn(), last: null, check: kingInCheck(chess), mate: chess.isCheckmate() };
  });
  const lastMove = React.useRef<Squares | null>(null);
  const shows = React.useRef(0); // counts the positions put on the board
  const inHand = React.useRef(false); // a move by hand is on its way
  const now = React.useRef(first.at); // the pieces as they'll stand when everything has landed

  const scene = useSharedValue<Scene>(first);
  const t = useSharedValue(1); // how far the pieces are on their way
  const fall = useSharedValue(first.mate ? 1 : 0); // a mated king tips over
  const selected = useSharedValue<Square | null>(null);
  const targets = useSharedValue<Square[]>([]);
  const marks = useSharedValue<{ square: Square; color: string }[]>([]);
  const drag = useSharedValue<Drag | null>(null);
  const origin = useSharedValue<{ sq: Square; x: number; y: number; again: boolean } | null>(null); // where a touch on your piece began
  const hover = useSharedValue<Square | null>(null); // the square under a dragged piece
  const [promoting, setPromoting] = React.useState<Squares & { color: 'w' | 'b'; done: (p?: PieceSymbol) => void }>();

  const busy = useDerivedValue(() => !!drag.value || t.value < 1);
  const over = useAnimatedStyle(() => ({ opacity: withTiming(busy.value ? 0 : 1, { duration: busy.value ? 60 : 160 }) }));

  // ------------------------------------------------------------------------------------ positions

  /** Shows the position chess is on now, sliding there from the one before. */
  const show = (opts: { last: Squares | null; move?: Squares; ms: number; landed?: (still: boolean) => void }): number => {
    const at = placement(chess.fen());
    lastMove.current = opts.last;
    const before = now.current;
    const trips = travel(before, at, opts.move);
    now.current = at;
    const moving = trips.filter((p) => p.from !== p.to);
    const swap = moving.length > 4 && opts.ms > 0; // another position altogether: pieces flying everywhere say nothing
    const ms = swap ? SWAP_MS : paced(opts.ms, Math.max(1, ...moving.map((p) => Math.max(Math.abs(col(p.from) - col(p.to)), Math.abs(row(p.from) - row(p.to))))));
    const next: Scene = {
      swap,
      at,
      turn: chess.turn(),
      last: opts.last,
      check: kingInCheck(chess),
      mate: chess.isCheckmate(),
      pieces: swap
        ? swapped(before, at)
        : trips
            .filter((p) => ms > 0 || !p.leaves)
            .map(({ code, from, to, leaves }) => ({
              code,
              x0: ms ? col(from) : col(to),
              y0: ms ? row(from) : row(to),
              x1: col(to),
              y1: row(to),
              lift: 1,
              leaves: !!leaves,
            })),
    };
    const n = shows.current;
    // Something else was put on the board on the way: the move belongs to a position that's gone.
    const landed = opts.landed && (() => opts.landed!(n === shows.current));
    scheduleOnUI(() => {
      'worklet';
      const was = scene.value;
      const d = drag.value;
      const k = t.value;
      // Start from where each piece is on the screen now: under a finger, or halfway through the last move.
      let held = false;
      for (const p of next.pieces) {
        if (p.leaves) continue;
        if (d && col(d.sq) === p.x0 && row(d.sq) === p.y0) {
          p.x0 = d.x;
          p.y0 = d.y;
          p.lift = LIFT;
          held = true;
        } else if (k < 1 && ms > 0 && !next.swap && !was.swap) {
          for (const q of was.pieces)
            if (q.x1 === p.x0 && q.y1 === p.y0 && q.code === p.code && !q.leaves) {
              p.x0 = q.x0 + (q.x1 - q.x0) * k;
              p.y0 = q.y0 + (q.y1 - q.y0) * k;
              break;
            }
        }
      }
      const time = held ? DROP_MS : ms;
      scene.value = next;
      selected.value = null;
      targets.value = [];
      marks.value = [];
      drag.value = null;
      fall.value = 0;
      t.value = 0;
      t.value = withTiming(1, { duration: time, easing: EASE }, (finished) => {
        'worklet';
        if (finished && next.mate) fall.value = withTiming(1, { duration: FALL_MS, easing: Easing.bounce });
        if (landed) scheduleOnRN(landed);
      });
    });
    return moving.length && !swap ? ms : 0;
  };

  const timers = React.useRef(new Set<ReturnType<typeof setTimeout>>());
  React.useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);
  const soundIn = (name: Parameters<typeof play>[0], ms: number) => {
    if (silent) return;
    if (ms <= 0) return play(name);
    const id = setTimeout(() => {
      timers.current.delete(id);
      play(name);
    }, ms);
    timers.current.add(id);
  };

  const execute = (m: Squares, promotion: PieceSymbol | undefined, byHand: boolean): Promise<Move | undefined> => {
    let move: Move;
    try {
      move = chess.move({ ...m, promotion });
    } catch {
      return Promise.resolve(undefined);
    }
    shows.current++;
    return new Promise((resolve) => {
      const last = { from: move.from, to: move.to };
      if (byHand) inHand.current = true;
      // Heard of once it has landed: what a move sets off on the page would hold up the piece on its way.
      const landed = (still: boolean) => {
        if (byHand) inHand.current = false;
        if (still) onMove?.({ move });
        resolve(move);
      };
      const ms = show({ last, move: last, ms: moveMs, landed });
      soundIn(soundOf(move), byHand ? 0 : ms - 50);
      if (byHand) Haptics.impactAsync(move.captured ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    });
  };

  const attempt = (m: Squares & { promotion?: PieceSymbol }, byHand: boolean): Promise<Move | undefined> => {
    const piece = chess.get(m.from);
    const queens = piece?.type === 'p' && (m.to[1] === '8' || m.to[1] === '1');
    if (!queens || m.promotion) return execute(m, queens ? m.promotion : undefined, byHand);
    return new Promise((resolve) => {
      setPromoting({
        from: m.from,
        to: m.to,
        color: piece.color,
        done: (p) => {
          setPromoting(undefined);
          if (p) return resolve(execute(m, p, byHand));
          show({ last: lastMove.current, ms: 120 }); // called off: the pawn goes back
          resolve(undefined);
        },
      });
    });
  };

  const resetBoard: ChessboardRef['resetBoard'] = (to, opts) => {
    try {
      if (to) chess.load(to);
      else chess.reset();
    } catch {
      return; // not a position: what's on the board stays
    }
    shows.current++;
    const last = opts?.lastMove ?? null;
    const was = now.current;
    const ms = show({ last, move: opts?.slide ?? last ?? undefined, ms: opts?.still ? 0 : moveMs });
    // Stepping forward through a game sounds like playing it.
    if (ms && last && was[last.from] && !now.current[last.from]) soundIn(kingInCheck(chess) ? 'check' : was[last.to] ? 'capture' : 'move', ms - 50);
  };

  React.useImperativeHandle(ref, () => ({
    move: (m) => attempt(m, false),
    undo: () => {
      const m = chess.undo();
      if (!m) return null;
      shows.current++;
      const prev = chess.history({ verbose: true }).at(-1);
      show({ last: prev ? { from: prev.from, to: prev.to } : null, ms: moveMs });
      return m;
    },
    highlight: ({ square, color = 'rgba(255, 200, 61, 0.55)' }) =>
      scheduleOnUI(() => {
        'worklet';
        marks.value = [...marks.value.filter((m) => m.square !== square), { square, color }];
      }),
    pick: (square) =>
      scheduleOnUI(
        (to: Square[]) => {
          'worklet';
          selected.value = square;
          targets.value = to;
        },
        [...new Set(chess.moves({ square, verbose: true }).map((m) => m.to))]
      ),
    resetAllHighlightedSquares: () =>
      scheduleOnUI(() => {
        'worklet';
        marks.value = [];
      }),
    resetBoard,
    getState: () => ({ fen: chess.fen() }),
  }));

  // A new `fen` puts that position on the board.
  const shownFen = React.useRef(fen);
  const load = React.useEffectEvent((next?: string) => resetBoard(next));
  React.useEffect(() => {
    if (shownFen.current === fen) return;
    shownFen.current = fen;
    load(fen);
  }, [fen]);

  // -------------------------------------------------------------------------------------- touches

  const pick = (sq: Square) => {
    const moves = chess.moves({ square: sq, verbose: true });
    targets.value = [...new Set(moves.map((m) => m.to))];
    Haptics.selectionAsync().catch(() => undefined);
  };
  const drop = (from: Square, to: Square) => {
    if (inHand.current) return void show({ last: lastMove.current, ms: 120 });
    if (chess.moves({ square: from, verbose: true }).some((m) => m.to === to)) {
      attempt({ from, to }, true);
      return;
    }
    // Chess960: dropped where he castles to, as in ordinary chess. That's castling as well.
    const at = chess.fen();
    const castle = castles960(at).find(({ uci }) => uci.startsWith(from) && landing(at, uci) === to);
    if (castle) attempt({ from, to: castle.uci.slice(2) as Square }, true);
    else onIllegalMove?.(from, to);
  };
  const handlers = React.useRef({ pick, drop });
  React.useLayoutEffect(() => {
    handlers.current = { pick, drop };
  });

  const enabled = gestureEnabled && !promoting;
  const gesture = React.useMemo(() => {
    const onPick = (sq: Square) => handlers.current.pick(sq);
    const onDrop = (from: Square, to: Square) => handlers.current.drop(from, to);
    const under = (x: number, y: number) => {
      'worklet';
      const c = Math.max(0, Math.min(7, Math.floor(x / cell)));
      const r = Math.max(0, Math.min(7, Math.floor(y / cell)));
      return flipped ? squareAt(7 - c, 7 - r) : squareAt(c, r);
    };
    /** Where a held piece is drawn: its centre a little above the finger. */
    const held = (sq: Square, x: number, y: number): Drag => {
      'worklet';
      const c = x / cell - 0.5;
      const r = y / cell - 0.5 - ABOVE;
      return { sq, x: flipped ? 7 - c : c, y: flipped ? 7 - r : r };
    };
    const back = () => {
      'worklet';
      const d = drag.value;
      if (!d) return;
      // Not a move: home again, from where the finger left it.
      scene.value = {
        ...scene.value,
        swap: false,
        pieces: scene.value.pieces
          .filter((p) => !p.leaves)
          .map((p) => (p.x1 === col(d.sq) && p.y1 === row(d.sq) ? { ...p, x0: d.x, y0: d.y, lift: LIFT, comes: false } : { ...p, x0: p.x1, y0: p.y1, lift: 1, comes: false })),
      };
      drag.value = null;
      t.value = 0;
      t.value = withTiming(1, { duration: 160, easing: EASE });
    };
    return Gesture.Pan()
      .enabled(enabled)
      .manualActivation(true)
      .maxPointers(1)
      .shouldCancelWhenOutside(false)
      .onTouchesDown((e, manager) => {
        'worklet';
        const p = e.changedTouches[0];
        if (!p || e.numberOfTouches > 1) return;
        const sq = under(p.x, p.y);
        const s = scene.value;
        const mine = s.at[sq]?.[0] === s.turn;
        const goes = !!selected.value && targets.value.includes(sq);
        // Only a touch that does something is ours; the rest scrolls the page.
        if (!mine && !goes) {
          selected.value = null;
          targets.value = [];
          return manager.fail();
        }
        manager.activate();
        if (goes) return; // the move is played when the finger lifts
        origin.value = { sq, x: p.x, y: p.y, again: selected.value === sq };
        if (selected.value !== sq) {
          selected.value = sq;
          targets.value = [];
          scheduleOnRN(onPick, sq);
        }
      })
      .onTouchesMove((e) => {
        'worklet';
        const p = e.changedTouches[0];
        const o = origin.value;
        if (!p || !o) return;
        if (!drag.value && Math.hypot(p.x - o.x, p.y - o.y) < 6) return;
        drag.value = held(o.sq, p.x, p.y);
        hover.value = under(p.x, p.y);
      })
      .onTouchesUp((e, manager) => {
        'worklet';
        const p = e.changedTouches[0];
        const o = origin.value;
        origin.value = null;
        hover.value = null;
        manager.end();
        if (!p) return;
        const sq = under(p.x, p.y);
        if (o && !drag.value) {
          // A tap: the piece stays picked up, a second one puts it down.
          if (o.again) {
            selected.value = null;
            targets.value = [];
          }
          return;
        }
        const start = o ? o.sq : selected.value;
        if (!start) return;
        const inside = p.x >= -cell / 2 && p.y >= -cell / 2 && p.x <= cell * 8.5 && p.y <= cell * 8.5;
        if (targets.value.includes(sq) && inside) {
          scheduleOnRN(onDrop, start, sq);
          return;
        }
        back();
        if (sq !== start && inside) scheduleOnRN(onDrop, start, sq);
      })
      .onTouchesCancelled((_, manager) => {
        'worklet';
        origin.value = null;
        hover.value = null;
        back();
        manager.end();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- shared values don't change
  }, [enabled, cell, flipped]);

  // -------------------------------------------------------------------------------------- drawing

  const hoverPaint = 'rgba(255, 255, 255, 0.42)';
  const { lastMoveHighlight, checkmateHighlight } = look;

  const under = useDerivedValue(() => {
    const s = scene.value;
    const X = (c: number) => (flipped ? 7 - c : c) * cell;
    const recorder = Skia.PictureRecorder();
    const canvas = recorder.beginRecording(Skia.XYWHRect(0, 0, boardSize, boardSize));
    const fill = (sq: string, color: string) => {
      const paint = Skia.Paint();
      paint.setColor(Skia.Color(color));
      canvas.drawRect(Skia.XYWHRect(X(col(sq)), X(row(sq)), cell, cell), paint);
    };
    if (s.last) {
      fill(s.last.from, lastMoveHighlight);
      fill(s.last.to, lastMoveHighlight);
    }
    for (const m of marks.value) fill(m.square, m.color);
    if (selected.value) fill(selected.value, 'rgba(255, 214, 92, 0.72)');
    if (s.check) {
      const x = X(col(s.check)) + cell / 2;
      const y = X(row(s.check)) + cell / 2;
      const paint = Skia.Paint();
      const red = Skia.Color(checkmateHighlight);
      const clear = Skia.Color('rgba(255, 77, 87, 0)');
      paint.setShader(Skia.Shader.MakeRadialGradient(Skia.Point(x, y), cell * 0.74, [red, red, clear], [0, 0.35, 1], TileMode.Clamp));
      paint.setAlphaf(Math.min(1, t.value * 1.5));
      canvas.drawRect(Skia.XYWHRect(x - cell / 2, y - cell / 2, cell, cell), paint);
    }
    if (drag.value && hover.value) {
      const ok = targets.value.includes(hover.value) || hover.value === drag.value.sq;
      if (ok) fill(hover.value, hoverPaint);
    }
    const dot = Skia.Paint();
    dot.setAntiAlias(true);
    dot.setColor(Skia.Color('rgba(20, 30, 58, 0.30)'));
    const ring = Skia.Paint();
    ring.setAntiAlias(true);
    ring.setColor(Skia.Color('rgba(20, 30, 58, 0.30)'));
    ring.setStyle(1);
    ring.setStrokeWidth(cell * 0.09);
    for (const sq of targets.value) {
      const x = X(col(sq)) + cell / 2;
      const y = X(row(sq)) + cell / 2;
      if (s.at[sq]) canvas.drawCircle(x, y, cell * 0.44, ring);
      else canvas.drawCircle(x, y, cell * 0.155, dot);
    }
    return recorder.finishRecordingAsPicture();
  });

  const pieces = useDerivedValue(() => {
    const s = scene.value;
    const k = t.value;
    const d = drag.value;
    const recorder = Skia.PictureRecorder();
    const canvas = recorder.beginRecording(Skia.XYWHRect(-boardSize, -boardSize, boardSize * 3, boardSize * 3));
    if (sheet) {
      const paint = Skia.Paint();
      paint.setAntiAlias(true);
      const draw = (c: SkCanvas, code: PieceCode, x: number, y: number, scale: number, tip: number) => {
        const cx = (flipped ? 7 - x : x) * cell + cell / 2;
        const cy = (flipped ? 7 - y : y) * cell + cell / 2;
        const size = cell * scale;
        const src = Skia.XYWHRect(SHEET_ORDER.indexOf(code[1]) * sheet.cell, code[0] === 'w' ? 0 : sheet.cell, sheet.cell, sheet.cell);
        if (tip) {
          c.save();
          // Onto its side, still on its own square.
          c.translate(0, tip * cell * 0.14);
          c.rotate(tip * 84, cx, cy);
        }
        c.drawImageRectOptions(sheet.image, src, Skia.XYWHRect(cx - size / 2, cy - size / 2, size, size), FilterMode.Linear, MipmapMode.None, paint);
        if (tip) c.restore();
      };
      const moving: Drawn[] = [];
      for (const p of s.pieces) {
        if (p.leaves) {
          if (k < 1) {
            if (s.swap) paint.setAlphaf(1 - k);
            draw(canvas, p.code, p.x1, p.y1, 1, 0);
            paint.setAlphaf(1);
          }
          continue;
        }
        if (p.comes && k < 1) {
          paint.setAlphaf(k);
          draw(canvas, p.code, p.x1, p.y1, 1, 0);
          paint.setAlphaf(1);
          continue;
        }
        if (d && p.x1 === col(d.sq) && p.y1 === row(d.sq)) {
          // Its shape stays behind, faintly, so you see where it came from.
          paint.setAlphaf(0.28);
          draw(canvas, p.code, p.x1, p.y1, 1, 0);
          paint.setAlphaf(1);
          continue;
        }
        if (k < 1 && (p.x0 !== p.x1 || p.y0 !== p.y1)) {
          moving.push(p);
          continue;
        }
        const mated = s.mate && s.check && p.x1 === col(s.check) && p.y1 === row(s.check);
        draw(canvas, p.code, p.x1, p.y1, 1, mated ? fall.value : 0);
      }
      for (const p of moving) {
        // Lifted a little on the way, like a hand would.
        const scale = p.lift > 1 ? p.lift + (1 - p.lift) * k : 1 + 0.09 * Math.sin(Math.PI * k);
        draw(canvas, p.code, p.x0 + (p.x1 - p.x0) * k, p.y0 + (p.y1 - p.y0) * k, scale, 0);
      }
      if (d && s.at[d.sq]) draw(canvas, s.at[d.sq]!, d.x, d.y, LIFT, 0);
    }
    return recorder.finishRecordingAsPicture();
  });

  return (
    <View style={{ width: boardSize, height: boardSize }}>
      <GestureDetector gesture={gesture}>
        <View style={{ width: boardSize, height: boardSize }} accessible accessibilityRole="image" accessibilityLabel="Chess board">
          <View style={{ borderRadius: RADIUS, borderCurve: 'continuous', overflow: 'hidden', backgroundColor: look.white }}>
            <PlainSquares cell={cell} dark={look.black} />
            <Canvas style={{ width: boardSize, height: boardSize }}>
              <Checker cell={cell} light={look.white} dark={look.black} />
              <Picture picture={under} />
              <Labels cell={cell} flipped={flipped} light={look.white} dark={look.black} />
            </Canvas>
          </View>
          {/* The pieces have a canvas a square wider all round: one held over the edge isn't cut off. */}
          <Canvas style={{ position: 'absolute', left: -cell, top: -cell, width: boardSize + 2 * cell, height: boardSize + 2 * cell }} pointerEvents="none">
            <Group transform={[{ translateX: cell }, { translateY: cell }]}>
              <Picture picture={pieces} />
            </Group>
          </Canvas>
        </View>
      </GestureDetector>
      {children ? (
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: boardSize, height: boardSize }, over]} pointerEvents="none">
          {children}
        </Animated.View>
      ) : null}
      {/* A mark goes with its board: it doesn't linger where the board was. */}
      <LayoutAnimationConfig skipExiting>{badge && <Badge {...badge} cell={cell} flipped={flipped} />}</LayoutAnimationConfig>
      {promoting && <PromotionPicker to={promoting.to} color={promoting.color} cell={cell} flipped={flipped} onPick={promoting.done} />}
    </View>
  );
}

/**
 * The dark squares as plain views, under the canvas. A canvas is empty for its first frame, and without
 * these a new board blinked as it slid in.
 */
const PlainSquares = React.memo(function PlainSquares({ cell, dark }: { cell: number; dark: string }) {
  return Array.from({ length: 32 }, (_, i) => {
    const y = i >> 2;
    const x = (i % 4) * 2 + (y % 2 ? 0 : 1);
    return <View key={i} style={{ position: 'absolute', left: x * cell, top: y * cell, width: cell, height: cell, backgroundColor: dark }} />;
  });
});
