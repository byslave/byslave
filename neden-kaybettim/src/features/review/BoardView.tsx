'use client';

import type { Square } from 'chess.js';
import { Chessboard, type Arrow, type ChessboardOptions } from 'react-chessboard';

type BoardViewProps = {
  fen: string;
  orientation: 'white' | 'black';
  lastFrom: Square | null;
  lastTo: Square | null;
  kingSquare: Square | null;
  arrows?: Arrow[];
};

const LAST_FROM = 'rgba(196, 165, 116, 0.45)';
const LAST_TO = 'rgba(196, 165, 116, 0.78)';
const CHECK_RING = 'inset 0 0 0 3px #a33b32';

export function BoardView({
  fen,
  orientation,
  lastFrom,
  lastTo,
  kingSquare,
  arrows = [],
}: BoardViewProps) {
  const squareStyles: NonNullable<ChessboardOptions['squareStyles']> = {};

  if (lastFrom) squareStyles[lastFrom] = { backgroundColor: LAST_FROM };
  if (lastTo) squareStyles[lastTo] = { backgroundColor: LAST_TO };
  if (kingSquare) {
    squareStyles[kingSquare] = {
      ...squareStyles[kingSquare],
      boxShadow: CHECK_RING,
    };
  }

  const options: ChessboardOptions = {
    id: 'oyun-tahtasi',
    position: fen,
    boardOrientation: orientation,
    allowDragging: false,
    allowDrawingArrows: false,
    showAnimations: true,
    animationDurationInMs: 160,
    showNotation: true,
    arrows,
    squareStyles,
    darkSquareStyle: { backgroundColor: '#6f5b4b' },
    lightSquareStyle: { backgroundColor: '#e8dfd0' },
    darkSquareNotationStyle: { color: '#f3eadf', fontSize: '12px' },
    lightSquareNotationStyle: { color: '#4e3d31', fontSize: '12px' },
    boardStyle: {
      width: '100%',
      borderRadius: '4px',
    },
  };

  return (
    <div className="mx-auto w-full max-w-[min(100%,560px,calc(100dvh-16rem))] lg:max-w-[min(100%,640px,calc(100dvh-12rem))]">
      <Chessboard options={options} />
    </div>
  );
}
