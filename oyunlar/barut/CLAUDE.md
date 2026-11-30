# BARUT — çalışma notları

Turbofan'dan, FİTİL'den, EBRULİ'den ve LODOS'tan BAĞIMSIZ küçük oyun:
çöp adamlı, yıkımlı helikopter savaşı. Canvas 2D + TypeScript + Vite,
bağımlılık yok (yazı tipi, sprite, ses hepsi kodda; altyapı LODOS'tan).
Dil kuralı geçerli: kullanıcıyla, kod yorumlarında ve commit mesajlarında
Türkçe. Arayüz metinleri BÜYÜK HARF Türkçe.

Esin: kullanıcının beğendiği taramalı, gündüz, yıkımlı çöp adam oyunu
videosu. O oyunun kopyası DEĞİL: konu, çizimler ve kurallar özgün; ortam
kurgusal, gerçek ülke/ordu/bayrak yok. Tarzı koru, başka oyunu taklit etme.

Kullanıcı geri bildirimi (Kasım 2026, LODOS için): "kalite düşük, piksel
sayısı az, göz yoruyor". Bu yüzden burada açık zemin, düz tonlar, ince
tarama ve daha yüksek çözünürlük var. Siyah zemine seyrek beyaz nokta
(gürültülü tarama) YAPMA.

Yayın: https://claude.ai/artifact/EWcMNfL86UpbVwS6N42QeM (`npm run build:single`
→ `dist-single/artifact.html` aynı yolla yeniden yayınlanır; yetenek yok,
rekor yalnız cihazda `localStorage`).

## Komutlar (bu klasörde)

```powershell
npm ci
npm run dev                 # http://localhost:5173
npm test                    # vitest (simülasyon + bot pilot)
npm run typecheck
npm run build:single        # → barut.html + dist-single/artifact.html
node scripts/shot.mjs <url> <png> [w] [h] [js]      # L = window.__barut
node scripts/kayit.mjs <url> <klasör> [başlangıç-sn] [süre-sn] [fps]
node scripts/oynanis.mjs <url> <klasör> [en-çok-sn] [kazanç] [kenar-itme 0|1]   # gerçek girdiyle, gerçek zamanda
```

## Kod haritası

- `src/tuval.ts` — açıklık tamponu (0 mürekkep … 255 kâğıt) + vurgu katmanı
  (kan, ateş, kuru kan, akkor). `sun()` 7 gri kademeye indirir; ara değerler
  komşu iki kademe arasında Bayer 4×4 ile taranır. Kademelere denk gelen
  değerler (0, 42, 85, 128, 170, 213, 255) DÜZ görünür; düz yüzeylerde
  bunları kullan, ara değerleri yalnız geçiş ve duman için. `leke()` yarı
  saydam duman/toz, `cizDon()` döndürülmüş sprite.
- `src/sprite.ts` — sprite'lar `Boya` ile çizilir (çokgen `p`, kutu `k`,
  daire `o`, çizgi `c`, nokta `n`, `teker`); gövde düz tonlarla boyanır,
  `kenar()` siluete 1 piksel mürekkep çeker, ince ayrıntı (cam, panel
  çizgisi, perçin) kenardan SONRA eklenir. Hepsi sağa bakar. Her sprite'ın
  dönme merkezi ve bağlantı noktaları (direk ucu, namlu) yorumunda yazılı;
  `sahne.ts`'teki `cizDon`/`yerel` çağrıları bu sayılara bağlı.
- `src/dunya.ts` — simülasyon: helikopter (yay-sönüm, otomatik top + roket),
  askerler (koş/nişan/panik/yanıyor), araçlar (tank, uçaksavar, kamyon),
  hava (düşman helikopteri, jet, dost nakliye), mermiler, `patlat()` (hasar,
  krater, panik, zincirleme), bez bebek (7 nokta verlet, kopabilen bağlar),
  parçalar, dalgalar. Tohumlu RNG, sabit 1/60 s adım, `olaylar` kuyruğu.
- `src/sahne.ts` — çizim, `K = 1,5` katı çözünürlükte (ekran `EK = 360`
  piksel). Simülasyon dünya biriminde kalır; dünya → ekran yalnız `X()` ve
  `Y()` ile. Açılışta üretilenler: uzak katman (soluk şehir), orta katman
  (pencereli, balkonlu, top yemiş binalar), toprak dokusu (dünyaya sabit:
  katmanlar, taşlar, kökler, boru, kemikler). Çöp adamlar kodla çizilir
  (`adam`: iki parçalı uzuv, miğfer, sırt çantası). HUD ekran pikselinde.
- `src/dekor.ts` — açılışta bir kez boyanan dekor: uzak katman (iki sıra
  soluk yapı, düzenli pencere ızgarası), orta katman (üç cephe tarzı:
  apartman, iş hanı, eski taş bina; balkon, yangın merdiveni, çatı panosu,
  top deliği, yangın izi) ve yıkılabilir binaların derisi (`binaDerisi(tur)`:
  ev 72×60, dükkân 72×42, atölye 84×48 piksel; 0 saydam, 1 mürekkep).
- `src/ses.ts` — WebAudio sesleri. `src/main.ts` — döngü, göreli sürükleme,
  `window.__barut` (`dondur`, `ilerlet(sn)`, `basla`, `ciz`, `dunya`).

## İki cephe (Kasım 2026, kullanıcı kararı)

Siper dünyanın ortasında (`SIPER_X = 480`, ön kenarlar ± `SIPER_YARI = 60`),
dünya `DUNYA_G = 960` birim; düşman iki kenardan girer. Playtest'in en büyük
bulgusu buydu: tek cephede helikopter sürenin %86'sında aynı noktada duruyordu.
Bot şimdi sürenin ~%50'sini her cephede geçiriyor.

- Bir birliğin yanı konumundan okunur: `yanOf(x)` (+1 sağ, sola yürür; −1
  sol, sağa yürür), `onMesafe(x)` (siperin o yandaki ön kenarına uzaklık).
  Siperi kimse geçemediği için yan değişmez; ayrı alan tutulmaz. Yeni yönlü
  kod yazarken `x -= …` YAZMA: `gid = -yanOf(x)` ile çarp. Aracın `dur`u
  mutlak x'tir (`on + yan * uzaklık`); "varmadı mı" = `(x - dur) * yan > 0`.
- Dalgalar (`kuyruk: {tip, yan}`): 1. sağdan, 2. soldan; 3. ve 4. dalga iki
  YARI (önce bir yan, bitince öbürü); 5. dalgadan sonra 6–10'luk öbekler
  hâlinde yan değiştirir. Her yan değişiminde doğum durur (5 sn, 5. dalgadan
  sonra 3 sn) ve `cephe` olayıyla "ŞİMDİ SOLDAN!" duyurulur. Kullanıcı ilk
  sürümde (3. dalgadan itibaren 4–8'lik öbeklerle sürekli yan değişimi)
  "ikisine de yetişmek zor, 2. levelda bile zorlandım" dedi.
- CEPHE GEÇİŞİ: kenardaki ok artık düğme (`cepheDugme`, çerçeveli; çizim ve
  dokunma aynı yeri kullanır). Dokununca `cepheyeGit(yan)`: helikopter o
  cephedeki en ilerideki düşmanın 45 birim gerisine (siperden en çok 300)
  kendiliğinden uçar: hedef 470/sn kayar, en yüksek hız 480, biraz yükselir,
  arkasında hız çizgileri; kamera ve `kam.oran` geçişte hızlanır. ~500
  birim ≈ 1,5 sn. İlk 0,25 sn'den sonra sürüklemek iptal eder. Klavyede Q/E.
  Asıl yorucu olan cepheler arası yolu parmakla sürüklemekti.
- Üs simetrik: ortada kule (nöbetçi iki yana ateş eder), her duvarda iki
  tüfekçi + bir makineli yuvası (`kadro`: dx, rol, yükseklik, baktığı yan),
  subay ortada. Ön geçiş `P(px, w)` ile sol yana aynalanır. Siperin önündeki
  ilk ~100 birimde süs yok (araç ve asker orada durur, karışmasın).
- Kamera: helikopter siperin sağındaysa ekranın sol %36'sında, solundaysa
  sağ %36'sında (`kam.oran`); geçiş helikopterin KONUMUNA bağlı ve yavaş
  (saniyede 0,09). Yöne bağlı öne atlama yine YOK. Roket menzili 172 → 150
  (ekranda kalsın). Kamera iki kenardaki doğum şeridini (44 birim) göstermez.
- `cepheHud()` / `cepheBilgi(yan)`: ekran dışındaki düşmanlar için o kenarda
  düğme (ok + sayı); en yakını sipere 130'dan yakınsa kırmızı yanıp söner. Uçak uyarısı geldiği
  kenarda (`jetUyariYan`). Köprücü ve bekleme sayaçları cephe başına
  (`kopruSayac[2]`, `askerBekliyor[2]`); köprü `kok` ucundan açılır.
- Cip HMMWV çizgisinde; oranlar kullanıcının gönderdiği yan görünüşten
  (kopya değil, hatlar): tavandan kuyruğa UZUN eğik arka, düz tavanda kapak,
  dik ön cam, alçalan uzun kaput, iki kapı (üstte koyu cam, altta çapraz
  baskı), gövdenin altına taşan iri tırtıllı tekerler (teker merkezi eşik
  hizasında), düz tavanlı çamurluk boşlukları, kuyrukta uzun kamçı anten,
  önde turuncu arkada kırmızı lamba (vurgu katmanı), iri köşeli kamuflaj
  lekeleri. Nişancı tavandaki kapaktan belden yukarı görünür. Kabinin önü
  DİK (yandan cam görünmez), hemen önünde uzun çerçeveli ayna; kaput kabine
  cam alt hizasında bağlanır, yanında girintili koyu panel + kayış, üstünde
  kaldırma halkası (kullanıcı: "ön cam kısmı olmamış": ayna öne yapışık koyu
  bir bloktu, kaput alçaktı). Anten tavanı 17 piksel aşar: araç `JEEP_ANTEN`
  satır aşağıda çizilir, bağlantı noktaları buna göre.
- Makineli cip (`T_JEEP`): hızlı (58), 3 can; sipere 50–90 birim sokulup
  5'lik seri atar (seri başı 2,5 hasar), helikopter 135 içindeyse ona döner.
  Oyuncu öbür cephedeyken geri dönmeye zorlar; 3. dalgadan sonra gelir.
  Mürettebat ve namlu çizimde eklenir (hurdada görünmesinler); `yuk = 2`
  vurulunca savrulan iki kişidir. `piyadeMi()` üst sınırlıdır: yeni araç
  tipi eklerken `>= T_MAKINELI` gibi açık uçlu koşul YAZMA (cip piyade
  sanılıp asker olarak doğuyordu).
- Kenar itme 230/sn (cepheler arası ~500 birim; parmak kenardayken geçiş
  ≈ 2 sn).

## Hangar ve ilerleme (Kasım 2026, kullanıcı fikri)

"Dandik helikopterle başlayalım (7,62'lik minigun), roketleri, tanksavar ve
hava füzelerini açarız, ek zırh takarız, sonra bir sonraki helikoptere
geçeriz; en sonda dikey kalkışlı jet. İlerleme tablosu için War Thunder'ı
kullanabilirsin." Yapı araştırma ağacından esinli; adlar, sayılar ve ekran
bize ait (o oyunun arayüzü, adları, varlıkları kopyalanmaz).

- `src/hangar.ts`: `HELILER` (hat), geliştirmeler (`ModTanim.uygula`), kayıt
  (`localStorage` `barut.hangar.v1`: `ap`, `sahip`, `secili`, `mod`; bozuk
  kayıt ayıklanır), `donanimKur(kayit)` → `Donanim`. `src/hangarEkran.ts`:
  ekran; çizerken dokunma bölgelerini döndürür (çizim ve dokunma aynı sayılar).
- Simülasyon yalnız `Donanim`ı bilir (`Dunya` kurucusunun 3. değişkeni):
  `tur` (görünüş), `can`, `hiz`, `zirh` (kurşun hasarını azaltır), `topAra`,
  `topArac`, `topTank`, `roket` (0: yok), `atgm`, `aam`, `bomba`.
  `VARSAYILAN_DONANIM` = geliştirmesiz ağır saldırı = ESKİ DENGE; testler ve
  botlar bunu kullanır, sayıları değiştirme.
- AP = skor / 8, oyun bitince eklenir. Hat: KEŞİF (Alouette III çizgisinde;
  minigun piyadeyi biçer, tanka işlemez; roketi yok; 65 can, 2 bomba) →
  SALDIRI (AH-1 çizgisinde, 1200 AP) → NAKLİYE (UH-1 çizgisinde, 2200 AP) → AĞIR SALDIRI (AH-64 çizgisinde, 3500 AP) → DİKEY
  KALKIŞLI JET (AV-8B çizgisinde, 8000 AP). Keşif geliştirmeleri: roket yuvası 250, çift şerit
  300, motor 350, bomba askısı 400, ek zırh 450. Ağır saldırı: tanksavar füze
  900 (`M_ATGM`: yalnız araca, tankı tek atar, 4,5 sn), hava füzesi 900
  (`M_AAM`: 240 menzil, 5 sn), zırh delici 700, motor 600, ek zırh 800.
- DİKEY KALKIŞLI JET (`tur` 2, `SPR_HARRIER`): helikopterle aynı kumanda
  (asılı durur), pervanesiz (`HELI_CIZIM.rotor = 0`); iki lüleden aşağı egzoz
  konisi çıkar, hızlanınca geriye yatar (sprite'ın ÖNÜNDE çizilir), ses
  kesintisiz gürleme (`ses.motor(true)`). 90 can, hız 1,3, zırhsız; top
  0,09 sn aralık ve araca 0,7 (ağırdan sert), 6 bomba ve bomba 1,7 sn'de
  dolar (`Donanim.bombaDolum`; ötekilerde 2,6). Geliştirmeler: SALKIM BOMBA
  1400 (yalnız jette: `Donanim.salkim`, her bırakışta üç bomba yelpaze açılır),
  güdümlü füze 1100, hava füzesi 900, art yakıcı 800, kabin zırhı 1000.
  Bomba güçlendirmesi en çok sayıyı `max(6, dn.bomba)` yapar (6'dan çok
  bombası olanı azaltmasın).
- SALDIRI (`tur` 3, `SPR_KOBRA`, kayıtta `hafif`): çevik (hız 1,08), 80 can,
  üç namlulu top (0,11 sn; araca 0,35), roket 1,5 sn, 2 bomba. Geliştirmeler:
  ROKET SALVOSU 500 (yalnız onda: `Donanim.roketSalvo = 2`, roketler 0,14 sn
  arayla ikişer çıkar, dolum son roketten sonra işler), tanksavar füze 800,
  motor 400, bomba askısı 450, ek zırh 600.
- NAKLİYE (`tur` 4, `SPR_HUEY`): iri, ağır (hız 0,9), dayanıklı (115 can);
  kapı makinelisi piyadeye iyi, zırha zayıf (araca 0,28); roket 1,6 sn,
  3 bomba. Kendine özgü geliştirme ÜS İKMALİ 1200 (`Donanim.ikmal = 3`):
  üssün üstünde (`|x − SIPER_X| < 68`) yavaşça (hız < 70) durunca üs saniyede
  3, helikopterin kendisi 1,8 can onarılır; halattan sandıklar iner
  (`ikmalT`), `tak` sesi. Oyunu çoğunlukla helikopterin düşmesi bitirdiği
  için asıl değeri kendini onarmasıdır: geri çekil, onarıl, dön. Öteki
  geliştirmeler: çift nişancı 500, çift roket yuvası 550, bomba askısı 450,
  ek zırh 900. İlk denemede gövde onarımı 1,5 kattı: bot dalga arasında
  üste beklediği için tam nakliye tam ağır saldırıyı yakalıyordu.
- `Donanim.tur` çizim sırasıdır (0 keşif, 1 ağır, 2 jet, 3 saldırı, 4 nakliye), hangar
  sırası değil; yeni araç SONA eklenir ki eski kayıtların anlamı değişmesin.
- Hangar yerleşimi kart sayısına göre dört kip: iri kartlar (çok uzun ekran),
  olağan (80 piksel), dar (72 piksel, ara 4) ve hiçbiri sığmazsa KAYAR
  (beş kartla tuval boyu 690'dan kısaysa): başlık ve alttaki düğmeler
  yerinde kalır, içerik aralarında sürüklenir (`hangarCiz(…, kaydir)`,
  `hangarKaydirSinir`; sağda kaydırma çubuğu, aşağıda içerik varsa yanıp
  sönen ok; fare tekeri de çalışır). Kayarken dokunuş parmak KALKINCA
  işlenir (8 pikselden az oynadıysa); başlığın ve alt şeridin altında kalan
  düğmeler dokunma listesinden çıkarılır. Sınıf adı en çok ~22, açıklama
  ~24 harf: uzunu karttan ya da düğmenin üstüne taşıyor.
- Bot ölçümü 8 tohumda GÜRÜLTÜLÜ: mürettebat kuralı rastgele sayı sırasını
  değiştirince (denge aynı) ortalamalar ±%40 oynadı (çıplak saldırı 576 →
  992, tam nakliye 1895 → 1594, çıplak jet 719 → 1230; sıralama korundu).
  Fiyat kararını tek ölçüme bağlama; küçük farkları yorumlama.
- Bot ölçümü (8 tohum, ort.; `pilot()` ile, ölçüm testi geçici yazılır):
  çıplak saldırı 3.–7. dalga, 576 AP; tam saldırı 4.–9., 1449 AP;
  çıplak nakliye 4.–6., 579 AP; tam nakliye 6.–10., 1895 AP;
  çıplak keşif 3.–4. dalga, 196 AP/oyun; tam keşif 4.–7., 819 AP; çıplak ağır
  4.–8., 1099 AP; tam ağır 5.–9., 2352 AP; çıplak jet 3.–8., 719 AP; tam jet
  5.–9., 1782 AP. BOT JETİ HAFİFE ALIR: hızı kaçmak için, bombayı da
  neredeyse hiç kullanmaz (düşmanın 50 birim gerisinde durur, üstüne
  gitmez). Jetin insan elinde ağırdan iyi olup olmadığı ÖLÇÜLMEDİ. Yeni araç
  ya da geliştirme ekleyince bu tabloyu yeniden ölç.
- HUD simgesi araca göre (`SPR_SIMGE_ARAC[Donanim.tur]`, 23×9, `sprite()`
  ile harf harf çizili; oranlar asıl sprite'ın 23 piksele küçültülmüş
  siluetinden). Eskiden jet uçarken de helikopter simgesi duruyordu. Yeni
  araç eklerken bu diziye de simge ekle (sıra = `tur`). Can %30'un altına
  inince çubuğun çerçevesi kırmızı yanıp söner. Bomba sayacının kutuları
  açık çerçevelidir: dolu bomba siyah kutuydu, koyu toprağın üstünde hiç
  görünmüyordu. HUD öğesi eklerken hem açık gök hem koyu toprak üstünde bak.
- Yeni helikopter eklemek: `sprite.ts`'te sprite + `*_N` + hurda,
  `sahne.ts` `HELI_CIZIM`e satır (sıra = `Donanim.tur`), `hangarEkran.ts`
  `SPR`, `hangar.ts` `HELILER`de `yakinda`yı kaldır. Sprite için örnek şart:
  gözle çizilenler iki kez beğenilmedi. Örnek kaynağı: Wikimedia Commons'taki
  "<araç> 3-view line drawing" / "<araç> Drawing.svg" dosyaları. ÖZGÜN DOSYA
  İSTEME: `Special:FilePath/<ad>?width=960` ile STANDART küçük resim boyu
  iste (250, 330, 500, 960, 1280…); özgün dosya ve standart dışı genişlik
  (1400) saatlerce 429 verdi, hata sayfası da bunu söylüyor. Arama API'si
  birkaç istekten sonra 429 verir, aralıklı dene. Yan görünüşü kırp, 8 kat büyütüp
  10 piksellik ızgara bas, noktaları oku, sprite ölçeğine böl (jette /3),
  sonunda örneği aynalayıp aynı ölçekte sprite'ın üstüne koy. Örnek resim
  depoya GİRMEZ (yalnız ölçü alınır). Hangar kartına sığması için sprite en
  çok ~103 piksel geniş olmalı (2 katı 206; düğmeye taşıyordu).
- MENÜ OKUNABİLİRLİĞİ (kullanıcı: "menüyü daha okunabilir yapalım"): menü
  ekranlarında yalnız DÜZ tonlar (0, 85, 170, 213, 255). Ara tonlar taranır;
  taranmış gri yazı (ton 100/128) ve taranmış zemin (236) küçük yazıyı
  bulandırıyordu. Hiyerarşi: siyah başlık şeridi + beyaz yazı → beyaz kartlar
  → siyah bölüm şeridi → beyaz satırlar; ad ölçek 3–4, açıklama ölçek 2 ama
  koyu gri (85), düğme yazısı ölçek 3, vurgulu düğme siyah zeminli (OYNA),
  alınamayan düğme gri. Çubuklar 10 dilimli. Yazı tipinde parantez YOK
  (boşluk basılır). Üç ekran boyunda (615 / 725 / 857 piksel) denendi.
- Başlık: logonun altında yan yana OYNA (siyah) ve HANGAR; helikopter
  düğmelerin altında alçakta süzülür; ipuçları altta düz siyah şeritte, aynı
  boyda (ölçek 3, kısa cümleler). Sonuçta: skor, altında kırmızı `+AP`,
  altında rekor; panelin altında HANGAR.
- Akış: başlıkta ve sonuç ekranında HANGAR düğmesi (`hangarDugme`); başlığın
  başka yerine dokunmak oyunu başlatır. Deneme: `scripts` yok, geçici
  Playwright betiğiyle `localStorage`a kayıt yazıp dokunarak denendi.

## Kurallar ve tuzaklar

- Dünya genişliği `G = 240` birim; çizim `K = 1,5` ile 360 piksel
  (telefonda piksel başı ≈ 1 CSS pikseli). Kullanıcı "daha detaylı" isteyince
  simülasyona dokunmadan yalnız çizim ölçeklendi. Dünyayı 360 birim yapmak
  denendi: birimler küçücük kaldı. Yazı ölçeği HUD'da 3.
- Kamera pikseli kare başına BİR kez yuvarlanır (`kam`); her şey
  `round(wx*K) - kam` ile çizilir, yoksa kayarken nesneler birbirine göre
  titrer. Zemin sütunları `yer[]` arasında doğrusal ara değer alır.
- Ufkun altı koyu toprakla doldurulur: derin çukurun içinden gök (beyaz)
  görünmesin (kullanıcı ekran görüntüsüyle yakaladı).
- Sandık halatla alınır: helikopter üstündeyse (yatay < 30, 150'ye kadar
  aşağıda) sandık yukarı çekilir. Çukura inmek gerekmez; helikopterin inme
  sınırı çukur dibine yetmiyordu.
- Uyuyan bez bebek altı oyulunca uyanır (`krater` içinde); 7 sn yatınca ya
  da sayı 30'u geçince `yigin()` ile zemine karışır ve araziyi yükseltir
  (`les[]` doku izi). Hurda 15 sn sonra aynı şekilde. Kullanıcı isteği:
  "cesetler birikse dağ olsa".
- Modeller gerçek araç siluetlerinden esinli (kullanıcı isteği: "olabildiğince
  yakın"): oyuncu helikopteri AH-64 çizgisinde; oranlar kullanıcının
  gönderdiği piksel örnekten ("bire bir kopyalama, hatlar ve oranlar böyle"):
  uzun ALÇAK gövde, uzunluğun üçte biri kadar ince ve hafif yükselen bom,
  burna yakın DÜZ TAVANLI iki panelli koyu kabin, hemen arkasında ince direk
  ve küçük iki kademeli kubbe, kabinle aynı yükseklikte motor kaportası,
  düz karın, burun altında uzun namlulu top, önde ana teker, kuyruk ucunda
  uzun dikmeli teker, geriye yatık dar dikme. İlk denemem kısa ve tombuldu;
  ikincide bom gövdenin ÜSTÜNDEN çıkıyordu ve karın basamakla bitiyordu
  (kullanıcı: "alt arka kısmı olmamış"). Doğrusu: motorun arkasında sırt
  alçalır, karın yükselir, ikisi orta-alt hizadaki boma kavuşur; kuyruk
  tekeri bom ucundan inen dolu bir dikmededir, yatay denge alçaktadır.
  ÖLÇEREK ÇİZ: örnekteki noktaların (x, y) değerlerini sprite ölçeğine çevir,
  8 kat büyütüp örnekle yan yana bak; göz kararı iki kez tutmadı. Mi-24, T-72,
  ZSU-23-4, Ural, HMMWV, MiG-21, C-130. İşaret, bayrak, ülke YOK. Bağlantı noktaları
  `*_N` sabitlerinde (`ox, oy`, `direk`, `namlu`, `kule`…); sprite'ı
  değiştirince onları da güncelle.
- Araçlar zemine oturur: `durus()` ön/arka temas noktasından eğim ve taban
  verir, gövde `cizDon` ile yatar, kule gövdeye 1 piksel biner (boşluk
  kalmasın), namlu dengelidir (dünya açısında kalır; simülasyondaki atış
  yönüyle aynı olsun diye).
- Kamera: ±16 birimlik serbest kuşak; helikopterin ekrandaki yeri için "İki
  cephe" bölümüne bak. Yöne göre öne atlama YOK (sürüklerken helikopteri
  ekranda geri kaydırıp "takılıyor" hissi veriyordu).
- Sürükleme: yatay kazanç parmak hızıyla 1,35 → 2,6 arası (fare ivmesi),
  dikey 1,25 sabit; parmak ekran kenarındaysa helikopter gitmeye devam eder.
- Kan izi zamanla kurur ve silinir (`kanSayac`); taze parlak, eski koyu.
- OKUNABİLİRLİK KURALI: mürekkep siyahı yalnız hareketli birliklerindir
  (asker, araç, mermi). Dekor (sokak döküntüsü, ağaç, dikenli tel, ot) gri
  tonlarla ve koyu gri kenarla çizilir (`kenar(T1)`; gövde T3/T5, ışık T5/B,
  gölge T2). Dekor siyah olunca askerler arada kayboluyordu. T4 gövde arka
  plan binalarıyla (170) aynı tonda kaybolur, kullanma.
- Sabit süs sprite'larında alt orta yere oturur (`w >> 1, h - 1`); lamba
  ayna alınabildiği için kaidesi (8, 67)'de. Kalın parça `Boya.kal()` ile
  çizilir, `kenar()`dan sonra ışık/gölge çizgisi eklenir; ince sürgün
  kenardan SONRA tek piksel çizilir (kenarlı ince çizgi 3 piksel kalın ve
  kapkara oluyor; ağacın tacı ilk denemede koyu bir yumaktı).
- Hurdalar `hurda()` ile sağlam sprite'tan türetilir (`SPR_H_*`): kül grisi
  gövde, koyu gri çizgi, isabet çevresinde is, köşeli delik (`acik` olan
  silueti koparır). Eskiden düz siyah siluetti (`koyu = 255`). Sprite'ı
  değiştirince delik yerlerine de bak.
- Piyade çeşitleri (`T_TUFEK`, `T_ROKET`, `T_MAKINELI`, `T_NISANCI`,
  `T_SUBAY`; `piyadeMi()`): makineli yavaş yürür, yüzüstü yatıp 4'lük seri
  atar; keskin nişancı uzakta diz çöker, 1 sn lazerle nişan alıp hızlı tek
  mermi atar (9 can); subay ölünce çevresindekiler panikler. `kilik` tohumu
  görünüşü seçer (başlık, çanta, atkı, boy farkı, süngü); davranışı
  etkilemez. Çizim: `adam()` → `sapka()`, `canta()`, `silah()`, `yuzustu()`.
- Üs (`siper()`): arka geçişte bayrak, çadır, cephanelik, telsiz direği,
  kütük çatılı sığınak, gözetleme kulesi; ön geçişte kule korkuluğu ve HER
  İKİ YANDA makineli yuvası, iki sıra kum torbası duvarı, dikenli tel. Hasar
  eşikleri 66 / 50 / 33 / 0. Dostların görevi `rol`: 0 duvarda tüfekçi,
  1 ağır makineli (6'lık seri), 2 kule nöbetçisi (`yukseklik` 44), 3 subay
  (dürbün, ateş etmez, helikopteri izler). Dalga arasında sevinirler.
- Dost askerler (kullanıcı: "base'deki askerler kötü duruyor"): duvardaki
  tüfekçiler atış basamağında durur (`yukseklik` 6), göğüsten yukarısı kum
  torbalarının üstünde kalır; eskiden yalnız miğferleri görünüyordu. Açık
  renkli yelek + başın üst yarısını örten açık miğfer (geniş kenarlı miğfer
  mantar gibi duruyordu), kalın bacak. Makineli ve subay çizimi `yon`a göre
  aynalanır (iki cepheden sonra sol yuvadaki makineli ters duruyordu).
  Düşman bacağı İNCE kalır: kalabalıkta kalın bacak yumak oluyor (denendi).
  Sağ yanda büyük komuta çadırı askerlerin arkasında fon olur.
- Kenara `GIRIS` (62) biriminden yakın düşman hedef alınmaz, vurulmaz
  (`sahnede()`); helikopter kenarlara `HELI_KENAR` (96) biriminden fazla
  yaklaşamaz (kullanıcı: "sağa sola daha çok gidilebilsin"; eskiden 215).
  Tek cephedeyken sınır pusuyu önlüyordu; iki cephede bir kenarda beklemek
  öbür cepheyi boş bırakır, sınır gevşetilebildi.
- Dizi üstünde geriye doğru dönerken `patlat`/`siperHasar` başka elemanları
  silebilir: döngü başında `if (!s) continue` koruması var, kaldırma. Aynı
  hata gömülerde de çıktı (mayın patlarken krater başka gömüleri çıkarıyor);
  oynanış testi yakaladı, testi var.
- Zemin `yuk * 0,70`'te: toprak kesiti ekranın alt %30'u (kullanıcı isteği:
  derinlik artsın). Krater derinliği `zemin + 11` ile sınırlı; yalnız `kazi`
  patlamaları (oyuncu bombası, mayın) `zemin + 88`'e kadar oyar. Gömüler
  11–75 birim derinde; sığ olanı 1–2 bomba açar.
- Araçlar ve düşman askerleri `yolY()` üstünde yürür (zemin ya da köprü).
  ASKERLER DE `engel()` kuralına uyar (kullanıcı: "askerler çukurdan
  geçebiliyorsa köprünün mantığı yok"): derin çukurun başında dururlar
  (`engelli`; kılığa göre kenardan 0–28 birim geride, üst üste binmesinler),
  oradan ateş edebilirler, köprücüyü onlar da çağırır. Panikleyen ve yanan
  asker çukur kenarında geri döner. Çukur dibinde duvara dayanan asker
  köprücü çağırmaz (yoksa sonsuz köprücü gelirdi). Altı 7 birimden çok
  oyulan sabit süs yok olur (çukurun içinde asılı kalıyordu).
  `engel()`: 16 birim ileride 14'ten derin iniş (ve varılan yer `zemin + 18`
  altındaysa: leş yığınının öbür yüzü çukur sayılmaz, köprü çağırmaz) ya da
  34'ten yüksek duvar varsa araç durur (`engelli`). Tek bomba çukuru geçilir, üst üste
  bombalanan geçilmez. Bekleyen varsa 16 sn'de bir köprücü (`T_KOPRUCU`)
  gelir, çukur başında 2 sn'de köprü serer (`kopruKur`, en çok ~110 birim).
  Köprü 7 can; patlamayla çöker, üstündeki araç ve askerler ölür.
  Çukur başında kalan kamyon askerlerini indirir; menzildeki tank ateş eder.
- Yıkılabilir binalar (`binalar`, hücre `HUCRE = 4` birim). KADEMELİ YIKIM
  (kullanıcı: "gerçek yıkım gibi, Battlefield 4 tarzı; kademeli yıkılması
  güzel"). Her hücrenin iki canı var: `kabuk` (cephe) ve `govde` (taşıyıcı),
  ikisi de `2 + kat`. `binaHasar` patlamanın `r*0,45+2` yarıçapında üç kuşak
  hasar verir: göbek (q < 0,36) 3 (r ≥ 24 ise 4), orta (q < 0,72) 2, kenar 1.
  Hasar önce kabuğu yer: kabuk bitince hücre durur ama İÇİ GÖRÜNÜR
  (`dekor.ts` `binaIci(tur)`: cepheyle aynı ölçüde oda kesiti); gövde de
  bitince hücre yok olur, arkası gök. Yani roket ilk vuruşta odayı açar,
  aynı yere ikinci vuruş duvarı deler; bomba tek vuruşta deler.
  `binaDenge` taşıyıcıya bakar: hücre ya altındaki sağlam hücreye basar ya
  da aynı sırada altı dolu bir hücreye en çok 2 hücre uzaktan asılır (lento);
  tutunamayan kopar, %40'ı havada dağılır, kalanı moloz olur. Moloz yük
  taşımaz. Deliğin üstü bu yüzden hemen çökmez; zemin kat gidince bina iner.
  Sağlam hücre %45'in altına inince bir kez "BİNA ÇÖKTÜ!" (`coktu`).
  Sığ patlama sağlam temelin altını oymaz (`temelVar`); yoksa duvara değen
  her roket krater açıp sütunları dilim dilim moloza çeviriyor, kademeli
  yıkım hiç görünmüyordu. Derin kazan bomba ve mayın oyar.
- BİNADAKİ ASKER (kullanıcı: "binayı tamamen patlatmadan vurmanın bir yolu
  olsa"): içeridekiler belli pencerelerde durur (`nobet`: hücre sıraları;
  `asker` sayısı bununla eşlenir, `nobetEsle`). Üç yolla ölürler: patlamanın
  göbeği penceresine denk gelirse; hücresi yıkılır ya da düşerse; top mermisi
  penceresinden girerse (`PENCERE_VURUS` 0,05; cephesi dökülmüş, açıkta
  kalmışsa `ACIK_VURUS` 0,2). Top penceredeki nöbetçiyi kendiliğinden hedef
  alır (açıktaki piyadeden sonra); roket pencereye nişan alır ve oraya varana
  dek duvara çarpmaz (`Mermi.nx/ny`), ama `ROKET_SACILMA` 12 birim saçılır:
  çoğu kez yanına düşüp cepheyi açar, adamı top bitirir. Ölçüm (6 tohum, 3
  nöbetçi): eski kodda keşif helikopteri dolu binayı HİÇ temizleyemiyor,
  ölüyordu; şimdi 9–14 sn ve 11–24 can. Roketliler 5–10 sn'den 3–5 sn'ye
  indi ve bina %90 ayakta kalıyor. Kolaylaşmanın karşılığı tahkimat.
- TAHKİMAT (kullanıcı: "binalar her yeniden yapıldığında daha dayanıklı
  yapılsa, ya da seviyeyle mi? bir şeyler dene"). Seçilen: hücre başına.
  Ustalar YIKILMIŞ hücreyi yeniden örerken `kat` bir artar (en çok 2): canı
  3, sonra 4 olur; görünüşü sıva → sıvasız briket → perçinli çelik levha.
  Yalnız çatlamış ya da cephesi dökülmüş hücre sıvanır, katı artmaz. Böylece
  zorluk oyuncunun kendi yıktığı yerde ve gözle görülür biçimde artar;
  seviyeye bağlamak görünmez bir zorluk olurdu. Tahkimli pencere nöbetçiyi
  topa karşı kat başına %30 daha iyi korur. Bitince "DAHA SAĞLAM ÖRÜLDÜ!".
  Kat 1'de roketin göbeği cepheyi ancak açar, kat 2'de iki vuruş ister.
  Roket ve bomba hücrelere çarpar, top mermisi geçer.
- Binalar BOŞ başlar (kullanıcı: "sahadan gelen askerler binaya girsin de
  öyle yıkılsın"). `binayaGir()`: koşan tüfekçi ya da makineli kapının
  (`kapi`) önünden geçerken %45 ihtimalle girer (kılığından, bina başına bir
  karar); en çok 3 kişi, bina %60'tan çok ayaktaysa ve atış penceresi
  kaldıysa. İLK DALGADA kimse girmez (`dalga < 2`): roketsiz keşif
  helikopteri dolu binayı yıkamıyor, dalga 70 sn sınırına kadar
  kilitleniyordu (oynanış testinde skorun 20 sn hiç değişmemesinden görüldü). İçeridekiler `dusmanSayisi()`na sayılır: dolu bina yıkılmadan
  dalga bitmez (70 sn sınırı hariç). Çatının üstünde kişi sayısı kadar
  yanıp sönen kırmızı `!` çıkar.
- MÜRETTEBAT (`murettebat()`, `aracHasar` sonunda, patlamadan SONRA):
  kamyondaki her asker %30 ihtimalle sağ atlar (PANIK, geldiği yana 0,5–1 sn
  kaçar, sonra yeniden yürür; hedef alınır, puan verir). Tank ve
  uçaksavardan %55 ihtimalle yanan bir mürettebat çıkar: 0,45 sn GECİKMEYLE
  (`cikanlar` kuyruğu) ve 1,4 sn yön değiştirmeden (`Asker.duzKos`) dışarı
  koşar, 2,3 sn'de düşer; puan yok. İlk denemede hemen ve ortada doğuyordu:
  patlama dumanı tümüyle örtüyordu, üstelik helikopterin topu ve siperdekiler
  onu duman içinde vuruyordu. Bu yüzden YANAN ASKER HEDEF DEĞİL (top, roket
  ve siper askerleri atlar). Deneme sahnesi: `dogur(tip, 0, 1)` + konum +
  `aracHasar(i, 999)`, zaman serisi 0,5 … 2,9 sn.
- PARAŞÜTÇÜLER (`T_PARA` 13; 4. dalgadan sonra dalga başına 1, 8.'den sonra
  2 uçak): oynanış testinin açık bulgusu ekranın üst yarısının hep boş
  gök olmasıydı. Uçak kendi cephesinin kenarından girer (y 44–62, hız 100,
  8 can, 130 puan; "PARAŞÜTÇÜ" uyarısı, `jetUyariTur`), siperin 150–190 birim önünde 0,45 sn
  arayla dört asker bırakır, öbür kenardan çıkar. Asker `PARASUT` (4)
  durumunda dört evreden geçer (`seri`; kullanıcı: "daha düzgün, çizim ve
  animasyonlarıyla"): 0 SERBEST DÜŞÜŞ (kuyruk kapısından uçağın hızıyla
  atlar, 0,5 sn kollar bacaklar açık düşer), 1 AÇIK PARAŞÜT (kubbe flamadan
  şişer, düşüş `PARA_HIZ` 36'ya yavaşlar; asker askı noktasından sönen bir
  sarkaç gibi sallanır, kubbe ters yana yatar, yere yaklaşınca dizler
  çekilir), 2 İNİŞ (0,55 sn yuvarlanıp doğrulur, kubbe yana devrilip yere
  serilir), 3 YIRTIK (kubbesinin yanındaki patlama ya da kubbeye isabet eden
  top mermisi %10 ihtimalle yırtar: "AAAA!" diye düşer, yere çakılıp ölür;
  28 birimden alçakta yırtılmaz). Hız `pvx/pvy`'de. `patlat` havadaki askeri
  ayrı ele alır: eskiden yakındaki patlama onu `PANIK` yapıp bir karede
  yere ışınlıyordu. Çizim `sahne.ts` `parasutcu()` + `kubbe()`. Havadayken
  helikopterin topu ve roketi vurur (menzile girmek için YÜKSELMEK gerekir);
  siperdekiler ateş etmez (yatay menzil ölçtükleri için 250 birim yukarıdaki
  askeri vuruyorlardı). Vurulunca ya da inince kubbe `P_PARASUT` parçacığı
  olarak sönerek süzülür. Uçak sprite'ı AYRI ÇİZİM DEĞİL: `SPR_DNAKLIYE` dost
  nakliyenin düşman paletine çevrilmişi (örnek kuralı: C-130 yan görünüşü
  inince ikisi birlikte çizilecek). Yeni hava tipi eklerken `havaAdim`,
  `havadakiler()` ve enkaz çiziminin `else` dalına düşmemesine bak (else =
  dost nakliye / oyuncu enkazı).
- Tank kule numarası çizimde eklenir (`RAKAM`, 3×5; `kes(a.dur, 7)` ile her
  tanka ayrı 11–98): sprite'ın içindeyken sola bakan tankta aynalanıp "TS"
  gibi okunuyordu. Sprite'a YAZI ve RAKAM koyma; aynalanır.
- USTALAR (kullanıcı fikri: "adamlar gelip binaları onarsa, tatlı
  animasyonla"): dalga bitince `ustaGonder()` her cephede, içinde düşman
  olmayan hasarlı bina varsa (sipere en yakını) üsten iki usta çıkarır ve
  arayı 9 sn'ye uzatır. Ustalar `askerler` içinde dosttur: `rol` 4 duvarcı
  (tuğla dolu el arabası iter), 5 merdivenli (merdiveni omzunda taşır);
  `hedef` bina sırası, `seri` durum (0 gidiyor, 1 çalışıyor, 2 dönüyor,
  3 kaçıyor). Çalışırken `onarimT` biriktirirler; `onar()` önce temelin
  altındaki zemini `kot0`a getirir (çukur dolar), sonra `sablon`a göre
  alttan üste hücre koyar (hücre yukarıdan düşüp oturur, toz + kıvılcım +
  `tak` sesi). İki usta yıkık bir evi ≈ 6 sn'de bitirir. 80 birim içinde
  düşman askeri (95'te araç) görünce elleri havada üsse kaçarlar; düşman
  patlaması öldürür, oyuncunun bombası dokunmaz. Onarılan binaya düşman
  yeniden girebilir. Çizim `usta()`, `elArabasi()`, `merdiven()`.
- Bina = şablon + deri. `dunya.ts` `binaKur(x, tur, asker)` hücre ızgarasını
  (boş köşeler, atış pencereleri) kurar, `dekor.ts` aynı ölçüde cepheyi
  boyar (hücre başına 6 piksel); birini değiştirince ötekini de değiştir.
  Ayakta duran hücre derinin kendi parçasını basar, yerinden oynayan moloza
  döner; kırık kenar girintili, altından tuğla görünür. Deri tonları
  `duzle()` ile düz kademelere oturtulur (ara ton küçük cephede
  karıncalanıyor). Temelin altı kurulurken düzlenir (`duzlestir`); sonradan
  zemini 2,5 birimden çok oynayan sütun tümüyle moloza döner, yoksa cephe
  dilim dilim kayıyordu.
- Sabit süsler (`susler()`) zeminden ÖNCE çizilir: toprak üstlerine boyandığı
  için gömülen kısım kırpılır. Geniş olan iki temas noktasına göre yatar,
  dik olan ayak izinin en alçak noktasına oturur; araba yerleri (`PARK_X`)
  düzlenir ve düzde döndürülmeden basılır (döndürme ince çizgiyi bozar).
  Kullanıcı yamaçta yarısı havada duran arabayı ekran görüntüsüyle yakaladı.
- TASARIM ÇITASI (kullanıcı, Kasım 2026): "evler daha kaliteli ve uğraşılmış
  olsun, bu bütün tasarımlar için geçerli." Düz kutu + rastgele nokta kabul
  değil: her nesnenin parçaları (çatı, saçak, doğrama, denizlik, tabela…)
  ayrı düşünülür ve 6–8 kat büyütülmüş kırpmayla denetlenir. Ekran görüntüsünü
  tam sayı katıyla büyüt (görüntü alanı 360 genişlikte): 390'da tuval
  kesirli ölçeklenir ve düz ton taranmış gibi görünür.
- Gömüler (`gomuler`): her kraterden sonra `gomuKontrol` bakar; üstü 5
  piksele inen mayının fitili yanar (0,4 sn), sandık fırlar. Top ve roket
  düşmana nişan aldığı için toprağı yalnız bomba bilerek kazar.
- Bomba YALNIZ sağ alttaki düğmeyle (`bombaDugme`; çizim ve dokunma aynı
  yeri kullanır) ya da klavyede boşluk / B. Ekrana kısa dokunuş ve ikinci
  parmak kaldırıldı: kullanıcı istemeden bomba atıyordu.
- Bot pilot ≈ 2–3 dakikada 5.–6. dalgada düşer (≈ 4000–9000 puan). Dengeyi
  değiştirince `kayit.mjs` özetine ve `dunya.test.ts` eşiklerine bak.
- vitest `console.log` göstermez; ayıklama için `scripts/*.tmp.test.ts`
  içinde dosyaya yaz, işin bitince sil.

## Sanat kuralları (Kasım 2026, özerk oturum 1. tur)

- IŞIK YUKARIDAN: her hacmin üstü bir kademe açık, altı bir kademe koyu.
  Duman topağında üstte açık hilal (`ton + 43`), ateş topunda çekirdek
  yukarı-sağa kaçık. Yeni sprite'larda da üst yüz açık, karın koyu.
- EFEKT = KATMANLI DÜZ TON, tarama değil. Duman üç geçişte çizilir: bütün
  topakların mürekkep hattı (`r + 1,2`), sonra düz gövde tonu (yaşa göre 42 →
  85 → 128 → 170), sonra ışık hilali. Topaklar tek siluet olur (kenar
  içeride görünmez). Yalnız ömrünün son %22'sinde `leke` ile dağılır.
  Eski duman baştan sona `leke` idi: bulanık gri sis, biçimi yoktu.
- Patlama üç evre: 0–0,07 sn parlama (beş topaklı beyaz-kor leke, ince
  kehribar kenar, sekiz ışın, yere vuran ışık; HER ŞEYİN ÖNÜNDE çizilir),
  0,07–0,42 sn ateş topu (9 topak, dört katman: mürekkep hat, kırmızı kenar,
  kehribar gövde, beyaz-kor çekirdek; yükselip küçülür) ve şarapnel
  çizgileri, sonra duman. 0,24 sn'den sonra ateş topu dumanın ARKASINDA
  çizilir (duman onu yutar). Eski ince şok halkaları kaldırıldı (kopuk yay
  parçaları gibi duruyordu).
- Alev parçacığında kırmızı kenar yalnız sönerken (`k < 0,6`): taze alevde
  kenar, ateş topunun içinde kırmızı halkalar yapıyordu.
- Namlu alevi tek işlev: `namluAlevi(x, y, c, s, boy)`: sivri dil + iki yan
  dil + beyaz çekirdek, kareden kareye boyu değişir. Boylar: tüfek 6, cip 9,
  ağır makineli 10, helikopter 13, tank topu 20. Yeni silaha artı işareti
  çizme, bunu çağır.
- İNCE DUMAN (ekranda yarıçapı 5 pikselden küçük: roket izi, hasar dumanı)
  hatsız ve açık gri (en koyu 128). Koyu ve hatlı çizilince roketin arkasında
  kalın kara bir şerit oluyordu (3. turda, yeni helikopteri çekerken görüldü).
- ZEMİN SİSİ (`sis()`, `gok()` sonunda): ufkun üstündeki 64 pikselde arka
  plan katmanları açılır (ufukta %72), sonuç en yakın düz kademeye oturtulur
  (tarama yok, basamaklı düz bantlar), 213'ten açığa çıkmaz. Siyah siluetler
  (asker, araç) eskiden bina diplerindeki koyu pencerelerin içinde
  kayboluyordu. Yeni arka plan katmanı eklenirse sisten ÖNCE çizilmeli; ön
  plan (süsler, binalar, üs) sisten sonra çizilir ve keskin kalır.
- PERVANE SPRITE'TA YOK (kullanıcı, hangar ekranı için: "helikopterlerin
  pervanesi neden gözükmüyor? bunun gibi ufak detaylara dikkat edelim").
  Oyunda `pervane()` dönerken çizer; sprite'ı tek başına basan HER yer
  kendisi eklemeli: hangar kartı `parkPervane()` (durgun, uçları sarkık pal +
  arkada kısa gri pal + kuyrukta çapraz iki pal), hurda `kirikPervane()`
  (iki kısa pal kökü, biri bükük). README görselleri de çıplak sprite
  sayfasından değil oyun içi kareden alınır. Aynı tuzak başka parçalarda da
  var: cipin nişancısı ve namlusu, tank namlusu, jetin egzozu çizimde
  eklenir. Yeni bir ekran ya da görsel yaparken "bu araçta sprite dışında ne
  çiziliyor?" diye sor ve yan yana oyun karesiyle karşılaştır.
- ÖLÇEK: oyuncu araçları ~7 piksel/metre (AH-64 96, AH-1 95, AV-8B 99,
  Alouette III 70 piksel gövde). Keşif helikopteri bu yüzden ötekilerden
  belirgin KÜÇÜK ve alçak (80×24); eski göz kararı çizim 78×33'tü, direk
  ortadaydı. Örnek ortografik değilse (çapraz fotoğraf): toplam boy ve
  yüksekliği yayımlanmış ölçülerden al, fotoğraftan yalnız parçaların
  yerlerini oku ve boyuna ölçüleri yayımlanmış boya göre düzelt (Alouette'te
  fotoğrafın boyu 0,68 kat kısaydı). Helikopterin isabet kutusu 57×24 piksel
  (`|dx| < 19`, `|dy| < 8` birim); yeni sprite'lar buna yakın kalmalı.
- DÜŞMAN HAVA ARAÇLARI ölçüyle yeniden çizildi (kasım sonu): helikopter
  Mi-24 (iki balon kabin AÇIK camlı, yüksek kabin, uzun ince bom, geriye
  yatık dikme), uçak MiG-21 (ince uzun gövde, burun konisi ve sonda, iri
  yatık dikme, ince delta kanat bandı). Ölçek ~5,4 piksel/m (oyuncununkiler
  7): gerçekte daha büyük olan Mi-24 bizim ağır saldırıyla aynı boyda kalsın.
  Düşman paleti: gövde T2, gölge T1, sırt T3 (ışık yukarıdan döngüsü), cam
  T5; koyu gövdede cam açık olmazsa kabin seçilmiyor. Uçağın `JET_N.oy`
  lüle satırıyla aynı olmalı (art yakıcı alevi merkez satırında çizilir).
  TANK, UÇAKSAVAR, KAMYON ve NAKLİYE UÇAĞI hâlâ göz kararı: tank için inen
  dosya (T72 crew.svg) perspektifli kesit çıktı, ölçü alınmaz; düz yan
  görünüş çizimi bulunursa onlar da ölçülmeli.
- YER ARAÇLARI İÇİN ÖRNEK (30 Kasım, indirilemedi): Wikimedia küçük resim
  sunucusu 40 dakika boyunca her isteğe 429 verdi ("robot policy"; tarayıcı
  taklidi istemci adı da, düz genel ad da reddedildi; aynı gün ilk istek
  geçmişti, kısıt ortak çıkış adresine bağlı görünüyor). Arama API'si de
  kısıtlı; ama HTML arama sayfası çalışıyor:
  `commons.wikimedia.org/w/index.php?search=<terim>&ns6=1` → `title="File:…"`.
  Bulunan düz yan görünüşler (bir dahaki sefere bunları iste):
  `Finnish Army T-72 Ps264-202 side.jpg` (tank),
  `ZSU-23-4-Camp-Pendleton.jpg` (uçaksavar),
  `BM-21 Grad (MUN 27777) side view 1.jpg` (Ural-375 şasisi; kamyon),
  `Ural-5557 side view.jpg`, `Lockheed C-130H Hercules Line Drawing.svg`
  (nakliye uçağı). Doğrudan küçük resim adresi:
  `upload.wikimedia.org/wikipedia/commons/thumb/<md5[0]>/<md5[0:2]>/<ad>/960px-<ad>`
  (svg'de sonuna `.png`; md5 alt çizgili dosya adından). Yer araçlarının
  ölçeği askerle aynı (~11,5 piksel/m: tank gövdesi 80 piksel), hava
  araçlarınınki değil; yeniden çizerken boyu koru, yalnız oranları ölç.
- Efekt denemesi: zaman serisi çek (0,02 … 1,2 sn), kareleri yan yana koy;
  tek kare yanıltır (0,4 sn'deki "ateş toplarından halka" tek karede
  görünmüyordu).

## Playtest (Kasım 2026, `scripts/oynanis.mjs`, 3 el)

Betik oyunu gerçek fare/dokunma olaylarıyla gerçek zamanda oynar, 2 sn'de
bir kare ve yarım saniyede bir ölçüm alır. Elle oynamanın yerini tutmaz
(his ölçülmez) ama girdi yolunu, kareleri ve sayıları gösterir.

- İyi: 60 fps; dalga başı 25–30 sn; bot 5.–7. dalgada düşüyor; hasar
  çeşitli (tank topu ve RPG asıl öldürücü, kurşun küçük); sandıklar
  alınıyor; parmağı kaldırıp yeniden sürükleme gerekmiyor.
- Düzeltildi: düşman ekran dışında ölüyordu (kamera); bütün zemin kırmızı
  oluyordu (kan kuruyor); leş yığını 150 sn'de tavana vuruyordu (yavaşladı).
- ÇÖZÜLDÜ (iki cephe, yukarıda): oyun tek noktada oynanıyordu. Helikopter sürenin %86'sında
  sağ sınırda (`HELI_SAG`) duruyor, düşman hep aynı yerde ölüyor, ekrandaki
  görüntü hiç değişmiyor, siper ilk dalgalarda hiç tehlikeye girmiyor.
  Öneri: siperi dünyanın ortasına al, düşman iki yandan gelsin (iki cephe);
  ya da düşmanı helikopterin arkasına indiren paraşütçüler.
- AÇIK: ekranın üst %45'i hep boş gök. Yüksek binalardaki nişancılar
  (paket 2) ve hava hedefleri burayı kullanmalı.
- AÇIK: bot bombayı az kullanıyor; insanın ne yaptığı bilinmiyor.

## Yol haritası (kullanıcı kararları bana bıraktı, Kasım 2026)

Kaynak: kullanıcının kız arkadaşının el yazısı notları + benim önerilerim.
Hedef: ücretsiz Android oyunu (FİTİL'deki Capacitor yolu), belki sonra PC.
Oyunun kimliği: normal savaş olarak başlar, dalga ilerledikçe saçmalaşır.
Paketler birer oturumluk; kullanım sınırı yüzünden teker teker.

1. ✅ **Toprak ve bomba:** elle bomba, gömülü mayın ve sandık, üç süreli
   güçlendirme (çift top, hız, bomba yağmuru), araçlardan ödül düşmesi.
   Tasarım çıtası turu: evler ve arka plan ✅, sokak süsleri (ağaç, lamba,
   bariyer, levha, variller, yıkık duvar, tank engeli) ve hurdalar ✅;
   kalan: üs, toprak altı, parçacıklar (duman, patlama), HUD.
2. ✅ (çoğu) **Tabya ve bina:** yıkılabilir, içinden ateş edilen küçük
   binalar; köprücü zırhlı ve köprü; derin zemin; makineli, nişancı, subay.
   ✅ İki cephe ve makineli cip. Kalan: arka plan binalarının
   pencerelerinden nişancılar, hasar alan araçtan sağ atlayan askerler.
   ✅ Ustalar, cephe geçiş düğmesi.
3. **Saçmalık başlasın:** üst üste binip dev çöp adam olan askerler (her
   parçası ayrı bez bebek; vuruldukça dökülür; oyunun imzası), lazerli
   asker, helikopteri lazerle vuran UFO.
4. **Gelişim:** ✅ hangar (AP, helikopter hattı, geliştirmeler; keşif ve
   ağır saldırı). Kalan: ara basamak saldırı helikopteri (AH-1 çizgisi) ve
   dikey kalkışlı jet (sprite için örnek iste), ısı fişeği / duman gibi
   savunma geliştirmeleri, destek helikopteri, paraşütle inen DOST takviye,
   10–20 dalgada bir mutasyon patronu.
5. Android paketi (Capacitor), kansız mod düğmesi.

Yorum kararları: "silahsız kaçışanlar" hedef değil moral bozukluğu (silahını
atıp kaçar, top ateş etmez, puan yok). Notlardaki "HPC" güçlendirme kutusu
diye okundu.

## Diğer fikirler

Kanca (halatla sandık/enkaz/asker taşıma; LODOS'un ip fiziği), günün görevi
(aynı tohum + skor tablosu, sayfa yeteneği db + user), büyük patlamada ağır
çekim ve paylaşılacak "en iyi an" karesi, askerlere isim ve rütbe, gerçek
ses tasarımı, yeni bölgeler (köprü, liman). Sedyeyle ceset toplayan
sıhhiyeler (kullanıcı fikri; top onlara ateş etmez).
