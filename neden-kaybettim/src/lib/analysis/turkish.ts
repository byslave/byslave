const PIECE: Record<string, string> = {
  N: 'At',
  B: 'Fil',
  R: 'Kale',
  Q: 'Vezir',
  K: 'Şah',
};

/** A short Turkish reading of SAN. The original SAN stays available beside it. */
export function sanInTurkish(san: string): string {
  if (san === 'O-O' || san === '0-0') return 'kısa rok';
  if (san === 'O-O-O' || san === '0-0-0') return 'uzun rok';
  const mate = san.endsWith('#');
  const check = san.endsWith('+');
  const body = san.replace(/[+#]/g, '');
  const piece = PIECE[body[0] ?? ''] ?? 'Piyon';
  const rest = piece === 'Piyon' ? body : body.slice(1);
  const capture = rest.includes('x') ? ' alır' : '';
  const square = rest.replace('x', '').replace('=', ' ');
  const suffix = mate ? ', mat' : check ? ', şah' : '';
  return `${piece} ${square}${capture}${suffix}`.replace(/\s+/g, ' ').trim();
}

export function sideName(color: 'w' | 'b'): string {
  return color === 'w' ? 'Beyaz' : 'Siyah';
}

export function phaseName(phase: 'opening' | 'middlegame' | 'endgame'): string {
  if (phase === 'opening') return 'açılışta';
  if (phase === 'endgame') return 'oyun sonunda';
  return 'oyun ortasında';
}
