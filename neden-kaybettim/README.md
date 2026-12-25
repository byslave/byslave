# Neden Kaybettim?

Bir satranç partisini açıp kaybın hangi hamlede büyüdüğünü gösteren web uygulaması. Arayüz Türkçe. Puanlar tarayıcıda, Stockfish ile hesaplanır.

Bu klasör, deponun kökündeki PULSE uygulamasından ayrıdır. PULSE’un komutları bu uygulamayı çalıştırmaz.

## Ne var?

- PGN yapıştırma ve geçersiz metin için Türkçe hata
- Chess.com kullanıcı adını ekleyip herkese açık son oyunlardan birini seçme. Şifre istenmez. Chess.com ile giriş, Chess.com uygulamayı onaylayınca eklenebilir
- Lichess kullanıcı adıyla son herkese açık oyunları getirme
- Tahta, hamle listesi, puan çubuğu, puan grafiği
- PGN dosyası yükleme
- Stockfish ile hamle sınıfları: en iyi, iyi, küçük hata, hata, büyük hata
- Seçilen seviyede Maia karşılaştırması. Maia da aynı hatayı oynuyorsa bu, o seviyede sık görülen bir hata olarak yazılır
- Kaybeden taraf için en fazla 5 kritik an ve şablon Türkçe açıklama
- Günde 2 ücretsiz inceleme. `players.plan` alanı `free` veya `paid`. Ücretli planda sınır yok; ödeme ekranı yok
- Koyu ve aydınlık görünüm

Yok: çok oyunluk zayıf yön raporu, antrenman, pano, gerçek bir dil modeli.

## Çalıştırma

Node.js 22 veya daha yenisi. Bu klasörün içinde:

```bash
cd neden-kaybettim
npm install
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini aç.

Yerelde veritabanı, klasördeki `.pglite` dosyasıdır. Yayınlanmış uygulamada Postgres kullanılır (`cursor-app.json`). `DATABASE_URL` yayın ortamında verilir; istemciye konmaz.

## Deneme

1. **Örnek partiyi aç**. Bu gerçek bir oyuncu değil; kısa bir mattır. Motor bitince sağda siyahın büyük hatası görünür. Yeşil ok, motorun o anda oynayacağı hamledir.
2. Seviye kutusundan bir puan seç. Biraz sonra “Maia … oynardı” cümlesi gelir. Seviyeyi değiştirmek günlük hakkı yeniden düşürmez.
3. **Siyahı incele / Beyazı incele** motoru yeniden çalıştırmaz.
4. Hamle listesinde renk, sınıfı gösterir. Grafikteki bir çubuğa basınca tahta o ana gider.
5. **Başka parti yapıştır** ile forma dön. **PGN dosyası seç** ile bir `.pgn` dosyası aç. Kutuya `merhaba` yazınca Türkçe bir hata görmelisin.
6. **Chess.com hesabını ekle** bölümüne kullanıcı adını yaz. Liste gelince bir oyuna bas. Sayfayı yenileyince aynı hesap durur. Lichess için ayrı kutuyu kullan.
7. Aynı gün üçüncü incelemede “Bugün 2 ücretsiz inceleme hakkın doldu.” yazısı çıkar. Tahtayı yine gezebilirsin; motor çalışmaz.

## Kalite

```bash
npm run typecheck
npm run lint
npm test
```

## Mimari

```
src/app                 sayfa ve API (inceleme hakkı, Lichess, Chess.com, Maia modeli)
src/features/review     tahta, açıklama, içe aktarma
src/lib/pgn             PGN okuma (chess.js)
src/lib/analysis        puan eğrisi, sınıf, Türkçe şablon
src/lib/engines         Stockfish ve Maia worker’ları
src/lib/quota           İstanbul günü ve günlük hak
src/lib/api             dış yanıtların Zod şeması
migrations              players ve review_usage
```

Hamle sınıfı Lichess kazanma yüzdesini kullanır. Eğri `50 + 50 * (2 / (1 + exp(-0.00368208 * cp)) - 1)`, cp ±1000 ile sınırlı. Küçük hata 10, hata 20, büyük hata 30 puanın üstüdür. Motorun kendi hamlesi, puan biraz oynasa da “en iyi”dir. “Parlak” sınıfı yok.

Açılış ilk 20 yarı hamledir. Oyun sonu, vezirler yokken malzeme 20 veya daha azsa, ya da toplam malzeme 14 veya daha azsa başlar (vezir 9, kale 5, fil 3, at 3, piyon 1).

`explainMoments` ileride bir dil modeliyle değiştirilecek dikiştir. Metin yalnız gerçekten oynanan hamleyi ve motorun yasal önerisini adlandırır.

Stockfish tek iş parçacıklı Lite sürümdür. Derinlik 14, her konum en fazla 1 saniye. Sayfa kilitlenmez. Günlük hak dolmadan motor başlamaz. Hak sunucuda, oyuncunun `sub` değeri ve yayın aşamasıyla sayılır; `sub` ekranda gösterilmez.

Lichess ve Chess.com istekleri sunucudan, teker teker gider. 429 olursa kullanıcı bekler; istek 60 saniye tutulmaz. Yalnız standart oyunlar alınır.

## Lisanslar

| Parça            | Sürüm     | Lisans       |
| ---------------- | --------- | ------------ |
| Next.js          | 16.5.3    | MIT          |
| React            | 19.3.1    | MIT          |
| chess.js         | 1.4.0     | BSD-2-Clause |
| react-chessboard | 5.12.4    | MIT          |
| Tailwind CSS     | 4.3.3     | MIT          |
| Stockfish        | 19        | GPL-3.0      |
| stockfish.js     | 19.0.2    | GPL-3.0      |
| Maia modelleri   | 1100–1900 | GPL-3.0      |
| ONNX Runtime Web | 1.31      | MIT          |
| Zod              | 4         | MIT          |
| pg               | 8         | MIT          |
| PGlite           | 0.6       | Apache-2.0   |

Stockfish kaynak kodu: https://github.com/official-stockfish/Stockfish. Lite ikili `public/stockfish` altındadır; tam ağ (büyük wasm) depoya konmaz. Maia ağırlıkları CSSLab’indir, GPL-3.0’dır ve tarayıcı seçilen seviyeyi `/api/maia` üzerinden alır; modeller depoya konmaz. Başlangıç konumunda Maia-1500 sırası `e2e4`, `d2d4`, `c2c4` olarak doğrulandı. Chess.com ile bir bağ yoktur. Bu tablo hukuk danışmanlığı değildir.
