import type { PieceCode } from '@/components/board/geometry';
import type { ImageSourcePropType } from 'react-native';

/** One picture per piece, for lists, cards and the promotion picker. */
export const PIECE_IMAGE: Record<PieceCode, ImageSourcePropType> = {
  wp: require('@/assets/pieces/wp.png'),
  wn: require('@/assets/pieces/wn.png'),
  wb: require('@/assets/pieces/wb.png'),
  wr: require('@/assets/pieces/wr.png'),
  wq: require('@/assets/pieces/wq.png'),
  wk: require('@/assets/pieces/wk.png'),
  bp: require('@/assets/pieces/bp.png'),
  bn: require('@/assets/pieces/bn.png'),
  bb: require('@/assets/pieces/bb.png'),
  br: require('@/assets/pieces/br.png'),
  bq: require('@/assets/pieces/bq.png'),
  bk: require('@/assets/pieces/bk.png'),
};
