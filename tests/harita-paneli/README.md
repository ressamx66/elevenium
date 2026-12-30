# Kervancı · Bölge atölyesi

## Aşama 6 · Taif’ten Hicaz’a

[Taif seferini aç](taif.html) veya yerel oyunda **Menü → Taif’ten Hicaz’a · Ayrı kayıt** seçeneğini kullan. Aynı tarayıcıda ve aynı adreste ilk açılışta Taif karakterinin bir kopyasıyla şehir merkezinde başlarsın. Ana kayıt ve Hicaz test kaydı ayrı kalır. Sonraki açılışlarda sefer `kervanci.sefer.v1` kaydından devam eder.

1. **S** ile ana yolu güneye takip et. İki kulenin arasında **E** ile **T1 Taif Çevresi**’ne geç. Şehrin batı kapısı da aynı bölgeye çıkar. Doğu kapısından Taif Evleri’ne gidilir.
2. **F9** ile haritada bir bölge seçip **Rotayı izle** düğmesine bas. Sağ üstte sıradaki geçidin yönü görünür. Her geçişi tabelanın yanında **E** ile yap.
3. Odun veya av ürünü topla. **F9 → Taif Şehri → Rotayı izle** ile geri dön. Taif Çevresi’nin batı geçidi şehir surlarının içine açılır.
4. **I** ile çantayı kontrol et. Yenilediğinde karakter, kervan, eşyalar, dirhem ve keşfettiğin bölgeler korunur.

Seferde F7 ve F8 geliştirme panelleri, komutlar ve yay deneme ayarları kapalıdır. Bu araçlar için [Hicaz test dünyasını](hicaz.html) kullan.

## Aşama 5 · Çevre ve zaman

[Hicaz test dünyasını aç](hicaz.html). Oyundayken **F7** tuşuna bas veya sağ üstteki hava düğmesini kullan. **F8** bölge atölyesini, **F9** dünya haritasını açar. Çevre denemelerini tek bir bölgede kayıt bırakmadan yapmak istersen [atölyede](index.html) **Haritada Dene** seçeneğini kullan.

| Deneme | F7 ayarı | Oyunda izle |
| --- | --- | --- |
| Gece yolculuğu | 21.00, Yağmur, Sakin | Kahramanın çevresindeki aydınlık alanı ve azalan görüşü incele. |
| Kum fırtınası | 12.00, Kum fırtınası | Uzak görüş ve hız azalır. Yolculuk sırasında su daha hızlı tükenir. |
| Sel ve su | Vaha veya Kuru Dere, Yağmur, Ani sel | Kıyıda hareket yavaşlar. Suya yaklaşınca **E** ile su iç ve kervanı sula. |
| Kaya düşmesi | Dağlık arazi, Kaya düşmesi | Uçuruma yaklaş. Turuncu halkadan iki saniye içinde çık. İsabet 4 enerji götürür ve iki saniye yavaşlatır. |
| Çekirge sürüsü | Çalılık bir bölge, Çekirge sürüsü | Sürünün geçtiği çalılar tükenir. Ot azaldıkça yenilenme yavaşlar. |
| Göç | Akasya Ovası, Hayvan göçü | **F8 → Davranışları göster** seçeneğiyle otçulların bölge içinde suya veya başka bir otlağa yöneldiğini izle. |
| Yol açma | Açık, Sakin, 1000 geçiş | Mevcut yolun dışına çapraz yürü. Arkanda kervan yolu belirir. F7 ile normal geçiş sayısına dön. |

**Uygula ve dön** seçili ayarları etkinleştirir. **Doğal akışa dön** hava, olay ve mevsimi otomatiğe, saat ve geçiş çarpanlarını 1’e alır. Önceden geçen zaman ve oluşan yollar korunur. Elle yapılan tercihler sayfa yenilenince sıfırlanır. Hicaz’da bunların dünyaya etkisi kaydolur. Taif ana kaydı ayrı kalır.

### Hava, su ve canlılar

- Oyun saatine göre ışık şafakta ve gün batımında kademeli değişir. **Saati ileri al** seçilen vaktin bir sonraki oluşuna ilerler. Normal hızda bir oyun saati beş dakika sürer. 300 kat hızda yaklaşık bir saniye sürer. Hızlandırma takvimi ve iklimi etkiler. Savaş, animasyonlar ve kaynakların gerçek zamanlı sayaçları aynı hızda kalır.
- Bir mevsim yedi oyun günüdür. Bölge seed’i, iklim, arazi ve oyun saati otomatik hava ile olayları belirler. Aynı bölgeye aynı saatte dönmek havayı yeniden seçmez. Hava görüşü, düşmanların fark etme mesafesini, yürüyüşü, su tüketimini ve bitkilerin yeniden yetişmesini etkiler.
- Her bölgenin kendi su rezervi, otlak ve av baskısı vardır. Doğal kaynaktan su almak rezervi 5 puan azaltır. 5 puandan az su kaldığında kaynak kurur. Yağmur ve sel rezervi besler. Kuruyan su yatağı ve uçurumların çarpışma sınırları değişmez. Su göstergesi sıfıra inen kahraman yüzde 20 daha yavaş ilerler.
- Otçullar su ve ot tüketir. Aşırı avlanma ve kıtlık hayvanların geri dönmesini geciktirir. Av baskısı oyun saati başına 2,4 puan azalır. Göç aynı bölge içindedir. Başka bir bölgeye geçtiğinde geride kalan sürülerin hareketi durur. Geri döndüğünde çevre değerleri aradan geçen oyun saatlerine göre güncellenir.

### Dinamik patikalar

Yaya ya da binekli kervanla hareket ederken doğal zemindeki geçişler 24 birimlik hücrelerde tutulur. Kervan tek geçiş sayılır. Bekleme, küçük adımlar ve aynı hücre sınırında gidip gelme yeni geçiş üretmez. Mevcut yollar, su ve uçurumlar korunur.

| Geçiş | Görünüm | En düşük hız |
| --- | --- | --- |
| 50 | Ezilmiş ot | %95 |
| 200 | İnce patika | %100 |
| 500 | Toprak yol | %110 |
| 1000 | Kervan yolu | %120 |

Hız değerleri hava ve susuzluk etkilerinden önce uygulanır. İz iki oyun günü korunur, sonrasında kullanılmadığı her iki günde geçiş ağırlığı yarıya iner. **Dinamik patikalar** kapatılınca izler gizlenir, hız etkisi ve yeni geçiş kaydı durur. Eski izler silinmez. Aşama 4’ten kalan kayıtlara yeni alanlar ilk ziyarette eklenir.

## Aşama 4 · Hicaz yolları

[Hicaz test dünyasını aç](hicaz.html) veya **F8 → Hicaz’a Gir** seçeneğini kullan. Yerel adresin sonuna `?haritaTest=1&dunya=1` ekleyerek de girebilirsin. İlk yolculuk Taif Çevresi’nde başlar. Sonraki girişlerde aynı tarayıcıda son konumuna dönersin. İlk girişte panelde seçtiğin binek ve saat kullanılır.

1. **F9** ile dünya haritasını aç. Yıldız bulunduğun bölgeyi gösterir. Koyu zeminli yer adları keşfedilmiş bölgeleri, kesikli çizgiler keşfi tamamlanmamış yolları gösterir.
2. **Kara Harre** üzerine tıkla. Sağda bölgenin Tier seviyesi, biyomu, güvenliği ve izlenecek geçitler görünür. **Rotayı izle** ile en az geçiş gerektiren yol işaretlenir. Tehlikeli alanlardan kaçınmak istersen ara hedef seçebilirsin.
3. **D** ile doğuya, **A** ile batıya, **W** ile kuzeye, **S** ile güneye yürü. İlk denemede doğu yolunu takip et. Akasya Ovası tabelasındaki halkaya yaklaşınca **E** tuşuna bas. Akasya Ovası’nın batı girişinde belireceksin. Doğuya devam edersen Kuru Dere’den geçerek Kara Harre’ye varırsın.
4. **F9** ile rotanı değiştirebilir veya kaldırabilirsin. Harita açıkken hareket ve savaş durur. **Esc** oyuna döner. **F8** bölge atölyesini açar. Ayarları değiştirip **Ayrı dene** seçersen geçici tek bölge oturumuna geçersin. **Hicaz’a Gir** ile kayıtlı dünyaya geri dönebilirsin.

12 bölge arasında 17 çift yönlü bağlantı var. Bölge adları ve konumları oyun için tasarlandı. Geçitler bölgenin komşularına göre açılır. Erişim noktaları ve yol ağı üretim sırasında ayrılır. Yalnızca oynanan bölgenin arazisi, çarpışmaları ve canlıları çalışır.

| Güvenlik | Örnek bölge | Karşılaşmalar |
| --- | --- | --- |
| Yeşil | T1 Taif Çevresi, T6 Kervan Vahası | Eşkıya yok. Yırtıcılar seyrek ve zayıf. |
| Sarı | T2 Akasya Ovası, T4 Sidr Vadisi | Düşük eşkıya ihtimali. Eşkıya 3 can, 4 hasar. |
| Kırmızı | T4 Kuru Dere, T5 Bakır Tepeleri | Kamp ve pusu ihtimali. Eşkıya 6 can, 8 hasar. |
| Siyah | T7 Sarp Geçit, T8 Kara Harre | Güçlü yırtıcılar ve yoğun pusu. Eşkıya 9 can, 12 hasar. |

Güvenlik, Tier seviyesinden bağımsızdır. Aynı ayarlarda yalnızca güvenliği değiştirmek kaynak seçimini değiştirmez. Kırmızı ve siyah Hicaz bölgelerinin tanımlarında nadir kaynak ağırlığı ayrıca artırıldı. **F8 → Sürüleri Göster** ile eşkıya işaretlerini ve pusu noktalarını inceleyebilirsin. Eşkıyalar kahramanı görüp yaklaşır, kılıçla saldırır ve yenilince dirhem düşürür. Yenilirsen bölgenin merkezine dönersin.

### Dünya kaydı

Tarayıcıdaki `kervanci.hicaz.test.v1` anahtarı ana oyunun `kervanci.taif.v1` kaydından ve atölye ayarlarından ayrıdır. İlerleme yaklaşık saniyede bir, geçişlerde, sekme gizlenirken ve sayfa kapanırken kaydedilir. Son kayıt saatini **F9** ekranında görebilirsin. Başka sekmeden yazılmış daha güncel bir kayıt veya uyumsuz sürüm algılanırsa üzerine yazılmaz.

- Temel arazi sabit seed ve üretim sürümünden oluşturulur. Kayıt, değişen kaynakları ve zamanlayıcılarını, kesilen ağacı, düşen odunları, dirhemleri, yerdeki mızrakları, avı, hayvanları ve eşkıyaları bölgeye göre saklar.
- Konum, keşif, rota, saat, envanter ve binekler bölgeler arasında korunur. Bölgeye dönünce geçen süre yeniden doğuş ve yerdeki ganimet sürelerine yansır. Ayrıldığın bölgedeki canlılar sen yokken dolaşmaz. Devam eden saldırılar geçişte sona erer.
- Yeni bölge eklemek için `hicaz.js` içindeki `sites` listesine benzersiz kimlik, ad, komşu bir sütun ve satır, Tier, biyom, güvenlik, seed ve atlas koordinatlarını ekle. Bitişik hücreler otomatik bağlanır. Yerleşimi değiştiren düzenlemelerde üretim sürümünü ve kayıt uyumluluğunu birlikte ele al.

## Deneme

1. Bu klasördeki [index.html](index.html) dosyasını tarayıcıda aç. Yerel sunucuda oyun adresinin sonuna `?haritaTest=1` ekleyerek de açabilirsin. Uzak sunucuda panel etkinleşmez.
2. Bir biyom seç. Biyom değişince yoğunluklar yeni profilin değerlerine döner. Tier, güvenlik, harita boyutları ve seed bağımsızdır. **Harita Oluştur** önizlemeyi günceller.
3. **Kaynak Dağılımını Göster** ile işaretleri aç. Bir kaynağın tabanına tıklayıp **Haritada Dene** ile hemen yanında başla. Boş bir zemine tıklayarak orayı da başlangıç seçebilirsin. Seçim yapmazsan merkezde başlarsın.
4. Hareket için WASD veya yön tuşlarını kullan. **1** T8 baltayı, **2** T8 kazmayı seçer. Kaynağa yaklaşıp gövdeye veya kayaya doğru sol tuşu basılı tut. **F8** paneli açar ve kapatır.
5. **Aynı Seed ile Yeniden Oluştur** son üretilen ayarları tekrar uygular. **Haritada Dene** ile yeni bir oturum başlat. **Esc** mevcut oturuma döner.

Tek bölge denemesinde Taif kayıt deposu kullanılmaz. Toplanan eşyalar, hasar ve yeniden oluşma sayaçları deneme oturumunun belleğinde durur. Ayarları kaydetmek tarayıcıda yalnızca `kervanci-harita-testi-v1` anahtarını günceller. Dışa aktarılan JSON, önizlemedeki temel haritayı içerir.

## Aşama 3 · Yaban hayatı

**Hızlı deneme** için Dağlık arazi, T6, 2 yol, Kurt, Yaban keçisi ve 21.00 seç. **Harita Oluştur** ve ardından **Sürüleri Göster** düğmesine bas. Bağlantı çizgileri aynı sürüde doğan hayvanları gösterir. İşaretçinin üzerine gelerek türü, Tier seviyesini, sürü büyüklüğünü ve etkin olduğu vakti görebilirsin. Bir hayvana tıklayıp **Haritada Dene** ile yakınında başla. Sağdaki **Davranışları göster** kutusuyla hayvan adlarını ve davranışlarını açabilirsin.

**Avlanma** için 3 ile kılıç, 5 ile yay, 7 ile mızrak seç. Deneme envanterinde 20 ok ve 3 mızrak bulunur. Düşüş bittikten sonra avın 68 birim yakınına gel. Et, ham deri, tüy veya zehir kesesi otomatik olarak envantere aktarılır. Çanta doluysa sığmayan kısım yeniden doğuşa kadar yerde kalır. Yırtıcıların öldürdüğü hayvanlar oyuncuya ganimet vermez. Kahraman yenilince aynı bölgenin merkezine döner ve 6 saniye korunur.

| Deneme | Önerilen ayarlar |
| --- | --- |
| Otlayan ve kaçan sürüler | T4 Akasya ovası, Ceylan, yırtıcı yoğunluğu 0, 06.00 |
| Yırtıcıların avlanması | T4 Sidr vadisi, Tavşan ve Arap parsı, iki yoğunluk da yüksek |
| Güçlü yırtıcı | T6 Akasya ovası, Aslan, 06.00 |
| Gece etkinliği | T6 Dağlık arazi, Kurt, 21.00 |

Tür seçimleri otomatikken biyom profili ve bölgenin Tier seviyesi uygunsa birden fazla tür birlikte doğabilir. T1'de tavşan, ceylan, yaban keçisi, tilki ve akrep uygundur. T2'de geyik, kurt, yılan ve akbaba, T3'te sırtlan, T4'te Arap parsı, T5'te aslan eklenir. Yırtıcıların varsayılan yoğunluğu Tier ile artar. Elle belirlenen yoğunluk bu varsayılanı geçersiz kılar.

Paneldeki harita başlangıç yerleşimini gösterir. F8 ile döndüğünde mevcut oturumun canlı sayıları ayrıca gösterilir. Panel açıkken hareket ve oyun saati durur. Hayvanların durumu tek bölge denemesinde geçicidir, Hicaz’da kaydedilir. Temel yeniden doğuş süresi türüne göre 32–100 saniyedir. Av baskısı ve kıtlık bu süreyi uzatabilir. Aktif bölgede doğum yeri doluysa veya oyuncu 210 birimden yakınsa hayvan bekler. Vakit seçimi oyun saatini, ışığı ve hayvanların etkinliğini etkiler.

## Aşama 2 denemeleri

**Katman** menüsünden doğal görünüm, yükseklik, eğim veya zemin türünü seç. İmlecin altındaki hız ve enerji değerleri haritanın altında görünür. Yükseklik, bölge içinde 0–100 ölçeğinde gösterilir. **Deneme** menüsünden yaya, at, deve, eşek veya üçlü kervan seçebilirsin. Binekteyken **F** ile inip tekrar bin. Sürüş sırasında ekranın üstünde zemin, hız ve enerji katsayıları gösterilir.

| Zemin | Hız | Aynı mesafede enerji maliyeti |
| --- | --- | --- |
| Ana kervan yolu | %120 | %80 |
| Ticaret ve toprak yolu | %110 | %90 |
| Düz arazi, patika, dağ geçidi ve terk edilmiş yol | %100 | %100 |
| Çalılık | %85 | %115 |
| Kumluk | %75 | %130 |
| Kayalık | %65 | %140 |
| Dik yamaç | %50 | %160 |
| Uçurum ve su | Geçilemez | — |

Düz zeminde 100 dünya birimi ilerlemek 1 enerji harcar. Zemin katsayıları karakterin ve bineğin mevcut hızına uygulanır. Hayvana özel ek katsayılar şimdilik nötrdür. Beklerken veya engele dayanırken enerji harcanmaz. Deneme oturumunda enerji sıfıra inince hareket kilitlenmez.

**Yol sayısı** sıfırsa doğal arazide oynanır. Birinci yol batı ve doğu geçitlerini merkeze bağlar. Türü altı seçenekten belirlenebilir. İkinci yol kuzey ve güneye uzanır. Üçüncü ve dördüncü yollar uygun su kaynaklarına, yoksa bölge kenarına gider. Dağlık araziyi 4 yolla dene. Yol genişlikleri özette, hedefler bu satırların üzerinde bekleyince görünür.

Üretim sürümü 4. Aynı ayar ve seed bu sürüm içinde aynı temel haritayı ve başlangıç nüfusunu verir. Bir bölge tanımındaki isteğe bağlı `landmarks` listesi `{type, x, y}` biçiminde şehir, köy, kuyu ve vaha erişim noktaları alır. Tür değerleri `city`, `village`, `well` ve `oasis` olabilir. Bu noktalar birinci yolun güzergâhına dahil edilir. Bina veya yeni bir şehir oluşturulmaz.

## Bölge üretimi

- Bölge verisi kimlik, ad, seed, sürüm, boyut, Tier, biyom, güvenlik, iklim, komşular, giriş ve çıkışlar ile kaynak ve nüfus yerleşimlerini taşır. Kalıcı bölge tanımlarken benzersiz `id` verilebilir. Denemede kimlik biyom, Tier ve seed’den türetilir.
- 12 biyomda koordinata bağlı yumuşak gürültü, suya uzaklık ve iklim birlikte kullanılır. Ağaçlar bitki örtüsüne, kayalar eğim ve taşlığa, cevherler damar biçimindeki alanlara göre yerleşir. Hurma için suya en fazla 390 birim mesafe aranır.
- Yoğunluklar bir milyon dünya pikseli başına üst sınırlardır. Gerçek sayıları alan, boşluklar, su ve Tier uygunluğu belirler. Ağaçların Tier değerleri mevcut odun türlerinden, taş ve madenler mevcut kaynak derecelerinden gelir. Dört kaya türü ve meyve çalısı T1’dir. Madenler T2’de başlar. T1 kaynaklar düşük seviye hedefini tek başına aşarsa uygun üst seviye kaynak sayısına göre kısılır. Nadir kaynak ayarı aynı bantta iki seviye de uygunsa üst seviyenin ağırlığını değiştirir.
- Erişim katmanı 12 birim aralıkla örneklenir. Başlangıçtan gidilebilen hücreleri, kahramanın yarıçapını ve fiziksel kaynak ayak izlerini hesaba katar. Ağaç taçlarının görsel olarak örtüşmesi mümkündür.
- Yükseklik ve eğim katmanlarından arazi maliyeti hesaplanır. A* ile rota bulunur, kıvrımlar yumuşatılır ve yolların çevresi kaynak yerleşiminden önce ayrılır. Su kıyıları ve uçurumların tabanları fiziksel engeldir.

## Dosyalar

| Dosya | Görev |
| --- | --- |
| [cevre.js](../../src/games/kervanci/cevre.js), [patikalar.js](../../src/games/kervanci/patikalar.js) | Hava, takvim, çevresel olaylar, ekosistem, geçiş sayımı ve aşınma |
| [cevre-cizimi.js](../../src/games/kervanci/cevre-cizimi.js) | Işık, atmosfer, mevsimsel otlar, su, çekirgeler, kaya düşmesi ve patika çizimleri |
| [cevre-paneli.js](../../src/games/kervanci/cevre-paneli.js), [cevre-paneli.css](../../src/games/kervanci/cevre-paneli.css) | F7 test kontrolleri ve güncel hava göstergesi |
| [cevre.test.cjs](../cevre.test.cjs) | İklim, olay, patika, göç ve eski kayıt uyumluluğu testleri |
| [hicaz.html](hicaz.html), [hicaz.js](../../src/games/kervanci/hicaz.js) | Dünya girişi, bölge ağı, rotalar ve sürümlü kayıt |
| [dunya-haritasi.js](../../src/games/kervanci/dunya-haritasi.js), [dunya-haritasi.css](../../src/games/kervanci/dunya-haritasi.css) | F9 haritası, keşif, rota seçimi, geçit işaretleri ve kamp çizimleri |
| [bolge-ayarlari.js](../../src/games/kervanci/bolge-ayarlari.js) | Biyom profilleri, yoğunluk üst sınırları, Tier bantları ve doğrulama |
| [bolge-uretimi.js](../../src/games/kervanci/bolge-uretimi.js) | Seed tabanlı yerleşim, mekânsal indeks ve erişim denetimi |
| [arazi.js](../../src/games/kervanci/arazi.js) | Yükseklik, eğim, arazi tipi, hareket, enerji ve engeller |
| [arazi-cizimi.js](../../src/games/kervanci/arazi-cizimi.js) | Önbelleğe alınan arazi çizimi ve inceleme katmanları |
| [yol-uretimi.js](../../src/games/kervanci/yol-uretimi.js) | A* rotaları, yol türleri, erişim noktaları ve kıvrımlar |
| [yaban-hayati.js](../../src/games/kervanci/yaban-hayati.js) | 14 türün özellikleri, biyom tercihleri, yaşam alanları ve sürü yerleşimi |
| [suruler.js](../../src/games/kervanci/suruler.js) | Davranış kararları, avlanma, kaçma, sürüye dönme, ganimet ve yeniden doğuş |
| [yaban-cizimi.js](../../src/games/kervanci/yaban-cizimi.js) | Mevcut animasyonlarla bağlantı ve geçici hayvan çizimleri |
| [yaban-hayati.test.cjs](../yaban-hayati.test.cjs) | Sürü, av, aktivite, çarpışma, toplama, yeniden doğma ve animasyon testleri |
| [harita-testi.js](../../src/games/kervanci/harita-testi.js) | Yerel oturum, başlangıç konumu, binekler ve deneme araçları |
| [harita-paneli.js](../../src/games/kervanci/harita-paneli.js), [harita-paneli.css](../../src/games/kervanci/harita-paneli.css) | Panel, önizleme, istatistikler ve dışa aktarma |
| [Oyun giriş dosyası](../../src/games/kervanci/index.html), [cami.js](../../src/games/kervanci/cami.js) | Betiklerin yüklenmesi ve oyun kaydının ayrılması |
| [kaynak.js](../../src/games/kervanci/kaynak.js), [kervanci.js](../../src/games/kervanci/kervanci.js) | Kaynak kataloğu, toplama, çarpışma, çizim ve hareket bağlantıları |
| [Test girişi](index.html), [bolge-uretimi.test.cjs](../bolge-uretimi.test.cjs) | Yerel başlatıcı ve otomatik testler |

## Doğrulama

Çevre testleri tahminlerin tekrarlanabilirliğini, gece ve mevsimleri, susuzluğu, taşkınları, patika eşiklerini, küçük hareketleri, aşınmayı, kaya düşmesini, çekirgeleri, göçü ve kayıtların yeniden yüklenmesini kapsar. Chrome’da doğal kaynaktan su içme, kaya çarpması, sürü göçü, hızlandırılmış saat, bölge değiştirme ve patikaların kayıttan geri gelmesi denendi.

Hicaz testleri 12 bölgedeki 34 geçiş yönünü, karşı girişleri, güvenlik etkilerini, kayıt izolasyonunu, avın yeniden doğmasını ve ikinci sekmede eski kayıtla yazma girişimini kontrol eder. Tarayıcıda doğu ve kuzey geçişleri, geri dönüş, kayıt yükleme ve T8 eşkıya pususu denendi.

Proje kökünde `node --test tests/*.test.cjs` çalıştır. Testler 12 biyom × 8 Tier için 96 haritada kaynakların bölge seviyesini aşmadığını, fiziksel yerleşim aralıklarını, açık geçitleri ve her kaynağa toplama mesafesinden ulaşılabildiğini doğrular. Aynı ayarlarla tekrar üretim, sıfır yoğunluk, farklı seed, T8 kesim, odun düşmesi, maden, çalı, yeniden oluşma, altı yol türü, engel açıklıkları, bağlantı noktaları, eğim ve enerji de sınanır.

Chrome’da normal oyunun kaydıyla test oturumu karşılaştırıldı. Hareket, sol tuşla ağaç kesimi, devrilme ve odun düşmesi, kazmayla toplama, ayar kaydı ve yükleme, F8 ve JSON çıktısı doğrulandı. Aynı ayarlardan çıkan JSON eşleşti. Ana kayıt değişmedi.

## Görseller

Hava, ışık, mevsimsel bitki örtüsü, sel, kaya düşmesi, çekirgeler ve patikalar Canvas ile çizilir. Bu aşama için ek görsel dosya gerekmez.

Dünya haritasının simgeleri SVG, tabelalar ve geçici kamp çadırları Canvas ile çiziliyor. Eşkıyaların mevcut sekiz yönlü görselleri ve kılıç animasyonları kullanılıyor. Özel bir kamp görseli henüz yok.

Ağaç ve kaynaklar için kullanılan 76 görsel yüklendi. Su ve kuru otlar kodla çiziliyor. Geyik, tilki, pars ve aslan mevcut animasyonlarını kullanıyor. Tavşan, ceylan, yaban keçisi, kurt, sırtlan, yılan, akrep ve akbaba için test haritasında geçici hareketli Canvas çizimleri var. Dört av ürünü için SVG simgeleri eklendi.
