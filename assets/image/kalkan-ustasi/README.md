# Taif Kalkan Ustası

Dükkân `src/games/kervanci/kalkan-ustasi.js` ve `kalkan-ustasi.css` dosyalarıyla çalışır. Gerekli tüm görseller yereldir. Galeri ve malzeme satırları `KervanciKaynak.items` içindeki envanter ikonlarını, dirhem ise Hayvan Pazarı’nın `.stable-coin` simgesini kullanır. Üretim tarifleri ve kalkan istatistikleri `kaynak.js` dosyasından okunur.

| Mevcut dosya | Ölçü | Kullanım |
| --- | --- | --- |
| `atolye-arkaplan.webp` | 2172 × 724 | Usta, çekiç, kalkanlar, örs ve ocak tek panoramadadır. Sol portre ve sağ manzara aynı görselden ayrı hizalanır. |
| `cekic.svg` | 110 × 110 | Darbe yüzeyi soldadır. Sapın altındaki dönme noktası %84, %84. |
| `kose.svg` | 48 × 48 | Üst seviye çerçevelerde metal işlemeli köşe maskesi. |
| `deri.svg` | 180 × 180 | Tekrarlanan deri dokusu. |
| `yuzey.svg` | 256 × 256 | Tekrarlanan ahşap damarları. |

## İsteğe bağlı görsel değişimleri

Eksik zorunlu dosya yok. İleride detayları ayrı resimlerle değiştirmek için aşağıdaki ölçüler önerilir.

| Dosya adı | Önerilen boyut | CSS karşılığı |
| --- | --- | --- |
| `cekic.png` | 330 × 330, şeffaf | `.ks-mallet` görselinin kaynağı. Dönme noktasını koruyun. |
| `uretim-tezgahi.webp` | 540 × 75, şeffaf | `.ks-stage::after` içinde çizilen ahşap tabla. |
| `cerceve-t1.webp` … `cerceve-t8.webp` | 480 × 720, şeffaf orta bölüm | Her seviyenin `.ks-card[data-tier]` çerçevesi. Köşelerin bozulmaması için dokuz dilimli yerleşim uygundur. |
| `kalkan-ustasi.webp` | 640 × 640, şeffaf | `.ks-banner::before` için ayrı portre. Bu durumda arka plandaki mevcut portreyi kaldırın. |

## Görsel üretim metni

Panorama yerleşik ImageGen aracıyla üretildi ve WebP biçimine dönüştürüldü. Çekiç, köşe ve dokular SVG olarak çizildi.

Create one extra-wide panoramic banner painting, 3:1 landscape aspect, premium hand-painted semi-realistic historical RPG environment art. This is a header cropped to a very shallow panorama so compose ALL important elements in the middle horizontal band between 25% and 75% height. Setting: inside a shield maker's workshop in seventh-century Taif, Hijaz, Arabia. At the FAR LEFT ONLY (head centered at 11% of frame width and 45% of frame height), a single dignified muscular Arabian craftsman age 52, kind weathered face in three-quarter view looking toward viewer, dark salt-and-pepper beard, ivory linen turban, worn dark leather apron over ochre tunic, firmly holding a blacksmith's iron hammer upright by his shoulder. Show both his full turban and hammer head. Strong, readable iconic portrait. His head including turban and beard about ONE THIRD of full image height. Leave the area 22%-51% width quiet, dark walnut, shaded mud brick wall with rough timber posts for game interface text added later. RIGHT HALF: lavishly detailed round bronze-bossed wooden and dark leather shields of different sizes hanging on rustic timber beams against baked earth and stone walls, incised geometric edging, scattered hand tools on rough wooden workbench, dark iron anvil, a small glowing stone forge with bright visible orange flames at 73% width and mid-height, drifting sparks, reflected copper warmth. Rich dramatic chiaroscuro. Warm amber rim light on the artisan, atmospheric smoke and tactile detail. Painterly brushwork, high contrast, cinematic game key art, not a photograph. No text or lettering anywhere, no symbols of religion, no UI, no border, no European heraldry, no plate armor, no modern items. Full bleed.
