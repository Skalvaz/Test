/**
 * Sahne çizimi. Simülasyon dünya biriminde (genişlik G = 240) çalışır; çizim
 * K = 1,5 katı çözünürlüktedir (ekran 360 piksel). Dünya → ekran: X(), Y().
 * Arka plan katmanları ve toprak dokusu açılışta bir kez üretilir.
 */
import {
  BAGLAR, B_MOLOZ, B_PENCERE, DUNYA_G, Dunya, G, G_MAYIN, HUCRE, KOS, P_TUGLA, T_KOPRUCU, M_BOMBA, M_DKURSUN, M_DRPG, M_HAVAN, M_KURSUN, M_OBOMBA, M_ROKET, M_TOP, M_AAM, M_ATGM,
  M_NISANCI, O_CIFT, O_HIZ, O_TAMIR, PANIK, T_MAKINELI, T_NISANCI, T_SUBAY, P_ATES, P_DUMAN, P_ENKAZ, P_KAN, P_KASK, P_KIVILCIM, P_KOVAN, P_KULE, P_PARASUT, P_TOPRAK,
  P_TOZ, SIPER_X, SIPER_YARI, onMesafe, yanOf, T_HELI, T_PARA, PARASUT, T_JEEP, T_JET, T_KAMYON, T_ROKET, T_TANK, T_TUFEK, T_UCAKSAVAR, YANIYOR,
  type Asker,
} from './dunya';
import {
  ALOUETTE_N, SPR_ALOUETTE, SPR_H_ALOUETTE, HARRIER_N, SPR_HARRIER, SPR_H_HARRIER, KOBRA_N, SPR_KOBRA, SPR_H_KOBRA, HUEY_N, SPR_HUEY, SPR_H_HUEY, DHELI_N, HELI_N, JEEP_N, JET_N, KAMYON_N, SPR_H_JEEP, SPR_JEEP, KULE_N, NAKLIYE_N, SPR_AGAC, SPR_ARABA, SPR_BARIYER, SPR_DUVAR, SPR_LAMBA,
  SPR_LEVHA, SPR_VARIL, SPR_DHELI, SPR_H_DHELI, SPR_H_HELI, SPR_H_JET, SPR_H_KAMYON, SPR_H_TANK, SPR_H_UCAKSAVAR, SPR_GOMU, SPR_HELI, SPR_JET, SPR_KAMYON,
  SPR_KASK, SPR_KIRPI, SPR_KULE, SPR_MAYIN, SPR_NAKLIYE, SPR_SANDIK, SPR_SIMGE_ARAC, SPR_SIMGE_HELI, SPR_SIMGE_SIPER, SPR_TANK,
  SPR_UCAKSAVAR, SPR_UKULE, TANK_N, UCAKSAVAR_N, UKULE_N, SPR_DNAKLIYE, SPR_H_DNAKLIYE,
} from './sprite';
import { AKKOR, ATES, KAN, KURU_KAN, Tuval, yaziGenislik, type Sprite, type YaziSecenek } from './tuval';
import { binaDerisi, binaIci, ortaKatman, uzakKatman } from './dekor';

/** Çizim ölçeği: 1 dünya birimi = K ekran pikseli. */
export const K = 1.5;
/** Ekran genişliği (piksel). */
export const EK = Math.round(G * K);

/** Oyuncu helikopterlerinin çizim bilgisi (`Donanim.tur` sırasıyla): sprite, bağlantı noktaları, rotor yarıçapı. */
export interface HeliCizim {
  spr: Sprite;
  hurda: Sprite;
  N: { ox: number; oy: number; direk: readonly [number, number]; kuyruk: readonly [number, number]; namlu: readonly [number, number] };
  /** Rotor yarıçapı; 0: pervanesiz (jet). */
  rotor: number;
  kuyruk: number;
  /** Jet: aşağı bakan lülelerin yeri. */
  lule?: readonly (readonly [number, number])[];
}
export const HELI_CIZIM: HeliCizim[] = [
  { spr: SPR_ALOUETTE, hurda: SPR_H_ALOUETTE, N: ALOUETTE_N, rotor: 37, kuyruk: 5 },
  { spr: SPR_HELI, hurda: SPR_H_HELI, N: HELI_N, rotor: 46, kuyruk: 6 },
  { spr: SPR_HARRIER, hurda: SPR_H_HARRIER, N: HARRIER_N, rotor: 0, kuyruk: 0, lule: HARRIER_N.lule },
  { spr: SPR_KOBRA, hurda: SPR_H_KOBRA, N: KOBRA_N, rotor: 46, kuyruk: 8 },
  { spr: SPR_HUEY, hurda: SPR_H_HUEY, N: HUEY_N, rotor: 48, kuyruk: 9 },
];

/** Başlık ve sonuç ekranındaki HANGAR düğmesi (çizim ve dokunma aynı yeri kullanır). */
export function hangarDugme(ey: number, sonuc: boolean): { x: number; y: number; w: number; h: number } {
  // Başlıkta: logonun altında, OYNA düğmesinin sağında. Sonuçta: panelin altında.
  return sonuc ? { x: EK / 2 - 90, y: Math.round(ey * 0.5) + 186, w: 180, h: 40 } : { x: 206, y: Math.round(ey * 0.2) + 124, w: 142, h: 44 };
}

export interface Arayuz {
  durum: 'baslik' | 'oyun' | 'sonuc' | 'hangar';
  /** Araştırma puanı ve son oyunun kazandırdığı. */
  ap: number;
  kazanc: number;
  rekor: number;
  yeniRekor: boolean;
  sesAcik: boolean;
  duyuru: string;
  duyuruT: number;
  sonucT: number;
  ipucuT: number;
}

/** Bomba düğmesinin ekrandaki yeri (çizim ve dokunma aynı yeri kullanır). `ey`: ekran yüksekliği. */
export function bombaDugme(ey: number): { x: number; y: number; r: number } {
  return { x: EK - 44, y: ey - 54, r: 30 };
}
/**
 * Cephe düğmesi: ekran dışındaki düşmanları gösteren ok. Dokununca helikopter
 * o cepheye uçar. `zeminPx`: zeminin ekrandaki y'si (`dunya.zemin * K`).
 */
export function cepheDugme(zeminPx: number, yan: number): { x: number; y: number; w: number; h: number } {
  return { x: yan > 0 ? EK - 50 : 2, y: Math.round(zeminPx) - 116, w: 48, h: 30 };
}
/** Ses düğmesi. */
export function sesDugme(): { x: number; y: number; w: number; h: number } {
  return { x: EK - 36, y: 40, w: 28, h: 22 };
}

const sinirla = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
/** 3×5 rakamlar (tank kule numarası). */
const RAKAM = [
  ['###', '#.#', '#.#', '#.#', '###'], ['.#.', '##.', '.#.', '.#.', '###'], ['###', '..#', '###', '#..', '###'],
  ['###', '..#', '.##', '..#', '###'], ['#.#', '#.#', '###', '..#', '..#'], ['###', '#..', '###', '..#', '###'],
  ['###', '#..', '###', '#.#', '###'], ['###', '..#', '.#.', '.#.', '.#.'], ['###', '#.#', '###', '#.#', '###'],
  ['###', '#.#', '###', '..#', '###'],
];
const kes = (a: number, b: number): number => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const DP = Math.round(DUNYA_G * K); // dünya genişliği (piksel)
const UZAK_K = 0.12;
const ORTA_K = 0.38;
const UW = Math.ceil(EK + (DP - EK) * UZAK_K) + 8;
const UH = 250;
const OW = Math.ceil(EK + (DP - EK) * ORTA_K) + 8;
const OH = 430;

/** Bez bebekte her noktaya değen bağlar (bit maskesi). */
const NOKTA_BAG = [1, 15, 50, 4, 8, 16, 32];

const LOGO = [
  ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
];

/** Savaş alanındaki sabit süsler: [dünya x, tip]. 0 tank engeli, 1 kuru ağaç, 2 araba, 3 lamba, 4 bariyer, 5 levha, 6 varil, 7 duvar. */
/** Süs tiplerinin yarı genişliği (dünya birimi): ayak izi denetimi için. */
const SUS_YARI = [6, 3, 13, 2, 8, 2, 7, 13];
const SUSLER: [number, number][] = [
  // Sol cephe
  [70, 7], [104, 0], [126, 1], [216, 3], [240, 2], [262, 5], [344, 6],
  // Sağ cephe (siperin önündeki ilk 100 birim boş: araçlar ve askerler orada durur, süs karışmasın)
  [652, 4], [678, 1], [710, 2], [736, 5], [748, 6], [842, 7], [868, 0], [886, 1],
];

export class Sahne {
  private uzak = uzakKatman(UW, UH);
  private orta = ortaKatman(OW, OH);
  private toprak: Uint8Array;
  private toprakW = DP + 2;
  private toprakH: number;
  private toprakY0: number;
  private bulutlar: { x: number; y: number; b: number }[] = [];
  private sx = 0;
  private sy = 0;
  private kam = 0;

  constructor(
    private t: Tuval,
    private d: Dunya,
  ) {
    for (let i = 0; i < 6; i++) this.bulutlar.push({ x: Math.random() * (EK + 180), y: 80 + Math.random() * d.zemin * K * 0.34, b: 0.9 + Math.random() * 1.1 });
    this.toprakY0 = Math.round((d.zemin - 14) * K);
    this.toprakH = t.h - this.toprakY0 + 12;
    this.toprak = this.toprakDokusu();
  }

  /** Toprağın kesiti: dünyaya sabit doku (katmanlar, taşlar, kökler, eski boru, kemikler). */
  private toprakDokusu(): Uint8Array {
    const W = this.toprakW;
    const H = this.toprakH;
    const t = new Tuval(W, H);
    for (let y = 0; y < H; y++) {
      const g = y < 80 ? 85 : y < 140 ? 85 - (y - 80) * 0.72 : y < H - 46 ? 42 : 42 - (y - (H - 46)) * 0.5;
      t.g.fill(Math.round(Math.max(18, g)), y * W, (y + 1) * W);
    }
    // Katman çizgileri: dalgalı, kesik
    for (const [derin, ton, dalga] of [[36, 64, 5], [70, 42, 7], [108, 20, 6], [150, 0, 8], [196, 0, 7], [238, 0, 9]] as const) {
      if (derin > H - 20) continue;
      for (let x = 0; x < W; x++) {
        const y = Math.round(derin + dalga * Math.sin(x * 0.021 + derin) + 3 * Math.sin(x * 0.07 + derin * 2));
        if (kes(Math.floor(x / 7), derin) < 0.8) t.nokta(x, y, ton);
        if (kes(Math.floor(x / 13), derin + 1) < 0.25) t.nokta(x, y + 1, ton);
      }
    }
    // Taşlar: derine indikçe irileşir ve koyulaşır
    const adet = Math.round((W * H) / 520);
    for (let i = 0; i < adet; i++) {
      const x = Math.round(kes(i, 1) * W);
      const y = 24 + Math.round(kes(i, 2) * (H - 30));
      const iri = 1 + (y / H) * 0.9;
      const rx = (1.5 + kes(i, 3) * 4) * iri;
      const ry = (1 + kes(i, 4) * 2.4) * iri;
      const koyu = y > 120;
      for (let yy = -8; yy <= 8; yy++) {
        for (let xx = -11; xx <= 11; xx++) {
          const u = (xx / rx) ** 2 + (yy / ry) ** 2;
          if (u > 1) continue;
          t.nokta(x + xx, y + yy, u > 0.72 && yy > 0 ? (koyu ? 20 : 60) : yy < -ry * 0.3 ? (koyu ? 100 : 150) : koyu ? 64 : 112);
        }
      }
    }
    for (let i = 0; i < adet * 2; i++) t.nokta(kes(i, 5) * W, 18 + kes(i, 6) * (H - 20), kes(i, 7) < 0.5 ? 128 : 60);
    // Ağaç kökleri
    const kok = (x: number, y: number, aci: number, uz: number, d: number): void => {
      const x1 = x + Math.cos(aci) * uz;
      const y1 = y + Math.sin(aci) * uz;
      t.cizgi(x, y, x1, y1, 20);
      if (d <= 0) return;
      kok(x1, y1, aci - 0.5 - kes(x, d) * 0.4, uz * 0.75, d - 1);
      kok(x1, y1, aci + 0.45 + kes(y, d) * 0.4, uz * 0.7, d - 1);
    };
    for (const [sx, tip] of SUSLER) if (tip === 1) kok(sx * K, 22, Math.PI / 2, 14, 4);
    // Eski su borusu: kırık, eklemli
    const by = 86;
    for (let x = 250; x < 470; x++) {
      if (x > 352 && x < 368) continue;
      t.nokta(x, by - 3, 0);
      t.nokta(x, by + 3, 0);
      for (let k = -2; k <= 2; k++) t.nokta(x, by + k, k < 0 ? 150 : 112);
      if (x % 44 === 0) t.kutu(x - 1, by - 4, 4, 9, 0);
    }
    // Eski kanalizasyon tüneli: tuğla kemer, dibinde su; bir yeri çökmüş
    if (H > 230) {
      const ty = 176;
      for (let x = 520; x < 800; x++) {
        if (x > 650 && x < 672) continue;
        for (let k = 0; k < 26; k++) t.nokta(x, ty + k, k > 21 ? 85 : 12);
        t.nokta(x, ty - 1, 0);
        t.nokta(x, ty + 26, 0);
        if ((x + 3) % 6 < 4) t.nokta(x, ty - 3, 100);
        if (x % 6 < 4) t.nokta(x, ty - 5, 100);
        if (x % 9 === 0) t.nokta(x, ty + 22, 170); // sudaki yansıma
      }
      for (let k = 0; k < 40; k++) t.kutu(650 + Math.round(kes(k, 31) * 22), ty + 6 + Math.round(kes(k, 32) * 20), 3 + Math.round(kes(k, 33) * 4), 3, kes(k, 34) < 0.5 ? 64 : 100);
    }
    // Kemikler ve fosiller
    for (const [kx, ky] of [[620, 60], [140, 104], [780, 128], [300, 150], [90, 214], [430, 240]]) {
      if (ky > H - 30) continue;
      t.cizgi(kx, ky, kx + 12, ky + 3, 200);
      t.daire(kx, ky, 1.6, 200);
      t.daire(kx + 12, ky + 3, 1.6, 200);
      for (let k = 0; k < 4; k++) t.cizgi(kx + 2 + k * 3, ky + 6 + (k % 2), kx + 4 + k * 3, ky + 11, 180);
    }
    if (H > 220) {
      // Kafatası ve sarmal kabuk (derinde)
      t.daire(212, 196, 5, 200);
      t.kutu(209, 199, 7, 4, 200);
      t.nokta(210, 195, 20);
      t.nokta(214, 195, 20);
      t.kutu(210, 202, 1, 2, 20);
      t.kutu(213, 202, 1, 2, 20);
      for (let a = 0; a < 14; a += 0.25) t.nokta(700 + Math.cos(a) * a * 0.75, 232 + Math.sin(a) * a * 0.75, 170);
    }
    // Ana kaya: en altta iri bloklar ve çatlaklar
    for (let x = 0; x < W; x += 2) {
      const y = H - 40 + Math.round(6 * Math.sin(x * 0.02) + 3 * Math.sin(x * 0.09));
      t.nokta(x, y, 0);
      t.nokta(x + 1, y, 0);
    }
    for (let i = 0; i < W / 26; i++) {
      let cx = i * 26 + Math.round(kes(i, 41) * 14);
      let cy = H - 36;
      for (let n = 0; n < 16; n++) {
        t.nokta(cx, cy, 0);
        cx += kes(n, i + 42) < 0.5 ? 1 : -1;
        cy += 2;
        t.nokta(cx, cy - 1, 0);
      }
    }
    return t.g;
  }

  guncelle(dt: number): void {
    for (const b of this.bulutlar) {
      b.x += 5 * b.b * dt;
      if (b.x > EK + 100) b.x = -100;
    }
    const s = this.d.sarsinti;
    this.sx = s > 0.02 ? Math.round((Math.random() - 0.5) * 10 * s) : 0;
    this.sy = s > 0.02 ? Math.round((Math.random() - 0.5) * 10 * s) : 0;
  }

  private X(wx: number): number {
    return Math.round(wx * K) - this.kam;
  }

  private Y(wy: number): number {
    return Math.round(wy * K) + this.sy;
  }

  ciz(a: Arayuz): void {
    this.kam = Math.round(this.d.kam.x * K) - this.sx;
    this.gok();
    this.havadakiler();
    this.susler();
    this.zeminCiz();
    this.enkazlar();
    this.binalar();
    this.kopruler();
    this.siper(false);
    this.araclar();
    this.askerler();
    this.siper(true);
    this.bezler();
    this.mermiler();
    this.heli();
    this.efektler();
    this.yazilar();
    if (a.durum === 'oyun') this.hud(a);
    else if (a.durum === 'baslik') this.baslik(a);
    else {
      this.hud(a);
      this.sonuc(a);
    }
  }

  // ---- Gök ve arka plan ----

  private katman(buf: Uint8Array, bw: number, bh: number, ofs: number, y0: number): void {
    const { g, v, w: W, h: H } = this.t;
    ofs = sinirla(Math.round(ofs), 0, bw - W);
    for (let y = 0; y < bh; y++) {
      const ty = y0 + y;
      if (ty < 0 || ty >= H) continue;
      const s = y * bw + ofs;
      const dd = ty * W;
      for (let x = 0; x < W; x++) {
        const c = buf[s + x];
        if (c) {
          g[dd + x] = c;
          v[dd + x] = 0;
        }
      }
    }
  }

  private gok(): void {
    const { t, d } = this;
    const W = t.w;
    const ufuk = this.Y(d.zemin);
    t.v.fill(0);
    t.g.fill(255);
    // Ufkun altı: çukurların arkasında görünen koyu toprak
    if (ufuk < t.h) t.g.fill(64, Math.max(0, ufuk + 6) * W);
    // Güneş
    const gx = EK * 0.74 - this.kam * 0.02;
    const gy = Math.round(t.h * 0.13);
    t.daire(gx, gy, 32, 240);
    t.daire(gx, gy, 27, 0, AKKOR);
    // Bulutlar: düz tabanlı, altı gölgeli
    for (const b of this.bulutlar) {
      const x = b.x - this.kam * 0.05;
      const y = b.y;
      t.daire(x - 13 * b.b, y - 2, 11 * b.b, 234);
      t.daire(x + 6 * b.b, y - 7 * b.b, 15 * b.b, 234);
      t.daire(x + 25 * b.b, y - 1, 9 * b.b, 234);
      t.kutu(x - 30 * b.b, y, 64 * b.b, 7, 234);
      t.kutu(x - 26 * b.b, y + 5, 56 * b.b, 2, 213);
    }
    this.katman(this.uzak, UW, UH, this.kam * UZAK_K, ufuk - UH + 10);
    this.katman(this.orta, OW, OH, this.kam * ORTA_K, ufuk - OH + 13);
    this.sis(ufuk);
  }

  /**
   * Zemin sisi: ufka yakın arka plan açılır ki önündeki siyah siluetler
   * (asker, araç) koyu pencerelerin içinde kaybolmasın. Tarama yapmaz:
   * açılan ton en yakın düz kademeye oturtulur, böylece sis basamak basamak
   * yükselen düz bantlar hâlinde görünür.
   */
  private sis(ufuk: number): void {
    const { g, w: W, h: H } = this.t;
    const BOY = 64;
    for (let y = Math.max(0, ufuk - BOY); y < Math.min(H, ufuk + 6); y++) {
      const a = Math.min(1, (y - (ufuk - BOY)) / BOY) * 0.72;
      const dd = y * W;
      for (let x = 0; x < W; x++) {
        const c = g[dd + x];
        if (c >= 213) continue;
        g[dd + x] = Math.min(213, Math.round((c + (236 - c) * a) / 42.5) * 42.5);
      }
    }
  }

  /** Sprite içindeki bir noktanın (dönme merkezine göre lx, ly) ekrandaki yeri. */
  private yerel(x: number, y: number, aci: number, yon: number, lx: number, ly: number): [number, number] {
    const c = Math.cos(aci);
    const s = Math.sin(aci);
    const fx = lx * yon;
    return [x + c * fx - s * ly, y + s * fx + c * ly];
  }

  /** Dönen pervane: bulanık disk + kareden kareye uzayıp kısalan pal. */
  private pervane(mx: number, my: number, aci: number, yari: number): void {
    const t = this.t;
    const c = Math.cos(aci);
    const s = Math.sin(aci);
    const k = Math.floor(this.d.zaman * 60) % 4;
    t.cizgi(mx - c * yari, my - s * yari, mx + c * yari, my + s * yari, 170);
    t.cizgi(mx - c * yari * 0.9, my - s * yari * 0.9 - 1, mx + c * yari * 0.9, my + s * yari * 0.9 - 1, 213);
    const uz = [1, 0.35, 0.75, 0.15][k] * yari;
    t.kalin(mx - c * uz, my - s * uz, mx + c * uz, my + s * uz, 0);
    t.kutu(mx - 1, my - 1, 3, 2, 0);
  }

  private havadakiler(): void {
    const { t, d } = this;
    for (const o of d.havalar) {
      const x = this.X(o.x);
      const y = this.Y(o.y);
      if (x < -120 || x > EK + 120) continue;
      if (o.tip === T_HELI) {
        const N = DHELI_N;
        t.cizDon(SPR_DHELI, x, y, o.aci, o.yon < 0, N.ox, N.oy);
        if (!o.dusuyor) {
          const [mx, my] = this.yerel(x, y, o.aci, o.yon, N.direk[0] - N.ox, N.direk[1] - N.oy);
          this.pervane(mx, my, o.aci, 44);
          const [kx, ky] = this.yerel(x, y, o.aci, o.yon, N.kuyruk[0] - N.ox, N.kuyruk[1] - N.oy);
          const ka = d.zaman * 38;
          t.cizgi(kx - Math.cos(ka) * 6, ky - Math.sin(ka) * 6, kx + Math.cos(ka) * 6, ky + Math.sin(ka) * 6, 0);
          t.cizgi(kx + Math.sin(ka) * 6, ky - Math.cos(ka) * 6, kx - Math.sin(ka) * 6, ky + Math.cos(ka) * 6, 128);
        }
      } else if (o.tip === T_JET) {
        const sola = o.vx < 0;
        t.cizDon(SPR_JET, x, y, o.dusuyor ? o.aci * 0.5 : 0, sola, JET_N.ox, JET_N.oy);
        if (!o.dusuyor) {
          // Art yakıcı: lülenin arkasında titreyen alev
          const uz = 9 + (Math.floor(d.zaman * 30) % 3) * 4;
          for (let k = 0; k < uz; k++) {
            const gen = Math.max(0, 2 - Math.floor(k / 4));
            for (let m = -gen; m <= gen; m++) t.vurgu(x + (sola ? 1 : -1) * (JET_N.ox - JET_N.lule[0] + k), y + m, k < 4 ? AKKOR : ATES);
          }
        }
      } else if (o.tip === T_PARA) {
        // Paraşütçü uçağı: dost nakliyenin koyu boyalısı, geldiği yöne bakar
        const N = NAKLIYE_N;
        const sola = o.vx < 0;
        t.cizDon(SPR_DNAKLIYE, x, y, o.dusuyor ? o.aci * 0.4 : 0, sola, N.ox, N.oy);
        if (!o.dusuyor) {
          const p = Math.floor(d.zaman * 30) % 2 === 0 ? 9 : 4;
          for (const [px, py] of N.pervane) {
            const ex = x + (sola ? -1 : 1) * (px - N.ox);
            t.cizgi(ex + 1, y - N.oy + py - 9, ex + 1, y - N.oy + py + 9, 170);
            t.cizgi(ex, y - N.oy + py - p, ex, y - N.oy + py + p, 0);
          }
        }
      } else {
        const N = NAKLIYE_N;
        t.ciz(SPR_NAKLIYE, x - N.ox, y - N.oy);
        const p = Math.floor(d.zaman * 30) % 2 === 0 ? 9 : 4;
        for (const [px, py] of N.pervane) {
          t.cizgi(x - N.ox + px + 1, y - N.oy + py - 9, x - N.ox + px + 1, y - N.oy + py + 9, 200);
          t.cizgi(x - N.ox + px, y - N.oy + py - p, x - N.ox + px, y - N.oy + py + p, 60);
        }
      }
    }
  }

  // ---- Zemin ----

  private zeminCiz(): void {
    const { t, d } = this;
    const W = t.w;
    const H = t.h;
    const TW = this.toprakW;
    const TH = this.toprakH;
    const ty0 = this.toprakY0 + this.sy;
    for (let x = 0; x < W; x++) {
      const px = x + this.kam;
      const wxf = sinirla(px / K, 0, DUNYA_G - 0.001);
      const i0 = Math.floor(wxf);
      const f = wxf - i0;
      const ys = Math.round((d.yer[i0] * (1 - f) + d.yer[i0 + 1] * f) * K) + this.sy;
      const wi = Math.round(wxf);
      const is = d.is[wi];
      const kan = d.kanIz[wi];
      const les = d.les[wi];
      const lesK = les > 30 ? 4 + Math.round(les / 26) : 0;
      const yanik = is > 40 ? 3 + Math.round(is / 60) : 0;
      const tpx = sinirla(px, 0, TW - 1);
      for (let y = Math.max(0, ys); y < H; y++) {
        const dd = y - ys;
        const i = y * W + x;
        t.v[i] = 0;
        if (dd < 2) t.g[i] = 0;
        else if (dd < 2 + lesK) {
          // Leş yığını: ezilmiş hurda ve kemik
          const h = kes(px, dd);
          if (h < 0.07) t.g[i] = 240;
          else if (h < 0.2) t.g[i] = 112;
          else if (h < 0.25) {
            t.g[i] = 0;
            t.v[i] = KURU_KAN;
          } else t.g[i] = 0;
        } else if (dd < 2 + lesK + yanik) t.g[i] = kes(px, dd) < 0.7 ? 0 : 42;
        else if (dd < 6 && lesK === 0 && yanik === 0 && onMesafe(wi) > 0) t.g[i] = dd === 5 ? (kes(px, 1) < 0.55 ? 150 : 64) : 42; // asfalt ve altındaki çakıl
        else {
          const ty = y - ty0;
          t.g[i] = ty >= 0 && ty < TH ? this.toprak[ty * TW + tpx] : 85;
        }
      }
      // Kan: yüzeyde kırmızı, yoğunsa aşağı sızar
      if (kan > 30 && ys >= 0 && ys < H - 8) {
        const derin = 2 + (kan > 110 ? 1 : 0) + (kan > 190 ? 1 : 0) + (kan > 150 && kes(px, 3) < 0.25 ? 3 : 0);
        // Taze kan parlak, eskidikçe koyulaşır
        for (let k = 0; k < derin; k++) t.v[(ys + k) * W + x] = kan > 100 && k < 3 ? KAN : KURU_KAN;
      }
      // Ot, çakıl
      if (is < 40 && les < 30 && onMesafe(wi) > 0 && ys > 6) {
        const h = kes(px, 7);
        if (h < 0.2) {
          const boy = 1 + Math.floor(kes(px, 8) * 5);
          const egik = kes(px, 9) < 0.5 ? 1 : -1;
          for (let k = 1; k <= boy; k++) t.nokta(x + (k > 2 ? egik : 0), ys - k, 64);
          if (boy === 5 && kes(px, 10) < 0.3) t.nokta(x + egik, ys - 6, 250); // küçük çiçek
        } else if (h > 0.985) {
          t.kutu(x, ys - 2, 3, 2, 128);
          t.kutu(x, ys - 3, 2, 1, 0);
        }
      }
    }
    // Toprağın altındakiler: mayın ve sandık
    for (const g of d.gomuler) {
      const x = this.X(g.x);
      if (x < -16 || x > EK + 16) continue;
      const y = this.Y(g.y);
      if (g.tip === G_MAYIN) {
        if (g.fitil >= 0 && Math.floor(d.zaman * 20) % 2 === 0) t.daire(x, y, 12, 0, KAN);
        t.ciz(SPR_MAYIN, x - 7, y - 7);
        if (Math.floor(d.zaman * 2 + g.x) % 2 === 0) t.vurgu(x, y, ATES);
      } else t.ciz(SPR_GOMU, x - 8, y - 7);
    }
  }

  /**
   * Sabit süsler. Zeminden ÖNCE çizilir: toprak sütunları üstlerine boyandığı
   * için gömülen kısım kendiliğinden kırpılır. Geniş olanlar (araba, bariyer,
   * tank engeli) iki temas noktasına göre yatar; dik duranlar ayak izinin en
   * alçak noktasına oturur. Hiçbiri yamaçta havada kalmaz (kullanıcı ekran
   * görüntüsüyle yakaladı: arabanın yarısı boşluktaydı).
   */
  private susKot: number[] = [];
  private susYok: boolean[] = [];

  private susler(): void {
    const { t, d } = this;
    if (this.susKot.length === 0) for (const [ox, tip] of SUSLER) this.susKot.push(Math.max(d.yerY(ox - SUS_YARI[tip]), d.yerY(ox), d.yerY(ox + SUS_YARI[tip])));
    const yat = (ox: number, yari: number): [number, number] => {
      const y0 = d.yerY(ox - yari);
      const y1 = d.yerY(ox + yari);
      return [this.Y(Math.max((y0 + y1) / 2, d.yerY(ox) - 1)) + 2, sinirla(Math.atan2(y1 - y0, yari * 2), -0.7, 0.7)];
    };
    const dip = (ox: number, yari: number): number => {
      let y = -1e9;
      for (let k = -yari; k <= yari; k++) y = Math.max(y, d.yerY(ox + k));
      return this.Y(y) + 1;
    };
    for (let n = 0; n < SUSLER.length; n++) {
      const [ox, tip] = SUSLER[n];
      // Altı oyulan süs yok olur (bomba onu da götürdü); yoksa çukurun içinde asılı kalırdı
      if (this.susYok[n]) continue;
      const yari = SUS_YARI[tip];
      if (Math.max(d.yerY(ox - yari), d.yerY(ox), d.yerY(ox + yari)) - this.susKot[n] > 7) {
        this.susYok[n] = true;
        continue;
      }
      const x = this.X(ox);
      if (x < -50 || x > EK + 50) continue;
      if (tip === 0) {
        const [y, e] = yat(ox, 5);
        if (Math.abs(e) < 0.07) t.ciz(SPR_KIRPI, x - (SPR_KIRPI.w >> 1), y - SPR_KIRPI.h);
        else t.cizDon(SPR_KIRPI, x, y, e, false, SPR_KIRPI.w / 2, SPR_KIRPI.h - 1);
      } else if (tip === 1) t.ciz(SPR_AGAC, x - (SPR_AGAC.w >> 1), dip(ox, 3) - SPR_AGAC.h + 1);
      else if (tip === 2) {
        // Düz zeminde döndürmeden basılır (döndürme ince çizgileri bozar)
        const [y, e] = yat(ox, 13);
        if (Math.abs(e) < 0.07) t.ciz(SPR_ARABA, x - 27, y - SPR_ARABA.h);
        else t.cizDon(SPR_ARABA, x, y, e, false, SPR_ARABA.w / 2, SPR_ARABA.h - 1);
      } else if (tip === 3) {
        const ters = ox % 2 === 0;
        t.ciz(SPR_LAMBA, ters ? x - (SPR_LAMBA.w - 9) : x - 8, dip(ox, 2) - SPR_LAMBA.h + 1, ters);
      }
      else if (tip === 4) {
        const [y, e] = yat(ox, 7);
        if (Math.abs(e) < 0.07) t.ciz(SPR_BARIYER, x - (SPR_BARIYER.w >> 1), y - SPR_BARIYER.h);
        else t.cizDon(SPR_BARIYER, x, y, e, false, SPR_BARIYER.w / 2, SPR_BARIYER.h - 1);
      } else if (tip === 5) t.ciz(SPR_LEVHA, x - (SPR_LEVHA.w >> 1), dip(ox, 1) - SPR_LEVHA.h + 1);
      else if (tip === 6) t.ciz(SPR_VARIL, x - (SPR_VARIL.w >> 1), dip(ox, 5) - SPR_VARIL.h + 1);
      else t.ciz(SPR_DUVAR, x - (SPR_DUVAR.w >> 1), dip(ox, 12) - SPR_DUVAR.h + 2);
    }
  }

  /**
   * Hurdadaki kırık pervane: direkte iki kısa pal kökü, uzunu ucundan aşağı
   * bükülmüş. Pervane sprite'ta olmadığı için hurdada da ayrıca çizilir.
   */
  private kirikPervane(mx: number, my: number, aci: number, yari: number): void {
    const t = this.t;
    const c = Math.cos(aci);
    const s = Math.sin(aci);
    const u1 = yari * 0.42;
    const u2 = yari * 0.3;
    t.kalin(mx, my, mx + c * u1, my + s * u1, 42);
    t.cizgi(mx + c * u1, my + s * u1, mx + c * u1 + 5, my + s * u1 + 7, 42);
    t.kalin(mx, my, mx - c * u2, my - s * u2 - 2, 42);
    t.kutu(mx - 1, my - 1, 3, 2, 0);
  }

  private enkazlar(): void {
    const { t, d } = this;
    for (const e of d.enkazlar) {
      const x = this.X(e.x);
      if (x < -60 || x > EK + 60) continue;
      const y = this.Y(e.y);
      // Zemine karışmadan önce yavaşça gömülür
      const bat = e.t > 11 ? Math.round((e.t - 11) * 3) : 0;
      const sola = e.x > SIPER_X; // sağ cephedeki araç sola bakıyordu
      // Hurda sprite'ları yanmış, delinmiş, koyu gri (düz siyah siluet değil)
      if (e.tip === T_TANK || e.tip === T_KOPRUCU) t.cizDon(SPR_H_TANK, x, y - 9 + bat, e.aci, sola, TANK_N.ox, TANK_N.oy);
      else if (e.tip === T_UCAKSAVAR) t.cizDon(SPR_H_UCAKSAVAR, x, y - 8 + bat, e.aci, sola, UCAKSAVAR_N.ox, UCAKSAVAR_N.oy);
      else if (e.tip === T_KAMYON) t.cizDon(SPR_H_KAMYON, x, y - 11 + bat, e.aci + 0.2, sola, KAMYON_N.ox, KAMYON_N.oy);
      else if (e.tip === T_JEEP) t.cizDon(SPR_H_JEEP, x, y - (SPR_H_JEEP.h - 1 - JEEP_N.oy) + 1 + bat, e.aci - 0.12, sola, JEEP_N.ox, JEEP_N.oy);
      else if (e.tip === T_HELI) {
        t.cizDon(SPR_H_DHELI, x, y - 9 + bat, e.aci + 0.4, sola, DHELI_N.ox, DHELI_N.oy);
        const [mx, my] = this.yerel(x, y - 9 + bat, e.aci + 0.4, sola ? -1 : 1, DHELI_N.direk[0] - DHELI_N.ox, DHELI_N.direk[1] - DHELI_N.oy);
        this.kirikPervane(mx, my, e.aci + 0.4, 44);
      }
      else if (e.tip === T_JET) t.cizDon(SPR_H_JET, x, y - 6 + bat, e.aci + 0.5, sola, JET_N.ox, JET_N.oy);
      else if (e.tip === T_PARA) t.cizDon(SPR_H_DNAKLIYE, x, y - 8 + bat, e.aci + 0.35, sola, NAKLIYE_N.ox, NAKLIYE_N.oy);
      else {
        const cz = HELI_CIZIM[d.heli.tur];
        const ha = e.aci + 0.5;
        t.cizDon(cz.hurda, x, y - 14 + bat, ha, false, cz.N.ox, cz.N.oy);
        if (cz.rotor > 0) {
          const [mx, my] = this.yerel(x, y - 14 + bat, ha, 1, cz.N.direk[0] - cz.N.ox, cz.N.direk[1] - cz.N.oy);
          this.kirikPervane(mx, my, ha, cz.rotor);
        }
      }
    }
  }

  // ---- Yıkılabilir binalar ve köprüler ----

  /**
   * Binalar derisinden çizilir (`dekor.ts`): ayakta duran her hücre derinin
   * kendi 6×6 parçasını basar, yerinden oynayan hücre moloza döner. Kırılan
   * kenar girintili çıkıntılıdır ve açıkta kalan tuğla görünür.
   */
  private binalar(): void {
    const { t, d } = this;
    const B = Math.round(HUCRE * K); // hücre pikseli
    const W = t.w;
    const H = t.h;
    const koy = (x: number, y: number, v: number): void => {
      if (x < 0 || y < 0 || x >= W || y >= H) return;
      const i = y * W + x;
      t.g[i] = v;
      t.v[i] = 0;
    };
    for (const b of d.binalar) {
      const x0 = this.X(b.x);
      const N = b.sutun;
      if (x0 > EK + 10 || x0 + N * B < -10) continue;
      const deri = binaDerisi(b.tur);
      const tohum = b.x * 0.37;
      // İçinde asker varsa çatının üstünde yanıp sönen işaret (yıkılması gerektiğini söyler)
      if (b.asker > 0 && Math.floor(d.zaman * 3) % 2 === 0) {
        const mx = b.x + (N * HUCRE) / 2;
        t.yazi('!'.repeat(b.asker), this.X(mx), this.Y(d.yerY(mx)) - b.satir * B - 22, { hiza: 0, olcek: 3, kenar: 255, vurgu: KAN });
      }
      const S = b.satir;
      const ic = binaIci(b.tur);
      const ayakta = (c: number, r: number): boolean => c >= 0 && c < N && r >= 0 && r < S && b.h[r * N + c] !== 0 && b.dy[r * N + c] === 0;
      /** Hücrenin cephesi yerinde mi (moloz ve içi açılmış hücre değil)? */
      const cepheli = (c: number, r: number): boolean => ayakta(c, r) && b.h[r * N + c] !== B_MOLOZ && b.kabuk[r * N + c] > 0;
      for (let c = 0; c < N; c++) {
        const taban = this.Y(d.yerY(b.x + (c + 0.5) * HUCRE));
        const x = x0 + c * B;
        for (let r = 0; r < S; r++) {
          const i = r * N + c;
          const tur = b.h[i];
          if (!tur) continue;
          const y = taban - (r + 1) * B - Math.round(b.dy[i] * K);
          if (tur === B_MOLOZ) {
            const sol = c > 0 && !ayakta(c - 1, r);
            const sag = c < N - 1 && !ayakta(c + 1, r);
            const ust = !ayakta(c, r + 1);
            // Moloz: kırık tuğla, sıva parçası, aralarında boşluk; üstü dişli
            for (let py = 0; py < B; py++) {
              for (let px = 0; px < B; px++) {
                const gx = c * B + px;
                const gy = r * B + py;
                if (ust && py < 2 && kes(gx + tohum, c * 3 + r) < (py === 0 ? 0.55 : 0.2)) continue;
                // Devrilmiş tuğla ve sıva parçaları: sıra sıra kaymış bloklar, aralarında gölge
                const sira = Math.floor(gy / 3);
                const kay = Math.floor(kes(sira + tohum, c) * 5);
                const blok = Math.floor((gx + kay) / 5);
                const h = kes(blok + tohum, sira * 3 + 1);
                let v = h < 0.14 ? 85 : h < 0.42 ? 128 : h < 0.8 ? 170 : 213;
                if (gy % 3 === 2 || (gx + kay) % 5 === 0) v = h < 0.14 ? 42 : 85;
                if (kes(gx * 5 + tohum, gy * 7) < 0.02) v = 0;
                const tepe = ust && (py === 0 || (py < 3 && kes(gx + tohum, c * 3 + r) < (py === 1 ? 0.55 : 0.2)));
                if (tepe || (sol && px === 0) || (sag && px === B - 1)) v = 0;
                koy(x + px, y + py, v);
              }
            }
            continue;
          }
          const sx0 = c * B;
          const sy0 = (S - 1 - r) * B;
          const acik = b.kabuk[i] === 0;
          // Komşular: 0 cepheli (düz devam), 1 içi açık (kırık kenar, arkası oda), 2 yok (kırık kenar, arkası gök)
          const komsu = (dc: number, dr: number): number => (cepheli(c + dc, r + dr) ? 0 : ayakta(c + dc, r + dr) && b.h[(r + dr) * N + c + dc] !== B_MOLOZ ? 1 : 2);
          const kS = c > 0 ? komsu(-1, 0) : 0;
          const kG = c < N - 1 ? komsu(1, 0) : 0;
          const kU = r < S - 1 && deri.g[(sy0 - 1) * deri.w + sx0 + 2] !== 0 ? komsu(0, 1) : 0;
          const kA = r > 0 ? komsu(0, -1) : 0;
          const kat = b.kat[i];
          const tam = 2 + kat;
          const yara = acik ? 0 : 1 - b.kabuk[i] / tam;
          for (let py = 0; py < B; py++) {
            for (let px = 0; px < B; px++) {
              const di = (sy0 + py) * deri.w + sx0 + px;
              if (!deri.g[di]) continue;
              // Kenara uzaklık (dişli): gök tarafı ve oda tarafı ayrı tutulur
              const uS = px - (kes(py + r * B + tohum, c) < 0.4 ? 1 : 0);
              const uG = B - 1 - px - (kes(py + r * B + tohum, c + 9) < 0.4 ? 1 : 0);
              const uU = py - (kes(px + c * B + tohum, r + 5) < 0.4 ? 1 : 0);
              const uA = B - 1 - py - (kes(px + c * B + tohum, r + 13) < 0.4 ? 1 : 0);
              let gok = 99;
              if (kS === 2) gok = Math.min(gok, uS);
              if (kG === 2) gok = Math.min(gok, uG);
              if (kU === 2) gok = Math.min(gok, uU);
              if (kA === 2) gok = Math.min(gok, uA);
              if (gok < 0) continue;
              let v: number;
              if (acik) {
                // İçi açılmış hücre: oda kesiti; göğe bakan kenarı mürekkep
                v = ic.g[di] || 85;
                if (gok === 0) v = 1;
              } else {
                let oda = 99;
                if (kS === 1) oda = Math.min(oda, uS);
                if (kG === 1) oda = Math.min(oda, uG);
                if (kU === 1) oda = Math.min(oda, uU);
                if (kA === 1) oda = Math.min(oda, uA);
                const en = Math.min(gok, oda);
                v = deri.g[di];
                if (kat > 0 && v >= 200) {
                  // Yeniden örülmüş duvar: 1 sıvasız briket, 2 perçinli çelik levha
                  const gx = sx0 + px;
                  const gy = sy0 + py;
                  if (kat === 1) v = gy % 3 === 2 || (gx + (Math.floor(gy / 3) % 2) * 3) % 6 === 0 ? 128 : 170;
                  else v = py === 0 ? 170 : px === B - 1 || py === B - 1 ? 85 : (px === 1 || px === 4) && py === 2 ? 1 : 128;
                }
                if (oda < 0) v = ic.g[di] || 85;
                else if (en === 0) v = 1;
                else if (en === 1) v = (py + r * B) % 3 === 2 ? 112 : 170;
                else if (yara > 0 && v !== 1) {
                  // Çatlak cephe: sıva yer yer dökülür, altından tuğla görünür; kılcal çatlaklar
                  const gx = sx0 + px;
                  const gy = sy0 + py;
                  const kay = Math.floor(kes(gy >> 1, 7 + tohum) * 3);
                  if (kes(Math.floor((gx + kay) / 3) + tohum, (gy >> 1) * 3 + 11) < yara * 0.75) v = gy % 3 === 2 || (gx + (Math.floor(gy / 3) % 2) * 3) % 6 === 0 ? 85 : 128;
                  if (kes(gx * 3 + tohum, gy * 5 + 2) < 0.03 + yara * 0.05) v = 1;
                }
              }
              koy(x + px, y + py, v === 1 ? 0 : v);
            }
          }
          if (tur === B_PENCERE && kat > 0 && !acik) {
            // Tahkimli pencere: denizlikte kum torbaları; ikinci katta üstte çelik siperlik
            for (let px = -1; px < B + 1; px++) {
              koy(x + px, y + B - 2, (px + 1) % 4 === 3 ? 85 : 213);
              koy(x + px, y + B - 1, (px + 3) % 4 === 3 ? 85 : 170);
              koy(x + px, y + B - 3, 0);
            }
            if (kat > 1) {
              t.kutu(x - 1, y - 1, B + 2, 2, 128);
              t.kutu(x - 1, y + 1, B + 2, 1, 0);
            }
          }
          if (b.atisT > 0 && b.atisHucre === i) {
            const yn = d.heli.x < b.x + (c + 0.5) * HUCRE ? -1 : 1;
            t.daire(x + 3 + yn * 6, y + 4, 3, 0, ATES);
            t.vurgu(x + 3 + yn * 6, y + 4, AKKOR);
          }
        }
      }
      // Nöbetçiler: pencerede miğfer, helikoptere dönük namlu
      for (const hc of b.nobet) {
        if (b.h[hc] !== B_PENCERE || b.dy[hc] > 0) continue;
        const c = hc % N;
        const r = Math.floor(hc / N);
        const x = x0 + c * B;
        const y = this.Y(d.yerY(b.x + (c + 0.5) * HUCRE)) - (r + 1) * B;
        const yn = d.heli.x < b.x + (c + 0.5) * HUCRE ? -1 : 1;
        if (b.kabuk[hc] === 0) {
          // Cephesi dökülmüş: odada açıkta, diz çökmüş nişan alıyor (açık renk çevre çizgisiyle seçilir)
          t.kutu(x, y - 1, 6, 5, 213);
          t.kutu(x - 1, y + 4, 8, 6, 213);
          t.kutu(x + 1, y, 4, 1, 0);
          t.kutu(x, y + 1, 6, 1, 0);
          t.kutu(x + 1, y + 2, 4, 2, 0);
          t.nokta(x + (yn > 0 ? 4 : 1), y + 2, 213);
          t.kutu(x + 1, y + 5, 4, 4, 0);
          t.kutu(x, y + 8, 6, 1, 0);
          t.kutu(yn > 0 ? x + 3 : x - 5, y + 5, 8, 1, 0);
          continue;
        }
        // Sinmişken (ateş arası uzunsa) başını eğer
        const egik = b.sayac > 0.5 && b.atisT <= 0 ? 1 : 0;
        t.kutu(x, y + egik, 6, 6 - egik, 213);
        t.kutu(x + 1, y + 1 + egik, 4, 1, 0);
        t.kutu(x, y + 2 + egik, 6, 1, 0);
        t.kutu(x + 1, y + 3 + egik, 4, 3 - egik, 0);
        t.nokta(x + (yn > 0 ? 4 : 1), y + 3 + egik, 213);
        if (!egik) t.kutu(yn > 0 ? x + 5 : x - 5, y + 5, 6, 1, 0);
      }
    }
  }

  private kopruler(): void {
    const { t, d } = this;
    for (const k of d.kopruler) {
      // Köprücünün durduğu yakadan karşıya uzar; ucu yukarıdan iner
      const sagdan = k.kok > 0;
      const xb = this.X(sagdan ? k.x1 : k.x0);
      const yb = this.Y(sagdan ? k.y1 : k.y0);
      const u = k.t;
      const xa = xb + (this.X(sagdan ? k.x0 : k.x1) - xb) * u;
      const ya = yb + (this.Y(sagdan ? k.y0 : k.y1) - yb) * u - (1 - u) * 34;
      if (Math.max(xa, xb) < -10 || Math.min(xa, xb) > EK + 10) continue;
      const n = Math.max(1, Math.round(Math.abs(xb - xa) / 9));
      for (let i = 0; i < n; i++) {
        const u0 = i / n;
        const u1 = (i + 1) / n;
        const x0 = xa + (xb - xa) * u0;
        const y0 = ya + (yb - ya) * u0;
        const x1 = xa + (xb - xa) * u1;
        const y1 = ya + (yb - ya) * u1;
        // Alt kafes: çapraz ve dikme
        t.cizgi(x0, y0 + 3, x1, y1 + 9, 85);
        t.cizgi(x0, y0 + 9, x1, y1 + 3, 85);
        t.cizgi(x0, y0 + 3, x0, y0 + 9, 0);
        t.cizgi(x0, y0 + 9, x1, y1 + 9, 0);
        // Tabliye
        t.cizgi(x0, y0, x1, y1, 0);
        t.cizgi(x0, y0 + 1, x1, y1 + 1, 150);
        t.cizgi(x0, y0 + 2, x1, y1 + 2, 0);
        // Korkuluk
        t.cizgi(x0, y0 - 4, x0, y0, 0);
      }
      t.cizgi(xa, ya - 4, xb, yb - 4, 85);
      t.cizgi(xb, yb - 4, xb, yb + 9, 0);
      t.daire((xa + xb) / 2, (ya + yb) / 2 + 6, 2.5, 0); // orta mafsal
      if (k.can < 4 && u >= 1) {
        // Hasarlı: sarkan parçalar
        t.cizgi((xa + xb) / 2 + 6, (ya + yb) / 2 + 9, (xa + xb) / 2 + 9, (ya + yb) / 2 + 17, 0);
        t.cizgi(xa + 12, ya + 9, xa + 10, ya + 15, 0);
      }
    }
  }

  // ---- Siper ----

  private kumTorbasi(x: number, y: number): void {
    const t = this.t;
    t.kutu(x + 1, y, 12, 7, 0);
    t.kutu(x, y + 1, 14, 5, 0);
    t.kutu(x + 1, y + 1, 12, 5, 200);
    t.kutu(x + 2, y + 1, 8, 1, 240);
    t.kutu(x + 2, y + 5, 10, 1, 150);
    t.nokta(x + 11, y + 3, 128);
    t.nokta(x + 4, y + 3, 170);
  }

  private varil(x: number, y: number, yatik = false): void {
    const t = this.t;
    if (yatik) {
      t.kutu(x, y - 9, 14, 9, 0);
      t.kutu(x + 1, y - 8, 12, 7, 112);
      t.kutu(x + 4, y - 8, 1, 7, 0);
      t.kutu(x + 9, y - 8, 1, 7, 0);
      t.kutu(x + 1, y - 7, 12, 1, 170);
      return;
    }
    t.kutu(x, y - 13, 10, 13, 0);
    t.kutu(x + 1, y - 12, 8, 11, 112);
    t.kutu(x + 1, y - 9, 8, 1, 0);
    t.kutu(x + 1, y - 4, 8, 1, 0);
    t.kutu(x + 2, y - 12, 1, 11, 170);
  }

  private kasa(x: number, y: number, w: number, h: number): void {
    const t = this.t;
    t.kutu(x, y - h, w, h, 0);
    t.kutu(x + 1, y - h + 1, w - 2, h - 2, 150);
    t.kutu(x + 1, y - h + 1, w - 2, 1, 200);
    t.kutu(x + 1, y - Math.round(h / 2), w - 2, 1, 85);
    t.kutu(x + 2, y - h + 2, 1, h - 4, 85);
    t.kutu(x + w - 3, y - h + 2, 1, h - 4, 85);
  }

  /** Küçük alev: hasarlı siperde yanıp sönen ateş. */
  private alev(x: number, y: number, boy: number): void {
    const t = this.t;
    const z = this.d.zaman;
    for (let k = 0; k < 3; k++) {
      const h = boy * (0.6 + 0.4 * Math.sin(z * 11 + k * 2.1));
      t.daire(x + (k - 1) * 3, y - h * 0.5, h * 0.45, 0, ATES);
    }
    t.daire(x, y - 2, boy * 0.25, 0, AKKOR);
    t.leke(x + Math.sin(z * 1.3) * 3, y - boy - 8, 7, 0.5, 30);
    t.leke(x + 4 + Math.sin(z * 0.9) * 4, y - boy - 20, 9, 0.35, 40);
  }

  /**
   * İleri üs: çadır, cephanelik, kamuflaj ağlı sığınak, telsiz direği, bayrak,
   * gözetleme kulesi (arka geçiş); kule korkuluğu, makineli yuvası, kum torbası
   * duvarı ve dikenli tel (ön geçiş: askerlerin önünde). Hasar aldıkça dökülür.
   */
  private siper(on: boolean): void {
    const { t, d } = this;
    const y = this.Y(d.zemin);
    const can = d.siperCan;
    const z = d.zaman;
    const kx = this.X(SIPER_X); // gözetleme kulesi: üssün tam ortası
    const ky = y - 66; // platform
    if (this.X(SIPER_X + SIPER_YARI + 60) < -10 || this.X(SIPER_X - SIPER_YARI - 60) > EK + 10) return;

    if (!on) {
      // --- Bayrak direği (en arkada) ---
      const dx = this.X(SIPER_X - 53);
      const egik = can > 0 ? 0 : 16;
      t.kalin(dx, y, dx + egik, y - 104, 0);
      t.daire(dx + egik + 0.5, y - 106, 1.8, 0);
      for (let k = 0; k < 29; k++) {
        const dal = Math.sin(z * 5 - k * 0.36) * (k / 29) * 3.6;
        const fy = y - 103 + Math.round(dal);
        const fx = dx + egik + 2 + k;
        const golge = Math.cos(z * 5 - k * 0.36) > 0.5;
        for (let m = 1; m < 16; m++) t.nokta(fx, fy + m, can > 0 ? (golge ? 213 : 254) : 128);
        t.nokta(fx, fy, 0);
        t.nokta(fx, fy + 16, 0);
        if (k === 28) for (let m = 0; m <= 16; m++) t.nokta(fx, fy + m, 0);
        const uz = Math.abs(k - 14);
        if (uz <= 5) for (let m = 8 - (5 - uz); m <= 8 + (5 - uz); m++) t.nokta(fx, fy + m, 0);
        if (uz <= 2) for (let m = 8 - (2 - uz); m <= 8 + (2 - uz); m++) t.nokta(fx, fy + m, can > 0 ? 254 : 128);
      }

      // --- Komuta çadırı: yan duvarlı, mahyalı; askerlerin arkasında fon olur ---
      const cx = this.X(SIPER_X + 38);
      if (can > 33) {
        const YARI = 27;
        const DUVAR = 13;
        const TEPE = 40;
        for (let yy = 0; yy <= TEPE; yy++) {
          // Üstten aşağı: mahyadan saçağa genişler, sonra dik duvar
          const yari = yy <= TEPE - DUVAR ? Math.round((yy * YARI) / (TEPE - DUVAR)) : YARI;
          const yy0 = y - TEPE + yy;
          const duvar = yy > TEPE - DUVAR;
          t.kutu(cx - yari, yy0, yari * 2 + 1, 1, duvar ? 170 : 213);
          if (!duvar) t.kutu(cx - yari, yy0, Math.max(1, Math.round(yari * 0.42)), 1, 254); // güneş alan yüz
          t.nokta(cx - yari - 1, yy0, 0);
          t.nokta(cx + yari + 1, yy0, 0);
        }
        t.kutu(cx - YARI - 2, y - DUVAR - 1, YARI * 2 + 5, 2, 0); // saçak
        t.kutu(cx - YARI - 1, y - DUVAR - 1, YARI * 2 + 3, 1, 128);
        for (let k = -18; k <= 18; k += 9) t.cizgi(cx + k * 0.25, y - TEPE + 6, cx + k, y - DUVAR - 2, 170); // dikiş yerleri
        t.cizgi(cx, y - TEPE - 4, cx, y - TEPE, 0); // direk ucu
        t.kutu(cx - 1, y - TEPE - 6, 3, 2, 0);
        // Kapı: iki yana toplanmış perde, içerisi karanlık, masada harita lambası
        for (let yy = 0; yy < 20; yy++) {
          const yari = 2 + Math.round((yy * 5) / 20);
          t.kutu(cx - yari, y - 20 + yy, yari * 2 + 1, 1, 42);
        }
        t.cizgi(cx - 2, y - 20, cx - 8, y - 1, 0);
        t.cizgi(cx + 2, y - 20, cx + 8, y - 1, 0);
        t.kutu(cx - 3, y - 8, 7, 1, 128);
        t.nokta(cx, y - 11, 254);
        // Yan pencere (file), gergi ipleri ve kazıklar, sıhhiye işareti
        t.kutu(cx + 13, y - 10, 7, 5, 0);
        t.kutu(cx + 14, y - 9, 5, 3, 85);
        t.cizgi(cx + 16, y - 9, cx + 16, y - 7, 0);
        t.cizgi(cx - YARI, y - DUVAR, cx - YARI - 12, y, 0);
        t.cizgi(cx + YARI, y - DUVAR, cx + YARI + 12, y, 0);
        t.kutu(cx - YARI - 13, y - 3, 2, 3, 0);
        t.kutu(cx + YARI + 12, y - 3, 2, 3, 0);
        t.kutu(cx + 9, y - 24, 7, 3, 0, KAN);
        t.kutu(cx + 11, y - 26, 3, 7, 0, KAN);
      } else {
        for (let k = -26; k <= 26; k++) t.kutu(cx + k, y - 4 - Math.round(Math.abs(Math.sin(k * 0.5)) * 5), 1, 9, k % 3 ? 170 : 128);
        for (let k = -26; k <= 26; k++) t.nokta(cx + k, y - 5 - Math.round(Math.abs(Math.sin(k * 0.5)) * 5), 0);
      }
      if (can <= 66 && can > 0) this.alev(cx - 14, y, 9);

      // --- Cephanelik: variller, kasalar ---
      const sx = this.X(SIPER_X + 8);
      this.varil(sx, y);
      this.varil(sx + 9, y);
      this.varil(sx + 4, y - 13, true);
      this.kasa(sx + 16, y, 13, 9);

      // --- Telsiz direği (sığınağın arkasında): kafes, gergi telleri, yanıp sönen ışık ---
      const mx = this.X(SIPER_X - 30);
      if (can > 0) {
        t.cizgi(mx - 2, y - 30, mx - 1, y - 128, 0);
        t.cizgi(mx + 3, y - 30, mx + 1, y - 128, 0);
        for (let yy = 34; yy < 126; yy += 8) {
          t.cizgi(mx - 2, y - yy, mx + 3, y - yy - 8, 0);
          t.cizgi(mx + 3, y - yy, mx - 2, y - yy - 8, 0);
        }
        t.cizgi(mx, y - 96, mx - 38, y - 30, 128);
        t.cizgi(mx, y - 96, mx + 40, y - 34, 128);
        t.cizgi(mx - 7, y - 118, mx + 8, y - 118, 0);
        t.cizgi(mx - 5, y - 123, mx + 6, y - 123, 0);
        t.cizgi(mx, y - 128, mx, y - 136, 0);
        if (Math.sin(z * 4) > 0) {
          t.daire(mx, y - 137, 1.5, 0, ATES);
          t.vurgu(mx, y - 137, AKKOR);
        } else t.nokta(mx, y - 137, 0);
      }

      // --- Sığınak: beton gövde, kütük çatı, mazgal, kamuflaj ağı ---
      const bx = this.X(SIPER_X - 43);
      const bw = 50;
      if (can > 0) {
        t.kutu(bx, y - 31, bw, 31, 0);
        t.kutu(bx + 1, y - 30, bw - 2, 30, 128);
        t.kutu(bx + 1, y - 30, bw - 2, 1, 200);
        for (let k = 0; k < 16; k++) t.nokta(bx + 3 + ((k * 13) % (bw - 6)), y - 4 - ((k * 7) % 24), 100); // beton dokusu
        t.kutu(bx + 1, y - 12, bw - 2, 1, 100); // kalıp izi
        // Kütük çatı: iki sıra, uçları görünür
        for (let r = 0; r < 2; r++) {
          t.kutu(bx - 3, y - 37 - r * 6, bw + 6, 6, 0);
          t.kutu(bx - 2, y - 36 - r * 6, bw + 4, 4, 85);
          t.kutu(bx - 2, y - 36 - r * 6, bw + 4, 1, 128);
          for (let k = 2; k < bw + 2; k += 7) t.nokta(bx - 2 + k + r * 3, y - 34 - r * 6, 0);
        }
        // Mazgal ve içinden görünen namlu
        t.kutu(bx + 20, y - 22, 26, 6, 0);
        t.kutu(bx + 21, y - 21, 24, 1, 42);
        t.kutu(bx + 34, y - 20, 16, 2, 0);
        t.kutu(bx + 19, y - 23, 28, 1, 200);
        // Kapı
        t.kutu(bx + 4, y - 20, 11, 20, 0);
        t.kutu(bx + 5, y - 19, 9, 19, 42);
        t.kutu(bx + 5, y - 19, 9, 1, 85);
        t.nokta(bx + 12, y - 9, 170);
        if (can <= 33) {
          t.cizgi(bx + 30, y - 30, bx + 26, y - 18, 0); // çatlak
          t.cizgi(bx + 26, y - 18, 30 + bx, y - 8, 0);
        }
        // Çatıda kum torbaları
        for (let k = 0; k < 4; k++) this.kumTorbasi(bx - 1 + k * 13, y - 50);
        for (let k = 0; k < (can > 66 ? 3 : 1); k++) this.kumTorbasi(bx + 6 + k * 13, y - 56);
        // Kamuflaj ağı: çatının sağ ucundan yere inen perde, iri yapraklı doku
        for (let yy = 0; yy < 44; yy += 2) {
          const sol = bx + bw - 2 + Math.round(yy * 0.08);
          const sag = bx + bw + 5 + Math.round(yy * 0.36);
          for (let xx = sol; xx < sag; xx += 2) {
            const h = kes(Math.floor(xx / 4) + 3, Math.floor(yy / 4));
            if (h < 0.75) t.kutu(xx, y - 44 + yy, 2, 2, h < 0.4 ? 85 : 150);
          }
          t.nokta(sag, y - 44 + yy, 0);
        }
        if (can <= 33) this.alev(bx + bw - 6, y - 44, 11);
      } else {
        for (let k = 0; k < 14; k++) t.kutu(bx - 4 + k * 5 + Math.round(kes(k, 1) * 4), y - 4 - Math.round(kes(k, 2) * 14), 6, 18, kes(k, 3) < 0.5 ? 0 : 85);
        this.alev(bx + 14, y - 8, 12);
        this.alev(bx + 38, y - 4, 8);
      }

      // --- Atış basamağı: duvardaki tüfekçiler bunun üstünde durur, göğüsten
      // yukarısı kum torbalarının üstünde kalır (eskiden yalnız miğferleri görünüyordu) ---
      if (can > 0) {
        const bc0 = this.X(SIPER_X);
        for (const yan of [-1, 1]) {
          const x0 = yan > 0 ? bc0 + 54 : bc0 - 54 - 44;
          t.kutu(x0, y - 9, 44, 1, 0);
          t.kutu(x0, y - 8, 44, 2, 128);
          t.kutu(x0, y - 6, 44, 1, 0);
          for (const k of [3, 21, 39]) t.kutu(x0 + k, y - 5, 2, 5, 0);
          for (let k = 8; k < 44; k += 9) t.nokta(x0 + k, y - 8, 0);
        }
      }

      // --- Gözetleme kulesi: çapraz bağlı ayaklar, merdiven, saç çatı, projektör ---
      const yat = can > 0 ? 0 : 22;
      if (can > 0 || true) {
        const ust = ky;
        t.kalin(kx - 12, y, kx - 9 + yat, ust, 0);
        t.kalin(kx + 11, y, kx + 8 + yat, ust, 0);
        for (const [a0, a1] of [[0, 0.5], [0.5, 1]]) {
          const y0 = y - 66 * a0;
          const y1 = y - 66 * a1;
          const xl0 = kx - 12 + 3 * a0 + yat * a0;
          const xl1 = kx - 12 + 3 * a1 + yat * a1;
          const xr0 = kx + 11 - 3 * a0 + yat * a0;
          const xr1 = kx + 11 - 3 * a1 + yat * a1;
          t.cizgi(xl0, y0, xr1, y1, 0);
          t.cizgi(xr0, y0, xl1, y1, 0);
          t.cizgi(xl1, y1, xr1, y1, 0);
        }
        // Merdiven
        for (let yy = 4; yy < 64; yy += 5) t.cizgi(kx - 17 + (yy / 66) * (3 + yat), y - yy, kx - 12 + (yy / 66) * (3 + yat), y - yy, 0);
        t.cizgi(kx - 17, y, kx - 14 + yat, ust, 0);
        if (can > 0) {
          // Platform
          t.kutu(kx - 15, ust, 31, 3, 0);
          t.kutu(kx - 14, ust, 29, 1, 128);
          // Direkler ve çatı
          t.cizgi(kx - 13, ust, kx - 13, ust - 27, 0);
          t.cizgi(kx + 13, ust, kx + 13, ust - 27, 0);
          if (can > 33) {
            for (let yy = 0; yy <= 9; yy++) {
              const yari = 19 - Math.round((9 - yy) * 1.9);
              t.kutu(kx - yari, ust - 37 + yy, yari * 2 + 1, 1, 85);
              t.nokta(kx - yari - 1, ust - 37 + yy, 0);
              t.nokta(kx + yari + 1, ust - 37 + yy, 0);
            }
            for (let k = -16; k <= 16; k += 4) t.cizgi(kx + k * 0.2, ust - 36, kx + k, ust - 28, 128); // oluklu sac
            t.kutu(kx - 20, ust - 28, 41, 2, 0);
          } else {
            t.cizgi(kx - 13, ust - 27, kx + 6, ust - 33, 0); // çatının iskeleti kalmış
            t.cizgi(kx + 6, ust - 33, kx + 13, ust - 27, 0);
            this.alev(kx + 2, ust - 28, 8);
          }
          // Projektör
          t.daire(kx + 16, ust - 20, 4, 0);
          t.daire(kx + 17, ust - 20, 2.4, 254);
          t.cizgi(kx + 13, ust - 20, kx + 13, ust - 14, 0);
        }
      }
      return;
    }

    // ---- Ön geçiş: askerlerin önünde kalanlar ----
    if (can > 0) {
      // Kule korkuluğu ve platformdaki kum torbaları
      t.kutu(kx - 15, ky - 13, 31, 1, 0);
      this.kumTorbasi(kx + 1, ky - 7);
      this.kumTorbasi(kx - 14, ky - 7);
      for (let k = -14; k <= 14; k += 7) t.cizgi(kx + k, ky - 13, kx + k, ky, 0);
    }
    // İki cephe: makineli yuvası, kum torbası duvarı ve dikenli tel her iki yanda
    const bc = this.X(SIPER_X);
    const satir = can > 50 ? 2 : can > 0 ? 1 : 0;
    for (const yan of [-1, 1]) {
      /** Merkezden piksel uzaklığı; sol yanda aynalanır (`w`: öğenin eni). */
      const P = (px: number, w = 0): number => (yan > 0 ? bc + px : bc - px - w);
      // Makineli yuvası: yarım ay kum torbası, mermi sandığı
      if (can > 0) {
        this.kumTorbasi(P(23, 14), y - 7);
        this.kumTorbasi(P(47, 14), y - 7);
        this.kasa(P(25, 9), y - 7, 9, 6);
      }
      // Ön duvar: kazıklı kum torbası duvarı
      if (satir > 0) {
        t.kalin(P(58), y, P(58), y - 8 - satir * 6, 0);
        t.kalin(P(101), y, P(101), y - 8 - satir * 6, 0);
      }
      for (let r = 0; r < satir; r++) {
        for (let k = 0; k < 3; k++) this.kumTorbasi(P(60 + k * 13 + (r % 2) * 6, 14), y - 7 - r * 6);
      }
      if (can <= 50 && can > 0) {
        // Dökülmüş torbalar
        this.kumTorbasi(P(104, 14), y - 7);
        t.kutu(P(90, 9), y - 2, 9, 2, 200);
      }
      // Dikenli tel: iki sıra sarmal, kazıklar
      for (let k = 0; k <= 48; k += 12) {
        const c = P(110 + k);
        t.cizgi(c - 3, y, c + 3, y - 15, 85);
        t.cizgi(c + 3, y, c - 3, y - 15, 85);
      }
      for (let k = 0; k < 50; k++) {
        const a = k * 0.62;
        const c = P(110 + k);
        t.nokta(c + Math.cos(a) * 2.5, y - 9 + Math.sin(a) * 5, 85);
        t.nokta(c + Math.cos(a + 2) * 2.5, y - 4 + Math.sin(a + 2) * 3, 85);
        if (k % 5 === 2) t.nokta(c, y - 15, 85);
      }
    }
  }

  // ---- Araçlar ----

  private canCubugu(x: number, y: number, oran: number): void {
    const t = this.t;
    if (oran >= 1 || oran <= 0) return;
    t.kutu(x - 14, y, 28, 4, 0);
    t.kutu(x - 13, y + 1, 26, 2, 254);
    t.kutu(x - 13, y + 1, Math.max(1, Math.round(26 * oran)), 2, 0, KAN);
  }

  /** Araçların görsel eğimi (yumuşatılmış); simülasyonda yok. */
  private egimler = new WeakMap<object, number>();

  /**
   * Aracın zemindeki duruşu: ön ve arka temas noktasından eğim ve yükseklik.
   * Dönen değer: [ekran x, taban y, eğim açısı].
   */
  private durus(a: { x: number }, yari: number): [number, number, number] {
    const d = this.d;
    const y0 = d.yolY(a.x - yari);
    const y1 = d.yolY(a.x + yari);
    const hedef = sinirla(Math.atan2(y1 - y0, yari * 2), -0.6, 0.6);
    let e = this.egimler.get(a);
    if (e === undefined) e = hedef;
    e += (hedef - e) * 0.22;
    this.egimler.set(a, e);
    // İki ucun ortalamasına oturur; ortadaki tümsek daha yüksekse ona
    const taban = Math.min((y0 + y1) / 2, d.yolY(a.x) + 1.5);
    return [this.X(a.x), this.Y(taban), e];
  }

  private araclar(): void {
    const { t, d } = this;
    for (const a of d.araclar) {
      const sars = a.sars > 0 ? (Math.floor(d.zaman * 60) % 2 ? 1 : -1) : 0;
      const [x0, yb, e] = this.durus(a, a.tip === T_KAMYON ? 17 : a.tip === T_JEEP ? 15 : 16);
      const x = x0 + sars;
      if (x < -70 || x > EK + 70) continue;
      // Sağ cepheden gelen sola bakar, sol cepheden gelen sağa (sprite'lar sağa bakar)
      const gy = -yanOf(a.x);
      const sola = gy < 0;
      const gidiyor = (a.x - a.dur) * -gy > 0;
      // Yürürken süspansiyon hafifçe yaylanır
      const zip = gidiyor ? Math.round(Math.abs(Math.sin(a.t * 11)) * 1.3) : 0;
      if (a.tip === T_TANK) {
        const yc = yb - (SPR_TANK.h - 1 - TANK_N.oy) - zip;
        t.cizDon(SPR_TANK, x, yc, e, sola, TANK_N.ox, TANK_N.oy);
        if (gidiyor) {
          // Palet baklaları akar
          const k = Math.floor(a.t * 16) % 4;
          for (let p = -34 + k; p < 35; p += 4) {
            const [px, py] = this.yerel(x, yc, e, gy, p, 9);
            t.nokta(px, py, 150);
          }
        }
        const yon = a.nisanT > 0 ? (d.heli.x > a.x ? 1 : -1) : gy;
        const tepki = a.sars > 0.08 ? 5 : 0; // atış sonrası geri tepme
        // Kule gövdenin üstüne 1 piksel biner (arada boşluk kalmaz)
        const [tx, ty] = this.yerel(x, yc, e, gy, TANK_N.kule[0] - TANK_N.ox, TANK_N.kule[1] - TANK_N.oy + 1);
        const [bx, by] = this.yerel(tx, ty, e, yon, KULE_N.namlu[0] - KULE_N.ox, KULE_N.namlu[1] - KULE_N.oy);
        // Namlu dengelidir: gövde yatsa da hedefe bakar
        const ux = yon * Math.cos(a.namlu);
        const uy = -Math.sin(a.namlu);
        const uz = 40 - tepki;
        for (let k = -1; k <= 1; k++) t.cizgi(bx, by + k, bx + ux * uz, by + k + uy * uz, 0);
        // Namlu gaz boşaltıcısı ve ağız
        for (let k = -2; k <= 2; k++) t.cizgi(bx + ux * uz * 0.5, by + k + uy * uz * 0.5, bx + ux * uz * 0.66, by + k + uy * uz * 0.66, 0);
        t.kutu(bx + ux * uz - 1, by + uy * uz - 2, 3, 5, 0);
        if (a.sars > 0.15) this.namluAlevi(bx + ux * (uz + 2), by + uy * (uz + 2), ux, uy, 20);
        t.cizDon(SPR_KULE, tx - yon * tepki * 0.4, ty, e, yon < 0, KULE_N.ox, KULE_N.oy);
        // Kule numarası: her tankın kendi iki haneli numarası, kule hangi yana
        // bakarsa baksın DÜZ okunur (sprite'ın içindeyken aynalanıp ters dönüyordu)
        const no = 11 + Math.floor(kes(a.dur, 7) * 88);
        const hane = [Math.floor(no / 10), no % 10];
        for (let h = 0; h < 2; h++) {
          const g = RAKAM[hane[h]];
          for (let j = 0; j < 5; j++) {
            for (let i = 0; i < 3; i++) {
              if (g[j][i] !== '#') continue;
              const [px, py] = this.yerel(tx - yon * tepki * 0.4, ty, e, yon, -8 + (h * 4 + i - 3) * yon, j - 8);
              t.nokta(px, py, 254);
            }
          }
        }
        // Anten
        const [ax, ay] = this.yerel(tx, ty, e, yon, -14, -9);
        t.cizgi(ax, ay, ax + Math.sin(a.t * 7) * (gidiyor ? 2.5 : 0.6) - e * 8, ay - 18, 0);
        if (a.nisanT > 0 && Math.floor(d.zaman * 14) % 2 === 0) {
          // Nişan çizgisi: helikoptere doğru kesik kırmızı çizgi
          const hx = this.X(d.heli.x);
          const hy = this.Y(d.heli.y);
          for (let k = 1; k < 10; k += 2) {
            const u0 = k / 11;
            const u1 = (k + 1) / 11;
            t.cizgi(bx + (hx - bx) * u0, by + (hy - by) * u0, bx + (hx - bx) * u1, by + (hy - by) * u1, 0, KAN);
          }
        }
      } else if (a.tip === T_KOPRUCU) {
        // Köprücü: tank gövdesi, üstünde katlı köprü; açarken üst kiriş öne devrilir
        const yc = yb - (SPR_TANK.h - 1 - TANK_N.oy) - zip;
        t.cizDon(SPR_TANK, x, yc, e, sola, TANK_N.ox, TANK_N.oy);
        const [ax, ay] = this.yerel(x, yc, e, gy, 24, -8); // ön mafsal
        const [bx2, by2] = this.yerel(x, yc, e, gy, -30, -9);
        t.kutu(ax - 2, ay - 2, 5, 6, 0);
        if (a.yuk > 0) {
          const kiris = (x0: number, y0: number, x1: number, y1: number): void => {
            for (let k = -1; k <= 1; k++) t.cizgi(x0, y0 + k, x1, y1 + k, k === 0 ? 128 : 0);
            for (let u = 0.1; u < 1; u += 0.2) t.cizgi(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 2, x0 + (x1 - x0) * (u + 0.1), y0 + (y1 - y0) * (u + 0.1) + 5, 0);
          };
          kiris(ax, ay - 3, bx2, by2 - 3); // alt kiriş: gövdenin üstünde yatar
          // Üst kiriş: açılırken mafsaldan öne doğru döner
          const ac = sinirla(a.nisanT / 2, 0, 1);
          const aci = -ac * Math.PI * 0.94;
          const uz = Math.hypot(bx2 - ax, by2 - ay);
          kiris(ax, ay - 8, ax - gy * Math.cos(aci) * uz, ay - 8 + Math.sin(aci) * uz);
        } else {
          t.kalin(ax, ay - 2, ax - gy * 10, ay - 12, 0); // boş kaldırma kolu
        }
      } else if (a.tip === T_UCAKSAVAR) {
        const N = UCAKSAVAR_N;
        const yc = yb - (SPR_UCAKSAVAR.h - 1 - N.oy) - zip;
        t.cizDon(SPR_UCAKSAVAR, x, yc, e, sola, N.ox, N.oy);
        const c = Math.cos(a.namlu);
        const s = Math.sin(a.namlu);
        const yon = c >= 0 ? 1 : -1;
        const [tx, ty] = this.yerel(x, yc, e, gy, N.kule[0] - N.ox, N.kule[1] - N.oy + 1);
        const [nx, ny] = this.yerel(tx, ty, e, yon, UKULE_N.namlu[0] - UKULE_N.ox, UKULE_N.namlu[1] - UKULE_N.oy);
        // Dörtlü top: iki çift namlu, uçlarında alev gizleyen
        for (const k of [-3, -1, 1, 3]) {
          const ox = s * k * 0.8;
          const oy = c * k * 0.8;
          t.cizgi(nx + ox, ny + oy, nx + ox + c * 24, ny + oy - s * 24, 0);
          t.nokta(nx + ox + c * 25, ny + oy - s * 25, 0);
        }
        t.cizDon(SPR_UKULE, tx, ty, e, yon < 0, UKULE_N.ox, UKULE_N.oy);
        // Dönen radar çanağı
        const [rx, ry] = this.yerel(tx, ty, e, yon, UKULE_N.radar[0] - UKULE_N.ox, UKULE_N.radar[1] - UKULE_N.oy);
        t.cizgi(rx, ry, rx, ry - 6, 0);
        const gen = 1 + Math.abs(Math.cos(d.zaman * 3 + a.x)) * 7;
        for (let yy = -4; yy <= 4; yy++) {
          const w = Math.round(gen * Math.sqrt(1 - (yy / 4.5) ** 2));
          t.kutu(rx - w, ry - 10 + yy, w * 2 + 1, 1, yy === -4 || yy === 4 ? 0 : 128);
          t.nokta(rx - w, ry - 10 + yy, 0);
          t.nokta(rx + w, ry - 10 + yy, 0);
        }
      } else if (a.tip === T_JEEP) {
        const N = JEEP_N;
        const yc = yb - (SPR_JEEP.h - 1 - N.oy) - zip;
        t.cizDon(SPR_JEEP, x, yc, e, sola, N.ox, N.oy);
        if (gidiyor) {
          // Teker jantı döner
          for (const [tx, ty] of N.teker) {
            const [wx, wy] = this.yerel(x, yc, e, gy, tx - N.ox, ty - N.oy);
            const ta = a.t * 14 * gy;
            t.cizgi(wx - Math.cos(ta) * 3, wy - Math.sin(ta) * 3, wx + Math.cos(ta) * 3, wy + Math.sin(ta) * 3, 0);
          }
        }
        // Nişancı: arkada ayakta, makineliye sarılmış; namlu hedefe döner
        const [mx, my] = this.yerel(x, yc, e, gy, N.namlu[0] - N.ox, N.namlu[1] - N.oy);
        const [nx, ny] = this.yerel(x, yc, e, gy, N.nisanci[0] - N.ox, N.nisanci[1] - N.oy);
        const c = Math.cos(a.namlu);
        const s = Math.sin(a.namlu);
        // Tavandaki kapaktan belden yukarısı görünür
        t.kalin(nx, ny, nx, ny - 4, 0); // gövde
        t.daire(nx, ny - 7, 2.6, 0);
        t.kutu(nx - 3, ny - 8, 7, 1, 0); // miğfer kenarı
        t.nokta(nx - 1, ny - 9, 128);
        t.cizgi(nx, ny - 3, mx - c * 3, my - s * 3, 0); // kollar kabzada
        const tepki = a.sars > 0.03 ? 2 : 0;
        for (let k = 0; k <= 1; k++) t.cizgi(mx - c * (4 + tepki), my - s * (4 + tepki) + k, mx + c * (14 - tepki), my + s * (14 - tepki) + k, 0);
        t.kutu(mx - 2, my + 1, 4, 2, 0); // mermi kutusu
        // Kalkan: namluya dik kısa levha
        t.kalin(mx + c * 3 + s * 4, my + s * 3 - c * 4, mx + c * 3 - s * 3, my + s * 3 + c * 3, 0);
        if (a.sars > 0.03) {
          const ax = mx + c * 17;
          const ay = my + s * 17;
          this.namluAlevi(ax, ay, c, s, 9);
        }
      } else {
        const N = KAMYON_N;
        t.cizDon(SPR_KAMYON, x, yb - (SPR_KAMYON.h - 1 - N.oy) - zip, e, sola, N.ox, N.oy);
      }
      this.canCubugu(x, yb - (a.tip === T_JEEP ? 46 : 52), a.can / a.enCan);
      // Çukur başında bekleyen araç: üstünde yanıp sönen işaret
      if (a.engelli && a.tip !== T_KOPRUCU && Math.floor(d.zaman * 3) % 2 === 0) t.yazi('?', x, yb - 62, { hiza: 0, olcek: 3, kenar: 255 });
    }
  }

  // ---- Askerler ----

  /** İki parçalı uzuv: kök → eklem → uç. */
  private uzuv(x0: number, y0: number, x1: number, y1: number, bukX: number, bukY: number, kalin = false): void {
    const mx = (x0 + x1) / 2 + bukX;
    const my = (y0 + y1) / 2 + bukY;
    if (kalin) {
      // Bacak: üst parça kalın (baldır), alt parça ince; siluet dolgunlaşır
      this.t.kalin(x0, y0, mx, my, 0);
      this.t.cizgi(mx, my, x1, y1, 0);
      this.t.cizgi(mx + 1, my, x1 + 1, y1, 0);
      return;
    }
    this.t.cizgi(x0, y0, mx, my, 0);
    this.t.cizgi(mx, my, x1, y1, 0);
  }

  /**
   * Başlık. 0 miğfer, 1 ağ örtülü miğfer, 2 bere, 3 bandana, 4 subay kasketi,
   * 5 geniş kenarlı nişancı şapkası. Dostlar beyaz miğferli.
   */
  private sapka(hx: number, hy: number, yon: number, tur: number, dost: boolean): void {
    const t = this.t;
    t.daire(hx + 0.5, hy, 3.2, 0);
    if (dost) {
      if (tur === 4) {
        // Subay kasketi: açık tabla, koyu bant, öne uzanan siperlik
        t.kutu(hx - 3, hy - 6, 7, 1, 0);
        t.kutu(hx - 4, hy - 5, 9, 2, 0);
        t.kutu(hx - 3, hy - 5, 7, 1, 254);
        t.kutu(hx - 3, hy - 3, 7, 1, 0);
        t.nokta(hx + yon * 4, hy - 2, 0);
        t.nokta(hx + yon * 5, hy - 2, 0);
        return;
      }
      // Miğfer: başın üst yarısını örten açık renkli kubbe, koyu kenar, önde kısa
      // siperlik; altında yalnız yüz görünür (eskisi geniş kenarlıydı, mantar gibiydi)
      t.kutu(hx - 1, hy - 4, 3, 1, 0);
      t.kutu(hx - 2, hy - 3, 5, 1, 0);
      t.kutu(hx - 1, hy - 3, 3, 1, 254);
      t.kutu(hx - 3, hy - 2, 7, 3, 0);
      t.kutu(hx - 2, hy - 2, 5, 2, 254);
      t.nokta(hx - yon, hy - 2, 170);
      t.nokta(hx - yon * 2, hy - 1, 170);
      t.nokta(hx + yon * 4, hy, 0);
      return;
    }
    if (tur === 0 || tur === 1) {
      t.cizgi(hx - 4, hy, hx + 5, hy, 0); // miğfer kenarı
      t.nokta(hx - 1, hy - 2, 128);
      t.nokta(hx, hy - 3, 128);
      if (tur === 1) {
        t.nokta(hx + 2, hy - 2, 128);
        t.nokta(hx - 2, hy - 1, 128);
        t.nokta(hx - yon * 4, hy + 1, 0); // sarkan örtü
        t.nokta(hx - yon * 4, hy + 2, 0);
      }
    } else if (tur === 2) {
      t.kutu(hx - 3, hy - 4, 7, 2, 0); // bere: yana yatık
      t.nokta(hx - yon * 4, hy - 3, 0);
      t.nokta(hx - yon * 4, hy - 2, 0);
      t.nokta(hx + yon * 2, hy - 4, 128);
    } else if (tur === 3) {
      t.cizgi(hx - 3, hy - 1, hx + 4, hy - 1, 128); // bandana ve uçuşan ucu
      const dal = Math.round(Math.sin(this.d.zaman * 9 + hx) * 1.2);
      t.cizgi(hx - yon * 3, hy - 1, hx - yon * 7, hy + dal, 0);
      t.nokta(hx - yon * 8, hy + dal + 1, 0);
    } else if (tur === 4) {
      t.kutu(hx - 4, hy - 5, 9, 2, 0); // kasket: geniş tabla, siperlik
      t.kutu(hx - 3, hy - 3, 7, 1, 0);
      t.nokta(hx + yon * 5, hy - 3, 0);
      t.nokta(hx + yon * 2, hy - 4, 254); // kokart
    } else {
      t.cizgi(hx - 6, hy - 1, hx + 7, hy - 1, 0); // geniş kenar
      t.kutu(hx - 2, hy - 4, 5, 3, 0);
      t.nokta(hx - yon * 6, hy, 0);
    }
  }

  /**
   * Silah: (ox, oy) omuz hizası, (c, sn) nişan yönü. 0 tüfek, 1 makineli,
   * 2 dürbünlü tüfek, 3 roketatar, 4 tabanca. Dönen değer: namlu ucu.
   */
  /**
   * Namlu alevi: namlu ucundan (c, s) yönünde uzayan sivri dil, iki yanda kısa
   * diller (gaz çıkışı), ortada beyaz-kor çekirdek. Kareden kareye boyu
   * değişir (titreme). `boy` piksel; 7'den kısa olanda yan dil yok.
   */
  private namluAlevi(x: number, y: number, c: number, s: number, boy: number): void {
    const { t } = this;
    const L = boy * (Math.floor(this.d.zaman * 30) % 2 ? 1 : 0.7);
    const dil = (uz: number, gen: number, renk: number, cc: number, ss: number): void => {
      for (let k = 0; k <= uz; k += 0.5) {
        const u = k / uz;
        const w = gen * (u < 0.3 ? u / 0.3 : (1 - u) / 0.7);
        const px = x + cc * k;
        const py = y + ss * k;
        t.cizgi(px - ss * w, py + cc * w, px + ss * w, py - cc * w, 0, renk);
      }
    };
    dil(L, boy * 0.26, ATES, c, s);
    if (boy >= 7) {
      dil(L * 0.55, boy * 0.12, ATES, c * 0.42 - s * 0.91, s * 0.42 + c * 0.91);
      dil(L * 0.55, boy * 0.12, ATES, c * 0.42 + s * 0.91, s * 0.42 - c * 0.91);
    }
    dil(L * 0.6, boy * 0.13, AKKOR, c, s);
  }

  private silah(tur: number, ox: number, oy: number, c: number, sn: number, atis: boolean): void {
    const t = this.t;
    // Aşağı bakan dik yön (şarjör, çatal)
    const ax = c >= 0 ? -sn : sn;
    const ay = c >= 0 ? c : -c;
    let uz = 14;
    if (tur === 0) {
      t.cizgi(ox + c, oy + sn, ox + c * 14, oy + sn * 14, 0);
      t.nokta(ox - c * 2 + ax, oy - sn * 2 + ay, 0); // dipçik
      t.nokta(ox - c * 2, oy - sn * 2, 0);
      t.cizgi(ox + c * 6 + ax, oy + sn * 6 + ay, ox + c * 7 + ax * 3, oy + sn * 7 + ay * 3, 0); // eğri şarjör
    } else if (tur === 1) {
      uz = 18;
      t.kalin(ox - c * 2, oy - sn * 2, ox + c * 9, oy + sn * 9, 0);
      t.cizgi(ox + c * 9, oy + sn * 9, ox + c * 18, oy + sn * 18, 0);
      t.kutu(ox + c * 4 + ax * 2 - 1, oy + sn * 4 + ay * 2 - 1, 3, 3, 0); // mermi kutusu
      t.nokta(ox + c * 4 + ax * 2, oy + sn * 4 + ay * 2, 128);
      // Çatal ayak
      t.cizgi(ox + c * 13, oy + sn * 13, ox + c * 15 + ax * 5, oy + sn * 15 + ay * 5, 0);
      t.cizgi(ox + c * 13, oy + sn * 13, ox + c * 11 + ax * 5, oy + sn * 11 + ay * 5, 0);
    } else if (tur === 2) {
      uz = 20;
      t.cizgi(ox - c * 3, oy - sn * 3, ox + c * 20, oy + sn * 20, 0);
      t.cizgi(ox - c * 3 + ax, oy - sn * 3 + ay, ox + c * 2 + ax, oy + sn * 2 + ay, 0); // dipçik
      t.cizgi(ox + c * 4 - ax * 2, oy + sn * 4 - ay * 2, ox + c * 9 - ax * 2, oy + sn * 9 - ay * 2, 0); // dürbün
      t.nokta(ox + c * 9 - ax * 2, oy + sn * 9 - ay * 2, 170);
    } else if (tur === 3) {
      uz = 13;
      t.kalin(ox - c * 6, oy - 1 - sn * 6, ox + c * 9, oy - 1 + sn * 9, 0);
      t.daire(ox + c * 11, oy - 1 + sn * 11, 2, 0); // başlık
      t.nokta(ox + c * 13, oy - 1 + sn * 13, 0);
      t.cizgi(ox - c * 7 - ax * 2, oy - 1 - sn * 7 - ay * 2, ox - c * 7 + ax * 2, oy - 1 - sn * 7 + ay * 2, 0); // arka huni
      t.cizgi(ox + c * 2 + ax, oy + sn * 2 + ay, ox + c * 2 + ax * 3, oy + sn * 2 + ay * 3, 0); // kabza
    } else {
      uz = 9;
      t.cizgi(ox + c * 6, oy + sn * 6, ox + c * 9, oy + sn * 9, 0);
      t.nokta(ox + c * 6 + ax, oy + sn * 6 + ay, 0);
    }
    if (atis) {
      const mx = ox + c * (uz + 2);
      const my = oy + sn * (uz + 2);
      this.namluAlevi(mx - c, my - sn, c, sn, 6);
    }
  }

  /** Sırt çantası: 0 yok, 1 küçük, 2 battaniye rulolu, 3 kürekli, 4 yedek roketli, 5 mermi sandıklı. */
  private canta(nx: number, by: number, yon: number, tur: number): void {
    const t = this.t;
    if (tur === 0) return;
    const x = yon > 0 ? nx - 4 : nx + 2;
    t.kutu(x, by, 3, tur === 1 ? 5 : 6, 0);
    t.nokta(x + (yon > 0 ? 0 : 2), by + 1, 128);
    if (tur === 2) {
      t.kutu(x - (yon > 0 ? 1 : 0), by - 2, 4, 2, 0); // battaniye rulosu
      t.nokta(x + 1, by - 2, 150);
    } else if (tur === 3) {
      t.cizgi(x + 1, by, x + 1 - yon, by - 6, 0); // kürek sapı
      t.kutu(x - yon, by - 8, 2, 2, 0);
    } else if (tur === 4) {
      for (const k of [0, 2]) {
        t.cizgi(x + k, by, x + k - yon, by - 7, 0); // yedek roketler
        t.nokta(x + k - yon, by - 8, 0);
        t.nokta(x + k - yon, by - 9, 128);
      }
    } else if (tur === 5) {
      t.kutu(x - (yon > 0 ? 1 : 0), by + 1, 4, 5, 0);
      t.kutu(x, by + 3, 2, 1, 150);
    }
  }

  /** Yüzüstü yatmış makineli tüfekçi. */
  private yuzustu(s: Asker, x: number, y: number): void {
    const t = this.t;
    const yon = s.yon;
    const c = Math.cos(s.nisanAci);
    // Yerde yatarken namlu çok dikilemez
    const sn = Math.max(-0.75, Math.min(0.2, Math.sin(s.nisanAci)));
    const cc = Math.sign(c || yon) * Math.sqrt(1 - sn * sn);
    // Bacaklar geride, hafif açık
    t.cizgi(x - yon * 3, y - 3, x - yon * 13, y - 1, 0);
    t.cizgi(x - yon * 3, y - 3, x - yon * 11, y - 4, 0);
    t.nokta(x - yon * 14, y - 1, 0);
    t.nokta(x - yon * 12, y - 4, 0);
    // Gövde ve sırttaki mermi sandığı
    t.kalin(x - yon * 3, y - 4, x + yon * 4, y - 6, 0);
    t.kutu(x - (yon > 0 ? 3 : 0), y - 9, 4, 3, 0);
    t.nokta(x - (yon > 0 ? 2 : -1), y - 9, 150);
    // Dirsek yerde
    this.uzuv(x + yon * 4, y - 5, x + yon * 7, y - 5, 0, 3);
    this.sapka(x + yon * 6, y - 9, yon, 0, false);
    this.silah(1, x + yon * 6, y - 5, cc, sn, s.atis > 0);
  }

  /** Merdiven: iki ray ve basamaklar, (x0, y0) dipten (x1, y1) tepeye. */
  private merdiven(x0: number, y0: number, x1: number, y1: number): void {
    const t = this.t;
    const uz = Math.hypot(x1 - x0, y1 - y0) || 1;
    const px = (-(y1 - y0) / uz) * 4;
    const py = ((x1 - x0) / uz) * 4;
    t.cizgi(x0, y0, x1, y1, 0);
    t.cizgi(x0 + px, y0 + py, x1 + px, y1 + py, 0);
    for (let k = 3; k < uz - 1; k += 5) {
      const u = k / uz;
      t.cizgi(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, x0 + px + (x1 - x0) * u, y0 + py + (y1 - y0) * u, 0);
    }
  }

  /** El arabası: tek teker, yamuk tekne, tutamak; içinde `tugla` kadar tuğla. `cx` teknenin ortası. */
  private elArabasi(cx: number, yG: number, yon: number, tugla: number, zip = 0): void {
    const t = this.t;
    // Tekne: üstte geniş, altta dar
    for (let k = 0; k < 5; k++) {
      const yari = 7 - k;
      t.kutu(cx - yari, yG - 11 + k - zip, yari * 2 + 1, 1, k === 0 ? 0 : 128);
      t.nokta(cx - yari, yG - 11 + k - zip, 0);
      t.nokta(cx + yari, yG - 11 + k - zip, 0);
    }
    t.kutu(cx - 3, yG - 6 - zip, 7, 1, 0);
    // Teker önde, ayak arkada, tutamak ustaya uzanır
    t.daire(cx + yon * 6, yG - 3, 3, 0);
    t.nokta(cx + yon * 6, yG - 3, 213);
    t.cizgi(cx + yon * 2, yG - 6 - zip, cx + yon * 6, yG - 3, 0);
    t.cizgi(cx - yon * 3, yG - 6 - zip, cx - yon * 4, yG, 0);
    t.cizgi(cx - yon * 7, yG - 10 - zip, cx - yon * 12, yG - 12 - zip, 0);
    // Tuğlalar: şaşırtmalı istif
    for (let k = 0; k < tugla; k++) {
      const bx = cx - 5 + (k % 2) * 5 + (k > 1 ? 2 : 0);
      const by = yG - 14 - zip - (k > 1 ? 3 : 0);
      t.kutu(bx, by, 5, 3, 0);
      t.kutu(bx + 1, by + 1, 3, 1, k % 2 ? 213 : 170);
    }
  }

  /**
   * Usta: baretli, tulumlu. Duvarcı (4) tuğla dolu el arabası iter, merdivenli (5)
   * merdiveni omzunda taşır; binada biri yerden, öteki merdivenden çekiç sallar,
   * her vuruşta kıvılcım çıkar. Düşman yaklaşınca elleri havada kaçarlar.
   */
  private usta(s: Asker, x: number, y: number): void {
    const { t, d } = this;
    const yon = s.yon;
    const calisiyor = s.seri === 1;
    const kaciyor = s.seri === 3;
    const yG = this.Y(s.y);
    if (s.rol === 5 && calisiyor) this.merdiven(x - yon * 6, yG, x + yon * 8, yG - 44);
    if (s.rol === 4 && calisiyor) this.elArabasi(x - yon * 15, yG, yon, 1 + (Math.floor(d.zaman * 0.7 + s.x) % 3));
    let kalca = y - 9;
    let boyun = y - 17;
    if (calisiyor) {
      this.uzuv(x, kalca, x - 3, y, -0.5, 0, true);
      this.uzuv(x, kalca, x + 2, y, 0.5, 0, true);
      t.nokta(x - 4, y, 0);
      t.nokta(x + 3, y, 0);
    } else {
      const zip = Math.abs(Math.sin(s.faz)) * 1.5;
      kalca -= zip;
      boyun -= zip;
      for (const faz of [s.faz, s.faz + Math.PI]) {
        const a = Math.sin(faz);
        const kalk = Math.max(0, Math.cos(faz));
        const fx = x + a * 5 * yon;
        const fy = y - kalk * 4;
        this.uzuv(x, kalca, fx, fy, yon * (1.5 + kalk * 1.5), -0.5, true);
        t.nokta(fx + yon, fy, 0);
      }
    }
    const nx = Math.round(x + (calisiyor ? 0 : yon * 2));
    const by = boyun + 2;
    // Tulum: gri önlük, askılar, alet kemeri
    t.kalin(x, kalca, nx, boyun, 0);
    const ust = Math.round(boyun) + 2;
    const alt = Math.round(kalca) - 1;
    t.kutu(nx - 2, ust - 1, 5, alt - ust + 3, 0);
    t.kutu(nx - 1, ust, 3, alt - ust + 1, 170);
    t.nokta(nx - 1, ust, 254);
    t.nokta(nx + 1, ust, 254);
    t.kutu(nx - 1, alt - 1, 3, 1, 85);
    // Baş ve baret (çepeçevre siperlikli)
    const hx = Math.round(x + (calisiyor ? 0 : yon * 2.8));
    const hy = Math.round(boyun - 4);
    t.daire(hx + 0.5, hy, 3.2, 0);
    t.kutu(hx - 1, hy - 5, 3, 1, 0);
    t.kutu(hx - 3, hy - 4, 7, 3, 0);
    t.kutu(hx - 2, hy - 4, 5, 2, 254);
    t.kutu(hx - 4, hy - 1, 9, 1, 0);
    t.nokta(hx, hy - 5, 254);

    if (kaciyor) {
      // Eller havada, alnından ter damlar
      const k = Math.sin(s.faz * 2) * 2;
      this.uzuv(nx, by, nx - 5, by - 8 + k, -2, 1);
      this.uzuv(nx + 1, by, nx + 6, by - 8 - k, 2, 1);
      const ter = Math.floor(d.zaman * 8 + s.x) % 3;
      t.nokta(hx - yon * 5, hy - 2 + ter * 2, 0);
      t.nokta(hx - yon * 7, hy + ter * 2, 0);
      return;
    }
    if (calisiyor) {
      // Çekiç: yukarı kalkar, duvara iner; indiği anda kıvılcım
      const a = Math.sin(d.zaman * 11 + s.x * 0.7);
      const ex = nx + yon * (5 + a);
      const ey = by - 2 - a * 5;
      this.uzuv(nx, by, ex, ey, 0, -2);
      const ac = 0.5 + (a + 1) * 0.55;
      const cx = ex + yon * Math.cos(ac) * 5;
      const cy = ey - Math.sin(ac) * 5;
      t.cizgi(ex, ey, cx, cy, 0);
      t.kutu(Math.round(cx) - 1, Math.round(cy) - 1, 3, 3, 0);
      if (a < -0.75) {
        const vx = Math.round(cx + yon * 3);
        const vy = Math.round(cy + 1);
        t.cizgi(vx - 2, vy, vx + 2, vy, 0, ATES);
        t.cizgi(vx, vy - 2, vx, vy + 2, 0, ATES);
        t.vurgu(vx, vy, AKKOR);
      }
      // Öteki elde tuğla (duvarcı) ya da merdivene tutunur
      if (s.rol === 4) {
        this.uzuv(nx, by + 1, nx + yon * 3, by + 5, 0, 1);
        t.kutu(yon > 0 ? nx + 3 : nx - 7, by + 4, 5, 3, 0);
        t.kutu(yon > 0 ? nx + 4 : nx - 6, by + 5, 3, 1, 213);
      } else this.uzuv(nx, by + 1, nx + yon * 5, by + 3, 0, 1);
      return;
    }
    if (s.rol === 4) {
      // El arabasını iter: tuğlalar adımla zıplar
      const zip = Math.round(Math.abs(Math.sin(s.faz * 2)));
      this.elArabasi(x + yon * 16, yG, yon, s.seri === 0 ? 4 : 0, zip);
      this.uzuv(nx, by, x + yon * 5, yG - 12 - zip, 0, 2);
    } else {
      // Merdiven omuzda, bir el yukarıda tutar
      const sal = Math.round(Math.sin(s.faz) * 1);
      this.merdiven(x - yon * 17, by + 2 + sal, x + yon * 16, by - 5 - sal);
      this.uzuv(nx, by, nx + yon * 3, by - 4, yon, -1);
    }
  }

  /**
   * Düşman paraşütü: koyu dilimli kubbe (sandığınki açık renk), ipler omuza
   * iner; kubbe inişle birlikte hafif sallanır. Asker `adam()` ile altına çizilir.
   */
  /**
   * Paraşüt kubbesi: `ac` 0–1 açıklık (0 ince flama, 1 tam kubbe), `egim`
   * kubbenin yana kayması. Dilimli, tepesi açık renk, eteği dalgalı. Alt
   * kenarının ortası (x, alt).
   */
  private kubbe(x: number, alt: number, ac: number, egim: number, nefes: number): number {
    const t = this.t;
    const R = Math.max(2, Math.round((3 + 11 * ac) * (1 + nefes * 0.04)));
    const boy = 0.35 + 0.5 * ac;
    for (let k = -R; k <= R; k++) {
      const ust = Math.round(alt - Math.sqrt(R * R - k * k) * boy - 1);
      const px = Math.round(x + k + (egim * (alt - ust)) / 12);
      // Altı dilim: koyu ve orta ton dönüşümlü
      const dilim = Math.floor(((k + R) * 6) / (2 * R + 1)) % 2 === 0;
      for (let f = ust + 1; f < alt; f++) t.nokta(Math.round(x + k + (egim * (alt - f)) / 12), f, f <= ust + 2 ? 170 : dilim ? 128 : 85);
      t.nokta(px, ust, 0);
      // Etek dalgalı: dilim ortasında bir piksel yukarı
      const dalga = R > 5 && Math.abs(((k + R) * 6) % (2 * R + 1)) > R ? 1 : 0;
      t.nokta(x + k, alt - dalga, 0);
    }
    if (ac > 0.8) t.kutu(Math.round(x + (egim * R * boy) / 12) - 1, Math.round(alt - R * boy - 1), 3, 1, 0); // tepe deliği
    return R;
  }

  /**
   * Paraşütçü (durum `PARASUT`). Evre `seri`: 0 serbest düşüş (kollar bacaklar
   * açık, döner), 1 açık paraşüt (flama → kubbe; asker askı noktasından sarkaç
   * gibi sallanır, kollar kolonlarda, yere yaklaşınca dizlerini çeker), 2 yerde
   * yuvarlanıp kalkar, 3 yırtık paraşüt (flama gibi çırpınır, asker çırpınır).
   */
  private parasutcu(s: Asker): void {
    const t = this.t;
    const d = this.d;
    const x = this.X(s.x);
    if (x < -40 || x > EK + 40) return;
    const y = this.Y(s.y);
    const kl = s.kilik;
    const baslik = kl & 3;
    if (s.seri === 2) {
      // Yuvarlanma: önce top gibi büzülür, sonra dizinin üstünde doğrulur
      const u = Math.min(1, s.t / 0.55);
      if (u < 0.55) {
        const a = u * 9 * s.yon;
        const cx = x + Math.round(u * 8 * s.yon);
        t.daire(cx, y - 5, 4.2, 0);
        t.cizgi(cx, y - 5, cx + Math.cos(a) * 6, y - 5 + Math.sin(a) * 6, 0);
        t.cizgi(cx, y - 5, cx - Math.cos(a) * 5, y - 5 - Math.sin(a) * 5, 0);
        this.sapka(Math.round(cx + Math.sin(a) * 4), Math.round(y - 6 - Math.cos(a) * 3), s.yon, baslik, false);
      } else {
        const cx = x + 4 * s.yon;
        const kalk = Math.round((u - 0.55) * 14);
        this.uzuv(cx, y - 6 - kalk, cx + s.yon * 4, y, s.yon * 2, -3);
        this.uzuv(cx, y - 6 - kalk, cx - s.yon * 6, y, -s.yon, 2);
        t.kalin(cx, y - 6 - kalk, cx + s.yon, y - 13 - kalk, 0);
        this.sapka(cx + s.yon * 2, y - 17 - kalk, s.yon, baslik, false);
        this.uzuv(cx + s.yon, y - 12 - kalk, cx + s.yon * 6, y - 8 - kalk, 0, 2);
        t.cizgi(cx - s.yon * 2, y - 7 - kalk, cx + s.yon * 9, y - 10 - kalk, 0);
      }
      return;
    }
    if (s.seri === 0) {
      // Serbest düşüş: karnı yere dönük, kollar bacaklar açık; hafifçe yalpalar
      const a = Math.sin(s.t * 9 + s.faz) * 0.35 + (s.pvx ?? 0) * 0.006;
      const c = Math.cos(a);
      const sn = Math.sin(a);
      const cx = x;
      const cy = y - 9;
      const P = (ux: number, uy: number): [number, number] => [cx + ux * c - uy * sn, cy + ux * sn + uy * c];
      const [ax, ay] = P(-4, 0);
      const [bx, by] = P(4, 0);
      t.kalin(ax, ay, bx, by, 0);
      for (const [ux, uy, kx] of [[-10, -4, -4], [-9, 4, -4], [9, -5, 4], [10, 3, 4]] as const) {
        const [ex, ey] = P(ux, uy);
        const [kx0, ky0] = P(kx, 0);
        t.cizgi(kx0, ky0, ex, ey, 0);
      }
      const [hx, hy] = P(0, -4);
      this.sapka(Math.round(hx), Math.round(hy), s.yon, baslik, false);
      // Sırt çantasından çıkan çekme ipi
      const [sx, sy] = P(0, -2);
      t.cizgi(sx, sy, sx - (s.pvx ?? 0) * 0.12, sy - 9 - s.t * 10, 85);
      return;
    }
    // Sarkaç: açılma sarsıntısı sönerek sürer, üstüne hafif bir salınım biner
    const sal = s.seri === 3 ? Math.sin(s.t * 14 + s.faz) * 0.5 : 0.55 * Math.exp(-s.t * 0.55) * Math.sin(s.t * 3.1) + 0.1 * Math.sin(s.t * 1.5 + s.faz);
    // Askı noktası (kolonların birleştiği yer) askerin 26 piksel üstünde
    const ax = x;
    const ay = y - 30;
    const c = Math.cos(sal);
    const sn = Math.sin(sal);
    /** Askı noktasından `u` piksel aşağıda, `v` piksel yanda (sallanan eksende). */
    const P = (v: number, u: number): [number, number] => [ax + v * c - u * sn, ay + v * sn + u * c];
    if (s.seri === 3) {
      // Yırtık kubbe: yukarıda çırpınan bez şeridi
      let px = ax;
      let py = ay;
      for (let k = 1; k <= 7; k++) {
        const nx2 = ax + Math.sin(s.t * 16 + k * 1.1 + s.faz) * (1 + k * 0.7);
        const ny2 = ay - k * 4;
        t.kalin(px, py, nx2, ny2, k % 2 ? 85 : 128);
        t.cizgi(px - 1, py, nx2 - 1, ny2, 0);
        px = nx2;
        py = ny2;
      }
    } else {
      // Kubbe: önce flama (0–0,25 sn), sonra şişer; salınımın tersine yatar
      const ac = Math.min(1, Math.max(0, (s.t - 0.12) / 0.5));
      const yuk = 22 - 8 * (1 - ac) * (1 - ac) + (ac < 1 ? 10 * (1 - ac) : 0);
      const kx = Math.round(ax - sal * 10);
      const alt = Math.round(ay - yuk + 12 + (1 - ac) * 2);
      const R = this.kubbe(kx, alt, ac, -sal * 6, Math.sin(d.zaman * 5 + s.faz));
      // Kolonlar: etekten askı noktasına
      for (const k of ac > 0.6 ? [-1, -0.5, 0, 0.5, 1] : [-1, 0, 1]) t.cizgi(kx + k * R, alt, ax + k * 2, ay, 0);
    }
    // Gövde: omuzlar askının 5, kalça 13 piksel altında
    const [ox, oy] = P(0, 5);
    const [kx2, ky2] = P(0, 13);
    t.kalin(ox, oy, kx2, ky2, 0);
    const [hx, hy] = P(0, 1);
    // Bacaklar: gövdeden biraz geç sallanır; yere yaklaşınca dizler çekilir, yırtıkken çırpınır
    const yer = this.Y(d.yolY(s.x));
    const cek = s.seri === 1 ? Math.max(0, Math.min(1, 1 - (yer - y) / 34)) : 0;
    const cirp = s.seri === 3 ? Math.sin(s.t * 18 + s.faz) * 4 : 0;
    const gec = -sal * 4;
    for (const yan of [-1, 1]) {
      const [fx, fy] = P(yan * 2 + gec + cek * 4 * s.yon + cirp * yan, 22 - cek * 3);
      this.uzuv(kx2, ky2, fx, fy, cek * 3 * s.yon + yan * 0.5, 0);
      t.nokta(fx + s.yon, fy, 0);
    }
    // Kollar: kolonları tutar (yırtıkken havada çırpınır)
    for (const yan of [-1, 1]) {
      if (s.seri === 3) {
        const [ex, ey] = P(yan * 7, -2 + Math.sin(s.t * 20 + yan + s.faz) * 4);
        this.uzuv(ox, oy + 1, ex, ey, yan, 1);
      } else {
        const [ex, ey] = P(yan * 2, -1);
        this.uzuv(ox, oy + 1, ex, ey, yan * 2.5, 1);
      }
    }
    // Göğüste çapraz asılı tüfek, sırtta çanta
    const [t0x, t0y] = P(-3 * s.yon, 12);
    const [t1x, t1y] = P(4 * s.yon, 4);
    t.cizgi(t0x, t0y, t1x, t1y, 0);
    const [cx2, cy2] = P(-2 * s.yon, 7);
    t.kutu(Math.round(cx2) - 1, Math.round(cy2) - 1, 3, 4, 0);
    this.sapka(Math.round(hx), Math.round(hy), s.yon, baslik, false);
  }

  private adam(s: Asker): void {
    const t = this.t;
    const d = this.d;
    const x = this.X(s.x);
    if (x < -30 || x > EK + 30) return;
    const y = this.Y(s.y) - Math.round(s.yukseklik * K);
    if (s.dost && s.rol >= 4) {
      this.usta(s, x, y);
      return;
    }
    const yon = s.yon;
    const kl = s.kilik;
    const tip = s.tip;
    const dusman = !s.dost;
    const boy = dusman ? ((kl >> 7) & 3) - 1 : 0; // boy farkı: kalabalık tek tip görünmesin
    // Çukur başında bekleyen koşmaz, ayakta durur
    const kosuyor = dusman && (s.durum === KOS || s.durum === PANIK || s.durum === YANIYOR) && !(s.durum === KOS && s.engelli);
    // Dalga arasında dostlar sevinir
    const sevinc = s.dost && d.oyunda && d.ara > 2.6 && d.dalga > 0 && !d.bitisNeden;

    if (dusman && tip === T_MAKINELI && !kosuyor) {
      this.yuzustu(s, x, y);
      return;
    }

    let kalca = y - 9 - boy;
    let boyun = y - 17 - boy;
    let egil = 0;
    const dizde =
      (dusman && !kosuyor && (tip === T_ROKET || tip === T_NISANCI || (tip === T_TUFEK && ((kl >> 9) & 1) === 1))) || (s.dost && s.rol === 1);
    if (kosuyor) {
      // Koşu: bacaklar karşılıklı, diz öne bükülür, gövde hafifçe zıplar
      const zip = Math.abs(Math.sin(s.faz)) * 1.5;
      kalca -= zip;
      boyun -= zip;
      for (const faz of [s.faz, s.faz + Math.PI]) {
        const a = Math.sin(faz);
        const kalk = Math.max(0, Math.cos(faz));
        const fx = x + a * 5 * yon;
        const fy = y - kalk * 4;
        this.uzuv(x, kalca, fx, fy, yon * (1.5 + kalk * 1.5), -0.5);
        t.nokta(fx + yon, fy, 0);
      }
      egil = yon * (s.durum === KOS ? (tip === T_MAKINELI ? 3 : 2) : 3);
    } else if (dizde) {
      kalca = y - 6;
      boyun = y - 14;
      this.uzuv(x, kalca, x + yon * 4, y, yon * 2, -3, s.dost);
      this.uzuv(x, kalca, x - yon * 6, y, -yon * 1, 2, s.dost);
      t.nokta(x + yon * 5, y, 0);
    } else {
      const zip = sevinc ? Math.abs(Math.sin(d.zaman * 9 + s.x)) * 3 : 0;
      kalca -= zip;
      boyun -= zip;
      // Dostların bacağı kalın (seyrek dururlar); düşman kalabalığında ince bacak
      // okunur, kalını yumak oluyor (denendi)
      this.uzuv(x, kalca, x - 3, y, -0.5, 0, s.dost);
      this.uzuv(x, kalca, x + 2, y, 0.5, 0, s.dost);
      t.nokta(x - 4, y, 0);
      t.nokta(x + 3, y, 0);
    }
    const nx = Math.round(x + egil);
    const by = boyun + 2;
    // Gövde (2 piksel), çanta
    t.kalin(x, kalca, nx, boyun, 0);
    if (s.dost) {
      // Dostlar: açık renkli yelek (ince siyah düşmandan ayrılsın), kemer, sırt çantası
      const ust = Math.round(boyun) + 2;
      const alt = Math.round(kalca) - 1;
      t.kutu(nx - 2, ust - 1, 5, alt - ust + 3, 0);
      t.kutu(nx - 1, ust, 3, alt - ust + 1, 254);
      t.kutu(nx - 1, alt - 1, 3, 1, 128);
      t.nokta(nx, ust + 1, 170);
      t.kutu(yon > 0 ? nx - 4 : nx + 3, ust, 2, 5, 0);
    }
    if (dusman && s.durum !== YANIYOR) {
      const canta = tip === T_ROKET ? 4 : tip === T_MAKINELI ? 5 : tip === T_SUBAY ? 0 : tip === T_NISANCI ? 1 : (kl >> 2) & 3;
      this.canta(nx, by, yon, canta);
      if (tip === T_SUBAY) t.cizgi(nx - 1, by, nx + 2, by + 5, 150); // çapraz kayış
      else if (((kl >> 4) & 7) === 0) {
        // Atkı: boyundan geriye uçuşur
        const dal = Math.round(Math.sin(d.zaman * 8 + s.x) * 1.5);
        t.cizgi(nx, boyun + 1, nx - yon * 5, boyun + 2 + dal, 0);
      }
    }
    // Baş
    const hx = Math.round(x + egil * 1.4);
    const hy = Math.round(boyun - 4);
    const baslik = s.dost ? (s.rol === 3 ? 4 : 0) : tip === T_SUBAY ? 4 : tip === T_NISANCI ? 5 : tip === T_MAKINELI ? 0 : kl & 3;
    this.sapka(hx, hy, yon, baslik, s.dost);

    // ---- Kollar ve silah ----
    if (s.durum === PANIK && dusman) {
      const k = Math.sin(s.faz * 2) * 2;
      this.uzuv(nx, by, nx - 5, by - 7 + k, -2, 1);
      this.uzuv(nx + 1, by, nx + 6, by - 7 - k, 2, 1);
      return;
    }
    if (s.durum === YANIYOR && dusman) {
      const k = Math.sin(s.faz * 1.7) * 4;
      this.uzuv(nx, by, nx - 6, by - 4 + k, -1, -2);
      this.uzuv(nx + 1, by, nx + 7, by - 4 - k, 1, -2);
      return;
    }
    if (sevinc && s.rol !== 1) {
      const k = Math.sin(d.zaman * 9 + s.x) * 2;
      this.uzuv(nx, by, nx - 5, by - 8 + k, -2, 1);
      this.uzuv(nx + 1, by, nx + 6, by - 8 - k, 2, 1);
      if (s.rol !== 3) t.cizgi(nx + 6, by - 8 - k, nx + 8, by - 19 - k, 0); // tüfek havada
      return;
    }
    if (s.dost) {
      const c = Math.cos(s.nisanAci);
      const sn = Math.sin(s.nisanAci);
      if (s.rol === 3) {
        // Subay: dürbünle bakar, arada eliyle ileriyi gösterir
        if (Math.sin(s.t * 0.9) > -0.2) {
          this.uzuv(nx, by, hx + yon * 3, hy, yon * 2, 2);
          this.uzuv(nx + yon, by, hx + yon * 5, hy + 1, yon * 3, 3);
          t.kutu(yon > 0 ? hx + 4 : hx - 7, hy - 1, 4, 3, 0);
          t.nokta(hx + yon * 7, hy, 200);
        } else {
          this.uzuv(nx, by, nx + yon * 9, by - 2, 0, 2);
          this.uzuv(nx, by, nx - yon * 3, by + 6, -yon * 2, 0);
        }
      } else if (s.rol === 1) {
        // Ağır makineli: üç ayak, soğutma gömlekli namlu, kalkan, mermi şeridi
        const px = x + yon * 13;
        const py = y - 15;
        t.cizgi(px, py, px - yon * 5, y, 0);
        t.cizgi(px, py, px + yon * 6, y, 0);
        t.cizgi(px, py, px + yon, y - 2, 0);
        t.kalin(px - c * 6, py - 1 - sn * 6, px + c * 8, py - 1 + sn * 8, 0);
        t.kutu(px - c * 2 - 2, py - 3 - sn * 2, 4, 5, 0);
        t.cizgi(px + c * 8, py - 1 + sn * 8, px + c * 21, py - 1 + sn * 21, 0);
        t.cizgi(px + c * 8, py + sn * 8, px + c * 16, py + sn * 16, 0);
        t.kutu(px + c * 4 - 1, py - 6 + sn * 4, 2, 9, 0); // kalkan
        t.kutu(yon > 0 ? px - 5 : px + 1, py + 2, 5, 4, 0); // mermi kutusu
        t.nokta(px - yon * 4, py + 3, 150);
        this.uzuv(nx, by, px - c * 6, py - 1 - sn * 6, 0, 2);
        this.uzuv(nx, by + 1, px - c * 5, py + 1 - sn * 5, 0, 3);
        if (s.atis > 0) {
          const mx = px + c * 24;
          const my = py - 1 + sn * 24;
          this.namluAlevi(mx - c * 2, my - sn * 2, c, sn, 10);
        }
      } else {
        this.uzuv(nx, by, nx + c * 6, by + sn * 6, 0, 2);
        this.silah(0, nx, by, c, sn, s.atis > 0);
      }
      return;
    }
    if (s.durum === KOS) {
      // Koşarken taşıma
      this.uzuv(nx, by, nx + yon * 5, by + 4, 0, 2);
      if (tip === T_ROKET) {
        t.kalin(nx - yon * 7, by - 1, nx + yon * 7, by - 4, 0);
        t.daire(nx + yon * 9, by - 4, 1.8, 0);
      } else if (tip === T_MAKINELI) {
        t.kalin(nx - yon * 3, by + 5, nx + yon * 8, by + 4, 0);
        t.cizgi(nx + yon * 8, by + 4, nx + yon * 15, by + 3, 0);
        t.kutu(nx + yon * 3 - 1, by + 6, 3, 3, 0);
      } else if (tip === T_NISANCI) {
        t.cizgi(nx - yon * 2, by + 9, nx - yon * 4, by - 10, 0); // tüfek sırtta
        t.nokta(nx - yon * 5, by - 4, 0);
      } else if (tip === T_SUBAY) {
        // Tabanca havada, öteki kol "ileri" diye sallar
        const k = Math.sin(s.faz * 0.8) * 2;
        this.uzuv(nx, by, nx - yon * 2, by - 9 + k, -yon * 2, 1);
        t.cizgi(nx - yon * 2, by - 9 + k, nx - yon * 2, by - 12 + k, 0);
        t.nokta(nx - yon * 1, by - 12 + k, 0);
      } else {
        t.cizgi(nx - yon * 3, by + 6, nx + yon * 10, by + 1, 0);
        t.nokta(nx - yon * 3, by + 7, 0);
        t.cizgi(nx + yon * 3, by + 5, nx + yon * 4, by + 7, 0);
        if (((kl >> 5) & 3) === 0) t.cizgi(nx + yon * 10, by + 1, nx + yon * 13, by, 128); // süngü
      }
      return;
    }
    // Nişan
    const c = Math.cos(s.nisanAci);
    const sn = Math.sin(s.nisanAci);
    this.uzuv(nx, by, nx + c * 6, by + sn * 6, 0, 2);
    if (tip === T_ROKET) {
      this.silah(3, nx, by, c, sn, false);
      if (s.hedef === 1 && Math.floor(d.zaman * 14) % 2 === 0) t.yazi('!', x, y - 42, { hiza: 0, olcek: 3, vurgu: KAN });
    } else if (tip === T_NISANCI) {
      this.silah(2, nx, by, c, sn, s.atis > 0);
      if (s.seri === 1) {
        // Lazer: önce kesik, atışa yakın kesintisiz
        const hx2 = this.X(d.heli.x);
        const hy2 = this.Y(d.heli.y);
        const x0 = nx + c * 20;
        const y0 = by + sn * 20;
        const kesik = s.t < 0.7;
        for (let k = 0; k < 24; k++) {
          if (kesik && k % 2 === Math.floor(d.zaman * 12) % 2) continue;
          const u0 = k / 24;
          const u1 = (k + 1) / 24;
          t.cizgi(x0 + (hx2 - x0) * u0, y0 + (hy2 - y0) * u0, x0 + (hx2 - x0) * u1, y0 + (hy2 - y0) * u1, 0, KAN);
        }
        t.daire(hx2, hy2, kesik ? 2 : 3, 0, KAN);
      }
    } else if (tip === T_SUBAY) {
      this.silah(4, nx, by, c, sn, s.atis > 0);
      this.uzuv(nx, by, nx - yon * 4, by + 6, -yon, 0);
    } else {
      this.uzuv(nx, by + 1, nx + c * 9, by + 1 + sn * 9, 0, 3);
      this.silah(0, nx, by, c, sn, s.atis > 0);
    }
  }

  private askerler(): void {
    for (const s of this.d.askerler) {
      if (s.durum === PARASUT) this.parasutcu(s);
      else this.adam(s);
    }
  }

  private bezler(): void {
    const { t, d } = this;
    for (const b of d.bezler) {
      const x0 = this.X(b.x[2]);
      if (x0 < -60 || x0 > EK + 60) continue;
      for (let n = 0; n < 6; n++) {
        const [i0, i1] = BAGLAR[n];
        const ax = this.X(b.x[i0]);
        const ay = this.Y(b.y[i0]);
        const bx = this.X(b.x[i1]);
        const by = this.Y(b.y[i1]);
        if (b.bag & (1 << n)) {
          if (n === 1) t.kalin(ax, ay, bx, by, 0);
          else if (n === 0) t.cizgi(ax, ay, bx, by, 0);
          else this.uzuv(ax, ay, bx, by, (kes(n, 3) - 0.5) * 3, (kes(n, 4) - 0.5) * 3);
        } else if (!b.yanik) {
          // Kopuk yer: iki uçta kan
          t.vurgu(ax, ay, KAN);
          t.vurgu(ax + 1, ay, KAN);
          t.vurgu(bx, by, KAN);
        }
      }
      for (let k = 1; k < 7; k++) {
        if (b.bag & NOKTA_BAG[k]) continue;
        // Kopmuş uzuv
        const x = this.X(b.x[k]);
        const y = this.Y(b.y[k]);
        const vx = b.x[k] - b.px[k];
        const vy = b.y[k] - b.py[k];
        const m = Math.hypot(vx, vy);
        const ux = m > 0.05 ? vx / m : 1;
        const uy = m > 0.05 ? vy / m : 0;
        t.cizgi(x - ux * 4, y - uy * 4 - 1, x + ux * 4, y + uy * 4 - 1, 0);
        if (!b.yanik) t.vurgu(x - ux * 4, y - uy * 4 - 1, KAN);
      }
      const hx = this.X(b.x[0]);
      const hy = this.Y(b.y[0]);
      t.daire(hx + 0.5, hy - 1, 3.2, 0);
      if (b.dost) t.daire(hx + 0.5, hy - 0.5, 1.8, 250);
    }
  }

  // ---- Mermiler ----

  private mermiler(): void {
    const { t, d } = this;
    for (const iz of d.izler) t.cizgi(this.X(iz.x0), this.Y(iz.y0), this.X(iz.x1), this.Y(iz.y1), 0, ATES);
    for (const m of d.mermiler) {
      const x = this.X(m.x);
      const y = this.Y(m.y);
      if (x < -30 || x > EK + 30) continue;
      const hiz = Math.hypot(m.vx, m.vy) || 1;
      const ux = m.vx / hiz;
      const uy = m.vy / hiz;
      if (m.tip === M_KURSUN) {
        t.cizgi(x - ux * 11, y - uy * 11, x, y, 0, ATES);
        t.vurgu(x, y, AKKOR);
        t.vurgu(x - ux, y - uy, AKKOR);
      } else if (m.tip === M_ROKET || m.tip === M_DRPG || m.tip === M_ATGM || m.tip === M_AAM) {
        t.kalin(x - ux * 8, y - uy * 8, x, y, 0);
        t.nokta(x + ux * 2, y + uy * 2, 0);
        // Kanatçık ve alev
        t.cizgi(x - ux * 8 - uy * 2, y - uy * 8 + ux * 2, x - ux * 8 + uy * 2, y - uy * 8 - ux * 2, 0);
        for (let k = 9; k < 14; k++) t.vurgu(x - ux * k, y - uy * k, k < 11 ? AKKOR : ATES);
      } else if (m.tip === M_DKURSUN) {
        t.kutu(x - 2, y - 2, 4, 4, 0);
        t.kutu(x - 1, y - 1, 2, 2, 0, KAN);
        t.cizgi(x - ux * 6, y - uy * 6, x - ux * 3, y - uy * 3, 0);
      } else if (m.tip === M_NISANCI) {
        t.cizgi(x - ux * 16, y - uy * 16, x, y, 0);
        t.cizgi(x - ux * 26, y - uy * 26, x - ux * 16, y - uy * 16, 170);
        t.vurgu(x, y, KAN);
      } else if (m.tip === M_TOP) {
        t.kalin(x - ux * 6, y - uy * 6, x, y, 0);
        t.vurgu(x - ux * 8, y - uy * 8, ATES);
      } else if (m.tip === M_HAVAN || m.tip === M_BOMBA || m.tip === M_OBOMBA) {
        // Bomba: şişkin gövde, kuyruk kanatçıkları
        for (let k = -4; k <= 4; k++) {
          const gen = k < -2 ? 1 : k > 3 ? 1 : 2;
          for (let n = -gen; n <= gen; n++) t.nokta(x + ux * k - uy * n, y + uy * k + ux * n, 0);
        }
        t.cizgi(x - ux * 7 - uy * 3, y - uy * 7 + ux * 3, x - ux * 7 + uy * 3, y - uy * 7 - ux * 3, 0);
        t.cizgi(x - ux * 5, y - uy * 5, x - ux * 7, y - uy * 7, 0);
        if (m.tip === M_OBOMBA) t.nokta(x - uy, y + ux, 254);
      }
    }
    // Uçaksavar uyarısı: daralan kesik halka ve artı
    for (const f of d.flaklar) {
      const x = this.X(f.x);
      const y = this.Y(f.y);
      const r = (19 + (1 - f.t / 0.95) * 16) * K;
      t.halka(x, y, r, 0, 2);
      t.halka(x, y, r + 1, 0, 2);
      t.cizgi(x - 5, y, x + 5, y, 0, KAN);
      t.cizgi(x, y - 5, x, y + 5, 0, KAN);
    }
  }

  // ---- Oyuncu helikopteri ve sandıklar ----

  private heli(): void {
    const { t, d } = this;
    const h = d.heli;
    // Sandıklar (halat helikopterin altında kalsın diye önce)
    for (const s of d.sandiklar) {
      const x = this.X(s.x);
      const y = this.Y(s.y);
      if (s.cekiliyor && !h.patladi) {
        // Halat: hafif sarkık
        const hx = this.X(h.x);
        const hy = this.Y(h.y) + 12;
        for (let k = 0; k <= 16; k++) {
          const u = k / 16;
          t.nokta(hx + (x - hx) * u + Math.sin(u * Math.PI) * Math.sin(d.zaman * 6) * 2, hy + (y - 6 - hy) * u, 0);
        }
        t.kutu(x - 2, y - 9, 5, 3, 0); // kanca
      }
      if (s.parasut && s.yerde <= 0 && !s.cekiliyor) {
        // Paraşüt: dilimli kubbe
        for (let k = -16; k <= 16; k++) {
          const ust = y - 36 - Math.sqrt(Math.max(0, 256 - k * k)) * 0.75;
          const dilim = Math.floor((k + 16) / 6.6) % 2 === 0;
          for (let f = Math.round(ust) + 1; f < y - 35; f++) t.nokta(x + k, f, dilim ? 250 : 200);
          t.nokta(x + k, ust, 0);
          t.nokta(x + k, y - 35, 0);
        }
        for (const k of [-16, -8, 0, 8, 16]) t.cizgi(x + k, y - 35, x + Math.sign(k) * 5, y - 7, 0);
      }
      if (s.yerde > 17 && Math.floor(d.zaman * 6) % 2 !== 0) continue;
      if (s.tip === O_TAMIR) {
        t.ciz(SPR_SANDIK, x - 8, y - 7);
        continue;
      }
      // Güçlendirme sandığı: beyaz kutu, üstünde simge, çevresinde yanıp sönen çerçeve
      const by = y - 9 + Math.round(Math.sin(d.zaman * 5 + s.x) * 2);
      t.kutu(x - 11, by - 1, 23, 19, 0);
      t.kutu(x - 10, by, 21, 17, 254);
      t.kutu(x - 10, by + 5, 21, 1, 200);
      t.kutu(x - 10, by + 11, 21, 1, 200);
      if (Math.floor(d.zaman * 4) % 2 === 0) t.cerceve(x - 14, by - 4, 29, 25, 0);
      if (s.tip === O_CIFT) t.yazi('x2', x + 1, by + 4, { hiza: 0, olcek: 2 });
      else if (s.tip === O_HIZ) t.yazi('>>', x + 1, by + 4, { hiza: 0, olcek: 2 });
      else {
        t.daire(x, by + 10, 5, 0);
        t.kalin(x + 3, by + 5, x + 6, by + 2, 0);
        t.vurgu(x + 7, by + 1, ATES);
        t.vurgu(x + 8, by + 1, AKKOR);
        t.nokta(x - 2, by + 8, 254);
      }
    }

    if (h.patladi) return;
    const x = this.X(h.x);
    const y = this.Y(h.y);
    // Alçakta uçarken pervane rüzgârı yerden toz kaldırır
    const yukseklik = d.yerY(h.x) - h.y;
    if (yukseklik < 46 && !h.olu) {
      const gy = this.Y(d.yerY(h.x));
      const guc = (1 - yukseklik / 46) * 0.5;
      for (let k = 0; k < 5; k++) {
        const u = kes(k, Math.floor(d.zaman * 12));
        const yan = (k % 2 ? 1 : -1) * (14 + u * 44);
        t.leke(x + yan, gy - 3 - u * 6, 6 + u * 5, guc, 214);
      }
    }
    // Cephe geçişi: arkasında hız çizgileri
    if (h.gecis !== 0 && !h.olu) {
      for (let k = 0; k < 6; k++) {
        const u = kes(k, Math.floor(d.zaman * 20));
        const lx = x - h.gecis * (40 + u * 46);
        const ly = y - 14 + k * 6 + Math.round(u * 3);
        t.cizgi(lx, ly, lx - h.gecis * (14 + u * 22), ly, k % 2 ? 128 : 0);
      }
    }
    // Üs ikmali: helikopterden üsse inen halat, üstünde kayan sandıklar
    if (d.ikmalT > 0 && !h.olu) {
      const ix = this.X(SIPER_X);
      const iy = this.Y(d.zemin) - 30;
      const hy = y + 12;
      for (let k = 0; k <= 20; k++) {
        const u = k / 20;
        t.nokta(x + (ix - x) * u, hy + (iy - hy) * u, 0);
      }
      for (let n = 0; n < 2; n++) {
        const u = (d.zaman * 0.9 + n * 0.5) % 1;
        const sx = Math.round(x + (ix - x) * u);
        const sy = Math.round(hy + (iy - hy) * u);
        t.kutu(sx - 4, sy - 3, 8, 7, 0);
        t.kutu(sx - 3, sy - 2, 6, 5, 213);
        t.cizgi(sx - 3, sy, sx + 2, sy, 85);
      }
    }
    const vurulmus = h.darbe > 0 && Math.floor(d.zaman * 30) % 2 === 0;
    const cz = HELI_CIZIM[h.tur];
    const N = cz.N;
    t.cizDon(cz.spr, x, y, h.egim, h.yon < 0, N.ox, N.oy, vurulmus ? 255 : 0);
    if (cz.rotor > 0) {
      const [mx, my] = this.yerel(x, y, h.egim, h.yon, N.direk[0] - N.ox, N.direk[1] - N.oy);
      this.pervane(mx, my, h.egim, cz.rotor);
      // Kuyruk pervanesi
      const [kx, ky] = this.yerel(x, y, h.egim, h.yon, N.kuyruk[0] - N.ox, N.kuyruk[1] - N.oy);
      const ka = d.zaman * 40;
      const kr = cz.kuyruk;
      t.cizgi(kx - Math.cos(ka) * kr, ky - Math.sin(ka) * kr, kx + Math.cos(ka) * kr, ky + Math.sin(ka) * kr, 0);
      t.cizgi(kx - Math.cos(ka + 1.57) * kr, ky - Math.sin(ka + 1.57) * kr, kx + Math.cos(ka + 1.57) * kr, ky + Math.sin(ka + 1.57) * kr, 150);
    }
    // Jet: lülelerden çıkan egzoz. Lüleler gövdenin yanında olduğu için
    // sprite'ın ÖNÜNDE çizilir (arkada kalınca yalnız iki turuncu kutu
    // görünüyordu). Asılı dururken dik aşağı, hızlanınca geriye yatar; sivri
    // koni, ortası beyaz-kor, kareden kareye boyu oynar.
    if (cz.lule && !h.olu) {
      const yat = Math.max(-1, Math.min(1, (-h.vx * h.yon) / 220)) * h.yon;
      const kare = Math.floor(d.zaman * 30);
      cz.lule.forEach((l, n) => {
        const [lx, ly] = this.yerel(x, y, h.egim, h.yon, l[0] - N.ox, l[1] - N.oy);
        const uz = (n ? 19 : 14) + (((kare + n * 2) % 3) - 1) * 2;
        const dx = Math.sin(yat);
        const dy = Math.cos(yat);
        for (let k = 0; k < uz; k += 0.34) {
          const u = k / uz;
          const w = 2.4 * (1 - u) + 0.6;
          const px = lx + dx * k;
          const py = ly + dy * k;
          t.cizgi(px - dy * w, py + dx * w, px + dy * w, py - dx * w, 0, ATES);
          if (u < 0.55) t.cizgi(px - dy * w * 0.35, py + dx * w * 0.35, px + dy * w * 0.35, py - dx * w * 0.35, 0, AKKOR);
        }
        t.leke(lx + dx * (uz + 6), ly + dy * (uz + 6), 6, 0.3, 150);
      });
    }
    // Namlu alevi
    if (h.top > 0.07 && d.oyunda && !h.olu) {
      const [ax, ay] = this.yerel(x, y, h.egim, h.yon, N.namlu[0] - N.ox, N.namlu[1] - N.oy);
      const c = Math.cos(h.namlu);
      const s = Math.sin(h.namlu);
      this.namluAlevi(ax, ay, c, s, 13);
    }
  }

  // ---- Patlamalar ve parçalar ----

  private efektler(): void {
    const { t, d } = this;
    const P = d.parcalar;
    // Önce duman ve toz (arkada), sonra ateş ve katı parçalar.
    // DUMAN: düz tonlu topaklar, üç geçişte çizilir: (1) bütün topakların
    // mürekkep dış hattı, (2) gövdeleri, (3) üstten gelen ışığın parlak
    // hilali. Gövdeler iç hatları örttüğü için hat yalnız bulutun dış
    // siluetinde kalır. Yaşlandıkça ton açılır, sonunda taranarak dağılır.
    // Eskiden yarı saydam bulanık lekeydi; bulut biçimi okunmuyordu.
    const patlamaCiz = (e: (typeof d.patlamalar)[number]): void => {
      const x = this.X(e.x);
      const y = this.Y(e.y);
      const r = e.r * K;
      const tohum = e.x * 0.37 + e.y;
      const yerde = this.Y(d.yerY(e.x)) - y < r * 0.9;
      if (e.t < 0.07) {
        // Parlama: beyaz-kor çekirdek, kehribar hale, sekiz kollu yıldız
        // Düz tepsi gibi durmasın: beş topaklı beyaz-kor leke, ince kehribar kenar
        for (let gecis = 0; gecis < 2; gecis++) {
          for (let n = 0; n < 5; n++) {
            const a = n * 1.257 + tohum * 2;
            const lx = x + Math.cos(a) * r * 0.3;
            const ly = y + Math.sin(a) * r * 0.26;
            const rr = r * (0.5 + 0.18 * kes(n, tohum));
            if (gecis === 0) t.daire(lx, ly, rr + 2, 0, ATES);
            else t.daire(lx, ly, rr, 0, AKKOR);
          }
        }
        for (let n = 0; n < 8; n++) {
          const a = n * 0.785 + tohum;
          const uz = r * (1.25 + 0.5 * kes(n, tohum));
          if (yerde && Math.sin(a) > 0.25) continue; // yerin altına kol çıkmaz
          t.cizgi(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, x + Math.cos(a) * uz, y + Math.sin(a) * uz, 0, AKKOR);
          t.cizgi(x + Math.cos(a) * r * 0.5 + 1, y + Math.sin(a) * r * 0.5, x + Math.cos(a) * uz * 0.8 + 1, y + Math.sin(a) * uz * 0.8, 0, ATES);
        }
        if (yerde) t.kutu(x - r * 1.5, this.Y(d.yerY(e.x)) - 2, r * 3, 2, 0, AKKOR); // yere vuran ışık
      } else if (e.t < 0.42) {
        // Ateş topu: topaklar dört katman hâlinde (mürekkep hat, kırmızı kenar,
        // kehribar gövde, beyaz-kor çekirdek); büyür, yükselir, sonra küçülerek
        // dumana karışır
        const u = (e.t - 0.07) / 0.35;
        const N = 9;
        const lob = (n: number): [number, number, number] => {
          const a = n * 0.7 + tohum;
          const uz = r * (0.12 + 0.52 * Math.sqrt(u)) * (0.45 + kes(n, tohum));
          const rr = r * (0.3 + 0.22 * kes(tohum, n)) * (1 - u * u * 0.75);
          return [x + Math.cos(a) * uz, y + Math.sin(a) * uz * 0.75 - u * r * 0.42, rr];
        };
        for (let n = 0; n < N; n++) {
          const [lx, ly, rr] = lob(n);
          t.daire(lx, ly, rr + 1.4, 0);
        }
        for (let n = 0; n < N; n++) {
          const [lx, ly, rr] = lob(n);
          t.daire(lx, ly, rr, 0, KAN);
        }
        for (let n = 0; n < N; n++) {
          const [lx, ly, rr] = lob(n);
          t.daire(lx + rr * 0.1, ly - rr * 0.12, rr * 0.78, 0, ATES);
        }
        for (let n = 0; n < N; n += 2) {
          const [lx, ly, rr] = lob(n);
          const cr = rr * 0.5 * (1 - u * 1.25);
          if (cr > 0.7) t.daire(lx + rr * 0.15, ly - rr * 0.2, cr, 0, AKKOR);
        }
        // Saçılan şarapnel çizgileri (ilk anlarda)
        if (u < 0.4) {
          for (let n = 0; n < 9; n++) {
            const a = n * 0.71 + tohum * 1.7;
            if (yerde && Math.sin(a) > 0.1) continue;
            const r0 = r * (1.0 + u * 2.6 + kes(n, 9) * 0.3);
            const r1 = r0 + r * (0.25 + kes(n, 4) * 0.35);
            t.cizgi(x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1, 0);
          }
        }
      }
    };
    // Sönmekte olan ateş topu dumanın arkasında kalır (duman onu yutar);
    // taze olan dumanın önünde parlar
    for (const e of d.patlamalar) if (e.t >= 0.24) patlamaCiz(e);
    const dumanTon = (k: number): number => (k > 0.6 ? 42 : k > 0.4 ? 85 : k > 0.27 ? 128 : 170);
    for (let gecis = 0; gecis < 3; gecis++) {
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        if (p.tip !== P_DUMAN) continue;
        const x = this.X(p.x);
        if (x < -40 || x > EK + 40) continue;
        const y = this.Y(p.y);
        const k = p.omur / p.omur0;
        const r = p.boy * K;
        if (k < 0.22 || r < 2.2) {
          // Dağılma: taranmış leke (yalnız gövde geçişinde)
          if (gecis === 1) t.leke(x, y, r, Math.min(0.75, k * 3.4), k < 0.22 ? 170 : dumanTon(k));
          continue;
        }
        // İnce duman (roket izi, hasar dumanı): hatsız ve açık gri. Koyu, hatlı
        // çizilince roketin arkasında kalın kara bir şerit oluşuyordu.
        const ince = r < 5;
        const ton = ince ? Math.max(128, dumanTon(k) + 43) : dumanTon(k);
        if (gecis === 0) {
          if (k > 0.32 && !ince) t.daire(x, y, r + 1.2, 0);
        } else if (gecis === 1) t.daire(x, y, r, ton);
        else if (r > 3.2) t.daire(x + r * 0.18, y - r * 0.38, r * 0.5, ton + 43);
      }
    }
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (p.tip !== P_TOZ) continue;
      const x = this.X(p.x);
      if (x < -40 || x > EK + 40) continue;
      t.leke(x, this.Y(p.y), p.boy * K, Math.min(0.6, (p.omur / p.omur0) * 0.8), 214);
    }
    for (const e of d.patlamalar) if (e.t >= 0.07 && e.t < 0.24) patlamaCiz(e);
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      const tip = p.tip;
      if (tip === P_DUMAN || tip === P_TOZ) continue;
      const x = this.X(p.x);
      if (x < -30 || x > EK + 30) continue;
      const y = this.Y(p.y);
      if (tip === P_KAN) {
        t.vurgu(x, y, KAN);
        t.vurgu(x + 1, y, KAN);
        t.vurgu(x - p.vx * 0.02, y - p.vy * 0.02, KAN);
      } else if (tip === P_ATES) {
        // Alev dili: kırmızı kenar, kehribar gövde, taze olanın ortası beyaz-kor
        const k = p.omur / p.omur0;
        const r = p.boy * K * k;
        // Kırmızı kenar yalnız sönmeye yüz tutmuş alevde (taze alev ateş topunun
        // içinde kalır; kenarlı olunca içeride kırmızı halkalar oluşuyordu)
        const kenarli = r > 1.6 && k < 0.6;
        if (kenarli) t.daire(x, y, r, 0, KAN);
        t.daire(x, y - (kenarli ? r * 0.15 : 0), kenarli ? r * 0.72 : r, 0, ATES);
        if (k > 0.55) t.daire(x, y - r * 0.2, r * 0.38, 0, AKKOR);
      } else if (tip === P_KIVILCIM) {
        const renk = p.omur > p.omur0 * 0.5 ? AKKOR : ATES;
        t.vurgu(x, y, renk);
        t.vurgu(x - p.vx * 0.012, y - p.vy * 0.012, ATES);
      } else if (tip === P_TOPRAK) {
        t.nokta(x, y, 0);
        if (p.boy > 0.85) t.kutu(x, y, 2, 2, p.boy > 1 ? 64 : 0);
      } else if (tip === P_ENKAZ) {
        if (p.omur < 1 && Math.floor(d.zaman * 10) % 2 === 0) continue;
        const c = Math.cos(p.aci) * p.boy * K;
        const s = Math.sin(p.aci) * p.boy * K;
        t.kalin(x - c, y - 2 - s, x + c, y - 2 + s, 0);
        t.nokta(x - s * 0.4, y - 2 + c * 0.4, 0);
      } else if (tip === P_KOVAN) {
        t.cizgi(x, y, x + 1, y + 1, 85);
      } else if (tip === P_PARASUT) {
        if (p.donus === 1) {
          // Yere serilmiş bez yığını: basık, kıvrımlı; son yarım saniyede yanıp söner
          if (p.omur < 0.5 && Math.floor(d.zaman * 10) % 2 === 0) continue;
          const yy = Math.round(y);
          for (let m = -11; m <= 11; m++) {
            const h = Math.round(2 + Math.abs(Math.sin(m * 0.7 + p.aci)) * 2.5 - Math.abs(m) * 0.12);
            for (let f = 0; f < h; f++) t.nokta(x + m, yy - f, f === h - 1 ? 0 : Math.floor((m + 11) / 4) % 2 ? 128 : 85);
          }
          t.cizgi(x - 11, yy, x + 11, yy, 0);
          continue;
        }
        // Sahipsiz paraşüt: kubbe söner (daralır, basıklaşır, yana yatar), ipler boşta sallanır
        const k = Math.min(1, p.omur / Math.min(1.4, p.omur0));
        const R = this.kubbe(x, Math.round(y), 0.3 + 0.7 * k, p.vx * 0.4, 0);
        const sal = Math.sin(p.omur * 7 + p.aci) * 3;
        for (const m of [-R, 0, R]) t.cizgi(x + m, Math.round(y), x + m * 0.4 + sal, Math.round(y) + 10 + 6 * k, 0);
      } else if (tip === P_KULE) {
        if (p.omur < 1 && Math.floor(d.zaman * 10) % 2 === 0) continue;
        t.cizDon(SPR_KULE, x, y - 5, p.aci, false);
      } else if (tip === P_TUGLA) {
        if (p.omur < 1 && Math.floor(d.zaman * 10) % 2 === 0) continue;
        // Dönen tuğla: yatayken 4×2, dikken 2×4; koyu gri kenar, açık yüz
        const yatay = Math.abs(Math.cos(p.aci)) > 0.7;
        const tw = yatay ? 4 : 2;
        const th = yatay ? 2 : 4;
        t.kutu(x - 2, y - th - 1, tw + 1, th + 1, 42);
        t.kutu(x - 2, y - th - 1, tw, th, ((p.aci * 3) | 0) % 2 ? 170 : 213);
      } else if (tip === P_KASK) {
        if (p.omur < 1 && Math.floor(d.zaman * 10) % 2 === 0) continue;
        t.cizDon(SPR_KASK, x, y - 3, p.aci, false);
      }
    }
    // İlk parlama her şeyin önünde (alev parçacıkları ortasında leke bırakmasın)
    for (const e of d.patlamalar) if (e.t < 0.07) patlamaCiz(e);
  }

  /** Genişliğe sığana kadar ölçeği küçülterek yazar. */
  private sigdir(metin: string, x: number, y: number, sec: YaziSecenek, enCok = EK - 12): void {
    let olcek = sec.olcek ?? 3;
    while (olcek > 1 && yaziGenislik(metin, olcek) > enCok) olcek--;
    this.t.yazi(metin, x, y, { ...sec, olcek });
  }

  private yazilar(): void {
    const { t, d } = this;
    for (const s of d.sozler) {
      if (s.t > 1 && Math.floor(s.t * 18) % 2 === 0) continue;
      const yari = yaziGenislik(s.metin, 3) / 2 + 4;
      const x = sinirla(this.X(s.x), yari, EK - yari);
      t.yazi(s.metin, x, this.Y(s.y), { hiza: 0, olcek: 3, kenar: 255, vurgu: s.vurgu ? KAN : 0 });
    }
  }

  // ---- Arayüz ----

  private cubuk(x: number, y: number, oran: number): void {
    const t = this.t;
    // Can azalınca (%30'un altı) çerçeve kırmızı yanıp söner: göz çubuğa gitsin
    const uyari = oran < 0.3 && Math.floor(this.d.zaman * 4) % 2 === 0;
    if (uyari) t.kutu(x - 2, y - 2, 90, 15, 0, KAN);
    t.kutu(x, y, 86, 11, 0);
    t.kutu(x + 1, y + 1, 84, 9, 255);
    const w = Math.round(82 * sinirla(oran, 0, 1));
    if (w > 0) t.kutu(x + 2, y + 2, w, 7, 0, oran < 0.3 ? KAN : 0);
    for (let k = 1; k < 4; k++) t.kutu(x + 1 + k * 21, y + 1, 1, 2, 128);
  }

  private sesSimge(a: Arayuz): void {
    const t = this.t;
    const b = sesDugme();
    const x = b.x + 2;
    const y = b.y + 3;
    t.kutu(x, y + 5, 6, 7, 0);
    for (let k = 0; k < 7; k++) t.kutu(x + 6 + k, y + 5 - k, 1, 7 + k * 2, 0);
    if (a.sesAcik) {
      t.kalin(x + 17, y + 4, x + 17, y + 13, 0);
      t.kalin(x + 22, y + 1, x + 22, y + 16, 0);
    } else {
      t.kalin(x + 16, y + 4, x + 24, y + 13, 0);
      t.kalin(x + 24, y + 4, x + 16, y + 13, 0);
    }
  }

  /** Sağ alttaki bomba düğmesi ve üstündeki bomba sayısı. */
  private bombaHud(): void {
    const { t, d } = this;
    const b = bombaDugme(t.h);
    const var_ = d.bomba.adet > 0;
    t.daire(b.x, b.y, b.r, 0);
    t.daire(b.x, b.y, b.r - 3, var_ ? 255 : 128);
    t.halka(b.x, b.y, b.r - 6, var_ ? 213 : 100);
    // Bomba simgesi
    t.daire(b.x - 2, b.y + 3, 11, 0);
    t.kutu(b.x + 4, b.y - 11, 5, 6, 0);
    t.kalin(b.x + 8, b.y - 12, b.x + 13, b.y - 17, 0);
    if (var_) {
      const k = Math.floor(d.zaman * 10) % 2;
      t.daire(b.x + 14, b.y - 18 - k, 2, 0, ATES);
      t.vurgu(b.x + 14, b.y - 18 - k, AKKOR);
    }
    t.kutu(b.x - 7, b.y - 2, 2, 3, 254);
    t.kutu(b.x - 5, b.y - 4, 3, 2, 254);
    // Bomba sayısı: düğmenin üstünde küçük kutular; sıradaki dolarken yükselir
    const n = d.bomba.enCok;
    const x0 = Math.min(EK - 4 - n * 10, b.x - Math.round((n * 10 - 4) / 2));
    for (let i = 0; i < n; i++) {
      const x = x0 + i * 10;
      const y = b.y - b.r - 16;
      // Açık çerçeve + mürekkep kutu: koyu toprağın üstünde de sayılır
      // (eskiden dolu bomba siyah zeminde siyah kutuydu, görünmüyordu)
      t.kutu(x - 2, y - 2, 10, 14, 254);
      t.kutu(x - 1, y - 1, 8, 12, 0);
      const dolu = i < d.bomba.adet;
      t.kutu(x, y, 6, 10, dolu ? 0 : 170, dolu && d.guc.bomba > 0 ? KAN : 0);
      if (dolu) t.kutu(x + 1, y + 1, 1, 3, 254);
      if (i === d.bomba.adet) {
        const dolan = Math.round(d.bomba.dolum * 10);
        if (dolan > 0) t.kutu(x, y + 10 - dolan, 6, dolan, 85);
      }
    }
  }

  /** Süreli güçlendirmeler: can çubuklarının altında ad + kalan süre. */
  private gucHud(): void {
    const { t, d } = this;
    const liste: [string, number, number][] = [];
    if (d.guc.cift > 0) liste.push(['ÇİFT TOP', d.guc.cift, 22]);
    if (d.guc.hiz > 0) liste.push(['HIZ', d.guc.hiz, 22]);
    if (d.guc.bomba > 0) liste.push(['BOMBA', d.guc.bomba, 24]);
    let y = 58;
    for (const [ad, kalan, sure] of liste) {
      if (kalan >= 4 || Math.floor(d.zaman * 6) % 2 !== 0) {
        t.yazi(ad, 12, y, { olcek: 3, kenar: 255 });
        t.kutu(12, y + 18, Math.round((kalan / sure) * 76), 3, 0, KAN);
      }
      y += 26;
    }
  }

  /** O yanda ekranın dışında kalan düşman sayısı ve en yakınının sipere uzaklığı. */
  cepheBilgi(yan: number): { sayi: number; yakin: number } {
    const d = this.d;
    let sayi = 0;
    let yakin = 1e9;
    const say = (wx: number): void => {
      if (yanOf(wx) !== yan) return;
      const x = this.X(wx);
      if (x >= 0 && x <= EK) return;
      sayi++;
      yakin = Math.min(yakin, onMesafe(wx));
    };
    for (const s of d.askerler) if (!s.dost) say(s.x);
    for (const a of d.araclar) say(a.x);
    return { sayi, yakin };
  }

  /**
   * İki cephe düğmesi: ekranın dışında kalan düşmanlar için o kenarda ok ve
   * sayı, düğme gibi çerçeveli (dokununca helikopter o cepheye uçar). Sipere
   * yaklaşmışlarsa kırmızı ve yanıp söner.
   */
  private cepheHud(): void {
    const { t, d } = this;
    if (!d.oyunda || d.bitisNeden) return;
    for (const yan of [-1, 1]) {
      const { sayi, yakin } = this.cepheBilgi(yan);
      if (sayi === 0) continue;
      const tehlike = yakin < 130;
      const yanik = tehlike && Math.floor(d.zaman * 6) % 2 === 0;
      const r = cepheDugme(d.zemin * K, yan);
      // Düğme gövdesi: açık zemin, mürekkep çerçeve, altında gölge
      t.kutu(r.x + 2, r.y + 2, r.w, r.h, 0);
      t.kutu(r.x, r.y, r.w, r.h, 0, tehlike ? KAN : 0);
      t.kutu(r.x + 2, r.y + 2, r.w - 4, r.h - 4, yanik ? 213 : 254);
      const oy = r.y + 10;
      const ox = yan > 0 ? r.x + r.w - 7 : r.x + 7;
      // Ok başı (ucu kenara bakar)
      for (let k = 0; k < 11; k++) {
        const w = 11 - Math.abs(k - 5) * 2;
        t.kutu(yan > 0 ? ox - 11 : ox + 11 - w, oy + k, w, 1, 0, tehlike ? KAN : 0);
      }
      t.yazi(String(sayi), yan > 0 ? ox - 16 : ox + 16, r.y + 8, { hiza: yan > 0 ? 1 : -1, olcek: 3, vurgu: tehlike ? KAN : 0 });
    }
  }

  private hud(a: Arayuz): void {
    const { t, d } = this;
    t.ciz(SPR_SIMGE_ARAC[d.dn.tur] ?? SPR_SIMGE_HELI, 9, 15);
    this.cubuk(36, 14, d.heli.can / d.heli.enCan);
    t.ciz(SPR_SIMGE_SIPER, 10, 33);
    this.cubuk(36, 33, d.siperCan / 100);
    t.yazi(String(d.skor), EK - 10, 12, { hiza: 1, olcek: 4, kenar: 255 });
    if (d.seri > 1) {
      const kat = (1 + Math.min(d.seri - 1, 20) * 0.1).toFixed(1);
      t.yazi(`x${kat}`, EK - 46, 45, { hiza: 1, olcek: 3, kenar: 255, vurgu: KAN });
    }
    if (d.dalga > 0) t.yazi(`DALGA ${d.dalga}`, EK / 2 + 14, 15, { hiza: 0, olcek: 3, kenar: 255 });
    this.sesSimge(a);

    if (a.duyuru && a.duyuruT < 2.4 && (a.duyuruT > 0.4 || Math.floor(a.duyuruT * 14) % 2 === 0)) {
      this.sigdir(a.duyuru, EK / 2, Math.round(t.h * 0.26), { hiza: 0, olcek: 6, kenar: 255 });
    }
    // Uçak uyarısı: geleceği yükseklikte, geldiği kenarda
    if (d.jetUyari > 0 && Math.floor(d.zaman * 8) % 2 === 0) {
      const sagdan = d.jetUyariYan > 0;
      const ad = d.jetUyariTur === 1 ? 'PARAŞÜTÇÜ' : 'UÇAK';
      t.yazi(sagdan ? `< ${ad}` : `${ad} >`, sagdan ? EK - 10 : 10, this.Y(d.jetUyariY) - 8, { hiza: sagdan ? 1 : -1, olcek: 3, kenar: 255, vurgu: KAN });
    }
    this.cepheHud();
    // Ekran dışındaki sandık: kenarda ok
    for (const s of d.sandiklar) {
      const x = this.X(s.x);
      if (x >= 0 && x <= EK) continue;
      const sol = x < 0;
      const y = sinirla(this.Y(s.y) - 10, 80, t.h - 140);
      if (Math.floor(d.zaman * 5) % 2 === 0) t.yazi(sol ? '< SANDIK' : 'SANDIK >', sol ? 8 : EK - 8, y, { hiza: sol ? -1 : 1, olcek: 2, kenar: 255 });
    }
    if (a.ipucuT < 7 && a.durum === 'oyun') {
      const y = t.h - 62;
      t.yazi('SÜRÜKLE: UÇ', 12, y - 24, { olcek: 3, ton: 240, kenar: 0 });
      t.yazi('BOMBA: SAĞ ALT', 12, y, { olcek: 3, ton: 240, kenar: 0 });
      t.yazi('OK: ÖBÜR CEPHE', 12, y + 24, { olcek: 3, ton: 240, kenar: 0 });
    }
    this.bombaHud();
    this.gucHud();
  }

  private logo(y: number): void {
    const t = this.t;
    const olcek = 8;
    const adim = 6 * olcek;
    const toplam = LOGO.length * adim - olcek;
    const x0 = Math.round(EK / 2 - toplam / 2);
    for (const [ofs, ton] of [[4, 170], [0, 0]] as const) {
      LOGO.forEach((harf, n) => {
        harf.forEach((satir, gy) => {
          for (let gx = 0; gx < satir.length; gx++) {
            if (satir[gx] === '#') t.kutu(x0 + n * adim + gx * olcek + ofs, y + gy * olcek + ofs, olcek, olcek, ton);
          }
        });
      });
    }
    // Kurşun delikleri (çevresi çatlak) ve sızan kan
    for (let k = 0; k < 11; k++) {
      const px = x0 + 8 + Math.round(kes(k, 21) * (toplam - 16));
      const py = y + 5 + Math.round(kes(k, 22) * 46);
      t.daire(px, py, 2.2, 250);
      t.nokta(px + 3, py - 2, 250);
      t.nokta(px - 3, py + 1, 250);
    }
    const kx = x0 + adim * 2 + 4;
    const akis = 22 + Math.round(Math.sin(this.d.zaman * 1.5) * 4);
    for (let k = 0; k < akis; k++) {
      t.vurgu(kx, y + 56 + k, KAN);
      t.vurgu(kx + 1, y + 56 + k, KAN);
    }
    t.kutu(kx - 2, y + 56, 6, 2, 0, KAN);
    t.daire(kx + 0.5, y + 56 + akis, 2, 0, KAN);
    for (let k = 0; k < 10; k++) t.vurgu(kx + 19, y + 56 + k, KAN);
  }

  /**
   * Başlık. Okunabilirlik (kullanıcı isteği): logonun hemen altında yan yana
   * iki net düğme (OYNA vurgulu, HANGAR), altta düz siyah şerit üstünde aynı
   * boyda üç ipucu. Eskiden düğme helikopterin üstüne biniyor, ipuçları koyu
   * toprağın üstünde farklı boylarda duruyordu.
   */
  private baslik(a: Arayuz): void {
    const { t, d } = this;
    const y = Math.round(t.h * 0.2);
    this.logo(y);
    t.yazi('SİPERİ KORU', EK / 2, y + 92, { hiza: 0, olcek: 3, kenar: 255 });
    // OYNA: siyah zemin, beyaz yazı; altında yanıp sönen çizgi
    const h = hangarDugme(t.h, false);
    const ox = 12;
    const ow = h.x - 8 - ox;
    t.kutu(ox + 3, h.y + 3, ow, h.h, 85);
    t.kutu(ox, h.y, ow, h.h, 0);
    t.yazi('OYNA', ox + ow / 2, h.y + 12, { hiza: 0, olcek: 4, ton: 255 });
    if (Math.floor(d.zaman * 2) % 2 === 0) t.kutu(ox + 8, h.y + h.h - 6, ow - 16, 2, 255, KAN);
    this.hangarDugmeCiz(h, a.ap);
    // İpuçları: düz siyah şerit, hepsi aynı boyda ve iri (kısa cümleler)
    const sy = t.h - 96;
    t.kutu(0, sy, EK, 96, 0);
    t.kutu(0, sy, EK, 2, 255);
    t.yazi('SÜRÜKLE: UÇ', EK / 2, sy + 10, { hiza: 0, olcek: 3, ton: 255 });
    t.yazi('BOMBA: SAĞ ALT DÜĞME', EK / 2, sy + 32, { hiza: 0, olcek: 3, ton: 255 });
    t.yazi('OK: ÖBÜR CEPHEYE UÇ', EK / 2, sy + 54, { hiza: 0, olcek: 3, ton: 255 });
    if (a.rekor > 0) t.yazi(`REKOR ${a.rekor}`, EK / 2, sy + 78, { hiza: 0, olcek: 2, ton: 170 });
    this.sesSimge(a);
  }

  private sonuc(a: Arayuz): void {
    const { t, d } = this;
    const w = 320;
    const h = 344;
    const x = Math.round(EK / 2 - w / 2);
    const y = Math.round(t.h * 0.5 - h / 2);
    t.kutu(x + 7, y + 7, w, h, 64);
    t.kutu(x, y, w, h, 0);
    t.kutu(x + 3, y + 3, w - 6, h - 6, 255);
    t.cerceve(x + 8, y + 8, w - 16, h - 16, 0);
    let cy = y + 30;
    t.yazi(d.bitisNeden === 'siper' ? 'SİPER DÜŞTÜ' : 'DÜŞTÜN', EK / 2, cy, { hiza: 0, olcek: 4 });
    cy += 50;
    const satirlar: [string, string][] = [
      ['DALGA', String(d.dalga)],
      ['PİYADE', String(d.olu.piyade)],
      ['ARAÇ', String(d.olu.arac)],
      ['HAVA', String(d.olu.hava)],
    ];
    const gorunen = Math.floor(a.sonucT * 7);
    satirlar.forEach(([ad, deger], i) => {
      if (i > gorunen) return;
      t.yazi(ad, x + 44, cy, { olcek: 3 });
      t.yazi(deger, x + w - 44, cy, { hiza: 1, olcek: 3 });
      cy += 28;
    });
    if (gorunen >= satirlar.length) {
      cy = y + h - 140;
      for (let k = x + 36; k < x + w - 36; k += 4) t.kutu(k, cy, 2, 1, 0);
      t.yazi(String(d.skor), EK / 2, cy + 18, { hiza: 0, olcek: 7, vurgu: a.yeniRekor ? KAN : 0 });
      // Kazanılan araştırma puanı (kırmızı), altında rekor
      t.yazi(`+${a.kazanc} AP`, EK / 2, cy + 62, { hiza: 0, olcek: 3, vurgu: KAN });
      t.yazi(a.yeniRekor ? 'YENİ REKOR!' : `REKOR ${a.rekor}`, EK / 2, cy + 86, { hiza: 0, olcek: 2 });
    }
    if (a.sonucT > 1.6 && Math.floor(d.zaman * 1.6) % 2 === 0) t.yazi('DOKUN: YENİDEN', EK / 2, y + h - 32, { hiza: 0, olcek: 3 });
    if (a.sonucT > 1.2) this.hangarDugmeCiz(hangarDugme(t.h, true), a.ap); // panelin altında
  }

  private hangarDugmeCiz(r: { x: number; y: number; w: number; h: number }, ap: number): void {
    const t = this.t;
    t.kutu(r.x + 3, r.y + 3, r.w, r.h, 85);
    t.kutu(r.x, r.y, r.w, r.h, 0);
    t.kutu(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 255);
    if (r.w >= 170) {
      // Geniş (sonuç ekranı): ad solda, puan sağda
      t.yazi('HANGAR', r.x + 12, r.y + Math.round((r.h - 15) / 2), { olcek: 3 });
      t.yazi(`AP ${ap}`, r.x + r.w - 12, r.y + Math.round((r.h - 10) / 2), { olcek: 2, hiza: 1, ton: 85 });
    } else {
      // Dar (başlık): ad üstte, puan altında
      t.yazi('HANGAR', r.x + r.w / 2, r.y + 8, { hiza: 0, olcek: 3 });
      t.yazi(`AP ${ap}`, r.x + r.w / 2, r.y + 28, { hiza: 0, olcek: 2, ton: 85 });
    }
  }
}

void [M_BOMBA, M_HAVAN, P_KAN];
