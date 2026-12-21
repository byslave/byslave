# Neden Kaybettim?

Bir satranç partisini yapıştırıp tahta üzerinde hamle hamle gezdiğin web uygulaması. Arayüz Türkçe.

Bu klasör, deponun kökündeki PULSE uygulamasından ayrıdır. PULSE’un komutları bu uygulamayı çalıştırmaz.

## Şu an ne var?

Faz 1:

- PGN yapıştırma
- Geçersiz metin için Türkçe hata
- Tahta, hamle listesi, ileri-geri gezinme
- Koyu ve aydınlık görünüm

Henüz yok: Stockfish, Maia, Lichess, Chess.com, günlük hak, hesap.

## Çalıştırma

Bilgisayarında Node.js 22 veya daha yenisi kurulu olsun. Bu klasörün içinde:

```bash
cd neden-kaybettim
npm install
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini aç.

## Deneme

1. **Örnek partiyi aç** düğmesine bas. Kısa bir mat gelir. Bu gerçek bir oyuncu değil; tahtayı denemek içindir.
2. **Sonraki** ile sona kadar git. Son hamle `Qxf7#` olmalı. Siyah şahın çevresinde kırmızı bir çerçeve görünür.
3. Hamle listesinden `e4` yazısına bas. Tahta o hamleye döner.
4. **Siyahın gözünden** tahtayı çevirir. Ok tuşları da ileri ve geri gider.
5. **Başka parti yapıştır** ile forma dön. Kutuya `merhaba` yazıp **Partiyi aç** de. Türkçe bir hata görmelisin.
6. **Aydınlık görünüm** sayfanın rengini değiştirir. Tahta aynı kalır.

## Kalite

```bash
npm run typecheck
npm run lint
npm test
```

Testler PGN okuma, hatalı metin, rok, terfi ve birden fazla partiyi kapsar.

## Mimari

```
src/app                sayfa kabuğu
src/features/review    tahta, form, hamle listesi
src/lib/pgn            PGN’yi kurallara göre okur (chess.js)
src/lib/engines        sonraki fazların motor sözleşmesi; henüz bağlı değil
```

Kurallar `chess.js` içindedir. Tahta `react-chessboard` çizer ve kendi başına hamle uydurmaz. İleride Stockfish ve Maia, `src/lib/engines/types.ts` içindeki arayüzlerin arkasına, sayfayı kilitlemeyen bir worker olarak eklenecek.

## Lisanslar (Faz 1)

| Parça                       | Sürüm       | Lisans       |
| --------------------------- | ----------- | ------------ |
| Next.js                     | 16.5.3      | MIT          |
| React / React DOM           | 19.3.1      | MIT          |
| chess.js                    | 1.4.0       | BSD-2-Clause |
| react-chessboard            | 5.12.4      | MIT          |
| Tailwind CSS                | 4.3.3       | MIT          |
| TypeScript                  | 5.9.3       | Apache-2.0   |
| ESLint / eslint-config-next | 10 / 16.5.3 | MIT          |
| Prettier                    | 3.10.3      | MIT          |
| Vitest                      | 5.1.2       | MIT          |

Stockfish (GPL-3.0) ve Maia modelleri (GPL-3.0) bu fazda yok. Eklenmeden önce lisans metinleri uygulamada gösterilecek. Bu tablo hukuk danışmanlığı değildir.
