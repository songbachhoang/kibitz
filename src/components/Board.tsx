"use client";
import { Chessboard, type Arrow } from "react-chessboard";

type Props = {
  fen: string;
  orientation?: "white" | "black";
  arrows?: Arrow[];
  squareStyles?: Record<string, React.CSSProperties>;
  draggable?: boolean;
  onMove?: (from: string, to: string) => boolean;
  onSquareClick?: (square: string) => void;
  id?: string;
};

export const ARROW = { best: "rgba(47,168,102,0.9)", threat: "rgba(255,90,78,0.85)", played: "rgba(26,39,71,0.55)" };

export function Board({ fen, orientation = "white", arrows = [], squareStyles = {}, draggable = false, onMove, onSquareClick, id = "board" }: Props) {
  return (
    <div className="aspect-square w-full overflow-hidden rounded-lg">
      <Chessboard
        options={{
          id,
          position: fen,
          boardOrientation: orientation,
          arrows,
          squareStyles,
          allowDragging: draggable,
          allowDrawingArrows: true,
          clearArrowsOnPositionChange: true,
          animationDurationInMs: 160,
          lightSquareStyle: { backgroundColor: "var(--sq-light)" },
          darkSquareStyle: { backgroundColor: "var(--sq-dark)" },
          lightSquareNotationStyle: { color: "#5f7397", fontWeight: 600 },
          darkSquareNotationStyle: { color: "#eef2fa", fontWeight: 600 },
          onPieceDrop: ({ sourceSquare, targetSquare }) => (targetSquare && onMove ? onMove(sourceSquare, targetSquare) : false),
          onSquareClick: ({ square }) => onSquareClick?.(square),
        }}
      />
    </div>
  );
}

export function lastMoveStyles(uci?: string): Record<string, React.CSSProperties> {
  if (!uci) return {};
  const s = { backgroundColor: "rgba(242, 201, 76, 0.55)" };
  return { [uci.slice(0, 2)]: s, [uci.slice(2, 4)]: s };
}

export function uciArrow(uci: string | undefined, color: string): Arrow[] {
  return uci ? [{ startSquare: uci.slice(0, 2), endSquare: uci.slice(2, 4), color }] : [];
}
