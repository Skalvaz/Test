/**
 * Sprite'lar: küçük bir boyama diliyle (çokgen, kutu, daire, çizgi) çizilir,
 * sonra `kenar()` siluetin çevresine 1 piksel mürekkep çeker. Elle piksel
 * dizmekten hızlı, tarz tutarlı: düz tonlu gövde + mürekkep kenar + ince iç
 * ayrıntı. Hepsi SAĞA bakar; pervane, namlu, çöp adam çizim anında eklenir.
 */
import { ATES, KAN, sprite, type Sprite } from './tuval';

/** Tonlar: tuvalin düz görünen 7 kademesi. */
const M = 0;
const T1 = 42;
const T2 = 85;
const T3 = 128;
const T4 = 170;
const T5 = 213;
const B = 254;

export class Boya {
  readonly d: Uint8Array;
  readonly v: Uint8Array;

  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.d = new Uint8Array(w * h);
    this.v = new Uint8Array(w * h);
  }

  /** Nokta. */
  n(x: number, y: number, ton: number, renk = 0): this {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    this.d[y * this.w + x] = ton + 1;
    this.v[y * this.w + x] = renk;
    return this;
  }

  /** Kutu. */
  k(x: number, y: number, w: number, h: number, ton: number, renk = 0): this {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.n(xx, yy, ton, renk);
    return this;
  }

  /** Çizgi. */
  c(x0: number, y0: number, x1: number, y1: number, ton: number): this {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let hata = dx + dy;
    for (let i = 0; i < 400; i++) {
      this.n(x0, y0, ton);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * hata;
      if (e2 >= dy) {
        hata += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        hata += dx;
        y0 += sy;
      }
    }
    return this;
  }

  /** Dolu daire / elips. */
  o(cx: number, cy: number, r: number, ton: number, ry = r): this {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const ux = (x - cx) / r;
        const uy = (y - cy) / ry;
        if (ux * ux + uy * uy <= 1) this.n(x, y, ton);
      }
    }
    return this;
  }

  /** Dolu çokgen: [x0, y0, x1, y1, …]. */
  p(n: number[], ton: number): this {
    let y0 = 1e9;
    let y1 = -1e9;
    for (let i = 1; i < n.length; i += 2) {
      y0 = Math.min(y0, n[i]);
      y1 = Math.max(y1, n[i]);
    }
    const kes: number[] = [];
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      kes.length = 0;
      const sy = y + 0.001;
      for (let i = 0; i < n.length; i += 2) {
        const ax = n[i];
        const ay = n[i + 1];
        const bx = n[(i + 2) % n.length];
        const by = n[(i + 3) % n.length];
        if (ay <= sy === by <= sy) continue;
        kes.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
      }
      kes.sort((a, b) => a - b);
      for (let k = 0; k + 1 < kes.length; k += 2) {
        for (let x = Math.round(kes[k]); x <= Math.round(kes[k + 1]); x++) this.n(x, y, ton);
      }
    }
    return this;
  }

  /** Kalın çizgi: yol boyunca w×w kareler basar. */
  kal(x0: number, y0: number, x1: number, y1: number, w: number, ton: number): this {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      this.k(Math.round(x - (w - 1) / 2), Math.round(y - (w - 1) / 2), w, w, ton);
    }
    return this;
  }

  /** Siluetin çevresine 1 piksel kenar çeker (boş olup dolu komşusu olan hücreler). */
  kenar(ton = M): this {
    const { w, h, d } = this;
    const isaret: number[] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (d[y * w + x]) continue;
        if ((x > 0 && d[y * w + x - 1]) || (x < w - 1 && d[y * w + x + 1]) || (y > 0 && d[(y - 1) * w + x]) || (y < h - 1 && d[(y + 1) * w + x])) {
          isaret.push(y * w + x);
        }
      }
    }
    for (const i of isaret) d[i] = ton + 1;
    return this;
  }

  /** Tekerlek: mürekkep lastik, gri jant, ortada göbek. */
  teker(cx: number, cy: number, r: number): this {
    return this.o(cx, cy, r, M).o(cx, cy, r - 1.6, T3).o(cx, cy, 0.8, M);
  }

  bitir(): Sprite {
    return { w: this.w, h: this.h, d: this.d, v: this.v };
  }
}

/**
 * Modeller gerçek araçların siluetinden esinlenir (işaret ve ülke yok):
 * saldırı helikopteri (tandem kabinli, T129/A129 çizgisinde), nakliye-saldırı
 * helikopteri (çift balon kabinli, Mi-24 çizgisinde), ana muharebe tankı
 * (alçak yuvarlak kuleli, T-72 çizgisinde), paletli uçaksavar (ZSU-23-4
 * çizgisinde), 6×6 kamyon (Ural çizgisinde), delta kanatlı av uçağı (MiG-21
 * çizgisinde), dört motorlu nakliye uçağı (C-130 çizgisinde).
 * Her sprite'ın yanında bağlantı noktaları: `ox, oy` dönme merkezi.
 */

/**
 * Oyuncunun saldırı helikopteri, AH-64 çizgisinde. Oranlar kullanıcının
 * gönderdiği örnekten ölçüldü (kopya değil, hatlar): uzun ve alçak gövde;
 * motorun arkasında gövde ÜSTTEN ve ALTTAN incelerek orta-alt hizadaki ince
 * boma kavuşur (bom üstten çıkmaz), bom kuyruğa doğru hafifçe yükselir;
 * dar, geriye yatık dikme; bomun ucundan aşağı inen dikmede kuyruk tekeri;
 * burna yakın düz tavanlı iki panelli koyu kabin, arkasında ince direk ve
 * küçük kubbe; düz karın, kanat altında silah yuvaları, burun altında uzun
 * namlulu top, önde ana teker.
 */
export const HELI_N = { ox: 64, oy: 20, direk: [68, 6], kuyruk: [6, 10], namlu: [94, 30] } as const;
export const SPR_HELI = (() => {
  const W = 104;
  const b = new Boya(W, 38);
  // Gövde + bom tek parça. Önde: düz tavan, buruna uzun eğik iniş, burun
  // altında sığ karın; teker hizasından sonra karın derinleşir. Arkada karın
  // yükselir, sırt alçalır, ikisi boma kavuşur.
  b.p([43, 12, 82, 12, 95, 19, 96, 24, 93, 27, 75, 27, 72, 30, 46, 30, 33, 27, 11, 23, 9, 18, 34, 21, 41, 18, 41, 13], B);
  // Dikme: dar, geriye yatık; bomun ucundan yükselir
  b.p([14, 20, 8, 5, 5, 5, 3, 8, 8, 23, 12, 23], B);
  // Kuyruk tekeri dikmesi: bom ucundan geriye-aşağı iner
  b.p([10, 23, 13, 23, 9, 31, 6, 31], B);
  // Yatay denge: kuyruk dibinde, alçakta
  b.p([1, 25, 9, 24, 9, 26, 1, 27], T2);
  // Motor kaportası (kabinin hemen arkasından başlar) ve egzoz kutusu
  b.p([47, 13, 66, 13, 68, 15, 68, 19, 48, 19, 46, 17], T5);
  b.k(42, 14, 4, 4, T3);
  // Direk (arka camın hemen arkasında), rotor başı, küçük iki kademeli kubbe
  b.k(67, 7, 2, 5, T2);
  b.k(66, 5, 4, 2, T2);
  b.k(67, 3, 2, 2, T2);
  b.k(65, 1, 6, 2, T2);
  // Yan kaporta
  b.p([52, 21, 84, 21, 88, 23, 88, 26, 52, 26], T5);
  // Kısa kanat ve altındaki yuvalar (karnın biraz altına sarkar)
  b.p([49, 22, 66, 22, 65, 24, 50, 24], T2);
  b.k(48, 26, 14, 6, T2);
  b.k(63, 27, 6, 4, T2);
  // Burun ucunda iri, küt nişangâh tareti
  b.o(97.5, 22.5, 3.2, T1);
  // Top yuvası (burun altında), ana teker, kuyruk tekeri
  b.k(78, 28, 5, 3, T2);
  b.o(73, 31.5, 2.9, T1);
  b.o(7, 32.5, 2.2, T1);
  b.kenar();
  // Karın ve bomun altı gölgede
  for (let y = 25; y < 31; y++) for (let x = 33; x < 96; x++) if (b.d[y * W + x] === B + 1 && (y >= 27 || x > 74)) b.n(x, y, T5);
  for (let x = 10; x < 46; x++) for (let y = 19; y < 30; y++) if (b.d[y * W + x] === B + 1 && b.d[(y + 1) * W + x] !== B + 1) b.n(x, y, T5);
  // Uzun top namlusu, ana takım dikmesi
  b.c(83, 30, 94, 30, M).c(83, 29, 88, 29, M);
  b.c(74, 27, 73, 29, M).c(76, 28, 74, 30, M);
  // Kabin (örnekten ölçüldü): camlar tavana değmez, üstlerinde gövde renginde
  // tavan kuşağı kalır. Arka cam üstte geniş, alta doğru daralan kalkan biçimli;
  // ön cam buruna inen eğimi izleyen yatık bir şerit. İkisi de kalın çerçeveli.
  b.p([71, 13, 79, 13, 79, 17, 78, 19, 74, 19, 71, 16], M);
  b.p([72, 14, 78, 14, 78, 16, 77, 18, 75, 18, 72, 15], T1);
  b.p([80, 13, 85, 13, 92, 19, 91, 20, 86, 20, 80, 17], M);
  b.p([81, 14, 84, 14, 90, 19, 87, 19, 81, 16], T1);
  // Camda yansıma
  b.c(73, 15, 74, 14, T3).c(82, 15, 83, 14, T3);
  // Kabinin altında basamaklı panel çizgisi
  b.c(69, 20, 79, 20, M).c(80, 22, 88, 22, M).n(79, 21, M);
  // Motor: iki yuvarlak kapak, panel çizgileri; egzoz ağzı karanlık
  for (const cx of [64, 57]) b.o(cx, 16, 2.2, T3).o(cx, 16, 1, T5);
  b.c(49, 14, 61, 14, T4).c(50, 18, 66, 18, T4).n(52, 16, T3).n(61, 18, T3);
  b.k(42, 15, 2, 2, T1).c(45, 14, 45, 17, M);
  // Kubbe
  b.c(66, 1, 69, 1, T4);
  // Yan kaporta: panel çizgileri ve perçinler
  b.c(52, 21, 68, 21, M).c(58, 22, 58, 25, T4).c(68, 22, 68, 25, T4).c(78, 23, 78, 25, T4);
  b.n(55, 24, T3).n(63, 24, T3).n(73, 24, T3).n(84, 24, T3);
  // Silah yuvaları: roket tüplerinin ağzı, füze burnu, pilonlar
  b.c(61, 27, 61, 30, B).c(49, 28, 59, 28, T1).c(49, 30, 59, 30, T1).n(69, 28, M).n(69, 29, M);
  b.c(53, 25, 53, 25, M).c(64, 25, 64, 26, M);
  // Burun: taret camı, burun sırtında ışık
  b.n(99, 22, B).n(98, 23, T4).c(89, 17, 93, 19, T5);
  // Arka gövde ve bom: incelme yerinde panel çizgisi, uyarı şeritleri, perçinler
  b.c(41, 20, 37, 27, T4).c(45, 20, 45, 29, T4);
  for (const x of [22, 23, 26]) for (let y = 16; y < 30; y++) if (b.d[y * W + x] > T1 + 1) b.n(x, y, M);
  b.n(16, 20, T4).n(19, 21, T4).n(30, 23, T4).n(34, 24, T4);
  // Dikme: ön kenar çizgisi, kuyruk rotoru göbeği; teker dikmesinde mafsal
  b.c(12, 19, 8, 8, T5).k(5, 9, 3, 3, T1).n(6, 10, T4);
  b.c(10, 25, 8, 30, T4).c(2, 26, 8, 25, T1);
  // Teker göbekleri
  b.n(73, 31, T4).n(73, 32, T4).n(7, 32, T4);
  return b.bitir();
})();

/**
 * Başlangıç helikopteri: hafif keşif helikopteri, Alouette III çizgisinde.
 * Oranlar yayımlanmış ölçülerden (gövde 10,03 m, yükseklik 3,0 m; 7 piksel/m)
 * ve uçuş hâlindeki bir yan fotoğraftan ölçüldü (fotoğraf önden çapraz olduğu
 * için boyuna ölçüler yayımlanmış boya göre düzeltildi). Eski çizim göz
 * kararıydı: direk ortadaydı, gövde kısa ve yüksekti. Doğrusu: ALÇAK ve uzun;
 * öndeki %40 tamamı camlı yuvarlak kabin, direk kabinin ARKA ucunda; kabinin
 * arkasında gövde koni gibi incelip boma döner; türbin açıkta, bomun kökünün
 * üstünde yatar, egzozu arkaya bakar; bomun ucunda kuyruk rotoru ve altında
 * koruma demiri; bomun altında aşağı sarkan üçgen yüzgeç; üç tekerli sabit
 * takım (önde tek, arkada iki); kabinin altında minigun.
 */
export const ALOUETTE_N = { ox: 52, oy: 12, direk: [56, 3], kuyruk: [8, 8], namlu: [78, 18] } as const;
export const SPR_ALOUETTE = (() => {
  const W = 80;
  const b = new Boya(W, 24);
  // Kabin + incelen arka gövde + bom tek parça
  b.p([57, 7, 68, 7, 75, 11, 76, 15, 74, 16, 48, 16, 45, 15, 8, 10, 7, 8, 44, 9, 53, 8], B);
  // Bomun altında aşağı sarkan yüzgeç
  b.p([21, 11, 13, 11, 10, 16, 12, 16], T5);
  // Türbin (bomun kökünün üstünde) ve arkaya bakan egzoz
  b.k(40, 5, 13, 4, T3);
  b.k(37, 5, 3, 4, T2);
  // Şanzıman ve direk
  b.k(52, 4, 5, 4, T2);
  b.k(55, 2, 2, 2, T2);
  // Minigun gövdesi (kabinin altında)
  b.k(64, 17, 5, 2, T2);
  // Tekerler: önde tek, arkada yakın ve uzak
  b.o(69, 20.5, 1.7, T1);
  b.o(56, 21.5, 1.8, T1);
  b.o(43.5, 20.5, 1.5, T2);
  b.kenar();
  // Işık yukarıdan: karın ve bomun altı bir kademe koyu
  for (let x = 46; x < 76; x++) for (let y = 14; y < 17; y++) if (b.d[y * W + x] === B + 1 && y >= 15) b.n(x, y, T5);
  for (let x = 8; x < 46; x++) for (let y = 9; y < 16; y++) if (b.d[y * W + x] === B + 1 && b.d[(y + 1) * W + x] !== B + 1) b.n(x, y, T5);
  // Teker dikmeleri (ince, kenardan sonra)
  b.c(70, 17, 69, 19, M).c(54, 14, 56, 20, M).c(57, 16, 56, 20, T1).c(47, 17, 44, 19, T1);
  // Kabin camı: ön yarı tamamen cam; kapı camı; tavan camı
  b.p([70, 8, 71, 8, 75, 11, 76, 15, 70, 15], T1);
  b.k(62, 8, 7, 5, T1);
  // Çerçeveler: ön cam ile kapı arası dikme, ön camda yatay kayıt
  b.c(69, 8, 69, 15, B).c(71, 12, 75, 12, T3);
  // Camda ışık
  b.c(63, 11, 66, 8, T3).c(71, 10, 72, 9, T3).n(74, 14, T3);
  // Kapı: çerçeve çizgisi, kol
  b.c(61, 9, 61, 15, T4).c(62, 15, 68, 15, T4).n(67, 14, T2);
  // Arka gövde: panel çizgileri, perçinler, uyarı şeridi
  b.c(57, 9, 57, 15, T4).c(50, 9, 48, 15, T4);
  b.n(53, 12, T3).n(60, 13, T3).n(35, 11, T3).n(28, 11, T3);
  for (let y = 8; y < 14; y++) if (b.d[y * W + 24] > T1 + 1) b.n(24, y, M);
  // Türbin: halkalar, egzoz ağzı, bağlantı ayakları
  b.c(44, 5, 44, 8, T1).c(48, 5, 48, 8, T1).c(40, 5, 52, 5, T5);
  b.k(37, 6, 2, 2, M);
  // Şanzıman ayrıntısı
  b.n(53, 5, T4).n(54, 6, T1);
  // Yüzgeç: koyu şerit
  b.c(17, 12, 14, 15, T2);
  // Kuyruk: rotor göbeği, alttan dolanan koruma demiri
  b.k(7, 8, 2, 2, T1);
  b.c(6, 10, 1, 11, T1).c(1, 11, 1, 14, T1).c(1, 14, 6, 16, T1).c(6, 16, 10, 16, T1);
  // Minigun: namlu demeti
  b.c(69, 18, 78, 18, M).c(69, 17, 75, 17, T1);
  // Teker göbekleri
  b.n(69, 20, T4).n(56, 21, T4);
  return b.bitir();
})();


/**
 * Dikey kalkışlı jet, AV-8B çizgisinde. Oranlar kamu malı üç görünüş
 * çiziminin yan görünüşünden ölçüldü (örnek pikseli / 3; kopya değil, hatlar):
 * burna doğru alçalan sivri burun, yüksekte kabarık tek kişilik kabin,
 * hemen arkasında iri yarım ay hava alığı, düz sırt, omuzdan aşağı-geriye
 * sarkan kanat (ucunda destek tekeri), gövdenin iki yanında dörder lüleden
 * ikisi (önde soğuk, arkada sıcak), karında top yuvaları, geriye yatık dikme,
 * aşağı sarkan yatay denge, karın yüzgeci ve gövdeden geriye uzanan ince
 * kuyruk iğnesi. Havada asılı dururken iniş takımı açık çizilir.
 */
export const HARRIER_N = { ox: 52, oy: 19, direk: [52, 14], kuyruk: [3, 15], namlu: [70, 27], lule: [[62, 22], [32, 21]] } as const;
export const SPR_HARRIER = (() => {
  const W = 103;
  const b = new Boya(W, 35);
  // Gövde: burun ucundan kabin tepesine, düz sırt, küt arka uç; karın arkada yükselir
  b.p([99, 23, 96, 21, 92, 19, 89, 18, 86, 16, 82, 14, 80, 12, 73, 12, 72, 14, 6, 14, 6, 19, 19, 21, 32, 23, 42, 25, 86, 25, 91, 25, 94, 24], B);
  // Kuyruk iğnesi
  b.p([7, 14, 2, 14, 1, 15, 2, 16, 7, 16], B);
  // Dikme: geriye yatık ön kenar, dik arka kenar
  b.p([20, 14, 12, 4, 9, 2, 6, 1, 5, 1, 5, 14], B);
  // Sırt kabartısı (dikmenin önünde)
  b.k(21, 13, 6, 1, B);
  // Karın yüzgeci
  b.p([17, 20, 17, 23, 10, 23, 8, 19], T5);
  // Karındaki top yuvaları
  b.p([66, 25, 62, 28, 45, 28, 42, 25], T4);
  // İniş takımı: burun tekeri, ana teker, kanat ucunda destek tekeri
  b.k(84, 25, 2, 5, T2);
  b.o(84.5, 31, 2.2, T1);
  b.k(49, 28, 3, 2, T2);
  b.o(50.5, 31, 2.4, T1);
  b.o(37.5, 31.5, 1.7, T1);
  b.kenar();
  // Işık yukarıdan: karın bir kademe koyu
  for (let y = 22; y < 26; y++) for (let x = 6; x < 98; x++) if (b.d[y * W + x] === B + 1) b.n(x, y, T5);
  for (let x = 6; x < 42; x++) for (let y = 16; y < 25; y++) if (b.d[y * W + x] === B + 1 && b.d[(y + 1) * W + x] !== B + 1) b.n(x, y, T5);
  // Kanat: omuzdan aşağı-geriye sarkar (gövdenin önünde, bir kademe koyu)
  b.p([57, 15, 39, 15, 35, 22, 40, 22], T4);
  b.c(57, 15, 40, 22, M).c(39, 15, 35, 22, M).c(35, 22, 40, 22, M);
  b.c(52, 16, 41, 21, T3).c(45, 16, 39, 20, T5);
  // Destek tekeri dikmesi
  b.c(38, 23, 37, 29, M);
  // Yatay denge: aşağı sarkar, koyu
  b.p([18, 15, 14, 15, 5, 18, 5, 19, 9, 19], T2);
  b.c(18, 15, 5, 19, M);
  // Dikme: dümen çizgisi, uçta anten kutusu, ön kenar ışığı
  b.c(9, 4, 9, 13, T4).c(13, 6, 18, 13, T5).k(6, 2, 3, 2, T3).c(7, 8, 8, 8, T3);
  // Hava alığı: kabinin hemen arkasında iri yarım ay, içi karanlık
  b.p([73, 17, 71, 18, 70, 20, 70, 22, 71, 24, 73, 24, 72, 21], T1);
  b.c(74, 17, 73, 20, M).c(73, 20, 74, 24, M);
  b.c(69, 18, 68, 21, T4).c(68, 21, 69, 24, T4);
  // Ön (soğuk) lüle: yuvarlak ağızlı kutu, içinde yönlendirme kanatçıkları
  b.k(58, 18, 10, 4, T2);
  b.c(58, 17, 67, 17, M).c(58, 22, 67, 22, M).c(68, 18, 68, 21, M).c(57, 18, 57, 21, M);
  b.c(60, 18, 60, 21, T1).c(63, 18, 63, 21, T1).n(66, 20, T4);
  // Arka (sıcak) lüle: koyu ağız, üstünde ısı kalkanı
  b.k(29, 17, 7, 4, T2);
  b.c(29, 16, 37, 16, M).c(29, 21, 35, 21, M).c(28, 17, 28, 20, M);
  b.o(31, 19, 1.6, M);
  b.c(24, 18, 27, 18, T3).c(23, 20, 27, 20, T4);
  // Kabin: önde eğik cam, arkada kabarık cam; arası çerçeve
  b.p([88, 18, 85, 16, 82, 14, 80, 12, 74, 12, 73, 14, 79, 18], T2);
  b.c(89, 19, 79, 19, M).c(79, 19, 72, 14, M);
  b.c(82, 13, 81, 18, M);
  // Camda ışık: üstte açık şerit (ışık yukarıdan), önde küçük parlama
  b.c(79, 13, 75, 13, T4).c(78, 14, 76, 14, T3).n(84, 16, T4).n(85, 17, T3);
  // Burun: sonda, sensör penceresi, panel çizgisi
  b.c(99, 23, 101, 23, M);
  b.c(89, 19, 89, 24, T4).o(92.5, 22.5, 1, T2).n(96, 22, T4);
  // Gövde panel çizgileri, perçinler, uyarı şeridi
  b.c(66, 15, 66, 17, T4).c(52, 23, 44, 23, T4).c(27, 15, 27, 16, T4);
  b.n(62, 16, T3).n(48, 17, T3).n(23, 16, T3).n(14, 16, T3).n(78, 22, T3).n(81, 21, T3);
  for (let y = 15; y < 23; y++) if (b.d[y * W + 21] > T1 + 1) b.n(21, y, T2);
  // Kanat altında bomba: sivri burun, arkada kanatçık
  b.k(43, 23, 11, 2, T1).n(54, 23, T1).n(54, 24, T1).n(55, 24, T1).c(43, 22, 43, 25, M).n(42, 23, M);
  b.c(48, 22, 48, 22, M);
  // Top yuvası: namlu ağzı, panel
  b.c(66, 27, 69, 27, M).c(46, 26, 60, 26, T5).n(62, 26, T2);
  // Teker göbekleri
  b.n(84, 31, T4).n(50, 31, T4).n(51, 31, T4);
  return b.bitir();
})();


/**
 * Ara basamak saldırı helikopteri, AH-1 çizgisinde. Oranlar kamu malı üç
 * görünüş çiziminin yan görünüşünden ölçüldü (örnek pikseli / 11): çok DAR ve
 * alçak gövde, basamaklı iki kişilik kabin (iki büyük cam, öne eğik burun),
 * kabinin arkasında düz tavanlı şanzıman kaportası ve geriye eğimli motor,
 * arkada egzoz; gövdeden hiç incelmeden çıkan uzun bom, geriye yatık dikme
 * (kuyruk rotoru tepede), kuyruk kızağı; karında kızak takımı; çene altında
 * üç namlulu top tareti; kısa kanatta ikiz füze tüpleri.
 */
export const KOBRA_N = { ox: 64, oy: 15, direk: [68, 2], kuyruk: [8, 7], namlu: [99, 22] } as const;
export const SPR_KOBRA = (() => {
  const W = 101;
  const b = new Boya(W, 29);
  // Gövde + bom: burun, kabin tavanı, şanzıman kaportası, motor, bom, karın
  b.p([97, 18, 92, 16, 89, 13, 83, 10, 73, 10, 72, 8, 71, 7, 58, 7, 54, 11, 50, 11, 49, 16, 18, 16, 12, 19, 50, 24, 86, 24, 90, 22, 96, 21, 97, 19], B);
  // Dikme: geriye yatık, tepesi düz
  b.p([19, 16, 10, 8, 8, 6, 2, 6, 3, 8, 11, 19, 13, 19], B);
  // Yatay denge
  b.p([26, 18, 33, 18, 31, 19, 28, 19], T2);
  // Egzoz
  b.k(45, 12, 5, 4, T2);
  // Direk, kubbe, kaporta üstündeki kutu
  b.k(67, 3, 2, 4, T2);
  b.k(62, 6, 2, 1, T2);
  b.k(51, 10, 3, 1, T3);
  // Çene tareti
  b.k(86, 23, 4, 3, T2);
  // Kısa kanat ve ikiz füze tüpleri
  b.p([72, 18, 70, 16, 67, 16, 63, 18, 72, 19], T4);
  b.k(60, 19, 14, 4, T3);
  // Kızak takımı: iki dikme, öne kıvrık çubuk
  b.p([75, 24, 77, 24, 76, 27, 74, 27], T2);
  b.p([61, 24, 63, 24, 62, 27, 60, 27], T2);
  b.k(57, 27, 26, 1, T1);
  b.n(83, 26, T1).n(84, 26, T1);
  b.kenar();
  // Işık yukarıdan: karın ve bomun altı bir kademe koyu
  for (let y = 21; y < 25; y++) for (let x = 49; x < 97; x++) if (b.d[y * W + x] === B + 1) b.n(x, y, T5);
  for (let x = 12; x < 50; x++) for (let y = 17; y < 24; y++) if (b.d[y * W + x] === B + 1 && b.d[(y + 1) * W + x] !== B + 1) b.n(x, y, T5);
  // Kabin: önde eğik cam, arkada geniş cam; arada dik çerçeve
  b.p([91, 16, 89, 13, 84, 11, 83, 11, 83, 16, 90, 17], T1);
  b.p([81, 11, 74, 11, 74, 13, 75, 14, 81, 15], T1);
  b.c(80, 12, 77, 12, T3).c(88, 14, 86, 13, T3).n(85, 12, T3);
  // Burun: nişangâh kutusu, gövde boyunca panel çizgisi
  b.k(94, 18, 3, 2, T1).n(95, 18, T4);
  b.c(72, 18, 90, 18, T4);
  // Üç namlulu top
  b.c(90, 24, 99, 22, M).c(90, 23, 96, 22, M).n(88, 24, T4);
  // Şanzıman ve motor: yuvarlak kapak, panjur, panel eğrileri, küçük pencereler
  b.o(71, 14, 1, T3);
  b.c(65, 12, 65, 15, T4).c(64, 12, 64, 15, T5);
  b.c(55, 12, 67, 12, T4).c(52, 17, 68, 17, T4);
  b.k(51, 13, 2, 2, T1).n(54, 14, T3);
  b.c(57, 8, 71, 8, T5);
  // Egzoz ağzı: panjurlu, içi karanlık
  b.k(45, 13, 2, 2, M).c(47, 12, 47, 15, T1);
  // Füze tüpleri: iki tüp arası çizgi, ağızlar
  b.c(60, 21, 73, 21, M).n(74, 20, M).n(74, 22, M).c(66, 19, 66, 22, T1).c(70, 19, 70, 22, T1).c(60, 19, 61, 19, T5);
  // Bom: sırt çizgisi, perçinler, uyarı şeridi
  b.c(20, 17, 48, 17, T5);
  b.n(40, 19, T3).n(30, 20, T3).n(57, 20, T3).n(57, 21, T3);
  for (let y = 16; y < 22; y++) if (b.d[y * W + 22] > T1 + 1) b.n(22, y, M);
  // Dikme: ön kenar ışığı, kuyruk rotoru göbeği; kuyruk kızağı
  b.c(17, 15, 10, 9, T5).k(7, 7, 3, 2, T1).n(8, 7, T4);
  b.c(12, 20, 8, 21, M);
  return b.bitir();
})();


/**
 * Silahlı nakliye helikopteri, UH-1 çizgisinde. Oranlar kamu malı üç görünüş
 * çiziminin yan görünüşünden ölçüldü (örnek pikseli / 5,2 ≈ 7 piksel/m):
 * yuvarlak küt burun (altında çene camı), eğik ön cam, uzun DÜZ tavanlı
 * geniş kabin (pilot kapısı + üç camlı büyük sürgülü kapı), tavanın arka
 * yarısında alçak motor kaportası (panjur, iki tel kafes, arkada egzoz),
 * direk kabinin ortasının üstünde; kabinin arkasından incelerek uzayan bom,
 * geriye yatık dikme (kuyruk rotoru tepede), kuyruk kızağı; kızak takımı.
 * Silahlar oyuna ait: sürgülü kapının önünde yana bakan makineli ve
 * kızak dikmeleri arasında roket yuvası.
 */
export const HUEY_N = { ox: 62, oy: 16, direk: [68, 2], kuyruk: [7, 5], namlu: [89, 24] } as const;
export const SPR_HUEY = (() => {
  const W = 97;
  const b = new Boya(W, 32);
  // Gövde + bom + dikme tek parça
  b.p([94, 22, 93, 19, 91, 18, 86, 13, 76, 13, 74, 11, 69, 10, 54, 10, 52, 11, 51, 12, 50, 15, 49, 16, 16, 13, 8, 5, 6, 5, 5, 8, 10, 15, 11, 16, 49, 23, 51, 24, 56, 26, 89, 26, 91, 26, 93, 25, 95, 23], B);
  // Direk tablası, direk
  b.k(65, 9, 5, 1, T2);
  // Egzoz
  b.k(49, 11, 2, 4, T2);
  // Yatay denge
  b.p([23, 16, 29, 16, 28, 17, 24, 17], T2);
  // Burun anteni, tavan lambası
  b.k(83, 11, 1, 2, T2);
  b.k(53, 9, 2, 1, T2);
  // Roket yuvası (kızak dikmeleri arasında) ve kapı makinelisinin askısı
  b.k(64, 24, 12, 4, T3);
  b.k(80, 23, 4, 2, T2);
  // Kızak takımı: iki dikme, öne kıvrık çubuk
  b.k(79, 26, 2, 4, T2);
  b.k(61, 26, 2, 4, T2);
  b.k(58, 29, 29, 1, T1);
  b.n(86, 28, T1).n(87, 28, T1);
  b.kenar();
  // Işık yukarıdan: karın ve bomun altı bir kademe koyu
  for (let y = 23; y < 27; y++) for (let x = 50; x < 95; x++) if (b.d[y * W + x] === B + 1) b.n(x, y, T5);
  for (let x = 11; x < 50; x++) for (let y = 14; y < 24; y++) if (b.d[y * W + x] === B + 1 && b.d[(y + 1) * W + x] !== B + 1) b.n(x, y, T5);
  // İnce direk (kenardan sonra: kenarlı olunca kalın bir sütun oluyordu)
  b.c(67, 3, 67, 8, M).c(68, 3, 68, 8, T2).k(66, 2, 4, 1, M);
  // Camlar: ön cam, pilot kapısı (önde üçgen + dik cam), sürgülü kapıda üç cam, çene camı
  b.p([90, 18, 87, 14, 86, 15, 89, 19], T1);
  b.p([88, 20, 86, 15, 85, 15, 85, 20], T1);
  b.k(82, 15, 3, 6, T1);
  b.k(76, 16, 3, 4, T1).k(70, 16, 5, 4, T1).k(63, 16, 5, 4, T1);
  b.p([94, 23, 90, 23, 90, 25, 93, 25], T1);
  // Camda ışık
  b.n(83, 16, T3).n(71, 17, T3).n(72, 16, T3).n(64, 17, T3).n(65, 16, T3).n(77, 17, T3);
  // Kapı çizgileri: pilot kapısı, sürgülü kapı ve ray
  b.c(80, 14, 80, 24, T4).c(61, 14, 61, 24, T4).c(62, 24, 79, 24, T4).c(75, 15, 75, 23, T4);
  b.n(78, 21, T2).n(74, 21, T2).c(86, 14, 86, 14, B);
  // Motor kaportası: panjur, iki tel kafes, alt kenar eğimi
  b.c(63, 11, 63, 12, T1).c(64, 11, 64, 12, T1);
  b.k(59, 11, 2, 2, T3).k(55, 12, 3, 2, T3);
  b.c(62, 13, 50, 16, T4);
  // Arka gövde: panel çizgileri, küçük kapak
  b.c(53, 13, 53, 24, T4).c(50, 18, 60, 18, T4).c(50, 21, 60, 21, T4).k(57, 16, 2, 1, T3);
  // Bom: sırt çizgisi, perçinler, uyarı şeridi
  b.c(18, 14, 47, 17, T5);
  b.n(40, 19, T3).n(32, 18, T3).n(44, 20, T3);
  for (let y = 12; y < 20; y++) if (b.d[y * W + 20] > T1 + 1) b.n(20, y, M);
  // Dikme: ön kenar ışığı, kuyruk rotoru göbeği; kuyruk kızağı
  b.c(15, 13, 9, 7, T5).k(6, 5, 2, 2, T1).n(7, 5, T4);
  b.c(12, 17, 4, 18, M);
  // Egzoz ağzı
  b.c(49, 12, 49, 14, M);
  // Roket yuvası: tüp ağızları
  b.c(76, 25, 76, 27, M).n(75, 25, B).n(75, 27, B).c(64, 26, 73, 26, T1).c(64, 24, 75, 24, T5);
  // Kapı makinelisi: namlu, şerit kutusu
  b.c(84, 24, 89, 24, M).n(82, 22, M);
  return b.bitir();
})();

/**
 * Düşmanın nakliye-saldırı helikopteri, Mi-24 çizgisinde. Oranlar özgür
 * lisanslı üç görünüş çiziminin yan görünüşünden ölçüldü (örnek pikseli / 5;
 * düşman araçları ~5,4 piksel/m, oyuncununkilerden küçük ölçekte: gerçekte
 * 17,5 m'lik gövde ağır saldırı helikopterimizle aynı boyda kalsın diye).
 * Burunda basamaklı İKİ balon kabin, arkalarında dik yükselen yüksek kabin
 * ve üstünde motor kamburu (önde koyu toz süzgeci kubbesi), sırt geriye
 * alçalır; gövdeden incelerek uzayan bom, geriye yatık dikme (rotor tepede),
 * kuyruk dayaması; aşağı eğik kısa kanat, altında roket yuvası ve füze
 * rayı; yarı gömülü ana teker; çene altında top tareti. Eski çizim göz
 * kararıydı: kuyruk kısa ve kalındı, dikme küttü.
 */
export const DHELI_N = { ox: 56, oy: 14, direk: [65, 2], kuyruk: [8, 3], namlu: [100, 22] } as const;
export const SPR_DHELI = (() => {
  const W = 101;
  const b = new Boya(W, 28);
  // Gövde + bom + dikme tek parça
  b.p([96, 21, 95, 18, 94, 16, 91, 15, 88, 15, 87, 14, 85, 12, 83, 11, 80, 12, 80, 9, 79, 8, 73, 8, 72, 6, 60, 6, 55, 7, 49, 9, 47, 10, 18, 11, 12, 5, 8, 2, 7, 1, 2, 1, 10, 12, 15, 13, 37, 17, 44, 18, 51, 21, 56, 23, 86, 23, 92, 24, 96, 23], T2);
  // Aşağı eğik kısa kanat, roket yuvası
  b.p([62, 12, 56, 11, 54, 13, 55, 16, 62, 16], T1);
  b.k(51, 16, 12, 3, T1);
  // Çene tareti, burun tekeri yuvası, ana teker
  b.k(87, 24, 4, 3, T1);
  b.k(76, 23, 4, 2, T1);
  b.o(54, 21.5, 2, T1);
  // Direk
  b.k(64, 2, 2, 4, T1);
  b.kenar();
  // Işık yukarıdan: sırt bir kademe açık, karın bir kademe koyu
  for (let x = 12; x < 96; x++) {
    for (let y = 1; y < 27; y++) {
      if (b.d[y * W + x] !== T2 + 1) continue;
      if (b.d[(y - 1) * W + x] === M + 1) b.n(x, y, T3);
      else if (b.d[(y + 1) * W + x] === M + 1 && y > 14) b.n(x, y, T1);
    }
  }
  // İki balon kabin: açık cam, koyu çerçeve, parlama
  b.p([95, 19, 94, 17, 92, 16, 89, 16, 88, 17, 91, 20, 94, 20], T5);
  b.p([87, 14, 85, 12, 83, 12, 81, 13, 81, 15, 86, 16], T5);
  b.c(95, 20, 91, 20, M).c(91, 20, 88, 17, M).c(86, 16, 81, 15, M).c(81, 15, 81, 13, M);
  b.c(92, 17, 90, 17, B).c(84, 13, 83, 13, B).c(93, 19, 92, 19, T3).c(85, 15, 84, 15, T3);
  // Yüksek kabin: kapı çerçevesi, dört pencere
  b.c(74, 12, 74, 20, T1).c(67, 12, 67, 20, T1).c(63, 20, 90, 20, T1);
  b.k(71, 13, 2, 3, T5).k(68, 13, 2, 3, T5).k(64, 13, 2, 3, T5).k(61, 13, 2, 3, T5);
  // Motor kamburu: toz süzgeci kubbesi, egzoz, panel çizgisi
  b.o(68.5, 9, 1.9, M).n(68, 8, T4).n(69, 8, T3);
  b.k(50, 9, 3, 2, M);
  b.c(54, 8, 63, 8, T1);
  // Roket yuvası ve füze rayı
  b.c(63, 16, 63, 18, M).n(62, 17, T4).c(52, 16, 61, 16, T3).c(52, 19, 64, 19, M);
  // Teker göbeği, burun tekeri
  b.n(54, 21, T4).o(78, 24.5, 1.2, M);
  // Top namlusu
  b.c(91, 25, 96, 23, M).c(96, 22, 100, 22, M);
  // Bom: antenler, perçinler, kamuflaj lekeleri
  b.c(40, 9, 39, 7, M).c(33, 9, 32, 7, M);
  b.o(30, 13, 3, T1, 1.2).o(82, 20, 3, T1, 1.3);
  b.n(24, 12, T3).n(36, 14, T3);
  // Dikme: kuyruk rotoru göbeği; yatay denge, kuyruk dayaması
  b.k(7, 2, 2, 2, M).n(8, 3, T4);
  b.c(15, 12, 20, 12, M);
  b.c(14, 14, 12, 17, M).c(12, 17, 11, 17, M);
  return b.bitir();
})();

/** Tank gövdesi. `kule`: kulenin oturduğu yer (alt orta). */
export const TANK_N = { ox: 40, oy: 12, kule: [45, 7] } as const;
export const SPR_TANK = (() => {
  const b = new Boya(80, 23);
  b.p([3, 12, 75, 12, 78, 16, 74, 21, 7, 21, 1, 17], T1); // palet zarfı
  b.p([6, 6, 54, 6, 73, 10, 76, 12, 4, 12, 4, 8], T2); // alçak gövde, eğimli ön zırh
  b.o(7, 5, 3.2, T2); // arkada yakıt varili
  b.kenar();
  for (let i = 0; i < 6; i++) b.teker(13 + i * 10.4, 17, 4.4);
  b.o(73, 15, 2.6, M).o(73, 15, 1.2, T3);
  b.o(5, 16, 2.6, M).o(5, 16, 1.2, T3);
  // Yan etek plakaları: tekerlerin üstünü örter
  b.k(8, 11, 64, 3, T2).c(8, 11, 71, 11, M).c(8, 14, 71, 14, M);
  for (let x = 18; x < 70; x += 10) b.c(x, 11, x, 14, M);
  b.k(70, 11, 4, 4, T1); // ön çamurluk lastiği
  b.c(56, 7, 71, 10, T3); // sıçratma levhası
  b.k(64, 7, 2, 2, B).n(76, 13, M); // far, çeki kancası
  b.k(1, 10, 4, 2, T1).n(6, 4, T4).n(8, 6, T1); // kütük, varil
  b.k(50, 6, 5, 1, M).n(30, 9, T3).n(20, 9, T3).n(40, 9, T3);
  return b.bitir();
})();

/** Tank kulesi: alçak, yuvarlak. Alt orta (19, 13); namlu çıkışı (36, 8). */
export const KULE_N = { ox: 19, oy: 13, namlu: [36, 8] } as const;
export const SPR_KULE = (() => {
  const b = new Boya(42, 14);
  b.p([3, 12, 1, 9, 4, 5, 12, 3, 25, 3, 33, 6, 36, 10, 34, 12], T2);
  b.k(12, 1, 7, 2, T2); // komutan kulesi
  b.k(0, 6, 4, 5, T1); // arka sandık
  b.kenar();
  b.k(33, 7, 4, 4, T1); // namlu kalkanı
  b.o(29, 6, 1.8, M).o(29, 6, 0.9, B); // projektör
  b.c(20, 8, 22, 5, M).c(23, 8, 25, 5, M).c(26, 9, 28, 6, M); // sis havanları
  b.c(13, 0, 22, 0, M).n(13, 1, M); // kule makinelisi
  b.c(7, 6, 10, 5, T3).n(16, 8, T3).n(18, 10, T3).c(6, 10, 30, 10, T3);
  // Kule numarası çizimde eklenir (sprite aynalanınca rakamlar ters dönüyordu)
  return b.bitir();
})();

/** Paletli uçaksavar gövdesi. */
export const UCAKSAVAR_N = { ox: 38, oy: 10, kule: [34, 6] } as const;
export const SPR_UCAKSAVAR = (() => {
  const b = new Boya(76, 20);
  b.p([3, 10, 71, 10, 74, 14, 70, 18, 7, 18, 1, 15], T1);
  b.p([5, 5, 58, 5, 70, 8, 72, 10, 4, 10], T2);
  b.kenar();
  for (let i = 0; i < 6; i++) b.teker(12 + i * 10.4, 14, 3.8);
  b.o(70, 13, 2.2, M).o(70, 13, 1, T3);
  b.o(5, 13, 2.2, M).o(5, 13, 1, T3);
  b.c(6, 9, 70, 9, T3);
  b.k(62, 6, 2, 2, B);
  for (let x = 8; x < 22; x += 3) b.c(x, 6, x, 8, T1); // motor ızgarası
  b.n(40, 7, T3).n(50, 7, T3);
  return b.bitir();
})();

/** Uçaksavar kulesi: büyük, köşeli. Alt orta (20, 15); namlu mili (29, 8); radar direği (8, 2). */
export const UKULE_N = { ox: 20, oy: 15, namlu: [29, 8], radar: [8, 2] } as const;
export const SPR_UKULE = (() => {
  const b = new Boya(40, 16);
  b.p([3, 14, 3, 6, 8, 3, 30, 3, 36, 7, 36, 14], T2);
  b.kenar();
  b.c(8, 8, 26, 8, T3);
  b.k(12, 10, 6, 4, T1).c(12, 10, 17, 10, M); // kapak
  b.k(26, 5, 7, 6, T1).c(26, 5, 32, 5, M); // namlu yuvası
  b.n(33, 12, T3).n(6, 12, T3);
  return b.bitir();
})();

/** 6×6 asker kamyonu: branda solda, kabin ve uzun kaput sağda. */
export const KAMYON_N = { ox: 40, oy: 16 } as const;
export const SPR_KAMYON = (() => {
  const b = new Boya(80, 31);
  b.p([3, 6, 8, 3, 38, 3, 43, 6, 43, 21, 3, 21], T3); // branda
  b.p([45, 7, 57, 7, 59, 14, 59, 23, 45, 23], T2); // kabin
  b.p([59, 14, 72, 14, 76, 17, 76, 23, 59, 23], T2); // kaput
  b.k(3, 21, 72, 3, T1); // şasi
  b.k(47, 24, 9, 3, T1); // yakıt deposu
  b.k(75, 23, 4, 2, T1); // tampon
  b.kenar();
  for (const x of [9, 16, 23, 30, 37]) b.c(x, 4, x, 16, T4);
  b.c(4, 10, 42, 10, T2);
  b.k(3, 17, 41, 4, T2).c(3, 17, 43, 17, M); // ahşap kasa
  for (let x = 8; x < 42; x += 7) b.c(x, 18, x, 20, T1);
  b.p([53, 9, 56, 9, 58, 14, 53, 14], T4).k(47, 9, 5, 5, T4); // ön cam, kapı camı
  b.c(52, 8, 52, 22, M).n(48, 10, B).n(54, 10, B).c(46, 16, 51, 16, T1).n(50, 18, M);
  b.c(74, 18, 74, 22, M).c(72, 18, 72, 22, T1).c(70, 18, 70, 22, T1); // ızgara
  b.k(73, 16, 2, 2, B); // far
  b.c(60, 15, 71, 15, T3);
  b.teker(13, 26, 4.5).teker(25, 26, 4.5).teker(66, 26, 4.5);
  b.c(7, 21, 31, 21, M).c(60, 21, 72, 21, M);
  return b.bitir();
})();

/**
 * Düşmanın av uçağı, MiG-21 çizgisinde. Oranlar kamu malı üç görünüş
 * çiziminin yan görünüşünden ölçüldü (örnek pikseli / 3,8): puro gibi ince
 * uzun gövde, burunda hava alığı ve içinden çıkan sivri koni, burnun üstünde
 * uzun sonda, öne yakın küçük kabin, kabinden dikmeye uzanan sırt çizgisi,
 * çok geriye yatık İRİ dikme (ucu lüleyi aşar), orta hizada ince delta kanat,
 * sivri yatay kuyruk, karın yüzgeci, karında yakıt tankı. `lule`: art yakıcı
 * alevinin çıktığı yer (dönme merkeziyle aynı satırda).
 */
export const JET_N = { ox: 47, oy: 14, lule: [5, 14] } as const;
export const SPR_JET = (() => {
  const W = 94;
  const b = new Boya(W, 23);
  // Gövde
  b.p([85, 14, 78, 13, 72, 12, 70, 11, 67, 10, 65, 9, 31, 9, 7, 10, 6, 12, 6, 16, 8, 18, 33, 20, 71, 20, 78, 20, 85, 19], T2);
  // Dikme: çok geriye yatık, iri
  b.p([31, 9, 21, 5, 13, 2, 11, 1, 1, 1, 8, 10], T2);
  // Karın yüzgeci, karın tankı
  b.p([31, 20, 28, 22, 11, 19, 10, 18], T1);
  b.o(46, 20.5, 11, T1, 1.3);
  b.kenar();
  // Işık yukarıdan: sırt bir kademe açık, karın bir kademe koyu
  for (let x = 6; x < 86; x++) {
    for (let y = 1; y < 22; y++) {
      if (b.d[y * W + x] !== T2 + 1) continue;
      if (b.d[(y - 1) * W + x] === M + 1) b.n(x, y, T3);
      else if (b.d[(y + 1) * W + x] === M + 1 && y > 15) b.n(x, y, T1);
    }
  }
  // Delta kanat (yandan ince koyu bant), sivri yatay kuyruk
  b.p([62, 14, 33, 14, 31, 16, 58, 16], T1);
  b.c(62, 14, 33, 14, M).c(58, 16, 31, 16, M);
  b.p([13, 11, 5, 10, 4, 11, 6, 12, 13, 12], T1);
  b.c(13, 11, 5, 10, M);
  // Kabin: açık cam, koyu çerçeve, ortada dikme
  b.p([71, 12, 69, 11, 67, 10, 65, 10, 62, 10, 62, 12, 70, 13], T5);
  b.c(71, 13, 62, 13, M).c(67, 10, 66, 12, M).n(69, 11, B).n(64, 11, T3);
  // Sırt anteni, burun sondası
  b.c(61, 8, 59, 6, M);
  b.c(79, 13, 92, 13, M);
  // Hava alığı halkası, burun panelleri
  // Burun konisi: hava alığından çıkan sivri uç (kenarsız, yoksa küt kutu oluyor)
  b.k(86, 16, 3, 2, T1).c(86, 15, 89, 16, M).c(86, 18, 89, 17, M).n(89, 16, T1).n(90, 16, M).n(90, 17, M);
  b.c(85, 14, 85, 19, M).k(78, 16, 2, 2, T1).n(82, 17, T1).n(81, 17, T1).k(63, 16, 2, 2, T1);
  // Lüle: koyu halka, içi karanlık
  b.k(6, 12, 2, 5, T1).c(6, 12, 6, 16, M);
  // Gövde panel çizgileri, dikmede ön kenar ışığı ve kapak
  b.c(49, 10, 49, 13, T1).c(31, 10, 31, 13, T1).c(20, 11, 20, 17, T1);
  b.c(29, 9, 14, 3, T3).k(12, 6, 3, 2, T1);
  // Kanat altı füze: gövde, burun, kanatçık
  b.c(41, 18, 53, 18, M).n(54, 18, T4).c(41, 17, 41, 19, M);
  return b.bitir();
})();

/** Dört motorlu dost nakliye uçağı. `pervane`: görünen iki motorun pervane yeri. */
export const NAKLIYE_N = { ox: 52, oy: 15, pervane: [[60, 12], [70, 12]] } as const;
export const SPR_NAKLIYE = (() => {
  const b = new Boya(104, 30);
  b.p([12, 11, 76, 9, 90, 10, 99, 15, 96, 19, 88, 21, 32, 21, 8, 14], B); // gövde, arkası kalkık
  b.p([4, 0, 13, 0, 24, 10, 10, 12, 4, 8], B); // yüksek dikey kuyruk
  b.k(2, 10, 14, 2, B);
  b.p([42, 6, 66, 6, 64, 9, 44, 9], T5); // üst kanat
  b.k(50, 10, 9, 5, T2).k(61, 10, 8, 4, T2); // motorlar
  b.o(54, 22, 8, B, 2.6); // iniş takımı kaportası
  b.kenar();
  b.o(99, 16, 1.6, T1); // radom
  b.k(85, 11, 3, 2, T4).k(89, 12, 3, 2, T4).k(93, 13, 2, 2, T4); // kokpit camları
  for (let x = 24; x < 48; x += 6) b.k(x, 13, 2, 2, T4);
  for (let x = 72; x < 84; x += 5) b.k(x, 13, 2, 2, T4);
  b.c(14, 16, 96, 16, T5).c(14, 14, 30, 20, T4);
  b.o(51, 24, 2, M).o(57, 24, 2, M);
  b.o(60, 12, 1.2, M).o(70, 12, 1.2, M);
  b.k(8, 3, 3, 3, M).n(9, 4, B);
  b.k(66, 12, 3, 6, T5).c(66, 12, 66, 17, T3); // yan kapı
  return b.bitir();
})();

/** Tamir sandığı (paraşütle gelir). */
export const SPR_SANDIK = (() => {
  const b = new Boya(17, 15);
  b.k(1, 1, 15, 13, B).kenar();
  b.c(1, 5, 15, 5, T4).c(1, 10, 15, 10, T4);
  b.k(7, 3, 3, 9, M, KAN).k(4, 6, 9, 3, M, KAN);
  return b.bitir();
})();

/** Sabit süslerin ortak gürültüsü (sıva dökülmesi, kabuk, pas). */
const kes = (a: number, b: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// Sabit süslerin hepsinde alt orta yere oturur: (w >> 1, h - 1).

/** Tank engeli: üç çelik kiriş, ortada cıvatalı bağlantı levhası. */
export const SPR_KIRPI = (() => {
  const b = new Boya(27, 21);
  b.kal(3, 18, 23, 3, 3, T3); // sağa yatan kiriş
  b.kal(3, 4, 23, 18, 3, T3); // sola yatan kiriş
  b.kal(13, 1, 12, 19, 3, T2); // arkadaki dik kiriş (gölgede)
  b.kenar(T1);
  // Üst yüzlerde ışık, alt yüzlerde gölge: kiriş köşebent gibi okunur
  b.c(3, 17, 23, 2, T5).c(3, 3, 23, 17, T5);
  b.c(4, 19, 24, 4, T2).c(3, 5, 22, 19, T2);
  b.k(11, 9, 5, 5, T2).k(12, 10, 3, 3, T3).n(11, 9, T5).n(15, 9, T5).n(11, 13, T5).n(15, 13, T5); // levha ve cıvatalar
  b.n(4, 18, T1).n(22, 18, T1).n(22, 4, T4).n(5, 4, T4); // uç kesikleri
  b.c(8, 14, 9, 13, T4).n(18, 7, T4).n(17, 14, T4); // pas lekeleri
  return b.bitir();
})();

/**
 * Kuru ağaç: kalın, kabuklu gövde; biri kırık üç ana dal; ince sürgünler;
 * dalda bir karga. Kalın kısımlar kenarlı, sürgünler tek piksel.
 */
export const SPR_AGAC = (() => {
  const W = 47;
  const b = new Boya(W, 56);
  let tohum = 11;
  const r = (): number => {
    tohum = (tohum * 16807) % 2147483647;
    return tohum / 2147483647;
  };
  const surgun: [number, number, number, number][] = [];
  const dal = (x: number, y: number, aci: number, uz: number, kalin: number, d: number): void => {
    const x1 = x + Math.cos(aci) * uz;
    const y1 = y + Math.sin(aci) * uz;
    if (kalin >= 2) b.kal(x, y, x1, y1, kalin, T2);
    else surgun.push([x, y, x1, y1]);
    if (d <= 0) return;
    const k = kalin > 2 ? kalin - 1 : kalin - (d < 3 ? 1 : 0);
    dal(x1, y1, aci - 0.38 - r() * 0.35, uz * 0.8, Math.max(1, k), d - 1);
    dal(x1, y1, aci + 0.34 + r() * 0.38, uz * 0.74, Math.max(1, k - 1), d - 1);
  };
  // Gövde: dipte genişler, hafif eğri
  b.p([19, 55, 20, 48, 21, 40, 21, 33, 26, 33, 26, 41, 27, 48, 29, 55], T2);
  b.p([14, 55, 19, 51, 20, 55], T2).p([28, 55, 29, 51, 33, 55], T2); // kökler
  dal(23, 34, -Math.PI / 2 - 0.62, 11, 3, 3);
  dal(24, 34, -Math.PI / 2 + 0.55, 12, 3, 3);
  dal(23, 36, -Math.PI / 2 - 0.02, 14, 2, 2);
  // Kırık dal: kısa, ucu yarılmış
  b.kal(26, 40, 33, 36, 2, T2);
  b.kenar(T1);
  for (const [x0, y0, x1, y1] of surgun) b.c(x0, y0, x1, y1, T1);
  // Kabuk: ışık soldan, dikine yarıklar, budak
  b.c(20, 53, 22, 35, T3).c(21, 46, 21, 41, T3).n(20, 50, T3);
  b.c(25, 52, 24, 44, T1).c(23, 49, 23, 46, T1).c(26, 54, 26, 50, T1);
  b.o(24, 42, 1.2, T1).n(24, 42, T3);
  b.n(33, 35, T5).n(34, 36, T5).n(34, 35, T1).n(32, 36, T4); // kırığın açık renkli odunu
  b.c(15, 55, 18, 53, T3).c(30, 53, 32, 55, T1);
  // Karga: kırık dalın ucunda, sola bakar
  b.k(33, 32, 4, 2, T1).n(32, 32, T1).n(31, 33, T1).n(37, 33, T1).n(38, 34, T1).n(34, 31, T1).n(35, 34, T1);
  return b.bitir();
})();

/** Toprağın altındaki mayın. Merkez (7, 7). */
export const SPR_MAYIN = (() => {
  const b = new Boya(15, 15);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.c(7 + Math.cos(a) * 4, 7 + Math.sin(a) * 4, 7 + Math.cos(a) * 7, 7 + Math.sin(a) * 7, T5);
  }
  b.o(7, 7, 4.4, B).o(7, 7, 3, T4).o(7, 7, 1.5, M);
  b.n(7, 7, M, KAN).n(5, 5, B);
  return b.bitir();
})();

/** Toprağın altındaki sandık. Merkez (8, 7). */
export const SPR_GOMU = (() => {
  const b = new Boya(17, 14);
  b.k(0, 0, 17, 14, T5).k(1, 1, 15, 12, T1);
  b.c(0, 4, 16, 4, T5).c(0, 9, 16, 9, T5);
  b.k(6, 2, 5, 1, B).k(10, 3, 1, 3, B).k(8, 5, 2, 2, B).k(8, 8, 1, 1, B).k(8, 10, 1, 2, B);
  return b.bitir();
})();

/** Baştan fırlayan miğfer. */
export const SPR_KASK = (() => {
  const b = new Boya(9, 6);
  b.o(4, 4, 3.4, M, 3.2);
  b.k(0, 4, 9, 2, M);
  b.d.fill(0, 5 * 9, 6 * 9);
  b.n(3, 2, T3).n(4, 2, T3);
  return b.bitir();
})();

export const SPR_SIMGE_HELI = (() => {
  const b = new Boya(21, 11);
  b.c(1, 0, 19, 0, M).k(10, 1, 1, 2, M);
  b.p([5, 3, 15, 3, 19, 6, 16, 8, 6, 8, 3, 6], M);
  b.k(0, 4, 6, 2, M).k(0, 2, 2, 3, M);
  b.c(6, 10, 16, 10, M).n(8, 9, M).n(14, 9, M);
  b.k(13, 4, 3, 2, B);
  return b.bitir();
})();

/**
 * HUD'daki araç simgeleri, `Donanim.tur` sırasıyla (0 keşif, 1 ağır saldırı,
 * 2 jet, 3 saldırı, 4 nakliye). Oranlar asıl sprite'ın küçültülmüş
 * siluetinden; pervane çizgisi üstte (jette yok), cam beyaz.
 */
export const SPR_SIMGE_ARAC: Sprite[] = [
  sprite([
    '..###################..',
    '..............#........',
    '...........#######.....',
    '#........####ooooo#....',
    '########.####oooooo#...',
    '#..#########oooooo##...',
    '...........########....',
    '............#....#.....',
    '..........##########...',
  ]),
  sprite([
    '..####################.',
    '..............#........',
    '.#.........######......',
    '###.......###oo#oo#....',
    '.#####################.',
    '..#####################',
    '.........###########...',
    '...........##...#......',
    '..........###..###.....',
  ]),
  sprite([
    '.##....................',
    '.###...................',
    '..###..........###.....',
    '.##############oo###...',
    '######################.',
    '..#####################',
    '.....##########..##....',
    '......#######..........',
    '........#..#...........',
  ]),
  sprite([
    '...###################.',
    '..............#........',
    '#...........#####......',
    '##.........##oo#oo#....',
    '.#####################.',
    '..####################.',
    '.......####.#######....',
    '.............#..#......',
    '...........########....',
  ]),
  sprite([
    '..####################.',
    '...............#.......',
    '##...........######....',
    '###........####oooo#...',
    '.##############ooooo#..',
    '...###################.',
    '.........############..',
    '...........#.....#.....',
    '.........###########...',
  ]),
];

export const SPR_SIMGE_SIPER = (() => {
  const b = new Boya(21, 11);
  b.k(2, 0, 1, 11, M);
  b.k(3, 0, 8, 5, M).k(5, 2, 3, 1, B);
  b.o(10, 9, 4, M, 2).o(17, 9, 4, M, 2).o(13, 6, 4, M, 2);
  return b.bitir();
})();

// ---- Sokak döküntüsü (savaş alanındaki sabit süsler; hepsinin alt ortası yere oturur) ----

// Okunabilirlik kuralı: mürekkep siyahı yalnız hareketli birliklerindir. Dekor
// gri tonlarla ve koyu gri kenarla çizilir, yoksa askerler arada kaybolur.

/**
 * Yanmış otomobil: camları boşalmış, lastikleri erimiş, kaputu kalkmış sedan.
 * Alt orta (27, 21) yere oturur; iki jant aynı hizada, gövde düz durur.
 */
export const SPR_ARABA = (() => {
  const b = new Boya(54, 22);
  // Gövde: bagaj, kabin, kaput, tamponlar. Büyük, sade biçimler: yamaçta
  // döndürülünce de okunur (ince ayrıntı döndürmede karıncalanıyordu).
  b.p([3, 11, 8, 10, 15, 9, 21, 3, 35, 3, 41, 9, 49, 10, 51, 12, 51, 17, 3, 17], T3);
  b.p([42, 9, 48, 4, 50, 5, 45, 10], T3); // kalkık kaput
  b.k(1, 13, 3, 3, T3).k(50, 14, 3, 2, T3); // tamponlar
  b.o(13, 18, 3.3, T4).o(40, 18, 3.3, T4); // çıplak jantlar
  b.kenar(T1);
  // Camlar: yanmış, karanlık kabin; ortada direk
  b.p([22, 5, 27, 5, 27, 9, 18, 9], T1).p([30, 5, 34, 5, 38, 9, 30, 9], T1);
  // Üst yüzeylerde ışık: tavan, bagaj, kaput
  b.c(22, 4, 34, 4, T5).c(5, 11, 14, 10, T5).c(42, 10, 48, 11, T5);
  // Gövde alt yarısı gölgede
  b.k(4, 15, 46, 2, T2);
  // Çamurluk boşlukları ve jantlar
  for (const cx of [13, 40]) {
    b.o(cx, 18, 5, T1).o(cx, 18, 3, T4).o(cx, 18, 1, T1);
  }
  b.c(28, 11, 28, 16, T1); // kapı derzi
  b.c(22, 12, 24, 12, T1).c(31, 12, 33, 12, T1); // kollar
  b.k(31, 13, 4, 2, T4).k(7, 12, 3, 2, T4); // dökülmüş boya
  b.n(51, 12, B); // far yuvası
  return b.bitir();
})();

/**
 * Sokak lambası: dökme kaide, bilezikli direk, ortasından bükülmüş; kıvrık
 * kol, camı kırık fener, sarkan kablo, direğe yapıştırılmış ilan. Kaide
 * ortası (8, 67); çizimde ayna alınabilir.
 */
export const SPR_LAMBA = (() => {
  const b = new Boya(30, 68);
  // Kaide: iki kademeli
  b.k(4, 63, 9, 5, T3).k(5, 58, 7, 5, T3).k(6, 55, 5, 3, T3);
  // Direk: dik çıkar, belinden bükülmüş
  b.kal(8, 55, 8, 32, 3, T3);
  b.kal(8, 32, 13, 9, 3, T3);
  b.k(12, 5, 3, 4, T3).n(13, 4, T3); // tepe topuzu
  // Kol: düz, altında payanda
  b.kal(13, 9, 25, 9, 2, T3);
  b.c(14, 14, 19, 10, T3);
  // Fener: koldan asılı, üstü şapkalı
  b.k(22, 11, 2, 2, T3);
  b.p([19, 13, 27, 13, 28, 15, 26, 20, 20, 20, 18, 15], T3);
  b.kenar(T1);
  // Direkte ışık ve gölge, bilezikler
  b.c(7, 54, 7, 33, T5).c(7, 32, 12, 10, T5);
  b.c(9, 54, 9, 33, T2).c(10, 31, 14, 11, T2);
  for (const y of [50, 41, 33]) b.c(7, y, 9, y, T1);
  b.c(10, 24, 12, 24, T1).c(12, 16, 14, 16, T1);
  b.c(14, 8, 25, 8, T5).n(12, 5, T5).n(12, 6, T5);
  // Kaide ayrıntısı
  b.c(4, 63, 12, 63, T5).c(5, 58, 11, 58, T5).c(6, 55, 10, 55, T5);
  b.k(11, 64, 2, 4, T2).k(10, 59, 2, 4, T2).n(7, 65, T1).n(7, 60, T1);
  // Fener: şapkada ışık, camı kırık (içi karanlık, köşede bir parça cam)
  b.c(19, 13, 27, 13, T5).c(18, 15, 28, 15, T1);
  b.k(20, 16, 6, 3, T1).n(20, 16, B).n(21, 17, B).n(20, 17, B).n(25, 16, T4);
  b.c(23, 16, 23, 18, T3); // cam çıtası
  // Sarkan kablo
  b.n(24, 21, T1).n(24, 22, T1).n(25, 23, T1).n(25, 24, T1).n(24, 25, T1).n(24, 26, T1).n(25, 27, T1);
  // Direkteki ilan
  b.k(6, 43, 5, 6, B).c(6, 43, 10, 43, T1).c(6, 48, 9, 48, T1).c(6, 43, 6, 48, T1).c(10, 43, 10, 47, T1);
  b.c(7, 45, 9, 45, T2).c(7, 46, 8, 46, T2).n(10, 48, T4);
  return b.bitir();
})();

/**
 * Beton bariyer: geniş taban, daralan gövde; uyarı şeritleri; bir köşesi
 * kopmuş, içinden demir çıkıyor; altta kaldırma yuvaları.
 */
export const SPR_BARIYER = (() => {
  const b = new Boya(33, 17);
  b.p([1, 15, 1, 12, 7, 9, 9, 1, 19, 1, 22, 4, 24, 4, 25, 9, 31, 12, 31, 15], T5);
  b.kenar(T1);
  // Alt kademe gölgede
  for (let y = 10; y <= 15; y++) for (let x = 1; x <= 31; x++) if (b.d[y * 33 + x] === T5 + 1) b.n(x, y, T4);
  b.c(8, 9, 24, 9, T3);
  // Uyarı şeritleri (yalnız üst gövdede)
  for (let k = 0; k < 4; k++) {
    for (let y = 2; y <= 8; y++) {
      for (let dx = 0; dx < 2; dx++) {
        const x = 9 + k * 5 + dx + (8 - y) * 0.5;
        if (b.d[y * 33 + Math.round(x)] === T5 + 1) b.n(x, y, T2);
      }
    }
  }
  b.c(9, 1, 18, 1, B); // üst kenarda ışık
  // Kopuk köşe: kırık yüzey ve demirler
  b.n(20, 2, T3).n(21, 3, T3).n(22, 4, T3).n(23, 5, T3);
  b.c(21, 2, 24, 0, T1).c(23, 3, 26, 2, T1);
  // Kaldırma yuvaları, çatlak, kurşun izi
  b.k(6, 14, 3, 2, T1).k(23, 14, 3, 2, T1);
  b.c(13, 10, 14, 13, T2).c(14, 13, 13, 15, T2).n(27, 12, T2).n(4, 13, T2);
  return b.bitir();
})();

/**
 * Yön levhası: ok biçimli tabela (yazı yok, yalnız ok), altında yuvarlak
 * küçük levha; direk eğik, beton ayaklı; kurşun delikleri.
 */
export const SPR_LEVHA = (() => {
  const b = new Boya(25, 40);
  b.kal(12, 38, 13, 12, 2, T3); // direk
  b.k(9, 37, 7, 3, T4); // beton ayak
  b.p([2, 2, 16, 3, 22, 8, 16, 13, 2, 12], B); // ok biçimli tabela
  b.o(12, 21, 4.4, T5); // yuvarlak levha
  b.kenar(T1);
  b.c(12, 37, 13, 26, T5).c(12, 16, 12, 14, T5);
  b.c(9, 37, 15, 37, B);
  // Tabela: iç çerçeve ve ok
  b.c(4, 4, 15, 5, T3).c(4, 10, 15, 11, T3).c(4, 4, 4, 10, T3).c(15, 5, 19, 8, T3).c(15, 11, 19, 8, T3);
  b.c(6, 7, 14, 8, T1).c(6, 8, 14, 9, T1).c(12, 5, 16, 8, T1).c(12, 11, 16, 8, T1);
  // Yuvarlak levha: halka ve çubuk
  for (let a = 0; a < 20; a++) b.n(12 + Math.cos(a * 0.314) * 3.2, 21 + Math.sin(a * 0.314) * 3.2, T2);
  b.c(10, 21, 14, 21, T1);
  // Kurşun delikleri (çevresi ezik)
  b.n(8, 6, T1).n(9, 6, T4).n(18, 9, T1).n(5, 11, T1).n(13, 19, T1).n(14, 19, T4);
  b.n(11, 13, T1).n(14, 13, T1); // kelepçeler
  return b.bitir();
})();

/** Variller: biri dik (ezik, kapaklı), biri devrilmiş; altında sızıntı. */
export const SPR_VARIL = (() => {
  const b = new Boya(29, 19);
  b.k(2, 4, 10, 13, T3); // dik varil
  b.o(6.5, 4, 5, T4, 1.6); // kapak
  b.k(13, 9, 13, 8, T3); // devrik varil
  b.o(25.5, 12.5, 2, T4, 4); // devrik varilin ağzı
  b.kenar(T1);
  // Dik varil: ışık solda, gölge sağda, bilezikler, ezik
  b.k(3, 5, 1, 11, T5).k(10, 5, 2, 12, T2);
  b.c(2, 8, 11, 8, T1).c(2, 13, 11, 13, T1).c(3, 8, 3, 8, T4);
  b.o(6.5, 4, 3, T5, 0.8).n(8, 4, T1); // kapak yüzü ve tıpa
  b.c(6, 10, 8, 11, T2).n(7, 10, T5);
  // Devrik varil: üst yüzde ışık, altında gölge, bilezikler dikine
  b.c(13, 10, 24, 10, T5).c(13, 16, 24, 16, T2);
  b.c(16, 9, 16, 16, T1).c(21, 9, 21, 16, T1);
  b.o(25.5, 12.5, 1, T1, 2.6); // ağız içi karanlık
  // Sızıntı
  b.c(22, 18, 28, 18, T1).n(26, 17, T1).n(27, 17, T1);
  return b.bitir();
})();

/**
 * Yıkık duvar köşesi: sıvalı tuğla, basamak basamak kırılmış üst, pencere
 * boşluğu (lentosu ve denizliği yerinde, bir kanadı asılı), demirler, dipte
 * tuğla yığını.
 */
export const SPR_DUVAR = (() => {
  const W = 48;
  const H = 54;
  const b = new Boya(W, H);
  // Duvarın üst kenarı: tuğla basamakları (4 piksellik sütunlar, 3 piksellik sıralar)
  const ust = [30, 21, 15, 12, 6, 6, 3, 9, 15, 18, 27];
  for (let k = 0; k < ust.length; k++) {
    for (let y = ust[k]; y < H - 1; y++) {
      for (let x = 2 + k * 4; x < 6 + k * 4; x++) {
        const sira = Math.floor(y / 3);
        const derz = y % 3 === 2 || (x + (sira % 2) * 3) % 6 === 0;
        // Sıva: kırık kenarlara yakın yerlerde ve rastgele lekelerde dökülmüş
        const kenaraYakin = y - ust[k] < 4 + kes(k, 3) * 5;
        const leke = Math.hypot((x - 34) / 7, (y - 40) / 6) + (kes(x, y) - 0.5) * 0.4 < 1;
        b.n(x, y, kenaraYakin || leke ? (derz ? T2 : T3) : T5);
      }
    }
  }
  // Pencere boşluğu
  for (let y = 22; y < 37; y++) for (let x = 15; x < 26; x++) b.d[y * W + x] = 0;
  // Dipteki tuğla yığını (duvardan taşar)
  b.p([0, 53, 3, 48, 9, 46, 13, 50, 15, 53], T3);
  b.p([36, 53, 39, 47, 44, 49, 47, 53], T3);
  b.kenar(T1);
  for (let y = 22; y < 37; y++) for (let x = 15; x < 26; x++) if (x > 15 && x < 25 && y > 22 && y < 36) b.d[y * W + x] = 0;
  // Lento ve denizlik
  b.k(13, 19, 15, 3, T4).c(13, 19, 27, 19, B).c(13, 22, 27, 22, T1);
  b.k(13, 37, 15, 2, B).c(13, 39, 27, 39, T1);
  // Asılı kalan kanat: tek menteşede, eğik
  b.p([25, 24, 29, 26, 28, 37, 24, 35], T3);
  b.c(25, 24, 29, 26, T1).c(29, 26, 28, 37, T1).c(28, 37, 24, 35, T1);
  for (let y = 27; y < 35; y += 2) b.c(25, y, 28, y + 1, T2);
  // Sıvada çatlak, kurşun izleri, afiş kalıntısı
  b.c(8, 30, 10, 36, T2).c(10, 36, 8, 42, T2).c(8, 42, 9, 47, T2);
  b.n(31, 30, T2).n(32, 30, T4).n(12, 44, T2).n(29, 45, T2);
  b.k(30, 20, 6, 7, B).c(30, 20, 35, 20, T2).c(30, 20, 30, 26, T2).c(31, 22, 34, 22, T3).c(31, 24, 33, 24, T3).n(35, 26, T5).n(34, 26, T5);
  // Demirler: kırık üstten çıkar, biri bükük
  b.c(19, 5, 18, 0, T1).c(27, 3, 29, 0, T1).c(29, 0, 32, 1, T1).c(11, 15, 9, 10, T1);
  // Yığındaki tuğlalar
  b.k(3, 50, 4, 2, T4).k(8, 48, 4, 2, T5).k(9, 51, 4, 2, T2).k(39, 50, 4, 2, T4).k(41, 52, 4, 1, T2);
  b.c(3, 52, 6, 52, T1).c(8, 50, 11, 50, T1).c(39, 52, 42, 52, T1);
  b.c(2, 52, 45, 52, T2);
  return b.bitir();
})();

/**
 * Makineli cip, HMMWV çizgisinde. Ölçüler kullanıcının gönderdiği yan görünüş
 * çizimden alındı (kopya değil, hatlar): tavandan kuyruğa uzun eğik arka; düz
 * tavan levhası ve üstünde kapak; iki kapı (çerçeveli koyu cam, altta çapraz
 * baskı, ön kenarda menteşeler); kabinin önü dik, hemen önünde uzun çerçeveli
 * ayna; kaput kabine YÜKSEKTEN bağlanır, öne doğru alçalır, yanında girintili
 * koyu panel ve kayış, üstünde kaldırma halkası; küt burunda turuncu lamba,
 * altında tampon; gövdenin altına taşan iri tırtıllı tekerler (göbek eşik
 * hizasında), düz tavanlı çamurluk boşlukları; kuyrukta kırmızı stop ve
 * tavanı çok aşan kamçı anten. Nişancı, kalkan ve namlu çizimde eklenir.
 */
const JEEP_ANTEN = 9; // antenin tavanı aştığı satır sayısı (araç bu kadar aşağıda çizilir)
export const JEEP_N = { ox: 35, oy: 19 + JEEP_ANTEN, namlu: [37, 5 + JEEP_ANTEN], nisanci: [33, 9 + JEEP_ANTEN], teker: [[13, 27 + JEEP_ANTEN], [59, 27 + JEEP_ANTEN]] } as const;
export const SPR_JEEP = (() => {
  const W = 69;
  const H = 35;
  const g = new Boya(W, H);
  // Gövde: kuyruk, eğik arka, tavan levhası, dik kabin önü, yüksek kaput, küt burun
  g.p([3, 22, 3, 16, 21, 9, 45, 9, 46, 10, 46, 16, 56, 16, 61, 17, 65, 18, 65, 22, 64, 26, 7, 26, 6, 23], T3);
  g.k(27, 8, 15, 1, T2); // tavan kapağı
  g.k(65, 22, 3, 4, T2); // ön tampon
  g.k(3, 23, 3, 3, T2); // arka tampon
  g.kenar(M);
  // Kamuflaj: birkaç iri köşeli leke (ayrıntıların olmadığı yerlerde)
  for (const [x, y, w, h] of [[9, 15, 4, 3], [15, 12, 4, 2], [47, 22, 4, 3], [58, 17, 4, 1], [29, 9, 5, 1], [39, 9, 4, 1], [4, 19, 2, 3]]) {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (g.d[yy * W + xx] === T3 + 1) g.n(xx, yy, T2);
  }
  // Tavan levhası: üstte ışık, altında gölge çizgisi; eğik arkada ışık
  g.c(22, 9, 44, 9, T4).c(22, 11, 45, 11, T2).c(5, 16, 20, 10, T4).c(28, 8, 40, 8, T4);
  // Düz tavanlı çamurluk boşlukları
  g.p([7, 26, 7, 24, 9, 20, 18, 20, 20, 24, 20, 26], T1);
  g.p([52, 26, 53, 22, 54, 20, 63, 20, 65, 22, 64, 26], T1);
  // Tekerler: gövdenin altına taşar; tırtıllı lastik, çift halkalı jant, bijonlar
  for (const cx of [13, 59]) {
    for (let a = 0; a < 12; a++) g.n(cx + Math.cos(a * 0.5236 + 0.26) * 7.3, 27 + Math.sin(a * 0.5236 + 0.26) * 7.3, M);
    g.o(cx, 27, 6.6, M).o(cx, 27, 3.6, T3).o(cx, 27, 2.4, T2);
    g.n(cx - 3, 27, T5).n(cx + 3, 27, T5).n(cx, 24, T5).n(cx, 30, T5).n(cx, 27, M).n(cx - 1, 27, T4).n(cx + 1, 27, T4);
  }
  // Kapılar: derzler, çerçeveli koyu cam, çapraz baskı, ön kenarda menteşeler
  g.c(22, 12, 22, 25, M).c(34, 12, 34, 25, M).c(45, 12, 45, 25, M).c(23, 25, 44, 25, T2);
  for (const x0 of [23, 35]) {
    g.k(x0, 12, 10, 6, M).k(x0 + 1, 13, 8, 4, T1);
    g.c(x0 + 2, 15, x0 + 4, 13, T4).n(x0 + 7, 14, T2);
    g.c(x0 + 1, 19, x0 + 8, 24, T2).c(x0 + 8, 19, x0 + 1, 24, T2);
    g.k(x0 + 9, 19, 2, 1, M).k(x0 + 9, 23, 2, 1, M).n(x0, 21, T5);
  }
  for (const x of [25, 28, 37, 40, 43]) g.n(x, 26, T1); // eşik delikleri
  // Ayna: kabinin hemen önünde uzun çerçeve
  g.c(49, 10, 49, 15, M).n(48, 10, M).n(48, 15, M).c(48, 11, 48, 14, T5);
  // Kaput: üstte ışık, yanında girintili koyu panel ve kayış, üstünde kaldırma halkası
  g.c(47, 17, 56, 17, T5).c(57, 18, 63, 19, T4);
  g.p([48, 18, 52, 18, 51, 20, 48, 20], T2).c(48, 18, 52, 18, M);
  g.c(54, 17, 52, 20, M).n(55, 14, M).n(56, 13, M).n(57, 14, M);
  // Burun: turuncu lamba, ızgara dilimleri; tamponda çeki halkası
  g.n(64, 19, M, ATES).n(63, 19, M, ATES).c(64, 20, 64, 21, M).n(67, 24, T5);
  // Kuyruk: kırmızı stop, girintili paneller
  g.n(4, 20, M, KAN).n(4, 21, M, KAN).k(6, 18, 3, 2, T2).k(17, 17, 3, 2, T2).c(6, 18, 8, 18, M).c(17, 17, 19, 17, M);
  // Kamçı anten için sprite yukarı doğru uzatılır
  const b = new Boya(W, H + JEEP_ANTEN);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      b.d[(y + JEEP_ANTEN) * W + x] = g.d[y * W + x];
      b.v[(y + JEEP_ANTEN) * W + x] = g.v[y * W + x];
    }
  }
  b.k(1, 13 + JEEP_ANTEN, 2, 3, M); // yaylı kaide
  b.c(2, 12 + JEEP_ANTEN, 2, 0, M);
  return b.bitir();
})();

// ---- Hurdalar ----

/**
 * Yanmış hurda: sağlam sprite'tan türetilir. Boya yanıp kül rengine döner
 * (gövde orta gri, çizgiler koyu gri; mürekkep yok: hurda dekor sayılır,
 * hareketli birliklerle yarışmaz), isabet yerinin çevresi islenir, delik
 * köşeli ve içi karanlıktır; `acik` delik silueti de koparır (kule yuvası,
 * kopan burun). Eskiden hurda düz siyah siluetti.
 */
function hurda(s: Sprite, tohum: number, delikler: [number, number, number, number][]): Sprite {
  const d = new Uint8Array(s.d.length);
  const kul = (ton: number): number => (ton < 20 ? T1 : ton < 64 ? T2 : ton < 150 ? T3 : ton < 234 ? T4 : T5);
  for (let y = 0; y < s.h; y++) {
    for (let x = 0; x < s.w; x++) {
      const c = s.d[y * s.w + x];
      if (!c) continue;
      let ton = kul(c - 1);
      // İs: isabet yerine yakınlık + yukarı doğru yalayan alev izi
      let is = 0;
      for (const [hx, hy, r] of delikler) {
        const uz = Math.hypot(x - hx, (y - hy) * (y < hy ? 0.6 : 1.3));
        is = Math.max(is, 1 - (uz - r) / (r * 1.6 + 4));
      }
      is += (kes((x >> 1) + tohum, (y >> 1) * 3 + tohum) - 0.5) * 0.5;
      if (is > 0.75 && ton > T1) ton = Math.max(T1, ton - 86);
      else if (is > 0.3 && ton > T2) ton -= 43;
      d[y * s.w + x] = ton + 1;
    }
  }
  for (const [hx, hy, r, acik] of delikler) {
    for (let y = Math.max(0, Math.floor(hy - r - 3)); y < Math.min(s.h, hy + r + 4); y++) {
      for (let x = Math.max(0, Math.floor(hx - r - 3)); x < Math.min(s.w, hx + r + 4); x++) {
        if (!d[y * s.w + x]) continue;
        // Köşeli delik: yarıçap açıya göre oynar (yıldız gibi yırtık)
        const aci = Math.atan2(y - hy, x - hx);
        const rr = r * (0.62 + 0.55 * kes(Math.floor((aci + Math.PI) * 1.6) + tohum, r));
        const uz = Math.hypot(x - hx, y - hy);
        if (uz < rr) d[y * s.w + x] = acik ? 0 : T1 + 1;
        else if (uz < rr + 1.1) d[y * s.w + x] = (kes(x + tohum, y) < 0.28 ? T5 : T1) + 1; // yırtık sac: yer yer parlak
      }
    }
  }
  return { w: s.w, h: s.h, d, v: new Uint8Array(s.d.length) };
}

// Delikler: [x, y, yarıçap, açık mı (silueti koparır)]
/**
 * Düşmanın paraşütçü uçağı: dost nakliye uçağının düşman paletine çevrilmişi
 * (gövde T2, kanat T3, motor T1, cam T5). Ayrı çizim değil: C-130 için düz
 * yan görünüş bulununca ikisi birlikte yeniden çizilecek.
 */
export const SPR_DNAKLIYE = ((): Sprite => {
  const harita: Record<number, number> = { [B]: T2, [T5]: T3, [T4]: T5, [T2]: T1, [T1]: M, [T3]: T1 };
  const d = new Uint8Array(SPR_NAKLIYE.d.length);
  for (let i = 0; i < d.length; i++) {
    const c = SPR_NAKLIYE.d[i];
    d[i] = c === 0 ? 0 : (harita[c - 1] ?? c - 1) + 1;
  }
  return { w: SPR_NAKLIYE.w, h: SPR_NAKLIYE.h, d, v: SPR_NAKLIYE.v };
})();
export const SPR_H_DNAKLIYE = hurda(SPR_DNAKLIYE, 29, [[58, 14, 6, 0], [9, 6, 4, 1], [86, 15, 4, 0]]);
export const SPR_H_TANK = hurda(SPR_TANK, 3, [[45, 4, 7, 1], [22, 12, 3, 0], [63, 11, 2, 0]]);
export const SPR_H_UCAKSAVAR = hurda(SPR_UCAKSAVAR, 5, [[34, 3, 7, 1], [56, 10, 3, 0]]);
export const SPR_H_KAMYON = hurda(SPR_KAMYON, 7, [[24, 5, 8, 1], [63, 11, 3, 0], [40, 14, 2, 0]]);
export const SPR_H_DHELI = hurda(SPR_DHELI, 9, [[64, 14, 5, 0], [90, 19, 4, 1], [24, 12, 2, 0]]);
export const SPR_H_JET = hurda(SPR_JET, 11, [[45, 13, 4, 0], [86, 16, 5, 1]]);
export const SPR_H_HELI = hurda(SPR_HELI, 13, [[58, 22, 5, 0], [6, 10, 4, 1], [80, 16, 3, 0]]);
export const SPR_H_ALOUETTE = hurda(SPR_ALOUETTE, 17, [[46, 12, 4, 0], [9, 9, 3, 1], [66, 12, 3, 0]]);
export const SPR_H_HARRIER = hurda(SPR_HARRIER, 19, [[46, 19, 5, 0], [9, 7, 4, 1], [78, 16, 3, 0]]);
export const SPR_H_KOBRA = hurda(SPR_KOBRA, 21, [[60, 15, 5, 0], [9, 9, 4, 1], [84, 14, 3, 0]]);
export const SPR_H_HUEY = hurda(SPR_HUEY, 23, [[66, 18, 6, 0], [8, 8, 4, 1], [86, 17, 3, 0]]);
export const SPR_H_JEEP = hurda(SPR_JEEP, 15, [[55, 15 + JEEP_ANTEN, 5, 1], [30, 17 + JEEP_ANTEN, 3, 0], [9, 13 + JEEP_ANTEN, 3, 1]]);

void ATES;
