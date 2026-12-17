# Kervancı animasyon planı

Kervancı'nın çalışan animasyonları bu planın görsel ve davranışsal referansıdır. Bekleme pozları, sekiz yönlü yürüme ve koşma, saç hareketi, balta vuruşu ve kılıç savuruşu bugünkü görünüm, hız ve kontrolleriyle korunur. Mimari geçiş, yeni animasyonlar eklendikçe küçük adımlarla yapılır.

## Mevcut referans

- [Oyun çizimi ve eylem zamanlaması](src/games/kervanci/kervanci.js), yönlere göre karakter karelerini seçer. Balta ve kılıcın sağ el bağlantısını, gövde hareketini ve eylem aşamalarını yönetir.
- [Kaynak toplama ayarları](src/games/kervanci/kaynak.js), toplama vuruşları arasında en az 500 ms olmasını sağlar. Başarılı toplama ve ilgili ses, balta animasyonunun temas anına bağlıdır.
- Oyun hazır PNG karelerini ve Canvas dönüşümlerini kullanır. Saç ve uzuv hareketlerinin bir kısmı karelere işlenmiştir. Ayrı katman gerektiren hareketler, ihtiyaç oldukça mevcut karelerle birlikte kullanılabilir.

## Mimari hedef

- **Merkezi animasyon tanımları.** Bekleme, yürüme, koşma ve eylemler için yön eşlemesi, kare sayısı, hız, döngü ve varsa temas ya da ses işaretleri tanımlanır. Çizim bu tanımları okur, oyun kuralları temas işaretinde ilgili eylemi işler.
- **Merkezi ekipman ve tutuş noktaları.** Her ekipman görselini, el bağlantısını, tutuş koordinatını, dönüş açısını, yansımasını ve çizim katmanını tanımlar. Yön veya eyleme özel ayarlar gerektiğinde tanıma eklenir. Balta ve kılıcın mevcut tutuşları geçiş için referanstır.
- **Karakter ve hayvan başına durum.** Ortak tanımlar tekrar kullanılabilir. Her varlık kendi yönünü, etkin animasyonunu, zamanını ve tetiklenmiş işaretlerini tutar. Oyuncu, eşek, at ve deve birbirinden bağımsız hareket eder.
- **Yön bazlı çizim katmanları.** Yön ve poz, başın, saçın, gövdenin, omzun, kolun, elin, bacakların ve eldeki eşyanın çizim sırasını belirleyebilir. Katmanlar ihtiyaç duyulan pozlarda ayrılır.
- **Binici ve binek bağlantıları.** Binek tanımı yön ve kareye göre eyer bağlantısı sağlar. Binicinin oturuş pozu bu noktaya bağlanır. Binek adımı ve binicinin eylemi kendi zamanlamalarını kullanır.
- **Değiştirilebilir kıyafet ve ekipman katmanları.** Gelecekte kıyafetler ve taşınan eşyalar ortak poz ve bağlantı noktalarını kullanabilir. Çizim sırası yön ve eyleme göre ayarlanabilir.

## Uygulama sırası

1. **Kazma sallama.** İlk yeni eylem olarak kazmanın görselini, sağ el tutuşunu, yönlerini, savuruş süresini ve temas işaretini tanımla. Merkezi tanımları bu eylemin ihtiyaç duyduğu kadar oluştur. Mevcut balta ve kılıç ayarları taşınırsa değerleri ve davranışı birebir koru. Kazma kaynak toplamak için kullanıldığında saniyede iki vuruş sınırı geçerli olmalı.
2. **Diğer eylemler.** Yay, mızrak, su içme ve yük taşıma geldikçe yeni bağlantı noktalarını ve yön bazlı katmanları ekle.
3. **Binekler.** Eşek, at ve deve için bağımsız animasyonları ve binici bağlantı noktalarını gerçek ilk binek özelliğiyle birlikte ekle.

Her uygulamada sekiz yönü, duruştan harekete geçişi, eylem bitişini, ekipmanın eldeki konumunu ve mevcut temas/ses zamanlamasını kontrol et. İleride oyun içi geliştirici ekranı, oyunun okuduğu aynı tanımları ve varlık durumlarını kullanarak yönü, kareyi, tutuşu ve temas anını önizleyebilir.

İlk uygulamada ahşap kazma envantere ve sağ el çizimine eklendi. Eylem zamanlamaları ve ekipman çizim ayarları ayrı tablolarda tutuluyor. Kazma kırsalda taş ve maden toplar. Ürün, kaynak dayanıklılığı ve toplama sesi temas işaretinde güncellenir. Balta ve kazma aynı 500 ms hasat sınırını paylaşır.

Ahşap yay germe pozunu sekiz yönde çizer. Bırakış işareti oku oluşturur. Okun ilerlemesi ve çarpışması, atış animasyonundan ayrı güncellenir.

Ahşap mızrak marangozda üretilir. Saplama temasında çizimdeki tutuş noktası ve mızrak uzunluğu, isabet hesabında da kullanılır.

Taif kuyusu için bardak kaldırma, yudum ve indirme aşamaları tanımlıdır. Susuzluk değeri ve arayüz, içme tamamlanınca güncellenir.

Harici animasyon servisi, API, MCP veya üçüncü taraf animasyon yazılımı kullanılmaz. Ayrı bir editör kurulmaz.
