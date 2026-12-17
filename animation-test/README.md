# Kervancı animasyon denemesi

Üretim aracı olarak **OpenBone** seçildi. Python/Pillow mevcut PNG'den katmanları çıkarıyor. OpenBone CLI kemikli projeyi doğruluyor ve kareleri yerelde render ediyor. Windows'ta Node 24 ve Python 3.14/Pillow 13 ile denendi. Kurulumdan sonra üretim çevrimdışı çalışıyor. Ücret, API anahtarı, abonelik veya buluta görsel yükleme gerekmiyor.

## İlk deneme

- [Canvas önizlemesi](preview.html) mevcut pozu, 48 px oyun görünümünü ve büyütülmüş döngüyü gösterir. Çevrimdışı açmak için GitHub deposunun tamamını ZIP olarak indirip klasör yapısını koru. HTML dosyası hem `animation-test/output/` hem de `assets/image/` içindeki PNG'leri okur.
- [Hareketli PNG](output/walk-east-preview.png), [576 × 103 sprite sheet](output/walk-east-sheet.png) ve [kare bilgileri](output/walk-east.json) hazır. Sekiz ayrı şeffaf PNG aynı çıktı klasöründe. Kareler 72 × 103 px, döngü 12 kare/saniye ve yaklaşık 0,67 saniye.
- [OpenBone projesi](walk-east.obone) 21 kemik ve 19 görsel katman içerir. [Üretim betiği](generate_walk.py), kesim maskelerini, eklem merkezlerini, katman sırasını ve animasyon anahtarlarını tutar. [Ara rig](walk-east.spine.json) değişim formatıdır.
- Oyun sekiz yönü beş PNG ve üç yatay yansımayla çiziyor. Sağ yön, açı dilimi 0 ve yansıtılmamış `kah01c.png`. Kervancı'daki mevcut çizim, kare dizisi yerine yön başına tek duruş çiziyor.

Yüz baş katmanında duruyor. Başa bağlı üç ayrı saç ucu adım ritmini farklı gecikmelerle takip ediyor. Omuz ve kollar adımlara karşı salınıyor, gövde hafifçe yükselip alçalıyor, diz ve ayaklar ayrı hareket ediyor. Görünmeyen arka kol ve ayak orijinal PNG'den çıkarılamadığı için görünen parçalar kopyalanıp hafif gölgelendirildi. Çizimde ayakların büyük bölümü gövdenin altında olduğu için 48 px ölçekte adım hareketi ince kalıyor. Bu ilk denemede ayak sabitleme/IK kullanılmadı. Eklem maskeleri ve anahtar pozları bu görsele göre ayarlandı.

## Araç değerlendirmesi

| Araç | Yerel kullanım, maliyet ve otomasyon | Kalite ve bu denemedeki durum |
| --- | --- | --- |
| OpenBone | MIT. Node ile CLI ve stdio MCP. Paketler yalnızca deneme klasörüne kuruldu. | Özel 2D rig ve şeffaf çıktı için seçildi. CLI ile içe aktarma, doğrulama ve sekiz render çalıştı. Yerel MCP `get_summary` çağrısı yürüyüşü buldu. [CLI](https://openbone.io/guides/cli/) · [MCP](https://openbone.io/packages/mcp/) |
| Rigby2D | MIT veya Apache-2.0. Node 20+, yerel CLI ve stdio MCP. Kaynak kopyası `vendor/` altında. | Katmanlı çizim, IK ve sprite export için güçlü alternatif. CLI `inspect` ve MCP `inspect_project` aynı ara projeyi okudu. Nihai kareleri OpenBone üretti. [CLI](https://rigby2d.com/docs/cli.html) · [MCP](https://rigby2d.com/docs/mcp.html) |
| Bone 2D | MIT kod, tarayıcıda istemci tarafında çalışır. Editör PNG dizisi ve sprite sheet çıkarır. Belgelenen CLI iskelet verisi işlemlerine odaklanıyor. | Elle düzenleme için uygun. Yerel MCP ve CLI üzerinden PNG üretimini doğrulamadım. [Proje ve CLI](https://github.com/iamgatz/Bone-2D) |
| Blender | GPL. Yerel `--background --python` ile otomasyon. | Armature, ortografik kamera ve RGBA render ile esnek. Bu küçük 2D rig için kurulum ve sahne hazırlığı daha geniş. Yerelde çalıştırılmadı. [Lisans](https://www.blender.org/about/license/) · [CLI](https://docs.blender.org/manual/en/5.0/advanced/command_line/arguments.html) |
| PixelLab API | Barındırılan API. Token ve kredi gerekir. | Üretken animasyon alternatifi. Yerel rig kaynak pikselleri ve eklem hareketlerini doğrudan kontrol ediyor. API kullanılmadı. [Fiyatlandırma](https://www.pixellab.ai/pixellab-api) · [API](https://api.pixellab.ai/v1/docs) |

## Kurulum ve tekrarlama

Bu bilgisayarda önizlemek veya sekiz kareyi yeniden üretmek için ek kurulum gerekmiyor. Başka bilgisayarda Node 20+ ve Python/Pillow gerekir. Paket indirme ilk kurulum içindir.

```powershell
cd animation-test
npm.cmd install --no-audit --no-fund
python -m pip install Pillow==13.0.0
python generate_walk.py
```

Yerel MCP testi, sunucuların stdio üzerinden açıldığını, araç listesini döndürdüğünü ve bir proje okuma çağrısını tamamladığını doğruladı. OpenBone 0.4.20 ile 155 araç, Rigby2D 0.6.2 ile 70 araç görüldü. Bu test Codex'in kalıcı ayarlarından bağımsız çalışır ve mevcut oturuma yeni araç eklemez. Rigby2D kopyası başka bilgisayarda gerekli olursa `git clone https://github.com/jaisurya-dev-art/rigby2d.git vendor/rigby2d` komutuyla indirilebilir. Denenen kaynak revizyonu `e88fc2e`.

```powershell
node check-mcp.mjs
```

Codex'in yeni bir oturumunda MCP araçlarını doğrudan kullanmak istersen, aşağıdaki komutları `animation-test` içinden çalıştırıp yeni oturum açabilirsin. Bu kayıt isteğe bağlıdır. OpenBone'un köprü modu kapalıdır. Rigby2D için dosya kökü deneme klasörüyle sınırlıdır. [Codex MCP kurulumu](https://developers.openai.com/codex/mcp/)

```powershell
$testPath = (Get-Location).Path
codex mcp add openbone -- node "$testPath/node_modules/@openbone/mcp/dist/bin.js" --no-bridge --project "$testPath/walk-east.obone"
codex mcp add rigby2d -- node "$testPath/vendor/rigby2d/src/mcp/server.js" --root "$testPath"
codex mcp list
```

## Otomasyon kapsamı ve oyuna uyum

Bu denemede sağ yürüyüş tamamlandı. Koşu için aynı rig'e farklı adım döngüsü, balta ve kazma için el kemiğine bağlanan ayrı alet katmanları, ok atma için çekiş ve bırakış anahtarları eklenebilir. At, eşek ve deve için ayrı hayvan çizimleri ve rig'leri, binicinin oturuş pozları ve eyer bağlantısı gerekir. Bu hareketleri render etmek ve dışarı aktarmak otomatikleştirilebilir. Tek katmanlı görsellerde ilk parça ayrımı, görünmeyen yüzeyler ve derinlik sırası her görünüm için sanat kontrolü gerektirir.

Kervancı entegrasyonunda yalnızca hareket ve sağ yön (0) koşullarında sheet'ten o anki hücre alınabilir. Çıkış, mevcut `drawPlayer()` merkezini ve 48 px çizim yüksekliğini kullanır. Yerinde döngüdür. Dünya konumunu mevcut hareket kodu günceller. Canvas önizlemesi aynı kırpma ve ölçekleme yolunu gösterir. Oyun içi bağlantı bu denemenin kapsamı dışında kaldı.

Betik orijinal PNG'yi salt okunur açar, kaynak SHA-256 değerini metadataya kaydeder ve sekiz farklı karenin RGBA boyutunu, saydam köşesini ve kırpma sınırını kontrol eder. Mevcut oyun dosyaları, orijinal karakter PNG'leri ve Codex'in kalıcı MCP ayarları değişmedi.
