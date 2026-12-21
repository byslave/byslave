import type { PgnErrorCode } from '@/lib/pgn/parsePgn';

export function errorMessage(code: PgnErrorCode): string {
  switch (code) {
    case 'empty':
      return 'Önce bir parti yapıştır.';
    case 'too-long':
      return 'Bu metin tek bir parti için çok uzun. Yalnız bir oyunu yapıştır.';
    case 'no-moves':
      return 'Başlıklar var ama hiç hamle yok.';
    case 'invalid':
      return 'Bu metin okunamadı. Lichess veya Chess.com’da oyunu açıp PGN olarak kopyala, sonra buraya yapıştır.';
  }
}

export function resultLabel(result: string): string {
  switch (result) {
    case '1-0':
      return 'Beyaz kazandı';
    case '0-1':
      return 'Siyah kazandı';
    case '1/2-1/2':
      return 'Berabere';
    default:
      return 'Sonuç yazılmamış';
  }
}

export function playerName(name: string, side: 'white' | 'black'): string {
  const trimmed = name.trim();
  if (trimmed) return trimmed;
  return side === 'white' ? 'Beyaz' : 'Siyah';
}

export function sideLabel(color: 'w' | 'b'): string {
  return color === 'w' ? 'Beyaz' : 'Siyah';
}
