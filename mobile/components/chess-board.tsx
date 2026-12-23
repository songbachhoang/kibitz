import { castled960, castles960, landing } from '@lib/chess960';
import type { Square } from 'chess.js';
import * as React from 'react';
import Board, { type ChessboardProps, type ChessboardRef } from 'react-native-chessboard';

export type { ChessboardRef, MoveResult } from 'react-native-chessboard';

/**
 * The board, for Chess960 too. The library slides the king to the square he was dropped on and takes the
 * rook from the corner; in Chess960 he's dropped on his own rook and both can start anywhere. So after
 * such a castle the position is put on the board as it is, the king sliding to his square.
 */
export default function Chessboard({ ref, onMove, onIllegalMove, ...props }: ChessboardProps & { ref?: React.Ref<ChessboardRef> }) {
  const board = React.useRef<ChessboardRef>(null);
  // The library makes a new handle when the board turns round: always go through the current one.
  React.useImperativeHandle(
    ref,
    () => ({
      move: (m) => board.current!.move(m),
      undo: () => board.current!.undo(),
      highlight: (h) => board.current?.highlight(h),
      resetAllHighlightedSquares: () => board.current?.resetAllHighlightedSquares(),
      resetBoard: (fen, opts) => board.current?.resetBoard(fen, opts),
      getState: () => board.current!.getState(),
    }),
    []
  );
  return (
    <Board
      ref={board}
      {...props}
      onMove={(result) => {
        const { move } = result;
        if (castled960(move)) {
          const { from, to } = move;
          board.current?.resetBoard(move.after, { lastMove: { from, to }, slide: { from, to: landing(move.before, from + to) } });
        }
        onMove?.(result);
      }}
      onIllegalMove={(from, to) => {
        // Dragged to where he castles to, as in ordinary chess: that's castling as well.
        const fen = board.current?.getState().fen ?? '';
        const castle = castles960(fen).find(({ uci }) => uci.startsWith(from) && landing(fen, uci) === to);
        if (castle) board.current?.move({ from, to: castle.uci.slice(2) as Square });
        else onIllegalMove?.(from, to);
      }}
    />
  );
}
