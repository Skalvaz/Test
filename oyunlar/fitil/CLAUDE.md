# FİTİL — çalışma notları

Turbofan'dan BAĞIMSIZ bir alt proje: eşleştirmeli bulmaca oyunu (Canvas 2D +
DOM + TypeScript + Vite). Kök CLAUDE.md'deki turbofan maddeleri (motor,
three.js, kayıt sahneleri, M5a) burada geçerli DEĞİL; dil ve commit kuralları
geçerli: kullanıcıyla, kod yorumlarında ve commit mesajlarında Türkçe.

- Tasarım belgesi: `docs/GDD.md` (bağlayıcı; § numaralarıyla atıf yap).
- Kancalar (Bölüm Mühürleri + Kasaba İşleri, kandil, kayıt şeması 3):
  `docs/KANCALAR.md` (GDD eki; §A–§F). Kod: `src/meta/muhur.ts` (koşul dili,
  değerlendirme), `src/meta/kasaba.ts` (türetilmiş kandil, işler),
  `KASABA_ISLERI` (`src/app/katalog.ts`), mühür verisi `bNNN.json`
  `"muhurler"`. Mühür ölçümü: `npm run bot -- --muhur` (`src/bot/muhurOlcum.ts`;
  aşağıda), ekonomi: `scripts/kanca/kasaba-ekonomi.py`. Kandil bakiyesi
  SAKLANMAZ, türetilir; mühür koşulları final gösterisini saymaz.
- Kasaba ekonomisi ve kayıt: `kandilKazanimi` (önceki → yeni döküm farkı,
  `Odul kandil` için), `kancaBirlestir` (bulut + tarayıcı: seçilen kayda
  öbüründen mühür maskeleri VEYA, eksik işler kurallar/bütçeyle, günlük
  kandil gün kümesi birleşimi); `SaveStore` `merge`/`tooNew` + `pickMerged`
  (anahtar sırasından bağımsız), yeni şemalı kayıtta salt okunur depo, eski
  sekmenin şema 2 yazımında açılışta yedekten tamamlama (KANCALAR §D.7),
  `Kayitci.bulutUygula` iki yönde birleştirir. Gerçek şema 2 kayıt örnekleri
  `src/meta/_test/kayitlar/` (yayındaki `fitil.html` @5c88078 botla oynanıp
  localStorage'dan alındı); göç testleri `kayitOrnekleri.test.ts`.
- Harita süsleri: `src/ui/harita/susler.ts` (dışa açık), `susIlkel.ts`
  (fener, bayrak, alev, ışık; `Cizim` toplayıcı), `isCizimleri.ts` (48 iş).
  Yerleşim (Ekim 2026, kullanıcı "yerleşim daha iyi olmalı" dedi): her iş
  sahnede gerçek bir şeye oturur ya da asılır (teras, bina kapısı/cephesi/
  çatısı, saçak, deniz); düğüm, yıldız, mahalle şeridi, Usta rozeti ve
  tabelayla çakışmaz, yolun üstüne dolu parça koymaz; ilk düğümle şerit
  arası boş kalır (eski "giriş yuvası" kaldırıldı). Kapı/kemer işleri bina
  kapılarında; İskele'nin kemer, kayık fenerleri ve deniz feneri alt payda
  (katman `kiyi`, alt payın SVG'sine yolun üstüne). Denetim:
  `node scripts/kasaba-yerlesim.mjs http://localhost:5173 <klasör> 390 844`
  (ve 360 640): çakışma 0 olmalı; kaplamalı görüntüye bak. Düğüm lambasından
  karşı kenara "cep ipi" (fener/flama dizisi); canlı ipler tablette
  `.f-harita-bolge { overflow-x: clip }` ile kesilir. Katalog `yer` =
  `isCapasi` (test; İskele kıyı işleri alt payda). İş başına en çok 1 canlı öğe (`Cizim.canliSiniri`;
  mahalle ≤ 6, ip + fenerler tek öğe skewX ile sallanır); fazlası durağan
  yedekle çizilir. Yeni iş `harita(vm)` önceki modelde yoksa kutlanır (1–2
  iş; toplu değişiklikte yok), mahalle 6/6 olduysa `senlik(m)`;
  `Arayuz.haritaKutlamasi()` bitince Defter kartı. Önizleme:
  `dev/kasaba.html?mahalle=0..7&isler=bos|yarim|tam|<n>|<id,…>&kutla=<id>&senlik=<m>&temiz=1&sancak=1|yarim&az=1`.
  Süssüz `bolgeCiz` çıktısı eskisiyle birebir (test). Önizlemeler
  (`src/ui/harita/onizleme.ts`): Kasaba panelinde her işin haritadaki
  küçük resmi (gizli kaynakta `sahneParcalari` + `<use>`, işin katmanları
  terasların arasına girer; kırpma işin kutusundan 4:3, kimliğe göre
  önbellekli), kasaba kartı kapağında süslenmiş mahallenin kartpostalı (en
  çok çapayı içine alan bant). İskele tabelası haritada HTML; önizlemede
  `tabelaSvg`.
- Menü görünümü (25 Ekim 2026, arkadaş geri bildirimi "menüler AI gibi"):
  süssüz pano + iç çizgi + düz düğmeler. 4 Kasım 2026 güncellemesi (ürün
  sahibi "B" seçti): pano logonun dilinde — altın çerçeve + koyu kontur,
  üstte kemer tepesi ve kor (`.f-kart::before`, `--lg-tepe`), birincil
  düğme/seçili parça/anahtar logo harf yüzü (`--lg-yuz`), büyük başlıklar
  aynı degrade (yalnız metin öğeleri); değerler `--lg-*` (`temel.css`,
  `ui/logo.ts` ile aynı). Modal üst payı tepe için 30 px. Perçin, kurdele,
  doku, yazı gölgesi hâlâ yok; iki tema Ahşap (varsayılan) ve Gece,
  Ayarlar > Görünüm > Menü görünümü (`ayarlar.tema`, kök sınıfı
  `f-tema-ahsap`/`f-tema-gece`, `Arayuz.secenekAyarla({ tema })`). Renkler
  yalnız `--t-*` belirteçlerinden (`stil/temel.css` başı, GDD §13.1); yeni
  bileşende sabit pirinç/ahşap rengi, degrade doku, perçin, kurdele, yazı
  gölgesi kullanma. `serit` artık pano başlığı: içerikte `.f-baslik` varsa
  küçük üst başlığa döner (`:has`). Önizleme: `dev/arayuz.html?…&tema=gece`.
- Menü düzeni "Liste" (Ekim 2026, kullanıcı seçti; her yaş okusun): en küçük
  yazı ~16 px, önemli satır 18–22 px. Bölüm kartı: ad + hedefler büyük yazılı
  liste (ikon + metin, hamle ve kurallar aynı listede) + tek satır "Mühürler
  1/3" + [Oyna] (mahalle çipi, yıldız/en iyi, tablo, yeni öğe, Coşku kartı
  YOK; mühür görev metinleri Duraklat'ta, ilk mühürlü kartta `MK.muhurKart`
  balonu). Kazandın: başlık, tek satır bölüm, yıldız, mühür, puan, en çok iki
  haber, ödül satırları (tek kutuda ince ayraçlı: kandil, güçlendirici, "Sandığı aç"), yuvarlak Tekrar +
  Devam; tablo kutusu ve tanıtım balonları yok. HUD hamle yuvarlağında yalnız
  sayı. Kullanıcı yazı kalabalığına ve küçük yazıya duyarlı: yeni metin
  eklerken kısa tut, satır sayısını artırma.
- Dil (Ekim 2026): Türkçe + İngilizce. `src/platform/dil.ts`: sayfa dili
  açılışta BİR KEZ (`?dil=tr|en`, cihazda `fitil-dil`; yoksa kaydı olan eski
  oyuncu Türkçe, yeni oyuncu cihaz dili; ilk karar yazılır) ve sayfa boyunca
  sabit; Ayarlar > Görünüm > Dil değişince kayıt hemen yazılır, sayfa yeniden
  yüklenir. Metinler yerinde `t('Türkçe', 'English')` (işlev de olur), sayı
  ve tarih `YEREL`, büyük harf `buyukHarf`. Türkçe çıktı birebir korunur
  (testler). Bölüm metinleri `src/levels/metin.en.json` (`levels/metin.ts`),
  mühürler `muhurMetniEn` (≤ 29 karakter), üretilen Günün/Sonsuz adı ana
  iş parçacığında (`uretim.ts` `adla`). Terim sözlüğü: Fener Koyu → Lantern
  Cove, İskele/Çarşı/Liman/Saat Kulesi/Bahçeler/Tepe/Fabrika/Kale → Pier/
  Bazaar/Harbor/Clock Tower/Gardens/Hilltop/Factory/Castle, kandil → lamp,
  mühür → seal (kademeler Bronze/Silver/Gold, harfler B/S/G), Kıvılcım Usta →
  Master Spark, Coşku Serisi → Hot Streak, Usta'nın Eli → Helping Hand,
  Kıvılcım tozu → Stardust, Fişek Kalıbı → Rocket Maker, Fişek Defteri →
  Collection, Gece Tablosu → Night Scene, nesil → chain wave, Fener Nöbeti →
  Lantern Watch. İngilizce yerelleştirmedir, düz çeviri değil (Kasım 2026,
  ürün sahibi): doğal İngilizce, hafif Türk esintisi (kişi adları, lale,
  kubbe, mahya açıklamalı kalır); oyuncuya "çırak" diye seslenilmez.
  Testler İngilizcenin Türkçeden belirgin uzun olmamasını ister (yerleşim);
  dil-tara `’ve` gibi kısaltmaları "ve" sanır, "you have" yaz. Yeni metin
  eklerken iki dili birlikte yaz. Denetim: `src/dil/*.test.ts` (İngilizce
  tablolarda Türkçe harf yok) ve `node scripts/dil-tara.mjs <url> <klasör>`
  (60 ekran, `?gelir=sahte` katmanları dahil; 0 kalıntı olmalı). Playwright araçları `locale: 'tr-TR'` ile
  açılır (yoksa cihaz dili İngilizce sayılır).
- Yayın ve gelir (Ekim 2026 kararı): `docs/YAYIN.md` — Android (Play Store),
  yumuşak can + yalnız istekle ödüllü reklam + küçük satın alma; claude.ai/tek
  dosya sürümünde yok. Ölçüm: `src/platform/olcum.ts` (kişisel veri yok, ağ
  isteği yok; yerel halka günlük `fitil.olcum.v1`, Android'de
  `window.FitilYerel.olay` köprüsü), olay sözlüğü `docs/OLCUM.md`, test kancası
  `__fitil.olcum()` (olaylar + özet: bölüm hunisi, ilk oturum, günler).
  Ayarlar > Oyun özeti (Hakkında'nın üstü): ölçümün ömür boyu toplamlarından
  (`olcum.toplam()`; halka günlük dolsa da doğru) ekran görüntüsü için özet
  (`app/oyunOzeti.ts`, `ui/ekranlar/oyunOzeti.ts`; buluta gitmez, aile
  testinde oyuncu görüntüyü gönderir; OLCUM.md sonu). `sure` etkin süredir
  (arka plan, Duraklat, mola düşülür; `Oturum.olcumDurak`).
  İlk dakikalar denetimi: `node scripts/ilk-dakikalar.mjs <url> <klasör> [son]`
  (yeni oyuncu, gerçek hız; araya giren her balon/modal/bant metni, kelime,
  süre tahmini → `rapor.md`). Sonuçlar `docs/YAYIN.md` "Aşama 1 denetimi".
- Can + reklam + satın alma (aşama 2, `docs/CAN-REKLAM.md`; §13 sözleşme ve
  G4 notu): yalnız gelir sağlayıcısı varken (`platform/gelir.ts`
  `gelirSaglayici()`; Android köprüsü `window.FitilYerel.gelir`, web'de
  deneme `?gelir=sahte` ya da cihazda `localStorage` `fitil.gelir` =
  `sahte`; `?reklam=hizli|yok|hata`, `?satin=iptal|hata`, `?gelir=yok`).
  Yoksa (claude.ai, `fitil.html`) can, reklam, Mağaza ve gelir ölçümü yok.
  Kayıt mantığı `meta/can.ts` (saf; `simdi` duvar saati, `bugun` yyyymmdd;
  `k.can`/`k.gelir` olmayabilir), sahte sağlayıcı `platform/gelirSahte.ts`,
  ekranlar `ui/ekranlar/can.ts`, `magaza.ts` (önizleme `dev/arayuz.html?ekran=can|magaza|kaybettin&v=…`),
  akış `app/gelirAkisi.ts` (`Uygulama.gelir`, oturuma `gelir`). Test
  kancası `__fitil.gelir()`, `__fitil.canAyarla(n)`; oynanış profili
  `gelir` (yalnız adıyla; §11 adımları), gelirsiz profiller can hapı/Mağaza/
  reklam düğmesi YOK denetler. Aşama 2b (§14, "nazik + daha fazla fırsat"):
  5 ürün (`baslangic_paketi` bir kez, `can_doldur`, `guclendirici_paketi`,
  `buyuk_paket`, `usta_karti`; satın alınan stok sınırı 15), Kazandın'da
  günde bir "Hediye sandık" (`ReklamYeri` `sandik`, `can.sandikGun`;
  `gelirAkisi` `hediyeSandikTeklif`/`hediyeSandikAl`). Mağaza satırları
  `data-urun` taşır (oynanış testi kimlikle seçer). Önizleme
  `ekran=kazandin&v=m&hediye=1|kart`.
- Android (aşama 3, `docs/ANDROID.md`): kipler — web `build` / `build:single`
  (Capacitor kodu GİRMEZ; `fitil.html`'de `Capacitor`, `admob` geçmemeli),
  Android `npm run build:android` (`--mode android` → `dist-android/` + `cap sync
  android`; `main.ts` `platform/android/index.ts` `androidKur()`'u bekler).
  Köprü `src/platform/android/`: `index.ts` (`window.FitilYerel` eşzamanlı:
  `gelir`, `olay` boş (Firebase ertelendi), `gizlilik`, `hazir`, `politika`:
  gömülü `docs/gizlilik.html` → Ayarlar > Hakkında > Gizlilik politikası,
  `ui/ekranlar/politika.ts`), `reklam.ts`
  (UMP onay → initialize → ödüllü ön yükleme; sonuç olaylardan), `satin.ts`
  (Play Billing tek kuyrukta, elle tüket/onayla), `kopru.ts` (JSON biçimi),
  `yasam.ts` (açılış perdesi, geri tuşu, appStateChange). Uygulama tarafı
  Capacitor'süz `platform/yerel.ts` (`fitil-geri`/`fitil-yasam` olayları,
  `yerelHazir`, `gizlilikSecenekleri`). Testler eklentileri `vi.mock` ile
  taklit eder. Kimlikler: geliştirmede Google TEST (`.env.android`); gerçekleri
  git'e girmeyen `android/local.properties` `ADMOB_APP_ID` ve
  `.env.android.local` `VITE_ADMOB_ODULLU`; yayın derlemesi test/eşleşmeyen
  kimlik ya da politikada yer tutucuyla durur (`app/build.gradle`
  `fitilReklamKimligiDenetimi`, bilerek `-PfitilTestReklam`).
  `allowBackup="false"` (politika: veri yalnız cihazda). Bu ortamda APK derlenmez;
  `npm run build:android` sonrası `npx vite preview --mode android` köprüyü
  eklentilerin web yedekleriyle açar (A4'te denendi: hata yok; AdMob yedeği
  onay "gerekli" der → Ayarlar'da gizlilik satırı görünür, kapanış olayı
  olmadığı için reklam 60 sn sonra `odul` ve yeni reklam ancak 10 dk sonra
  yüklenir (gerçekte kapanışta); fatura yok → Mağaza "Şu an yok";
  native-purchases yedeği her çağrıda `console.error` yazar, beklenen).
  Köprünün dinleyicileri tarayıcıda `Capacitor.Plugins.App.notifyListeners
  ('backButton' | 'appStateChange', …)` ile tetiklenebilir.
- Android simgesi, açılış perdesi ve Play görselleri (aşama 3, `docs/ANDROID.md`
  §4): kaynak `magaza/kaynak/*.svg`, üretim `node scripts/magaza-gorselleri.mjs`
  (`simge`, `play`, `ekran <url> [tr|en] [sahne,…]`, `onizleme <klasör>`);
  çıktılar `android/app/src/main/res/` ve `magaza/play/`. Ürün sahibinin
  Play Console/AdMob rehberi `docs/PLAY-KONSOL.md`, gizlilik `docs/gizlilik.html`.
- Yasal uyum (Kasım 2026, `docs/YASAL-UYUM.md`): reklam SDK'sı KVKK açık
  rızası olmadan BAŞLAMAZ (`platform/reklamIzni.ts`, cihazda `fitil.reklam-izni`;
  ilk "Reklam izle"de `ui/ekranlar/reklamIzni.ts` kartı: iki eşit düğme,
  önceden işaretsiz kişiselleştirme kutusu, aydınlatma bağlantısı; Ayarlar >
  Reklam izni ile geri alınır; kişisel izin yoksa `npa`). Sağlayıcıda isteğe
  bağlı `reklamIzni`/`reklamIzniVer`; sahte sağlayıcı izinli başlar,
  `?reklamIzni=sor` sorulmamış cihaz. Önizleme `ekran=reklamIzni[&v=acik]`.
  Politika = KVKK aydınlatma metni (`docs/gizlilik.html`, yer tutucular
  `[DOLDUR: …]`, yayın derlemesi kalırsa durur). Rıza kapsamını genişleten
  her değişiklikte politika + Veri güvenliği formu + rıza metni birlikte.
- Kayıt yedeği (Kasım 2026, sunucusuz; ürün sahibi Contabo'yu şimdilik
  istemedi): Ayarlar > Dışa aktar'da Paylaş (`platform/paylas.ts`: Android
  `FitilYerel.paylas` → `@capacitor/share`, web'de Web Share, yoksa Kopyala)
  + "Kodu kendine gönder" notu; 10/20/30/40 kazanılınca haritaya ilk sakin
  dönüşte bir kez "Kaydını yedekle" kartı (`app/yedek.ts`, iz
  `ipuclari.gorulen` `yedek-N`; kod kopyalanınca/paylaşılınca o ana dek
  susar; kayıt `bulut` ise yok). Android'de depolama satırı `cihaz`.
  Önizleme `ekran=yedek[&v=kopyala]`. Android Otomatik Yedekleme kapalı
  kalır; açılması avukata soruldu (SORULAR §1 soru 9).
- Logo (Kasım 2026, ürün sahibi seçti): `src/ui/logo.ts` `logoSvg(id, sinif)`
  saf SVG metni: sivri kemerli amblem (fişekler, kasaba, fener) + elle
  çizilmiş tırnaklı, derinlikli harfler, İ noktaları iki eş kor. Tutarlılık
  kuralları dosya başında (ışık sol üstten, tek kontur rengi, derinlik sağ
  alta). Açılış girişi CSS'te (`f-lg-*`, ~1,2 sn), sonra `f-hazir`. Eski
  "ip harfler" logosu ve "A/B/C" taslakları reddedildi (amatör, tutarsız).
- "Üst seviye" 1. dalga (10 Kasım 2026, ürün sahibi: cozy, sakin, bağımlılık
  yapıcı; her açıdan cila): (1) yaşayan sahne `render/gokyuzu.ts` — rıhtımdan
  yükselen dilek fenerleri (kasabanın önünde), deniz bandında fenerli kayık,
  iskele kirişine asılı iki fener + sudaki yansıma, tahtanın suya vuran sıcak
  ışığı, 25–55 sn'de bir kayan yıldız; `gok.sakin` (hareketi azalt) hepsini
  durdurur, düşük kalitede kayan yıldız yok; kare başına bellek ayrılmaz,
  `titreme.mjs` işaret 0. (2) Müzik `audio/sesMotoru.ts` + `nota.ts`: testere
  ped duruyor, üstüne kök/beşli bas ve motifli müzik kutusu ninnisi
  (`melodiCumlesi`: soru–cevap–soru–kapanış, her üç döngüden biri "nefes";
  rastgele nota yok), ortamda 18–40 sn'de bir uzak şamandıra çanı. Ölçüm
  (scratch `sesolc`): müzik RMS −36 dBFS (eski −37,7), tepe −21. Müziği
  kulakla yalnız ürün sahibi doğrulayabilir. 2. dalga (aynı gün; ürün sahibi
  "evlerin ışıkları binayla uyuşmuyor, dikkat et" dedi): kasaba pencereleri
  yalnız binanın düz gövdesinde, ortalı (`render/kasaba.ts` `pencereIzgarasi`);
  titreşim pencereyle aynı boyda; simge yapıların örttüğü pencere çizilmez
  (`simgeMaskesi`). Dilek fenerleri kasabadan ÖNCE çizilir (çatıların
  arkasından çıkar). Ödül döngüsü: iyi hamlede (`DILEK_ADEDI` güzel 1 … şenlik
  5) ve kazançta `gok.dilekSal(n)`. Açılışta DOM fenerleri (`ui/sahne.ts`
  `dilekFenerleri`) yalnız iki kenar şeridinde: yazının arkasından geçmez;
  haritada yok (bölgelerin opak göğü arka katmanı örter). KURAL: her görsel
  eklemeyi 2–3 kat büyütülmüş kareyle denetle (hizalama, taşma, yazıyla
  çakışma); sekiz mahalle için scratch `kasaba-denet` tarzı toplu görüntü.
  3. dalga (ürün sahibi "sen devam et, sonda hepsini denerim"): yakın plan
  tarama — harita evlerinde pencere halesi komşu haleye değmez (`ui/harita/
  cizim.ts` `pencereler`: aralıktan büyüktü, üst üste binip bant yapıyordu);
  iskele fenerleri yalnız alt düğme bandına kadar yer varsa (`gok.kur(…,
  altSinir)`: 360×640 ve 375×600'de yok, yatay yerleşimde var); düğme sesi
  yumuşak ahşap "tok" (587 Hz; eski 880 Hz + 4 kHz tıkırtı). İncelenip
  dokunulmayanlar (zaten iyi): Kazandın zaman çizelgesi, hamle animasyonu, 12
  menü ekranı, günlük dönüş (Fener Nöbeti + görevler + Günün Şenliği var; yeni
  meta sistem EKLEME: YAYIN.md "yedi sistem üst üste" dersi). Önizleme
  örneğindeki "0 eksik" yalnız `dev/ornekler.ts` verisi (gerçekte `yetersiz`
  ⇒ eksik ≥ 1). Mağaza ekran görüntüleri yeni sahneyle yeniden çekildi.
  4. dalga: (1) bölüm açılışında tahta girişi — `GorselTahta.girisBaslat()`
  (`bolumKur` çağırır; `giris` gecikmesi dolunca `gizli` kalkar, "pop"
  başlar): içerikler alttan yukarı dalga hâlinde belirir, 200 ms bekleme
  (harita solması) + ~0,7 sn; yalnız görsel, hareketi azalt açıkken yok;
  dondurulmuş çizicide (`dev.dondur`) ilerlemez, kareyi ≥ 1 sn sonra çek.
  (2) Dikey tablette HUD ölçeği — `ui/yerlesim.ts` `hudOlcegi` (kısa kenar
  ≥ 600: 1,3'e kadar, plaka ekrana sığacak kadar), `--hud-olcek` ile
  `.f-plaka` ve alt düğme grupları `transform: scale` (yerleşim kutusu
  değişmez; `zoom` KULLANMA: `.f-hud-ust/alt` satır içi px ile konumlanır,
  eski WebView'da ölçüm tutarsız). (3) İskele feneri kuralı düğmelerin gerçek
  üst kenarına göre (`OyunCizici.altDugmeUstu`).
  5. dalga: tablet görünümü kökten — `platform/gorunum.ts`
  `tabletGorunumuKur()` (main.ts, ilk yerleşimden önce): dokunmatik cihazda
  ve sayfa en üstteyken viewport meta kısa kenarı 600 dp'ye indirir (ölçek =
  kısa kenar / 600, en çok 1,5; yön değişince yeniden); HUD, pencereler,
  harita, yazılar orantılı büyür, yerleşim kodu/CSS değişmez. Tuval
  bulanmasın diye `Stage` dpr'ı `gorunumOlcegi()` ile çarpar, sprite tavanı
  `dprTavani()` (2 × ölçek; render'da sabit `Math.min(2, dpr)` YAZMA).
  Çerçevede (claude.ai) ve masaüstünde etkisiz. Yalnız Playwright
  öykünmesiyle doğrulandı (`npm run oynanis -- <url> <klasör> tablet`:
  800×1280 → yerleşim 600×960, tuval 1200×1920); gerçek tablette denenmedi.
  Engelli 8 bölüm, 12 menü ve `dil-tara` (60 ekran, 0 kalıntı) yeniden
  tarandı: kusur yok. Yazılım GL'de ağır bölümde giriş dalgası uzun sürer
  (kare başına dt ≤ 100 ms): ekran görüntüsünü ≥ 3 sn sonra al.
  6. dalga (29 Kasım 2026, ürün sahibi "tutar mı?" ölçümünden sonra onayladı):
  özensiz oyuncu için 5 → 6 zorluk sıçraması yumuşatıldı. b6 hamle 28 → 30,
  hedef 33/33 → 31/31 (Acemi %56 → %79–83); b7 hamle 25 → 28 (%51 → %81–84);
  b9 topla 42 → 39 + soğuma 4 → 5 (%44 → %68–69). Usta %100, süre ≥ 60 sn,
  p90 ≤ 14. Yıldız eşikleri `kalibre` ile, mühürler 2000+ ve 5000+ kümelerinde
  yeniden ölçüldü (9/9 bantta; b6 Usta mühürü "17 hamle kala kazan"). Tutmayan:
  b8 (Acemi %39) — hedefi azaltmak süreyi < 60 sn yapıyor, soğuma 5 p90'ı 15'e
  çıkarıyor; halkasız varyantta bile %54 (Acemi tek renkli `topla` hedefini ve
  halkayı kovalamaz: insan için kötümser ölçü), dokunulmadı. b20 (Acemi %7–11):
  hamle +1/+2 ve Körük 14 Usta'yı %86–92'ye çıkarıp bandı [65, 85] aşıyor,
  dokunulmadı (4 kayıptan sonra Usta'nın Eli var). Tablet görünümü artık
  `screen` yerine PENCERE ölçüsünden (`innerWidth/innerHeight`, etiket ilk
  hâlindeyken): bölünmüş ekranda dar pencere küçülmez; yön değişiminde ve dış
  genişlik > %10 değişince etiket sıfırlanıp iki kare sonra yeniden ölçülür.
  İlk dakikalar ölçümü (8 bölüm): tahmini 16,5 dk, 36 araya giren öğe, 522
  kelime (çoğu okunması gerekmeyen pano içeriği; zorunlu okuma bölüm başına
  bir kısa balon). İçerik: 40 + 8 Usta, sonra ana düğme "Sonsuz Şenlik N"e
  döner (üretilen bölümler, §10.7): oyun 40'ta bitmez.
  7. dalga (30 Kasım): Kasaba panelinde iş açıklaması 2 → 3 satır
  (`.f-ks-metin small`; "Yap" düğmeli satırda 48 açıklamanın 30'u "…" ile
  kesiliyordu). DERS: `oynanis.mjs` çıktısını `HATA|hata|süre` ile süzme —
  sonuç satırları `TAMAM` / `BAŞARISIZ (n)` ve çıkış kodudur. `goc`/`goc600`
  yedek kartı (7 Kasım) eklendiğinden beri kartın arkasındaki düğüme
  tıklayamayıp BAŞARISIZ bitiyordu, 10 Kasım'da yanlışlıkla "geçti" diye
  raporlandı; betik artık kartı bekleyip "Sonra" ile kapatır (oyunda hata yok).
  8. dalga (30 Kasım, "devam"): Zengin Sonsuz Şenlik (GDD §10.7 eki). 40'tan
  sonraki içerik Günün Şenliği'nin dar havuzuyla üretiliyordu (4 hedef türü,
  Körük yok); artık `levels/uretici.ts` `zenginAday`: Körük 20, 7–8 sütun, is
  / dev fişek / fener hedefleri, hava olayı, ilk hedef türü sırayla
  (`sonsuzAnaHedef`), her 5 bölümde bayram gecesi, süzmede `sert` geri
  beslemesi. Günün Şenliği birebir aynı (test: aday özeti sabit; günlüğe yeni
  öğe EKLEME, 14. bölümde açılıyor). Üretim önbelleği `SURUM` 2 (eski Sonsuz
  bölümleri atılır). Ölçüm: `npx tsx scripts/sonsuz-yaz.ts <klasör> 1-40` +
  `npm run dogrula -- --dosya <klasör> --tohum 40 --acemi --acemi-tohum 40`
  (bant/süre "HATA" satırları üretilen bölümde beklenir; Usta oranına ve
  süreye bak); uygulamada duman testi `node scripts/sonsuz-oyna.mjs <url>
  <klasör> 2 4 5 13`. Yan bulgu: 31–40. ana bölümler Acemi'ye göre hiç
  ayarlanmadı (Acemi %0–17; bot is/fener/dev fişek/halka hedefini kovalamaz,
  insan için kötümser) — kapalı testte "Oyun özeti" hunisinden bakılacak.
- Görsel dil: mevcut tasarım (gece kasabası, ahşap HUD, parlak kapsüller)
  korunur. Kullanıcı "Kibrit Kutusu" (matbaa baskısı) ve "Kesme Kâğıt"
  (origami) yönlerini reddetti, mevcut hâli daha güzel buldu (`docs/tasarim/`).
  İyileştirme mevcut dilin içinde, öğe öğe yapılır.
- Sözleşmeler: `src/core/types.ts` (durum, olaylar, bölüm verisi),
  `src/core/index.ts` (çekirdek API), `src/app/sozlesme.ts` (çizici, girdi, ses).
  Sözleşmede var olan bir alanın anlamını değiştirme; alan eklemek serbest.

## Komutlar (proje klasöründe: `oyunlar/fitil`)

```powershell
npm ci                      # yeni worktree'de ilk iş (node_modules izlenmez)
npm run dev                 # http://localhost:5173 (telefondan aynı ağda IP:5173)
npm test                    # vitest
npm run typecheck
npm run build:single        # → fitil.html + dist-single/artifact.html
npm run build:android       # → dist-android/ + cap sync android (docs/ANDROID.md §2; APK Android Studio'da)
npm run bot -- --bolum 12 --tohum 200 --bot usta
npm run dogrula             # bölüm doğrulama (bot bantları)
npm run dogrula -- --bolum 11-15 --tohum 30          # --tohum: tohum SAYISI
npm run dogrula -- --dosya deneme/ --tohum 30        # varyant JSON'ları (klasör ya da dosya)
npm run kalibre -- --bolum 12                        # 500 tohum, yildizEsikleri yazar, hamle önerir
npm run kalibre -- --bolum 6-25 --kural k24          # K24 eşikleri (+500 Acemi), "esikKurali": "k24" yazar
npm run bot -- --dagilim --bolum 1-12 --tohum 100 --acemi-tohum 60   # Usta+Acemi kazanma, 1/2/3★, puan yüzdelikleri, K22 önerisi
npm run bot -- --muhur --bolum 6-40 --tohum 150 --acemi-tohum 300 --bas 2000   # mühür oranları, bant, eşik önerisi (2 işçi)
npm run bot -- --muhur --bolum 22 --katalog          # + bölüme uyan aday mühürlerin eşik tablosu (--aday DOSYA: ek koşullar)
npx tsx scripts/sonsuz-yaz.ts <klasör> 1-40          # Sonsuz Şenlik bölümlerini üret (süre, aday, içerik) → dogrula --dosya ile ölç
node scripts/sonsuz-oyna.mjs <url> <klasör> 2 4 5 13 # Sonsuz bölümlerini uygulamada botla oynat (TAMAM / BAŞARISIZ)
node scripts/shot.mjs <url> <png> [w] [h] [bekleme-ms] [js]   # telefon görünümü (390×844)
npm run oynanis -- http://127.0.0.1:5185/ playtest-output [telefon|masaustu|kucuk]   # tam akış duman testi
npm run oynanis -- http://127.0.0.1:5185/ playtest-output goc,goc600   # şema 2 kaydının göçü + kasaba + mühür (390×700, 375×600)
npm run oynanis -- http://127.0.0.1:5185/ playtest-output gelir         # can + reklam + Mağaza (?gelir=sahte&reklam=hizli, CAN-REKLAM §11)
```

Oynanış testi (`scripts/oynanis.mjs`) dev sunucusuna ya da `file://…/fitil.html`'e
karşı koşar: açılış → bölüm 1 (zorunlu ilk hamle gerçek dokunmatik sürüklemeyle)
→ bot ile 1–6 ve 10 → kazandın/kaybettin (Tekrar dene < 1 sn ölçülür) → harita →
ayarlar → defter → Günün Şenliği (14'ten önce kilit metni; 11–14 `kayitYama` ile
kazanılınca açılır); pageerror/console.error başarısızlıktır.
Meta açılışları (Ekim 2026, GDD K25): Günün Şenliği 14. bölümden sonra
(`GUNLUK_ACILIS_BOLUMU`), Usta n = 15·n★ VE 12. bölüm (`USTA_ACILIS_BOLUMU`,
`ustaKilidi`/`ustaAcikMi`); eski kayıt koruması `gunlukGecmisiVar` (görev günü,
sonuç, istatistik; Fener Nöbeti sayılmaz) ve oynanmış Usta kaydı. Göç yok;
eski kuralla açılıp oynanmamış Usta 12'ye dek yeniden kilitlenir (K25). Görev
17'nin (Günün Şenliği'ni kazan) kapısı günlüğün kendisi (`acilis: 1`).
Kanca adımları: 3. bölümden sonra ilk kandil balonu → Kasaba paneli → ilk iş
(kıvılcım, ışıklar, sakin); 6. bölüm Kazandın'da mühür tanıtımı; 7. bölüm
kartında mühür bloğu, oyunda rozet ve "tuttu" uçuşu. `goc`/`goc600` profilleri
(yalnız adıyla seçilince koşar) yayındaki şema 2 sürümünün localStorage'ını
(`src/meta/_test/kayitlar/`) sayfa açılmadan kurar: göç denetimi (yıldız,
rozet, koleksiyon, istatistik aynen; mühür geriye dönük yok) → "Fener Koyu seni
bekliyordu" → İskele'nin 6 işi (şenlik + kasaba kartı) → mühürlü sıradaki bölüm
→ `kayitYama` ile şema 2 kaydı.
Test kancası `window.__fitil`: `durum()`, `bolum()`, `ekran()`, `bolumAc(id)`,
`botHamle('usta'|'acemi')`, `hizli(on)`, `kayit()`, `kayitYama({...})` (eski
şemalı tam kayıt `{ surum: 2, … }` verilirse gerçek göç + onarım yolundan geçer),
`ac('gunluk'|'defter'|'ayarlar'|'istatistik'|'nasil'|'sonsuz'|'kasaba'|'oyunOzeti')`, `geometri()`, `ogretim()`,
`cizici()` (çizici: `dev.dondur(true)` + `dev.ilerle(ms)` ile kare dondurulur; özel
yöntemler JS'ten çağrılır, ör. `gokFisegi()`, `gokKivilcimi(x, y, renk)`,
`devFisekFirlat({x, y})` — fişek ekran görüntüleri için).

## Bölüm tasarımı (bot ve doğrulayıcı)

- Bölüm listesi `src/levels/index.ts` (elle içe aktarım; DOKUNMA). Taslak
  bölümler `"taslak": true` taşır: statik doğrulamadan geçer, bot ölçütleri
  `dogrula`'da atlanır (`--taslaklar` ile koşar). Bölümü tasarlayan yalnız
  kendi `veri/bNNN.json`'unu değiştirir ve `taslak`'ı siler.
- Ayar sırası: önce 30 tohumla dene, sonra 100 tohumla onayla, en sonda
  `kalibre` (yıldız eşikleri). 30 tohumda kazanma oranı ±%10 oynar.
- Ölçütler `src/bot/olcut.ts` (§16.5): bant, yakın kaçış, R medyan/p90/p99,
  zincir medyanı, özel sıklığı, ısı, süre 60–180 sn. Öğretimde dağılım
  ölçütleri muaf (gerekçe dosyada).
- Görünmeyen kural YOK (GDD K21, ürün sahibi kararı 24 Ekim 2026): ana ve
  Usta bölümlerinde `kurallar.caprazSiniri` tanımlanmaz, `ozelEsikleri`'nin
  her öğesi 0 ya da standart (6 / 9 / 12); doğrulayıcı ikisine de hata verir.
  Şema ve bot desteği kalır (çekirdek testleri, deneme varyantları).
- Büyük reaksiyonlar neredeyse hep özel taş ateşlemesinden gelir; p90/p99
  aşılırsa yedek düğme `kurallar.soguma` (6, 8, 13: 3; 9, 17: 4; 16, 40: 2;
  12, 14: 1), uzun zincir/roket fazlaysa 6. renk (aşağıda "K21"). Tohum
  değişince kazanma oranı %15'e kadar oynar; yükleyici ilk tahtayı
  karıştırırsa doğrulayıcı hata verir.
- Usta ağırlıkları `src/bot/agirliklar.json` (GDD değerlerinden sapma ve
  gerekçesi dosyada). Ağırlık değişirse bütün bölümler yeniden doğrulanmalı.
- İlk oturum (GDD K22, K23, K24): öğretimin (1–5) yıldız eşikleri elle
  (`"elleEsik": true`; `kalibre` yazmaz). 1–3 (ilk izlenim) `--dagilim`'in
  "İlk izl." sütunundan (2★ Acemi kazanç p20, 3★ Acemi p70 ile Usta p50
  ortası; `--tohum 100 --acemi-tohum 200`), 4–5 "K22 öneri" sütunundan.
  6–25 K24 eşikli (`"esikKurali": "k24"`: 2★ = min(Usta p50, Acemi kazanç
  p50), 3★ = Usta p85; `kalibre` bayraklı bölümde Acemi'yi de
  oynatıp yazar, yeni bölüme `--kural k24`). 6–25 Acemi botuna göre ayarlı
  (Acemi ölçümü 60 tohum): tanıtımda Acemi ≥ %30 (Usta [92, 100]), normal
  (22–24) ≥ %20 (Usta [85, 100]), zor ≥ %8 ve Usta [60, 85] (Bölüm 10: ≥ %15,
  [70, 85]; 20, 25: [65, 85]), rahatlama ≥ %60. `dogrula` öğretim ve
  tanıtımda Acemi'yi de ölçer (< %30 uyarı); normal/zor/rahatlamada
  `--acemi --acemi-tohum 60` ile ölç. 26–30 de Acemi'ye göre ayarlı ve K24
  eşikli (Ekim 2026; eskiden Acemi 27 %13, 28 %11, 29 %32, 30 %3): 27 hamle
  26, 28 hamle 25 + Körük 14, 29 hamle 24 + 40/40, 30 dev fişek 2 + desen
  hücrelerine ön ısı 2 + doğum [5,5,3,3,3,3] + yıldız topu kapalı ([6,9,0],
  Körük 12, ilk tahta tohumu 132; K21'den önce [6,9,13] + `caprazSiniri` 2); Usta
  bantları yeni kurala çekildi (normal [85,100], zor [60,85]). Ölçüm (0–99 ve
  5000+): Acemi 26 ~%50, 27 ~%40, 28 ~%36, 29 ~%90, 30 ~%13; Usta 30 %77–88.
  Mühürler yeniden ölçüldü (2000+, 6000+ hepsi bantta). 31–40 Acemi'ye göre
  ölçülmedi.
- Deneyerek bulundu (30): desen hedefinde Acemi'yi yükselten tek düğme desen
  hücrelerine ön ısı (2); doğumu hedef renklerine kaydırmak ([5,5,2,…])
  Acemi'yi artırır ama reaksiyon p90'ı 15–19'a, yıldız özelini %9'a çıkarır;
  yıldızı kesmek Usta'yı düşürür, ön ısıyla birlikte dengeler (K21: yıldız
  ya 12'de ya kapalı, [6,9,0]; 13 gibi ara eşik yok). Hamle azaltmak dev fişek 2'de Usta'yı neredeyse değiştirmez.
- Deneyerek bulundu: `soguma` Acemi'yi en çok cezalandıran düğmedir (ısı
  şansını siler); kaldırmak Acemi'yi 3–5 kat artırır ama reaksiyon p90'ı 14'ü
  aşar. Süre ≥ 60 sn ≈ Usta'nın ≥ 15 hamlede kazanması: hedef adedini çok
  düşürmek süreyi bozar, hamle eklemek (≤ 30) bozmaz. Acemi kenar ve köşe
  hücrelerini (az komşu, az aday) seyrek patlatır: kenar/alt köşe döşemeleri
  ve köşeye yakın kafesler onu en çok tıkayan hedeflerdir (sönmeyen döşeme
  ısı haritasıyla görüldü); halka ve fener hedeflerini de neredeyse hiç
  kovalamaz (amaç körü), bu yüzden bu hedeflerde adet düşük tutulur.
- Deneyerek bulundu (13–19): Acemi orta satırları (8×9'da 4–5) en hızlı
  temizler; üst ve alt sıralar ~1,4 kat yavaş. Hedef türüne göre Acemi/Usta
  hamle oranı: kaya ~3, `topla` hepsi ~1,6, fener (ısısız) Acemi'de neredeyse
  hiç biter. Fener + kaya zorunda Acemi'ye şans veren tek düzen: fenerlerin
  altındaki sıralar ön ısılı (2) ve `soguma` kapalı (her soğuma Acemi'yi
  sıfırlar); K21'den önce `caprazSiniri` 2 Usta'yı Acemi'den çok
  yavaşlatıyordu (artık yasak). Kaya
  çıkarınca reaksiyon p90 artar (kaya ısıyı keser). Dev fişeği yukarı
  taşımak p90'ı 18–22'ye çıkarır; bunun yerine "M dev fişekten N'si" hedefi.
  Bayramda düşük Körük kapasitesi (12) Acemi'yi en çok yükselten düğme;
  ama bayramda uzun oynayan Acemi Usta'dan çok puan toplar (b19 Acemi
  kazançlarının ~%89'u 3★: K24'ün 3★ = Usta p85'i orada iyi oyunu ayırmaz).
  Varyant ölçümünde Acemi'yi 120+ tohumla ölç: hamle değişince oyunlar
  bağımsız örneklere döner, 60 tohumda ±%5 oynar.
- Deneyerek bulundu (20–25): barut izini Acemi'nin yakamadığı kenar/köşe
  döşemelerinden geçirmek yeni öğeyi hedefin merkezine koyar (b21). Bir
  bölümde `soguma` 3 Acemi'yi %5–28'e düşürür (K21'den önce `caprazSiniri` 3
  p90'ı Acemi'yi ezmeden sınırlıyordu; b21'de yerini ilk tahta tohumu ve
  Körük 16 aldı). Acemi'de sağ–sol asimetrisi var (sağ
  kenar hedefleri daha sık kalır; bot artefaktı). Zor bölümde Acemi p50'si
  (K24 2★) için 60 tohum yetmez (~6 kazanç): 200+ tohum. b24, b25'te Acemi
  kazanç p50'si Usta p50'sinden yüksek (geç kazanıp çok puan toplar).
- Bağımsız denetim (tohum 3000+, 300 tohum): zor bölümde Usta oranı tohum
  kümesine göre ±5 puan oynar (b25: 0–99 %78, 3000+ %87, 5000+ %86, 7000+
  %79, kalibre 0–499 %80; birleşik ~%82, Acemi ~%10); sınırda karar vermeden 2–3
  bağımsız küme birleştir. K21 öncesi ölçüm: `caprazSiniri` mutlak puanda Usta'yı
  çok düşürür ama oranca Acemi'yi daha çok düşürürdü (b25 `caprazSiniri` 2: Usta
  86 → 63, Acemi 10 → 4; b14 3 → 2: Acemi 49 → 35). b25'te 4
  yerine 3 fener: 24 hamlede Acemi +1,5 puan (Usta aynı), 25 hamlede Acemi
  +6 ama Usta ~%86 (değiştirilmedi). b14 reaksiyon p90'ı tohum kümesine göre
  13–15 (sınır 14). Acemi kazanç puanları dar dağılır (p40–p50 arası
  150–300 puan): K24'ün 2★'ı (Acemi p50) bağımsız tohumlarda Acemi
  kazançlarının %38–64'ünü en az 2★ yapar.
- Deneyerek bulundu (K21, gizli çapraz sınırı 14 bölümden kalkınca): çapraz
  serbestken Usta hızlanır (U4 %63, U8 %80, b37 %100), zincir, roket ve
  büyük reaksiyon artar. İşe yarayan görünür düğmeler: 6. renk (17, 19, 37,
  U4, U5; 12'de 4 → 5) zinciri kısaltır, roketi ve p90'ı düşürür; seyrek
  altıncı renk (doğum [8,8,8,8,8,1], [4,4,4,4,4,1]) eşit 6 renkten yumuşak
  (b19 eşit 6 renkte roket %33, sınıra yakın); kazancı hamleyle ayarla (U5
  19 → 25, U4 20 → 22, b37 24 → 25; fazlaysa U8 30 → 25). Zor bölümde
  Usta'yı düşürüp Acemi'yi koruyan doğum dağılımı (b15 [4,4,4,3,3] + hamle
  −1); hamle kesmek Acemi'yi, 6 renk ikisini birden ezer. Büyük reaksiyon
  açılıştaki hazır zincirden geliyorsa ilk tahta tohumunu tara (b21 124,
  b30 132; ipucunda el yolu olmamalı), Körük'ü küçült (21: 16, 30: 12, 40:
  14), sabit kapsülü kaldırıp hazır yıldız zincirini böl (b40); tutmazsa
  yıldız topunu kapat ([6,9,0]: 26, 30). Soğumayı seyreltmek (b17 2 → 4)
  Acemi'ye ısı şansı verir; tek kaya eklemek uzun zinciri böler (b14).
  Tutmayanlar: 5 renkli b10'da ~70 varyant (kafes ön ısısı, soğuma 3–12,
  yardım, kenar/köşe/döşeme ön ısısı, kafes sayısı, delikler; Usta [70, 85]
  iken Acemi %0–15 ya da süre < 60 sn ya da p90/p99 aşımı); b30'da [6,9,12]
  ile doğum, ön ısı, soğuma 2–4, dev fişek ve 60 tohum (p90 16–19); U5'te
  roketi kapatmak geçer ama oyun hissini bozar; U8'de eşit doğum (p90 16),
  6 renk (Usta %20). Usta mühürü "Tek hamlede N desen" çapraz serbestken
  basamaklı (b26: 8'de %32, 9'da %0; eşikle ara değer yok).

## Kanca arayüzü (Mühürler + Kasaba; docs/KANCALAR.md §C)

- Ortak bileşenler `src/ui/kanca.ts` (mühür satırları, HUD rozeti `MuhurRozeti`,
  `muhurUcur`, kandil hapı, `kandilUcur`), stil `src/ui/stil/kanca.css`, ikonlar
  `muhurSvg`/`kandilSvg` (`ikonlar.ts`, gradyanlar `ftl-mum`, `ftl-kil`),
  metinler `MK` (`metinler.ts`). Panel `src/ui/ekranlar/kasaba.ts`
  (`ui.kasaba(vm)`); harita: Kasaba düğmesi, kıvılcımlar, `haritaBalonu`.
- Görünüm modelleri `app/gorunum.ts`: `muhurVMleri` (yalnız 6. bölüm kazanıldıysa
  ve mühürlü ana bölümde; `oz` verilirse anlık durum), `kazandinKancalari`,
  `kasabaVM`, `kasabaKartlari`. Oturum: eylem sonu `muhurUcuslari` (yeni 'tuttu' +
  kayıtta basılı değil → uçuş); HUD rozeti ayrı özetten (`ozHud`: oynatma bitip
  uçuş başlayınca ilerler; Duraklat `oz` ile sonraki durumu gösterir);
  `ui.muhurTuttu(liste, kaynak)` noktaları önce "uçuşta" işaretler, Geri Sar /
  Eli / çıkış `muhurUcuslariniIptal` (damga, ses, etiket yok); kayıpta uçuş yok.
  Kazançta mühürler final ÖNCESİ durum ve finalsiz özetle değerlendirilir.
  Uygulama: `kasabaAkisi` (Yap → kayıt → harita kutlaması → 6/6 ise kasaba
  kartı; kandil sıradaki işe yetiyorsa panel kendiliğinden yeniden açılır),
  `haritaBalonu` (kasaba-ilk / hoşgeldin / sancak-ilk / Kandil yetti; ipucu
  ancak balon gösterilince "görüldü"; sancak balonu haritayı sancağa kaydırır
  ve `.f-harita-icerik` içinde durur; balon çıkan dönüşte oto-kart atlanır).
- Dikkat: `.f-sonda` (güvenli alan ölçüm sondası) global sınıf: durum sınıflarını
  önekle (`f-mr-*`). Harita aynı modelle yeniden çağrılırsa yeniden çizilmez
  (kutlama/sakin balonu kesilmesin). Yeni işin ışıkları `--kd` gecikmesiyle
  kıvılcımlar varınca yanar.
- Önizleme: `dev/arayuz.html?ekran=bolumOncesi&v=m|mi`, `hud&v=muhur`, `ucus`,
  `duraklat&v=m`, `kazandin&v=m|mt|mk|me` (mk: kalabalık ilk mühürlü kazanç,
  me: Usta'nın Eli), `kasaba[&ogretim=1]`, `haritaBalon`,
  `kasabaKarti&m=0`, `harita&kasaba=1|bos|yok`.

## Bölüm Mühürleri (K5 ölçümü; docs/KANCALAR.md §A.5, §A.7, KA13–KA15)

- Mühür yalnız bölüm JSON'unun `muhurler` alanıdır; doğrulayıcı biçimi ve
  bölüm içeriğiyle uyumu denetler (`bolumMuhurDogrula`, `bolumMuhurUyumu`:
  ölçünün nesnesi tahtada, süzgeçsiz R/nesil `"sans": true`, aynı ölçüde
  eşik Çırak < Kalfa < Usta, metin ≤ 34). Bölüm ayarı değişirse mühürleri
  `npm run bot -- --muhur --bolum N` ile yeniden ölç.
- Eşiği TEK tohum kümesinde bant kenarında seçme: P0'ın 2000+ kümesinde
  %23–25 seçilen 16 Usta mühürünün 8'i bağımsız 5000+ kümesinde %27–35
  çıktı (bant 8–25). İki kümeyi birleştir (`--json` raporundaki `dagilim`'lar
  toplanabilir; her eşiğin oranı yeniden oynatmadan hesaplanır), iç
  pencerede seç (Çırak A ≥ 48 / yedek U ≥ 90, Kalfa 36–54, Usta 11–20),
  üçüncü kümeyle onayla. Tam ölçüm 35 bölüm × 450 oyun ≈ 13 dk (2 işçi).
- Eşik adımları (Usta kazançlarında): kalan hamle +1 ≈ −10 puan; R +1 ≈
  −1…−6; "tek hamlede N döşeme/desen/is" Usta için basamak (%100 → %0–20:
  ilk tahta sabit, açılış hamlesi her tohumda aynı) — yalnız Çırak'ta kullan.
- Kısıt mühürü (`enCok`) kısıtlı botla ölçülür; doğal oran yanıltır
  ("Hiç 3'lük zincir" doğal %23, kısıtlı %100; "Körüksüz" kısıtlı %71–100).
- Acemi uzun oynar: oyun boyu biriken sayaçlarda ("5 roket yap", "N özel taş
  ateşle") Acemi oranı Usta'nınkinden yüksek; halka sayısı ve zincir boyunda
  bot amaç körüdür (insan için daha kolay).

Komutlar Windows PowerShell'de de çalışmalı: npm betiklerinde `VAR=1 komut`
gibi POSIX sözdizimi kullanma.

## Modüller ve sınırlar

- `src/core/` — saf kurallar. DOM, `Date`, `performance`, `Math.random`,
  kayan nokta sabiti yok; zaman birimi tik. `hamleUygula` girdiyi değiştirmez.
  API, olay sözlüğü, zamanlama ve görsel tahta: `src/core/README.md`
  (çizici olayları `olayUygula` ile uygular, `gorselFark` ile eşitler).
- `src/levels/` — bölüm JSON'ları (`veri/bNNN.json`), doğrulayıcı, günlük üretici.
- `src/bot/` — Acemi/Usta bot, `sim-cli.ts` (tsx ile Node'da).
- `src/render/` — tek tuval sahnesi (`OyunCizici`), sprite önbelleği, parçacık
  havuzu, olay oynatıcı, kamera. `shadowBlur` yasak (parıltı sprite'tan).
  Dikeyde üst bandın çoğunu DOM HUD kaplar: gök fişekleri görünür şeritte
  (`gorunurGok`: HUD'un ölçülen alt kenarı → tahta üstü) patlar; HUD bandına
  taşan kısım (gök parçacıkları, kovanlar, kartlara uçan kıvılcımlar, kart
  patlamaları) HUD'un üstündeki küçük ikinci tuvalde (`fisekPerdesi.ts`,
  arayüzün `f-fisek-katman`ı, z 25: HUD'un üstü, balon/bant/modalların altı)
  çizilir, ana tuvalde o banda kırpılır.
- `src/audio/` — WebAudio sentezi (`SesMotoru`); `src/audio/synth.ts` taban.
- `src/input/` — `YolCizici` (pointer + klavye).
- `src/ui/` — DOM ekranları ve HUD; metinler `src/ui/metinler.ts`.
- `src/meta/` — kayıt şeması ve ilerleme mantığı (saf, testli).
- `src/platform/` — RNG (görsel), kayıt deposu (bulut/tarayıcı/bellek),
  titreşim, canlı güncelleme kancası.
- `src/app/` — oyun akışı (P5): `uygulama.ts` (ekran akışı, harita döngüsü,
  günlük/sonsuz, ayarlar, test kancası), `oturum.ts` (bölüm içi döngü: girdi →
  önizleme → hamle → oynatma → HUD; final, kazandın/kaybettin, hayalet fitil,
  Usta'nın Eli, güçlendiriciler, Körük, öğretim balonları/el/boşta ipucu),
  `gorunum.ts` (meta → arayüz VM eşlemeleri, testli), `kayitci.ts` (SaveStore +
  yedek döndürme + bulut), `uretim.ts` (günlük/sonsuz üretimi Web Worker'da —
  `uretimIsci.ts`, `?worker&inline`; CSP engellerse ana iş parçacığında zaman
  dilimli — + önbellek). Reaksiyon yazısı ve "Şenlik başlıyor!" yalnız tuvalde
  çizilir. Açılış ekranı beklerken ilk bölüm `cizici.onIsit` ile önden pişer.

## Hedef ortam (oyuncu telefondan, WhatsApp'tan gelen bağlantıyla açar)

- Dikey telefon öncelikli: tasarım 390×844, alt sınır 360×640; masaüstünde
  fare + klavye. Tüm düğmeler alt bantta, başparmakla erişilebilir.
- claude.ai sayfa çerçevesinde çalışır: `alert/confirm/prompt` YOK (onayı
  sayfa içinde yap), indirme bağlantısı yok, `window.open` yok, harici
  görsel/ses/fetch yok. Her şey prosedürel; "Nunito" (değişken, Ekim 2026'da Baloo 2
  yerine; okunaklılık + yuvarlak hat) `src/ui/yazitipi.ts` ile
  gömülü (FontFace'e ikili veri: CSP font-src'ye takılmaz, ağ isteği yok).
- WhatsApp içi tarayıcı (Android Custom Tab, iOS Safari görünümü): ses yalnız
  ilk dokunuştan sonra; `localStorage` her erişimde try/catch; güvenli alan
  (`env(safe-area-inset-*)`) payları; `touch-action: none`; çift dokunma
  yakınlaştırması ve metin seçimi kapalı; tam ekran isteğe bağlı.
- 60 fps hedef; DPR en fazla 2; kare başına bellek ayırma yok.
- Tuvalde `desynchronized: true` KULLANMA: Android Chrome'da tek tamponlu ekran
  katmanı olur, her karede baştan çizilen sahne tablette boştayken titriyordu
  (annenin tableti, iki oyunda da). Boşta görünen her geçiş yumuşak olmalı:
  otomatik kalite parıltıyı `pariltiA` ile soldurur, deniz fazı donar, boşta
  ipucu dalgası 2,2 sn'de bir (3 geçişten sonra aralıklı), dolu körük nabzı 1 sn.
  Boşta ölçüm aracı: `node scripts/titreme.mjs <url> <klasör> tablet-dikey
  --bekle 12` (tuval boyutlanması, RO, kalite geçişi, piksel sıçraması, CSS
  animasyonları; gerçek donanımdaki ön tampon yırtılmasını ölçemez).

## Doğrulama

- Görsel iddiayı telefon görünümünde ekran görüntüsüyle doğrula
  (`scripts/shot.mjs`); "çalışıyor" demeden önce kareye bak.
- Kurallar için vitest; bölümler için bot (`npm run dogrula`).
- Linux bulut ortamında Chromium `/opt/pw-browsers/chromium` (betik kendisi bulur).
