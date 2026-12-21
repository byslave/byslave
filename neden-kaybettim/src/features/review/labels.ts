import type { MoveClass } from '@/lib/analysis/types';

export const classLabel: Record<MoveClass, string> = {
  best: 'En iyi',
  good: 'İyi',
  inaccuracy: 'Küçük hata',
  mistake: 'Hata',
  blunder: 'Büyük hata',
};

export const classColor: Record<MoveClass, string> = {
  best: '#7d9a78',
  good: '#8d8a84',
  inaccuracy: '#c4a574',
  mistake: '#d08a45',
  blunder: '#c45c4a',
};
