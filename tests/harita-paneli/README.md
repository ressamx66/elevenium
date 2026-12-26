# Kervancı · Bölge atölyesi

## Deneme

1. Bu klasördeki [index.html](index.html) dosyasını tarayıcıda aç. Yerel sunucuda oyun adresinin sonuna `?haritaTest=1` ekleyerek de açabilirsin. Uzak sunucuda panel etkinleşmez.
2. Bir biyom seç. Biyom değişince yoğunluklar yeni profilin değerlerine döner. Tier, güvenlik, harita boyutları ve seed bağımsızdır. **Harita Oluştur** önizlemeyi günceller.
3. **Kaynak Dağılımını Göster** ile işaretleri aç. Bir kaynağın tabanına tıkla ve **Haritada Dene** ile hemen yanında başla. Boş alana tıklarsan merkezden başlarsın.
4. Hareket için WASD veya yön tuşlarını kullan. **1** T8 baltayı, **2** T8 kazmayı seçer. Kaynağa yaklaşıp gövdeye veya kayaya doğru sol tuşu basılı tut. **F8** paneli açar ve kapatır.
5. **Aynı Seed ile Yeniden Oluştur** son üretilen ayarları tekrar uygular. **Haritada Dene** ile yeni bir oturum başlat. **Esc** mevcut oturuma döner.

Test sırasında Taif kayıt deposu kullanılmaz. Toplanan eşyalar, hasar ve yeniden oluşma sayaçları deneme oturumunun belleğinde durur. Ayarları kaydetmek tarayıcıda yalnızca `kervanci-harita-testi-v1` anahtarını günceller. Dışa aktarılan JSON, önizlemedeki temel haritayı içerir.

## Aşama 1 kapsamı

- Bölge verisi kimlik, ad, seed, sürüm, boyut, Tier, biyom, güvenlik, iklim, komşular, giriş ve çıkışlar ile kaynak ve nüfus yerleşimlerini taşır. Kalıcı bölge tanımlarken benzersiz `id` verilebilir. Denemede kimlik biyom, Tier ve seed’den türetilir.
- 12 biyomda koordinata bağlı yumuşak gürültü, suya uzaklık ve iklim birlikte kullanılır. Ağaçlar bitki örtüsüne, kayalar eğim ve taşlığa, cevherler damar biçimindeki alanlara göre yerleşir. Hurma için suya en fazla 390 birim mesafe aranır.
- Yoğunluklar bir milyon dünya pikseli başına üst sınırlardır. Gerçek sayıları alan, boşluklar, su ve Tier uygunluğu belirler. Ağaçların Tier değerleri mevcut odun türlerinden, taş ve madenler mevcut kaynak derecelerinden gelir. Dört kaya türü ve meyve çalısı T1’dir. Madenler T2’de başlar. T1 kaynaklar düşük seviye hedefini tek başına aşarsa uygun üst seviye kaynak sayısına göre kısılır. Nadir kaynak ayarı aynı bantta iki seviye de uygunsa üst seviyenin ağırlığını değiştirir.
- Erişim katmanı 12 birim aralıkla örneklenir. Başlangıçtan gidilebilen hücreleri, kahramanın yarıçapını ve fiziksel kaynak ayak izlerini hesaba katar. Ağaç taçlarının görsel olarak örtüşmesi mümkündür.
- Zemin, su işaretleri ve açık yol koridorları kaynak yerleşimini değerlendirmek içindir. Nüfus katmanı planlanan konumları gösterir. Araziye bağlı hareket ve rotalama, hayvan davranışları, bölge geçişleri, güvenliğin oynanışa etkisi ve kalıcı dünya sonraki aşamalara aittir.

## Dosyalar

| Dosya | Görev |
| --- | --- |
| [bolge-ayarlari.js](../../src/games/kervanci/bolge-ayarlari.js) | Biyom profilleri, yoğunluk üst sınırları, Tier bantları ve doğrulama |
| [bolge-uretimi.js](../../src/games/kervanci/bolge-uretimi.js) | Seed tabanlı yerleşim, mekânsal indeks ve erişim denetimi |
| [harita-testi.js](../../src/games/kervanci/harita-testi.js) | Yerel oturum, test araçları ve zemin çizimi |
| [harita-paneli.js](../../src/games/kervanci/harita-paneli.js), [harita-paneli.css](../../src/games/kervanci/harita-paneli.css) | Panel, önizleme, istatistikler ve dışa aktarma |
| [Oyun giriş dosyası](../../src/games/kervanci/index.html), [cami.js](../../src/games/kervanci/cami.js) | Betiklerin yüklenmesi ve oyun kaydının ayrılması |
| [kaynak.js](../../src/games/kervanci/kaynak.js), [kervanci.js](../../src/games/kervanci/kervanci.js) | Kaynak kataloğu, toplama, çarpışma, çizim ve hareket bağlantıları |
| [Test girişi](index.html), [bolge-uretimi.test.cjs](../bolge-uretimi.test.cjs) | Yerel başlatıcı ve otomatik testler |

## Doğrulama

Proje kökünde `node --test tests/*.test.cjs` ile 71 test geçti. Yeni testler 12 biyom × 8 Tier için 96 haritada kaynakların bölge seviyesini aşmadığını, fiziksel yerleşim aralıklarını, açık geçitleri ve her kaynağa toplama mesafesinden ulaşılabildiğini doğrular. Aynı ayarlarla tekrar üretim, sıfır yoğunluk, farklı seed, T8 kesim, odun düşmesi, maden, çalı ve yeniden oluşma da sınanır.

Chrome’da normal oyunun kaydıyla test oturumu karşılaştırıldı. Hareket, sol tuşla ağaç kesimi, devrilme ve odun düşmesi, kazmayla toplama, ayar kaydı ve yükleme, F8 ve JSON çıktısı doğrulandı. Aynı ayarlardan çıkan JSON eşleşti. Ana kayıt değişmedi.

## Görseller

Aşama 1’de kullanılan kaynaklar için eksik görsel saptanmadı. Tarayıcıda kaynak, ağaç, devrilme ve kütük için yüklenen 76 görselin tümü açıldı. Su noktaları ve kuru otlar kodla çiziliyor. İlerideki hayvan aşaması için mevcut hayvan klasöründe tavşan, ceylan, yaban keçisi, kurt, sırtlan, yılan, akrep ve akbaba için ayrı animasyon setleri bulunamadı.
