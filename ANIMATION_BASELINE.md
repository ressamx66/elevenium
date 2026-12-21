# Kervancı animasyon referansı

Bu referans, `1151ecc` sürümündeki oyun kodunu ve görselleri belgeler. Yeni bir animasyon eklendiğinde önceki davranışla karşılaştırmak için kullanılır.

## Karakter hareketi

| Yön | Duruş görseli | Yatay yansıma |
| --- | --- | --- |
| Doğu | `kah01c.png` | Hayır |
| Güneydoğu | `kah01b.png` | Hayır |
| Güney | `kah01a.png` | Hayır |
| Güneybatı | `kah01b.png` | Evet |
| Batı | `kah01c.png` | Evet |
| Kuzeybatı | `kah01d.png` | Evet |
| Kuzey | `kah01e.png` | Hayır |
| Kuzeydoğu | `kah01d.png` | Hayır |

- Karakter yaya durumda 48 piksel yükseklikte çizilir. Yürüyüş 8 kare ve saniyede 12 kare, koşu 8 kare ve saniyede 18 kare kullanır. Hareket durduğunda veya savuruş başladığında adım dizisi ilk kareye döner.
- Doğu ve batı koşusu, yürüyüş karelerini koşu hızında oynatır ve gövdeye koşu eğimi uygular. Diğer yönler hazır koşu dizilerini kullanır.
- Doğu ve batıda eldeki eşya için kare başına ayrı tutuş koordinatları vardır. Diğer yönlerde tutuş, sağ el konumu ile kol ve gövde hareketinden hesaplanır.
- WASD ve ok tuşları aynı yönleri seçer. Yaya temel hız saniyede 130 oyun birimi, Shift çarpanı 1,6'dır. Yaya adım sesi koşarken 1,5 kat hızda oynar.

Görsel referanslar [doğu yürüyüş kareleri](assets/image/kahraman/kah01-walk-east.png), [güneye koşu kareleri](assets/image/kahraman/kah01-run-a.png) ve [doğu yürüyüş önizlemesi](animation-test/preview.html).

## Eylemler ve ses

Süreler eylemin başladığı andan itibaren ölçülür. Oyun, eşiğe ulaştığı ilk güncellemede ilgili işlemi yürütür.

| Eylem | Animasyon süresi | Sonraki eylem aralığı | İşaretler |
| --- | ---: | ---: | --- |
| Balta | 260 ms | Temel 500 ms, bal etkisiyle 400 ms | %52'de toplama. Başarılıysa toplama sesi çalar. |
| Kazma | 320 ms | 500 ms savuruş aralığı | %58'de geçerli hedefte temas sesi ve madencilik başlangıcı. Ürün ve XP, hedefin hesaplanan toplama süresi dolunca verilir. |
| Kılıç | 340 ms | 340 ms | %23'te savuruş sesi, %43'te isabet kontrolü. |
| Yay | 520 ms | 600 ms | %72'de ok bırakılır. Uçuş ve isabet ayrı güncellenir. |
| Mızrak | 390 ms | 500 ms | %24'te saplama sesi, %52'de isabet kontrolü. |
| Kuyuda su içme | 1250 ms | — | %36'da kaldırma biter, %71'de yudum sesi çalar. Susuzluk eylem tamamlanınca güncellenir. |

Balta ve kazma kademeleri aynı aile animasyonunu kullanır ve her kademenin kendi eşya görseli vardır. Sağ el bağlantıları ve çizim dönüşümleri, eylemlerin süre ve temas ayarlarından ayrı tanımlanır. [Oyun kodu](src/games/kervanci/kervanci.js#L673) · [Toplama kuralları](src/games/kervanci/kaynak.js#L195)

## Binek ve binici

- Eşek, at ve deve, yönlerine göre görsel ve eyer konumu seçer. Binici gövdesi eyere bağlanır. Bacakların hayvanın önüne veya arkasına çizilmesi yöne bağlıdır.
- Yön geçişi binek başına 120 ms sürer. Görsel yön geçişin ortasında değişir. Binicinin salınımı ve bineğin adımı hareket mesafesine göre ilerler. [Binek çizimi](src/games/kervanci/kervanci.js#L1410)

## Sonraki değişiklikleri doğrulama

1. Sekiz yönde duruş, yürüme, koşma ve durma geçişlerini kontrol et. Bir eşya kuşanıp eldeki konumunu özellikle doğu ve batıda karşılaştır.
2. Kırsalda balta ve kazmayı hem tek tıklamayla hem basılı tutarak dene. Temas sesi, kaynak azalması ve XP'nin ilgili anda gerçekleştiğini kontrol et.
3. Kılıç, yay, mızrak ve su içmede görsel geçişi, sesi ve oyun etkisini karşılaştır. Binek üzerinde yön değiştirip eyeri ve çizim sırasını incele.
4. `node --test tests/*.test.cjs` komutunu depo kökünde çalıştır. Bu testler oyun kurallarını kontrol eder. Görsel karşılaştırma tarayıcıda yapılır.
