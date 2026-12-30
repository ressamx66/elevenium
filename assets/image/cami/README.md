# Taif Camisi görselleri

Tüm görseller bu klasörden yerel olarak yüklenir. Ek bir harici dosya gerekmez. Aynı ad ve oranlarla değiştirilen görselleri `src/games/kervanci/cami.css` kullanır.

| Dosya | Önerilen ölçü | Kullanım |
| --- | --- | --- |
| `ic-mekan.webp` | 1536 × 1024 | Namaz ve dua panellerinin arka planı. Vakte göre CSS ışık katmanı uygulanır. |
| `vakitler.webp` | 768 × 1152 | Yukarıdan aşağıya eşit beş şerit. Sabah, öğle, ikindi, akşam ve yatsı kartlarında kullanılır. |
| `dua.webp` | 384 × 384, şeffaf | Dua ekranında 130 × 130 piksel gösterilen eller. |
| `kandil.webp` | 256 × 131, şeffaf | Günlük beş kandil ve ekstra dua kandili. Alev CSS ile sol uçtaki fitile eklenir. |
| `kose.svg` | 80 × 80 görünüm alanı | Çerçevenin dört köşesinde döndürülür. |
| `ayrac.svg` | 150 × 24 görünüm alanı | Başlıkların iki yanındaki altın işlemeler. |
| `doku.svg` | 64 × 64 | Tekrarlanan yüzey deseni. |

Kartlardaki güneş ve hilalin kadrajdaki konumu `cami.js` içindeki `cards()` işlevinden ayarlanır. Kandilin fitil konumu değişirse `.mosque-flame` konumunu güncelleyin. Özellik simgeleri ve renkleri HUD ile aynı `ibadet.js` verilerinden gelir.

## Görsel üretim metinleri

Dört resim yerleşik ImageGen aracıyla üretildi ve oyun için WebP biçimine dönüştürüldü. Geometrik süslemeler SVG ile çizildi.

### vakitler.webp

Create ONE tall portrait 2:3 illustration atlas for a historical RPG. EXACTLY FIVE edge-to-edge landscape paintings STACKED VERTICALLY, precisely equal heights each 20% of canvas. No gutters, no lines, no border, NO TEXT, no labels. Each spans entire width. Each is a very wide panorama with the horizon at 65% within its strip. Seen from the valley of Taif in the 7th century Hijaz. Rich semi-realistic, exquisitely hand-painted matte painting, textured rocky mountains layered into atmospheric distance, desert date palms around small clusters of mud-brick dwellings, dust and light. Each strip is its OWN sky and landscape, bold clear celestial focal points and clear time differences, similar camera in each but varied composition. 1 TOP: luminous pale blue dawn with soft rose streaks of high cloud and dusty blue mountain peaks in mist. 2 SECOND: bright midday big glowing white sun in clear azure sky, sunlit pale ocher landscape and green palms. 3 THIRD: golden afternoon, low yellow sun, long shadows in richly golden yellow dunes. 4 FOURTH: blazing vermilion crimson and pink sunset with a deep orange sun on horizon and striking black silhouettes of palm trees framing it. 5 BOTTOM: indigo and deep blue starry sky, clear luminous slim crescent moon above moonlit mountains. No modern buildings, no domes, no people, no writing. Exactly five separate wide strips.

### ic-mekan.webp

Landscape wide 3:2 cinematic atmospheric environment art for premium historical 2D RPG, realistic traditional gouache painting. Inside a humble 7th century open-sided Hijaz prayer hall at Taif. Symmetrical perspective looking along woven palm mats to a plain dark warm earthen plaster back wall, long palm trunk pillars in shadow framing both edges, dark rustic flat wooden beams and palm thatch ceiling. Very warm pockets of light from small simple ancient clay oil lamps with visible flames in wall recesses and on the floor on BOTH far sides around mid-height. Glimpses of palm fronds in deep teal twilight through side openings. Deep walnut brown shadows, glowing amber highlights, peaceful atmosphere, detailed tactile realism. Middle of composition is dim, plain, quiet and uncluttered for interface. No people, no text, no decorative designs, no modern furnishings, no glass, no arches, no dome, no minarets, no mihrab, no Ottoman architectural elements.

### dua.webp

Square, transparent background. An isolated premium historical RPG item icon. Two anatomically correct open cupped hands raised side by side in Muslim dua supplication, viewed by the person praying, palms facing viewer and upwards, relaxed fingers pointing up close together, thumbs to the outside. Two separate hands, each with five fingers. Both wrists emerge from short visible folds of deep emerald linen sleeves with gold embroidered trim. Soft warm amber light on olive skin, detailed painterly naturalistic illustration, delicate gold rim light, silhouette readable at 130px. Balanced, centered, hands fill canvas, no text, no frame, no particles, no objects or background.

### kandil.webp

Isolated single small ancient historical Arabian bronze oil lamp with NO flame, as an intricate semi-realistic hand-painted game inventory icon, transparent background. A shallow antique burnished brass oil lamp from 7th century Arabia viewed from side and slightly above, a low round elliptical bowl with a small ornate ring handle on the right, one SHORT spout on left with a thick dark short unlit wick on its tip, small raised foot. Subtle engraved geometric diamond brass inlay bands across the bowl. Golden metallic edge highlights, dimensional dark bronze shadows, tactile detailing. Low wide compact silhouette, centered, fills landscape frame. Unlit. No lid. No flame, smoke, text, glow, ground or shadow.
