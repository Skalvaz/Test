/**
 * Bölüm üreticisi: Günün Şenliği (GDD §10.5) ve Sonsuz Şenlik (§10.7).
 *
 * Saf ve belirlenimli (Date/Math.random yok; yalnız çekirdeğin mulberry32'si):
 * aynı tarih (ya da n) her cihazda aynı bölümü verir. Tarayıcıda ana iş
 * parçacığını kilitlememek için üretim bir üretici fonksiyondur
 * (`gunlukUret`, `sonsuzUret`): her bot eyleminden sonra `yield` eder;
 * `zamanDilimli` kare bütçesiyle sürer, Web Worker içinde `gunlukBolum`
 * doğrudan çağrılabilir.
 *
 * §10.5 hattı:
 *  - Aday tohumları: en fazla 50 aday; k. adayın tohumu
 *    `mulberry32(tohum ^ (k+1)·0x9E3779B9)`. P4a sapması: §10.5'in düz
 *    "tohum, tohum+1, …" dizisinde ardışık günlerin aday kümeleri çakışıyor,
 *    D günü elenen ilk aday D+1 gününün seçilen bölümü olabiliyordu.
 *  - Parametreler: w 7, h 8–9, renk 5, eşik 4, hamle 20–25; 1–2 hedef
 *    (topla, kafes, aydınlat, kaya); yalnız 1–15. bölümlerde tanıtılmış
 *    öğeler (kafes, ıslak, tek katlı döşeme, kaya 1–3 kat). Fener (11)
 *    hedef havuzunda olmadığından kullanılmaz; Körük (17), kova (18),
 *    2 katlı döşeme (24) kullanılmaz.
 *  - Süzme: aday başına hafif Usta botuyla 12 koşu (64 aday, 16 tam
 *    çözümleme); kazanma oranı %55–85 bandına giren ilk aday seçilir.
 *    Hiçbiri girmezse banda en yakın aday (eşitlikte ilk) seçilir (P4a eki).
 *  - Erken eleme (P5 eki, süre): kalan koşuların hepsi kazanılsa da banda
 *    giremeyecek ya da bandı çoktan aşmış aday kalan koşuları oynamadan
 *    elenir. Bant içi adaylar her zaman 12 koşuyu tamamlar, dolayısıyla
 *    seçilen bölüm değişmez; yalnız hiçbir aday banda girmezse "en yakın"
 *    karşılaştırması elenenler için olası en iyi orana göre yapılır ve
 *    seçilen aday eksik koşularını tamamlar (yıldız eşikleri 12 koşudan).
 *  - Yıldız eşikleri bu 12 koşunun kazançlarından (p50, p85, aşağı 100'e).
 *
 * §10.7 (P4a yorumu): bölüm n için tohum ve id 1 000 000 + n. Zorluk n ile
 * yavaşça artar: hamle her 10 bölümde −1 (en az 16), 10'dan sonra 2 katlı
 * döşeme, kaya katları artar, 20'den sonra 6 renk; süzme bandı her 10
 * bölümde 1 puan aşağı kayar (62–88'den, alt sınır %50).
 *
 * Zengin Sonsuz (30 Kasım 2026): eskiden Sonsuz da Günün Şenliği'nin dar
 * havuzunu (4 hedef, Körük yok) kullanıyor, 40. bölümden sonra oyun son
 * mahallelere göre yavanlaşıyordu. Artık `zenginAday`: Körük, 8 sütun, is /
 * dev fişek / fener hedefleri, hava olayları; ilk hedef türü sırayla
 * (`sonsuzAnaHedef`), her 5 bölümde bir bayram gecesi; süzme `sert` geri
 * beslemesiyle (kolay türlerde 50 adayın hepsi denenmesin). Günün Şenliği
 * AYNEN kalır (aday özeti değişmedi; test).
 */
import { mulberry32Bir, rngInt } from '../core/index';
import type { BolumVerisi, Hedef } from '../core/index';
import { oyunAdimlari, type OyunSonucu } from '../bot/simulasyon';
import type { BotSecenek } from '../bot/ortak';
import { bolumDogrula } from './dogrulayici';
import { t } from '../platform/dil';

export interface UreticiSecenek {
  /** En fazla aday bölüm (§10.5: 50). */
  adaySayisi?: number;
  /** Aday başına bot koşusu (§10.5: 12). */
  kosu?: number;
  /** Hafif Usta: üretilen aday ve tam çözülen aday sayısı (§10.5: 64 / 16). */
  bot?: BotSecenek;
}

export interface UretimIlerleme {
  /** Denenen aday (0 tabanlı) ve o adaydaki koşu. */
  aday: number;
  kosu: number;
  /** Oynanan toplam bot eylemi. */
  eylem: number;
}

const VARSAYILAN = { adaySayisi: 50, kosu: 12, bot: { adaySiniri: 64, tamCozum: 16 } satisfies BotSecenek };

/** Yerel tarihten tohum: yyyymmdd (örn. 20261014). */
export function tarihTohumu(yil: number, ay: number, gun: number): number {
  return yil * 10000 + ay * 100 + gun;
}

export interface Zorluk {
  hamleAlt: number;
  hamleUst: number;
  renk: number;
  dosemeKat2: boolean;
  /** Kaya katı dağılımı: [1, 2, 3] ağırlıkları. */
  kayaKat: [number, number, number];
  bant: [number, number];
  /**
   * Yalnız Sonsuz Şenlik (40. bölümden sonra; bütün öğeler tanıtılmış):
   * Körük, 8 sütun, is / dev fişek / fener hedefleri, hava olayı (`zenginAday`).
   */
  zengin?: boolean;
  /** Zenginle birlikte: bayram gecesi (eşik 3, büyük reaksiyon hedefi; her 5 bölümde bir). */
  bayram?: boolean;
  /** Zenginle birlikte: bölümün ilk hedefi (`sonsuzAnaHedef`; yoksa rastgele). */
  anaHedef?: ZenginHedef;
}

/** Zengin adayın hedef havuzu (ilk dördü Günün Şenliği'ninkiyle aynı). */
export const ZENGIN_HEDEFLER = ['topla', 'kafes', 'aydinlat', 'kaya', 'is', 'devFisek', 'fener'] as const;
export type ZenginHedef = (typeof ZENGIN_HEDEFLER)[number];

export const GUNLUK_ZORLUK: Zorluk = { hamleAlt: 20, hamleUst: 25, renk: 5, dosemeKat2: false, kayaKat: [6, 3, 1], bant: [55, 85] };

/** Bayram gecesi (Sonsuz, her 5 bölümde bir) süzme bandı: rahat ama hazır kazanç değil. */
export const BAYRAM_BANDI: readonly [number, number] = [75, 100];

/**
 * Sonsuz Şenlik n'nin ilk hedefi: bayram olmayan bölümler yedişerli öbeklere
 * ayrılır, her öbekte yedi hedef türü birer kez gelir (öbeğe özgü sırayla).
 * Süzme bandı zor türleri (fener, dev fişek) kayırıyordu: sıralı dağıtım
 * olmadan ilk 13 bölümün 7'si fenerliydi.
 */
export function sonsuzAnaHedef(n: number): ZenginHedef {
  const m = Math.max(1, n - Math.floor(n / 5)) - 1;
  const obek = Math.floor(m / ZENGIN_HEDEFLER.length);
  const sira = karistir({ rng: mulberry32Bir((0x5eed1e ^ Math.imul(obek + 1, 0x9e3779b9)) >>> 0) }, ZENGIN_HEDEFLER.slice());
  return sira[m % ZENGIN_HEDEFLER.length];
}

/** §10.7 zorluk eğrisi (P4a yorumu, dosya başı). */
export function sonsuzZorluk(n: number): Zorluk {
  const k = Math.floor(n / 10);
  // Her 5 bölümde bir bayram gecesi (nefes): kolay bant, zorluk eğrisinden bağımsız.
  const bayram = n > 0 && n % 5 === 0;
  return {
    hamleAlt: Math.max(16, 20 - k),
    hamleUst: Math.max(18, 25 - k),
    renk: n >= 20 ? 6 : 5,
    dosemeKat2: n >= 10,
    kayaKat: [Math.max(1, 6 - k), 3 + k, 1 + k],
    // Günlükten (55–85) biraz yumuşak: Sonsuz "hep oynanan" kip, en zor kuyruk kırpılır
    // (12 koşuda 8–10 kazanç; 40'tan sonra 7–10, alt sınır %50).
    bant: bayram ? [BAYRAM_BANDI[0], BAYRAM_BANDI[1]] : [Math.max(50, 62 - k), Math.max(72, 88 - k)],
    zengin: true,
    ...(bayram ? { bayram: true } : { anaHedef: sonsuzAnaHedef(n) }),
  };
}

type R = { rng: number };

function karistir<T>(r: R, a: T[]): T[] {
  for (let k = a.length - 1; k > 0; k--) {
    const j = rngInt(r, k + 1);
    const g = a[k];
    a[k] = a[j];
    a[j] = g;
  }
  return a;
}

function agirlikli(r: R, a: readonly number[]): number {
  let t = 0;
  for (const x of a) t += x;
  let k = rngInt(r, t);
  for (let i = 0; i < a.length; i++) {
    k -= a[i];
    if (k < 0) return i;
  }
  return a.length - 1;
}

/**
 * Üretilen bölümün görünen adı, sayfanın dilinde: "Günün Şenliği",
 * "Sonsuz Şenlik 12". Web Worker'da sayfa dili bilinmez (işçi Türkçe ad
 * yazar) ve önbellekteki bölüm başka dilde üretilmiş olabilir: ana iş
 * parçacığı adı gösterirken bununla yeniden kurmalı.
 */
export function uretilenBolumAdi(tur: 'gunluk' | 'sonsuz', id: number): string {
  const n = id - 1_000_000;
  return tur === 'gunluk' ? t('Günün Şenliği', 'Daily Festival') : t(`Sonsuz Şenlik ${n}`, `Endless Festival ${n}`);
}

/** Tek bir aday bölüm (bot süzmesinden önce). */
export function adayBolum(tohum: number, id: number, tur: 'gunluk' | 'sonsuz', z: Zorluk, sert = 0): BolumVerisi {
  if (z.zengin) return zenginAday(tohum, id, tur, z, sert);
  const r: R = { rng: mulberry32Bir(tohum >>> 0) };
  const w = 7;
  const h = 8 + rngInt(r, 2);
  const hamle = z.hamleAlt + rngInt(r, z.hamleUst - z.hamleAlt + 1);
  const g: string[][] = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
  const bos = (x: number, y: number): boolean => g[y][x] === '.';
  const turler = karistir(r, ['topla', 'kafes', 'aydinlat', 'kaya']);
  const hedefSayisi = 1 + rngInt(r, 2);
  const hedefler: Hedef[] = [];
  const onIsi: [number, number, number][] = [];
  const dosemeler: [number, number, 1 | 2][] = [];

  for (const t of turler.slice(0, hedefSayisi)) {
    if (t === 'topla') {
      if (rngInt(r, 4) === 0) hedefler.push({ tur: 'topla', renk: 'hepsi', adet: 55 + 5 * rngInt(r, 7) });
      else hedefler.push({ tur: 'topla', renk: rngInt(r, z.renk) as 0, adet: 22 + 2 * rngInt(r, 8) });
    } else if (t === 'kafes') {
      const n = 3 + rngInt(r, 4);
      for (let k = 0, deneme = 0; k < n && deneme < 200; deneme++) {
        const x = rngInt(r, w);
        const y = 1 + rngInt(r, h - 2);
        // Kafesler birbirine dik komşu olmasın (her biri sarılabilsin).
        if (!bos(x, y) || [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([dx, dy]) => g[y + dy]?.[x + dx] === 'C')) continue;
        g[y][x] = 'C';
        if (rngInt(r, 2) === 0) onIsi.push([x, y, 1]);
        k++;
      }
      hedefler.push({ tur: 'kafes' });
    } else if (t === 'aydinlat') {
      const desen = rngInt(r, 4);
      const kat = (): 1 | 2 => (z.dosemeKat2 && rngInt(r, 3) === 0 ? 2 : 1);
      const ekle = (x: number, y: number): void => {
        if (x >= 0 && y >= 0 && x < w && y < h && !dosemeler.some(([a, b]) => a === x && b === y)) dosemeler.push([x, y, kat()]);
      };
      if (desen === 0) {
        // Alt satırlar.
        const n = 2 + rngInt(r, 2);
        for (let y = h - n; y < h; y++) for (let x = 0; x < w; x++) ekle(x, y);
      } else if (desen === 1) {
        // Artı.
        const cx = 2 + rngInt(r, 3);
        const cy = 2 + rngInt(r, h - 4);
        for (let x = 0; x < w; x++) ekle(x, cy);
        for (let y = 0; y < h; y++) ekle(cx, y);
        ekle(cx - 1, cy - 1);
        ekle(cx + 1, cy + 1);
        ekle(cx - 1, cy + 1);
        ekle(cx + 1, cy - 1);
      } else if (desen === 2) {
        // Dikey şerit (2 geniş) ve kavşak.
        const x0 = 1 + rngInt(r, w - 3);
        for (let y = 0; y < h; y++) {
          ekle(x0, y);
          ekle(x0 + 1, y);
        }
        const cy = 2 + rngInt(r, h - 3);
        for (let x = 0; x < w; x++) ekle(x, cy);
      } else {
        // Dağınık adalar.
        const n = 18 + rngInt(r, 9);
        for (let deneme = 0; dosemeler.length < n && deneme < 400; deneme++) ekle(rngInt(r, w), 2 + rngInt(r, h - 2));
      }
      hedefler.push({ tur: 'aydinlat' });
    } else {
      const n = 6 + rngInt(r, 7);
      for (let k = 0, deneme = 0; k < n && deneme < 300; deneme++) {
        const x = rngInt(r, w);
        const y = 2 + rngInt(r, h - 3);
        if (!bos(x, y)) continue;
        g[y][x] = `K${1 + agirlikli(r, z.kayaKat)}`;
        k++;
      }
      hedefler.push({ tur: 'kaya' });
    }
  }
  // Islak barut süsü (7. bölümden): bazen küçük bir öbek.
  if (rngInt(r, 10) < 3) {
    const cx = 1 + rngInt(r, w - 2);
    const cy = 2 + rngInt(r, h - 4);
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (bos(x, y) && rngInt(r, 3) > 0) g[y][x] = 'W';
  }
  // Döşeme yalnız kapsül hücrelerinde (§16.5).
  const dos = dosemeler.filter(([x, y]) => ['.', 'C', 'W'].includes(g[y][x]));
  const sonOnIsi = onIsi.filter(([x, y]) => g[y][x] === 'C');
  const v: BolumVerisi = {
    id,
    ad: uretilenBolumAdi(tur, id),
    mahalle: rngInt(r, 8),
    tur,
    w,
    h,
    renkSayisi: z.renk,
    esik: 4,
    hamle,
    tohum: mulberry32Bir((tohum ^ 0x51ed270b) >>> 0),
    yardim: 0,
    ozelEsikleri: [6, 9, 12],
    hedefler,
    duzen: g.map((s) => s.join(' ')),
    botBandi: [z.bant[0], z.bant[1]],
    yildizEsikleri: [0, 0],
  };
  if (sonOnIsi.length) v.onIsi = sonOnIsi;
  if (dos.length) v.zemin = { dosemeler: dos };
  // Aydınlat hedefi döşemesiz kaldıysa (hepsi engel üstündeydi) hedefi düşür.
  if (!dos.length) v.hedefler = v.hedefler.filter((x) => x.tur !== 'aydinlat');
  if (v.hedefler.length === 0) v.hedefler = [{ tur: 'topla', renk: 'hepsi', adet: 60 }];
  return v;
}

/** Zengin adayda hamle sınırları ve sertlik ayarının en büyük adımı (bkz. `suz`). */
const ZENGIN_HAMLE: readonly [number, number] = [16, 28];
const SERT_SINIRI = 6;

/** Sonsuz Şenlik'in Körük kapasitesi (ana bölümlerin 17'den sonraki değeri). */
const SONSUZ_KORUK = 20;

/**
 * Zengin aday (yalnız Sonsuz Şenlik): 40 bölümde tanıtılan öğelerin hepsi
 * kullanılabilir. Günün Şenliği bu yoldan GEÇMEZ (14. bölümde açılır;
 * `adayBolum`'un eski yolu ve RNG sırası aynen korunur).
 *  - Tahta 7–8 × 8–9, Körük 20.
 *  - 1–2 hedef: topla, kafes, aydınlat, kaya, is, dev fişek, fener.
 *  - Süs: ıslak barut öbeği (%30), hava olayı (%25: meltem ya da çisenti).
 *  - `z.bayram`: bayram gecesi (eşik 3, engelsiz tahta, büyük reaksiyon +
 *    toplama hedefi; reaksiyon üst bandından muaf).
 * Zorluk yine bot süzmesinden gelir (`suz`). `sert` süzmenin geri beslemesi:
 * > 0 (önceki aday fazla kolaydı) önce ikinci hedefi zorunlu kılar, sonra
 * adım başına hamleyi 1 kısıp toplama adedini %15 artırır; < 0 hamle ekler.
 * Hamleyi kısmak yerine önce hedef eklenir: bölüm kısalmasın (süre ≥ 60 sn).
 */
function zenginAday(tohum: number, id: number, tur: 'gunluk' | 'sonsuz', z: Zorluk, sert: number): BolumVerisi {
  const r: R = { rng: mulberry32Bir(tohum >>> 0) };
  const w = 7 + rngInt(r, 2);
  const h = 8 + rngInt(r, 2);
  const hamleAyari = sert > 0 ? -(sert - 1) : -sert;
  const kisitla = (n: number): number => Math.max(ZENGIN_HAMLE[0], Math.min(ZENGIN_HAMLE[1], n));
  const hamle = kisitla(z.hamleAlt + rngInt(r, z.hamleUst - z.hamleAlt + 1) + hamleAyari);
  const toplaAdedi = (n: number): number => (sert > 1 ? 2 * Math.round((n * (1 + 0.15 * (sert - 1))) / 2) : n);
  const g: string[][] = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
  const bos = (x: number, y: number): boolean => g[y]?.[x] === '.';
  const DIK = [[0, 1], [1, 0], [0, -1], [-1, 0]] as const;
  const SEKIZ = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
  const hedefler: Hedef[] = [];
  const onIsi: [number, number, number][] = [];
  const dosemeler: [number, number, 1 | 2][] = [];
  const taban = {
    id,
    ad: uretilenBolumAdi(tur, id),
    mahalle: rngInt(r, 8),
    tur,
    w,
    h,
    renkSayisi: z.renk,
    yardim: 0,
    ozelEsikleri: [6, 9, 12] as [number, number, number],
    korukKapasitesi: SONSUZ_KORUK,
    botBandi: [z.bant[0], z.bant[1]] as [number, number],
    yildizEsikleri: [0, 0] as [number, number],
  };
  const ilkTahta = mulberry32Bir((tohum ^ 0x51ed270b) >>> 0);

  if (z.bayram) {
    // Bayram gecesi: engelsiz tahta, barut 3 ısıda tutuşur; iki büyük reaksiyon + bol toplama.
    hedefler.push({ tur: 'zincirleme', esik: 20 + 5 * rngInt(r, 3), adet: 2 + rngInt(r, 2) });
    if (rngInt(r, 3) > 0) hedefler.push({ tur: 'topla', renk: 'hepsi', adet: 220 + 20 * rngInt(r, 5) });
    else hedefler.push({ tur: 'topla', renk: rngInt(r, z.renk) as 0, adet: 30 + 5 * rngInt(r, 4) });
    return {
      ...taban,
      esik: 3,
      hamle: kisitla(17 + rngInt(r, 4) + hamleAyari),
      tohum: ilkTahta,
      hedefler,
      duzen: g.map((s) => s.join(' ')),
      bayram: true,
    };
  }

  // İlk hedef sırayla (`z.anaHedef`), ikincisi (yarı yarıya) kalanlardan;
  // ikinci hedefte yeni öğeler (is, dev fişek, fener) yarı ağırlıkta.
  const ana = z.anaHedef ?? ZENGIN_HEDEFLER[rngInt(r, ZENGIN_HEDEFLER.length)];
  const secilen: ZenginHedef[] = [ana];
  if (rngInt(r, 2) === 1 || sert > 0) {
    const kalan = ZENGIN_HEDEFLER.filter((t) => t !== ana);
    secilen.push(kalan[agirlikli(r, kalan.map((t) => (t === 'is' || t === 'devFisek' || t === 'fener' ? 1 : 2)))]);
  }
  let fenerDogum: { kalan: number; sahadaEnFazla: number } | undefined;
  for (const t of secilen) {
    if (t === 'topla') {
      if (rngInt(r, 4) === 0) hedefler.push({ tur: 'topla', renk: 'hepsi', adet: toplaAdedi(55 + 5 * rngInt(r, 7)) });
      else hedefler.push({ tur: 'topla', renk: rngInt(r, z.renk) as 0, adet: toplaAdedi(22 + 2 * rngInt(r, 8)) });
    } else if (t === 'kafes') {
      const n = 3 + rngInt(r, 4);
      for (let k = 0, deneme = 0; k < n && deneme < 200; deneme++) {
        const x = rngInt(r, w);
        const y = 1 + rngInt(r, h - 2);
        if (!bos(x, y) || DIK.some(([dx, dy]) => g[y + dy]?.[x + dx] === 'C')) continue;
        g[y][x] = 'C';
        if (rngInt(r, 2) === 0) onIsi.push([x, y, 1]);
        k++;
      }
      hedefler.push({ tur: 'kafes' });
    } else if (t === 'aydinlat') {
      const desen = rngInt(r, 4);
      const kat = (): 1 | 2 => (z.dosemeKat2 && rngInt(r, 3) === 0 ? 2 : 1);
      const ekle = (x: number, y: number): void => {
        if (x >= 0 && y >= 0 && x < w && y < h && !dosemeler.some(([a, b]) => a === x && b === y)) dosemeler.push([x, y, kat()]);
      };
      if (desen === 0) {
        const n = 2 + rngInt(r, 2);
        for (let y = h - n; y < h; y++) for (let x = 0; x < w; x++) ekle(x, y);
      } else if (desen === 1) {
        const cx = 2 + rngInt(r, w - 4);
        const cy = 2 + rngInt(r, h - 4);
        for (let x = 0; x < w; x++) ekle(x, cy);
        for (let y = 0; y < h; y++) ekle(cx, y);
        ekle(cx - 1, cy - 1);
        ekle(cx + 1, cy + 1);
        ekle(cx - 1, cy + 1);
        ekle(cx + 1, cy - 1);
      } else if (desen === 2) {
        const x0 = 1 + rngInt(r, w - 3);
        for (let y = 0; y < h; y++) {
          ekle(x0, y);
          ekle(x0 + 1, y);
        }
        const cy = 2 + rngInt(r, h - 3);
        for (let x = 0; x < w; x++) ekle(x, cy);
      } else {
        const n = 18 + rngInt(r, 9);
        for (let deneme = 0; dosemeler.length < n && deneme < 400; deneme++) ekle(rngInt(r, w), 2 + rngInt(r, h - 2));
      }
      hedefler.push({ tur: 'aydinlat' });
    } else if (t === 'kaya') {
      const n = 6 + rngInt(r, 7);
      for (let k = 0, deneme = 0; k < n && deneme < 300; deneme++) {
        const x = rngInt(r, w);
        const y = 2 + rngInt(r, h - 3);
        if (!bos(x, y)) continue;
        g[y][x] = `K${1 + agirlikli(r, z.kayaKat)}`;
        k++;
      }
      hedefler.push({ tur: 'kaya' });
    } else if (t === 'is') {
      // İs öbekleri: bir çekirdekten dik komşularla büyür (yayılmaya hazır leke).
      const n = 6 + rngInt(r, 6);
      let k = 0;
      for (let deneme = 0; k < n && deneme < 300; deneme++) {
        let x = rngInt(r, w);
        let y = 2 + rngInt(r, h - 2);
        for (let adim = 0; adim < 3 && k < n; adim++) {
          if (bos(x, y)) {
            g[y][x] = 'I';
            k++;
          }
          const [dx, dy] = DIK[rngInt(r, 4)];
          if (x + dx < 0 || x + dx >= w || y + dy < 2 || y + dy >= h) break;
          x += dx;
          y += dy;
        }
      }
      if (k > 0) hedefler.push({ tur: 'is' });
    } else if (t === 'devFisek') {
      // Dev fişekler birbirine değmez (her biri ayrı doldurulur).
      const n = 2 + rngInt(r, 3);
      let k = 0;
      for (let deneme = 0; k < n && deneme < 200; deneme++) {
        const x = rngInt(r, w);
        const y = 1 + rngInt(r, h - 1);
        if (!bos(x, y) || SEKIZ.some(([dx, dy]) => g[y + dy]?.[x + dx] === 'D')) continue;
        g[y][x] = 'D';
        k++;
      }
      if (k > 0) hedefler.push({ tur: 'devFisek', adet: k });
    } else {
      // Fener: biri en üstte hazır, kalanı yukarıdan doğar; bütün sütunlar çıkış.
      const x = rngInt(r, w);
      if (bos(x, 0)) {
        g[0][x] = 'F';
        fenerDogum = { kalan: 1 + rngInt(r, 3), sahadaEnFazla: 2 };
        hedefler.push({ tur: 'fener', adet: 1 + fenerDogum.kalan });
      }
    }
  }
  // Islak barut süsü: bazen küçük bir öbek.
  if (rngInt(r, 10) < 3) {
    const cx = 1 + rngInt(r, w - 2);
    const cy = 2 + rngInt(r, h - 4);
    for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) if (bos(x, y) && rngInt(r, 3) > 0) g[y][x] = 'W';
  }
  // Hava olayı: meltem (satırı kızdırır) ya da çisenti (satırı söndürür), üç satır sırayla.
  let hava: BolumVerisi['havaOlaylari'];
  if (rngInt(r, 4) === 0) {
    const satirlar = karistir(r, Array.from({ length: h - 2 }, (_, k) => k + 1)).slice(0, 3);
    hava = [{ tur: rngInt(r, 2) === 0 ? 'meltem' : 'cisenti', eksen: 'satir', hatlar: satirlar, periyot: 3 + rngInt(r, 2), baslangic: 2 }];
  }
  const dos = dosemeler.filter(([x, y]) => ['.', 'C', 'W'].includes(g[y][x]));
  const sonOnIsi = onIsi.filter(([x, y]) => g[y][x] === 'C');
  const v: BolumVerisi = {
    ...taban,
    esik: 4,
    hamle,
    tohum: ilkTahta,
    hedefler,
    duzen: g.map((s) => s.join(' ')),
  };
  if (sonOnIsi.length) v.onIsi = sonOnIsi;
  if (dos.length) v.zemin = { dosemeler: dos };
  if (fenerDogum) v.fenerDogum = fenerDogum;
  if (hava) v.havaOlaylari = hava;
  if (!dos.length) v.hedefler = v.hedefler.filter((x) => x.tur !== 'aydinlat');
  if (v.hedefler.length === 0) v.hedefler = [{ tur: 'topla', renk: 'hepsi', adet: 60 }];
  return v;
}

function yuzdelik(a: number[], p: number): number {
  if (!a.length) return 0;
  const s = a.slice().sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil((p / 100) * s.length) - 1))];
}

/** Ortak süzme hattı: ilk bant içi aday, yoksa banda en yakın. */
function* suz(tohum0: number, id: number, tur: 'gunluk' | 'sonsuz', z: Zorluk, s: UreticiSecenek): Generator<UretimIlerleme, BolumVerisi, void> {
  const adaySayisi = s.adaySayisi ?? VARSAYILAN.adaySayisi;
  const kosu = s.kosu ?? VARSAYILAN.kosu;
  const bot = s.bot ?? VARSAYILAN.bot;
  const [bAlt, bUst] = z.bant;
  const merkez = (bAlt + bUst) / 2;
  // Bant, kazanç sayısı olarak: [enAz, enCok] (oran = 100·kazanç/koşu).
  const enAz = Math.ceil((bAlt * kosu) / 100 - 1e-9);
  const enCok = Math.floor((bUst * kosu) / 100 + 1e-9);
  let en: { v: BolumVerisi; kazananlar: OyunSonucu[]; kosulan: number; k: number } | null = null;
  let enFark = Infinity;
  let eylem = 0;
  function* kos(v: BolumVerisi, k: number, t: number, kazananlar: OyunSonucu[]): Generator<UretimIlerleme, void, void> {
    const g = oyunAdimlari(v, t, 'usta', { bot });
    let r = g.next();
    while (!r.done) {
      eylem++;
      yield { aday: k, kosu: t, eylem };
      r = g.next();
    }
    if (r.value.kazandi) kazananlar.push(r.value);
  }
  const esikler = (v: BolumVerisi, kazananlar: OyunSonucu[]) => {
    const puan = kazananlar.map((x) => x.puan);
    v.yildizEsikleri = [Math.floor(yuzdelik(puan, 50) / 100) * 100, Math.floor(yuzdelik(puan, 85) / 100) * 100];
  };
  // Zengin (Sonsuz) adayda sertlik ayarı: bandı aşan aday sonrakileri sertleştirir
  // (+1), banda giremeyen yumuşatır (−1); bkz. `zenginAday`. Hedef türü sabitken
  // (`z.anaHedef`) kolay türlerde hiçbir aday banda girmiyor, 50 adayın hepsi
  // deneniyordu (10–14 sn).
  let sert = 0;
  for (let k = 0; k < adaySayisi; k++) {
    const v = adayBolum(mulberry32Bir((tohum0 ^ Math.imul(k + 1, 0x9e3779b9)) >>> 0), id, tur, z, sert);
    if (bolumDogrula(v).length) continue;
    const kazananlar: OyunSonucu[] = [];
    let t = 0;
    for (; t < kosu; t++) {
      yield* kos(v, k, t, kazananlar);
      const kalan = kosu - t - 1;
      // Erken eleme: banda artık giremez (çok zor) ya da bandı aştı (çok kolay).
      if (kazananlar.length + kalan < enAz || kazananlar.length > enCok) {
        t++;
        break;
      }
    }
    const tamam = t >= kosu;
    if (tamam && kazananlar.length >= enAz && kazananlar.length <= enCok) {
      esikler(v, kazananlar);
      return v;
    }
    // Banda en yakın aday: elenende olası en iyi oran (zor adayda kalanların hepsi kazanılırsa).
    const zor = kazananlar.length <= enCok;
    if (z.zengin) sert = Math.max(-SERT_SINIRI, Math.min(SERT_SINIRI, sert + (zor ? -1 : 1)));
    const oran = (100 * (zor ? kazananlar.length + (kosu - t) : kazananlar.length)) / kosu;
    const fark = Math.abs(oran - merkez);
    if (fark < enFark) {
      enFark = fark;
      en = { v, kazananlar, kosulan: t, k };
    }
  }
  if (!en) throw new Error(`üretici: geçerli aday yok (tohum ${tohum0})`);
  // Seçilen yedek aday eksik koşularını tamamlar (yıldız eşikleri 12 koşudan).
  for (let t = en.kosulan; t < kosu; t++) yield* kos(en.v, en.k, t, en.kazananlar);
  esikler(en.v, en.kazananlar);
  return en.v;
}

/** Günün Şenliği üreticisi (§10.5); tarih yyyymmdd. */
export function gunlukUret(tarih: number, s: UreticiSecenek = {}): Generator<UretimIlerleme, BolumVerisi, void> {
  return suz(tarih, tarih, 'gunluk', GUNLUK_ZORLUK, s);
}

/** Sonsuz Şenlik n. bölüm üreticisi (§10.7), n ≥ 1. */
export function sonsuzUret(n: number, s: UreticiSecenek = {}): Generator<UretimIlerleme, BolumVerisi, void> {
  return suz(1_000_000 + n, 1_000_000 + n, 'sonsuz', sonsuzZorluk(n), s);
}

/** Üreticiyi sonuna kadar sür (Web Worker ya da Node). */
export function sonunaKadar<T>(g: Generator<unknown, T, void>): T {
  for (;;) {
    const r = g.next();
    if (r.done) return r.value;
  }
}

export function gunlukBolum(tarih: number, s: UreticiSecenek = {}): BolumVerisi {
  return sonunaKadar(gunlukUret(tarih, s));
}

export function sonsuzBolum(n: number, s: UreticiSecenek = {}): BolumVerisi {
  return sonunaKadar(sonsuzUret(n, s));
}

/**
 * Ana iş parçacığında zaman dilimli çalıştırma: her dilimde en fazla
 * `butceMs` çalışır, sonra `bekle()` (örn. requestAnimationFrame sözü) ile
 * sırayı bırakır. Saat ve bekleme dışarıdan verilir (modül saf kalsın).
 */
export async function zamanDilimli<T, Y>(
  g: Generator<Y, T, void>,
  o: { simdi: () => number; bekle: () => Promise<void>; butceMs?: number; ilerleme?: (y: Y) => void },
): Promise<T> {
  const butce = o.butceMs ?? 8;
  for (;;) {
    const bas = o.simdi();
    for (;;) {
      const r = g.next();
      if (r.done) return r.value;
      o.ilerleme?.(r.value);
      if (o.simdi() - bas >= butce) break;
    }
    await o.bekle();
  }
}
