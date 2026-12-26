# Kervancı · Bölge atölyesi

## Deneme

1. Bu klasördeki [index.html](index.html) dosyasını tarayıcıda aç. Yerel sunucuda oyun adresinin sonuna `?haritaTest=1` ekleyerek de açabilirsin. Uzak sunucuda panel etkinleşmez.
2. Bir biyom seç. Biyom değişince yoğunluklar yeni profilin değerlerine döner. Tier, güvenlik, harita boyutları ve seed bağımsızdır. **Harita Oluştur** önizlemeyi günceller.
3. **Kaynak Dağılımını Göster** ile işaretleri aç. Bir kaynağın tabanına tıklayıp **Haritada Dene** ile hemen yanında başla. Boş bir zemine tıklayarak orayı da başlangıç seçebilirsin. Seçim yapmazsan merkezde başlarsın.
4. Hareket için WASD veya yön tuşlarını kullan. **1** T8 baltayı, **2** T8 kazmayı seçer. Kaynağa yaklaşıp gövdeye veya kayaya doğru sol tuşu basılı tut. **F8** paneli açar ve kapatır.
5. **Aynı Seed ile Yeniden Oluştur** son üretilen ayarları tekrar uygular. **Haritada Dene** ile yeni bir oturum başlat. **Esc** mevcut oturuma döner.

Test sırasında Taif kayıt deposu kullanılmaz. Toplanan eşyalar, hasar ve yeniden oluşma sayaçları deneme oturumunun belleğinde durur. Ayarları kaydetmek tarayıcıda yalnızca `kervanci-harita-testi-v1` anahtarını günceller. Dışa aktarılan JSON, önizlemedeki temel haritayı içerir.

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

Üretim sürümü 2 oldu. Aynı ayar ve seed sürüm 2 içinde aynı haritayı verir. Önceki sürümün yerleşimleri değişebilir. Bir bölge tanımındaki isteğe bağlı `landmarks` listesi `{type, x, y}` biçiminde şehir, köy, kuyu ve vaha erişim noktaları alır. Tür değerleri `city`, `village`, `well` ve `oasis` olabilir. Bu noktalar birinci yolun güzergâhına dahil edilir. Bina veya yeni bir şehir oluşturulmaz.

## Bölge üretimi

- Bölge verisi kimlik, ad, seed, sürüm, boyut, Tier, biyom, güvenlik, iklim, komşular, giriş ve çıkışlar ile kaynak ve nüfus yerleşimlerini taşır. Kalıcı bölge tanımlarken benzersiz `id` verilebilir. Denemede kimlik biyom, Tier ve seed’den türetilir.
- 12 biyomda koordinata bağlı yumuşak gürültü, suya uzaklık ve iklim birlikte kullanılır. Ağaçlar bitki örtüsüne, kayalar eğim ve taşlığa, cevherler damar biçimindeki alanlara göre yerleşir. Hurma için suya en fazla 390 birim mesafe aranır.
- Yoğunluklar bir milyon dünya pikseli başına üst sınırlardır. Gerçek sayıları alan, boşluklar, su ve Tier uygunluğu belirler. Ağaçların Tier değerleri mevcut odun türlerinden, taş ve madenler mevcut kaynak derecelerinden gelir. Dört kaya türü ve meyve çalısı T1’dir. Madenler T2’de başlar. T1 kaynaklar düşük seviye hedefini tek başına aşarsa uygun üst seviye kaynak sayısına göre kısılır. Nadir kaynak ayarı aynı bantta iki seviye de uygunsa üst seviyenin ağırlığını değiştirir.
- Erişim katmanı 12 birim aralıkla örneklenir. Başlangıçtan gidilebilen hücreleri, kahramanın yarıçapını ve fiziksel kaynak ayak izlerini hesaba katar. Ağaç taçlarının görsel olarak örtüşmesi mümkündür.
- Yükseklik ve eğim katmanlarından arazi maliyeti hesaplanır. A* ile rota bulunur, kıvrımlar yumuşatılır ve yolların çevresi kaynak yerleşiminden önce ayrılır. Su kıyıları ve uçurumların tabanları fiziksel engeldir. Nüfus katmanı planlanan konumları gösterir. Hayvan davranışları, bölge geçişleri, güvenliğin oynanışa etkisi ve kalıcı dünya sonraki aşamalara aittir.

## Dosyalar

| Dosya | Görev |
| --- | --- |
| [bolge-ayarlari.js](../../src/games/kervanci/bolge-ayarlari.js) | Biyom profilleri, yoğunluk üst sınırları, Tier bantları ve doğrulama |
| [bolge-uretimi.js](../../src/games/kervanci/bolge-uretimi.js) | Seed tabanlı yerleşim, mekânsal indeks ve erişim denetimi |
| [arazi.js](../../src/games/kervanci/arazi.js) | Yükseklik, eğim, arazi tipi, hareket, enerji ve engeller |
| [arazi-cizimi.js](../../src/games/kervanci/arazi-cizimi.js) | Önbelleğe alınan arazi çizimi ve inceleme katmanları |
| [yol-uretimi.js](../../src/games/kervanci/yol-uretimi.js) | A* rotaları, yol türleri, erişim noktaları ve kıvrımlar |
| [harita-testi.js](../../src/games/kervanci/harita-testi.js) | Yerel oturum, başlangıç konumu, binekler ve deneme araçları |
| [harita-paneli.js](../../src/games/kervanci/harita-paneli.js), [harita-paneli.css](../../src/games/kervanci/harita-paneli.css) | Panel, önizleme, istatistikler ve dışa aktarma |
| [Oyun giriş dosyası](../../src/games/kervanci/index.html), [cami.js](../../src/games/kervanci/cami.js) | Betiklerin yüklenmesi ve oyun kaydının ayrılması |
| [kaynak.js](../../src/games/kervanci/kaynak.js), [kervanci.js](../../src/games/kervanci/kervanci.js) | Kaynak kataloğu, toplama, çarpışma, çizim ve hareket bağlantıları |
| [Test girişi](index.html), [bolge-uretimi.test.cjs](../bolge-uretimi.test.cjs) | Yerel başlatıcı ve otomatik testler |

## Doğrulama

Proje kökünde `node --test tests/*.test.cjs` çalıştır. Testler 12 biyom × 8 Tier için 96 haritada kaynakların bölge seviyesini aşmadığını, fiziksel yerleşim aralıklarını, açık geçitleri ve her kaynağa toplama mesafesinden ulaşılabildiğini doğrular. Aynı ayarlarla tekrar üretim, sıfır yoğunluk, farklı seed, T8 kesim, odun düşmesi, maden, çalı, yeniden oluşma, altı yol türü, engel açıklıkları, bağlantı noktaları, eğim ve enerji de sınanır.

Chrome’da normal oyunun kaydıyla test oturumu karşılaştırıldı. Hareket, sol tuşla ağaç kesimi, devrilme ve odun düşmesi, kazmayla toplama, ayar kaydı ve yükleme, F8 ve JSON çıktısı doğrulandı. Aynı ayarlardan çıkan JSON eşleşti. Ana kayıt değişmedi.

## Görseller

Aşama 1’de kullanılan kaynaklar için eksik görsel saptanmadı. Tarayıcıda kaynak, ağaç, devrilme ve kütük için yüklenen 76 görselin tümü açıldı. Su noktaları ve kuru otlar kodla çiziliyor. İlerideki hayvan aşaması için mevcut hayvan klasöründe tavşan, ceylan, yaban keçisi, kurt, sırtlan, yılan, akrep ve akbaba için ayrı animasyon setleri bulunamadı.
