/**
 * Simülasyon denetimleri: oyun bozulmadan döner, aynı tohum aynı sonucu
 * verir, basit bir pilot birkaç dalga dayanır, hiç oynamayan kaybeder.
 */
import { describe, expect, it } from 'vitest';
import { Dunya, G_MAYIN, G_SANDIK } from './dunya';

const ADIM = 1 / 60;

/** scripts/kayit.mjs'teki pilotla aynı mantık. */
function pilot(d: Dunya): void {
  const h = d.heli;
  // İki cephe: sipere en yakın düşmanın siper tarafında, 50 birim geride durur
  let on = 1e9;
  for (const s of d.askerler) if (!s.dost && Math.abs(s.x - 480) < Math.abs(on - 480)) on = s.x;
  for (const a of d.araclar) if (Math.abs(a.x - 480) < Math.abs(on - 480)) on = a.x;
  let tx = on < 1e8 ? Math.max(215, Math.min(745, on - Math.sign(on - 480) * 50)) : 480;
  let ty = d.zemin - 88 + Math.sin(d.zaman * 1.7) * 28;
  for (const f of d.flaklar) {
    if (Math.hypot(f.x - h.x, f.y - h.y) < 40) {
      tx += h.x < f.x ? -50 : 50;
      ty += h.y < f.y ? -30 : 30;
    }
  }
  for (const m of d.mermiler) {
    if (m.tip < 2) continue;
    const dx = h.x - m.x;
    const dy = h.y - m.y;
    if (Math.hypot(dx, dy) < 60 && dx * m.vx + dy * m.vy > 0) ty += dy > 0 ? 26 : -26;
  }
  if (d.bomba.adet > 0) {
    const dusme = Math.sqrt((2 * Math.max(10, d.yerY(h.x) - h.y)) / 280);
    const bx = h.x + h.vx * 0.55 * dusme;
    let yakin = 0;
    for (const s of d.askerler) if (!s.dost && s.x > 62 && s.x < 898 && Math.abs(s.x - bx) < 14) yakin++;
    for (const a of d.araclar) if (a.x > 62 && a.x < 898 && Math.abs(a.x - bx) < 16) yakin += 3;
    if (yakin >= 2) d.bombaBirak();
  }
  d.surukle((tx - h.hx) * 0.2, (ty - h.hy) * 0.2);
}

/** Helikopteri bir noktanın üstüne koyup bombanın yere varmasını bekler. */
function bombala(d: Dunya, x: number, adet: number): void {
  for (let n = 0; n < adet; n++) {
    d.heli.x = d.heli.hx = x;
    d.heli.vx = 0;
    d.bomba.adet = 3;
    expect(d.bombaBirak()).toBe(true);
    for (let i = 0; i < 90; i++) {
      d.heli.x = d.heli.hx = x;
      d.heli.vx = 0;
      d.heli.can = 100;
      d.adim(ADIM);
    }
  }
}

function oyna(tohum: number, oyuncu: (d: Dunya) => void, enCok = 400): Dunya {
  const d = new Dunya(566, tohum);
  d.basla();
  for (let i = 0; i < enCok / ADIM && !d.bitti; i++) {
    oyuncu(d);
    d.adim(ADIM);
    d.olaylar.length = 0;
    if (i % 300 === 0) {
      expect(Number.isFinite(d.heli.x + d.heli.y)).toBe(true);
      for (const s of d.askerler) expect(Number.isFinite(s.x + s.y)).toBe(true);
      for (const b of d.bezler) expect(Number.isFinite(b.x[0] + b.y[0])).toBe(true);
      expect(d.parcalar.length).toBeLessThan(1000);
    }
  }
  return d;
}

describe('BARUT simülasyonu', () => {
  it('basit pilot birkaç dalga dayanır, sonunda oyun biter', () => {
    for (const tohum of [1, 2, 3]) {
      const d = oyna(tohum, pilot);
      expect(d.bitti, `tohum ${tohum}`).toBe(true);
      expect(d.dalga, `tohum ${tohum} dalga`).toBeGreaterThanOrEqual(3);
      expect(d.olu.piyade).toBeGreaterThan(40);
      expect(d.skor).toBeGreaterThan(800);
    }
  });

  it('aynı tohum aynı oyunu verir', () => {
    const a = oyna(42, pilot);
    const b = oyna(42, pilot);
    expect(a.skor).toBe(b.skor);
    expect(a.olu).toEqual(b.olu);
    expect(a.zaman).toBe(b.zaman);
  });

  it('hiç oynamayan kaybeder', () => {
    const d = oyna(5, () => {});
    expect(d.bitti).toBe(true);
    expect(d.bitisNeden).not.toBe('');
  });

  it('bomba toprağı kazar: sandık çıkar, üstünde bekleyen helikopter halatla alır', () => {
    const d = new Dunya(566, 11);
    d.basla();
    const g = d.gomuler.find((k) => k.tip === G_SANDIK)!;
    const once = d.yerY(g.x);
    bombala(d, g.x, 3);
    expect(d.yerY(g.x)).toBeGreaterThan(once + 8);
    expect(d.gomuler.includes(g)).toBe(false);
    // Helikopter üstünde beklediği için sandık halatla çekilip alınır
    expect(d.sandiklar.length).toBe(0);
    expect(d.guc.cift + d.guc.hiz + d.guc.bomba).toBeGreaterThan(15);
  });

  it('üstü kazılan mayın patlar ve üstündeki askerleri öldürür', () => {
    const d = new Dunya(566, 12);
    d.basla();
    d.binalar.length = 0; // bomba binaya çarpmasın
    // En sığ mayın (derindekine dört bomba yetmez)
    const m = d.gomuler.filter((k) => k.tip === G_MAYIN).sort((a, b) => a.y - d.yerY(a.x) - (b.y - d.yerY(b.x)))[0];
    const mayinSayisi = d.gomuler.filter((k) => k.tip === G_MAYIN).length;
    bombala(d, m.x, 4);
    expect(d.gomuler.includes(m)).toBe(false);
    expect(d.gomuler.filter((k) => k.tip === G_MAYIN).length).toBeLessThan(mayinSayisi + 1);
    // Mayın çukuru bombanınkinden derin
    expect(d.yerY(m.x)).toBeGreaterThan(d.zemin + 20);
  });

  it('altı oyulan ceset uyanıp düşer; cesetler zamanla yığına karışır', () => {
    const d = new Dunya(566, 14);
    d.basla();
    d.ara = 99; // dalga gelmesin
    d.binalar.length = 0; // roketler binayı yıkıp içindekileri saçmasın
    // Bir asker koy, öldür, cesedin durmasını bekle
    const yer0 = d.yerY(700);
    d.askerler.push({ x: 700, y: yer0, tip: 0, dost: false, durum: 0, t: 0, faz: 0, sayac: 9, hiz: 0, menzil: 0, nisanAci: 0, hedef: 0, yon: -1, kilik: 0, yukseklik: 0, seri: 0, rol: 0, atis: 0, engelli: false });
    d.patlat(700, yer0 - 30, 4, true, 0); // öldürmeyecek kadar uzak; cesedi mermiyle yapalım
    d.mermiler.push({ tip: 0, x: 696, y: yer0 - 8, vx: 300, vy: 0, omur: 1, yas: 0, hedef: null });
    for (let i = 0; i < 4 / ADIM; i++) d.adim(ADIM);
    expect(d.bezler.length).toBe(1);
    const b = d.bezler[0];
    expect(b.uyku).toBe(true);
    const yOnce = b.y[2];
    // Altını oy
    d.patlat(b.x[2], d.yerY(b.x[2]) - 1, 25, true, 5, true);
    expect(b.uyku).toBe(false);
    for (let i = 0; i < 2 / ADIM; i++) d.adim(ADIM);
    expect(b.y[2]).toBeGreaterThan(yOnce + 5);
    // Yeterince bekleyince zemine karışır ve zemini yükseltir
    const x = Math.round(b.x[2]);
    const yerOnce = d.yerY(x);
    for (let i = 0; i < 9 / ADIM; i++) d.adim(ADIM);
    expect(d.bezler.length).toBe(0);
    expect(d.yerY(x)).toBeLessThan(yerOnce);
    expect(d.les[x]).toBeGreaterThan(0);
  });

  it('derin çukur aracı durdurur; köprücü köprü kurar; köprü bombayla çöker', () => {
    const d = new Dunya(566, 21);
    d.basla();
    d.ara = 999;
    d.binalar.length = 0;
    d.heli.x = d.heli.hx = 480; // uzakta dursun, ateş etmesin
    // Sağ cephede 720 civarına derin bir çukur aç
    for (let k = 0; k < 4; k++) d.patlat(720, d.yerY(720) - 1, 25, true, 0, true);
    expect(d.yerY(720)).toBeGreaterThan(d.zemin + 30);
    d.araclar.push({ tip: 3, x: 790, y: d.yerY(790), can: 12, enCan: 12, dur: 600, sayac: 99, nisanT: 0, namlu: 0.2, yuk: 0, t: 0, sars: 0, engelli: false });
    const tank = d.araclar[0];
    for (let i = 0; i < 8 / ADIM; i++) {
      d.heli.can = 100;
      d.adim(ADIM);
    }
    expect(tank.engelli).toBe(true);
    expect(tank.x).toBeGreaterThan(730);
    // Köprücü gelir, köprü kurar, tank geçer
    for (let i = 0; i < 40 / ADIM && tank.x > 700; i++) {
      d.heli.can = 100;
      d.siperCan = 100;
      d.adim(ADIM);
    }
    expect(d.kopruler.length).toBe(1);
    expect(tank.x).toBeLessThanOrEqual(700);
    // Tank köprünün üstündeyken köprüyü vur
    const k = d.kopruler[0];
    tank.x = (k.x0 + k.x1) / 2;
    d.adim(ADIM);
    expect(d.yerY(tank.x) - tank.y).toBeGreaterThan(7);
    d.patlat(tank.x, tank.y + 4, 25, true, 9, true);
    expect(d.kopruler.length).toBe(0);
    expect(d.araclar.includes(tank)).toBe(false);
  });

  it('derin çukur askeri de durdurur; köprü kurulunca geçer (sol cephe, sağa yürüyüş)', () => {
    const d = new Dunya(566, 23);
    d.basla();
    d.ara = 999;
    d.binalar.length = 0;
    d.heli.x = d.heli.hx = 480;
    for (let k = 0; k < 4; k++) d.patlat(240, d.yerY(240) - 1, 25, true, 0, true);
    d.askerler.push({ x: 170, y: d.yerY(170), tip: 0, dost: false, durum: 0, t: 0, faz: 0, sayac: 99, hiz: 30, menzil: 40, nisanAci: 0, hedef: 0, yon: 1, kilik: 0, yukseklik: 0, seri: 0, rol: 0, atis: 0, engelli: false });
    const s = d.askerler[d.askerler.length - 1];
    for (let i = 0; i < 8 / ADIM; i++) {
      d.heli.can = 100;
      d.adim(ADIM);
    }
    expect(s.engelli).toBe(true);
    expect(s.x).toBeLessThan(230);
    expect(d.yerY(s.x)).toBeLessThan(d.zemin + 20); // çukura inmedi
    // Yalnız asker bekliyor olsa da köprücü gelir; köprüden sonra asker geçer
    for (let i = 0; i < 45 / ADIM && s.x < 262; i++) {
      d.heli.can = 100;
      d.siperCan = 100;
      s.sayac = 99; // ateş etmek için durmasın
      d.adim(ADIM);
    }
    expect(d.kopruler.length).toBe(1);
    expect(s.x).toBeGreaterThanOrEqual(262);
  });

  it('iki cephe: 1. dalga sağdan, 2. dalga soldan gelir; siperi kimse geçemez', () => {
    const d = new Dunya(566, 31);
    d.basla();
    const yanlar = new Map<number, Set<number>>();
    for (let i = 0; i < 75 / ADIM && d.dalga < 3; i++) {
      d.heli.can = 100;
      d.siperCan = 100;
      d.adim(ADIM);
      d.olaylar.length = 0;
      for (const s of d.askerler) {
        if (s.dost) continue;
        if (!yanlar.has(d.dalga)) yanlar.set(d.dalga, new Set());
        yanlar.get(d.dalga)!.add(s.x > 480 ? 1 : -1);
        // Siperin içine giren olmaz
        expect(Math.abs(s.x - 480)).toBeGreaterThan(60);
      }
      // Dalgayı çabuk bitir: düşmanları sil
      if (d.askerler.some((s) => !s.dost) && i % 600 === 599) {
        d.askerler = d.askerler.filter((s) => s.dost);
        d.araclar.length = 0;
        for (const b of d.binalar) b.asker = 0;
      }
    }
    expect([...yanlar.get(1)!]).toEqual([1]);
    expect(yanlar.get(2)!.has(-1)).toBe(true);
  });

  it('sahadan gelen askerler binaya girer; boş bina ateş etmez', () => {
    const d = new Dunya(566, 41);
    d.basla();
    d.ara = 999;
    d.heli.x = d.heli.hx = 640;
    const b = d.binalar[2]; // sağ cephedeki ev (620)
    // Boşken ateş etmez
    for (let i = 0; i < 4 / ADIM; i++) {
      d.heli.can = 100;
      d.adim(ADIM);
    }
    expect(d.mermiler.filter((m) => m.tip === 2).length).toBe(0);
    expect(d.heli.can).toBe(100);
    // İlk dalgada kimse girmez (öğrenme dalgası: keşif helikopteri binayı yıkamaz)
    d.heli.x = d.heli.hx = 200;
    d.dalga = 1;
    d.askerler.push({ x: b.x + b.kapi + 4, y: d.zemin, tip: 0, dost: false, durum: 0, t: 0, faz: 0, sayac: 99, hiz: 30, menzil: 40, nisanAci: 0, hedef: 0, yon: -1, kilik: 5, yukseklik: 0, seri: 0, rol: 0, atis: 0, engelli: false });
    for (let i = 0; i < 1 / ADIM; i++) d.adim(ADIM);
    expect(b.asker).toBe(0);
    for (let i = d.askerler.length - 1; i >= 0; i--) if (!d.askerler[i].dost) d.askerler.splice(i, 1);
    // Kapının sağından yürüyen tüfekçiler: bir kısmı girer, en çok 3
    d.dalga = 2;
    for (let k = 0; k < 12; k++) {
      d.askerler.push({ x: b.x + b.kapi + 6 + k * 3, y: d.zemin, tip: 0, dost: false, durum: 0, t: 0, faz: 0, sayac: 99, hiz: 30, menzil: 40, nisanAci: 0, hedef: 0, yon: -1, kilik: k * 37 + 5, yukseklik: 0, seri: 0, rol: 0, atis: 0, engelli: false });
    }
    const once = d.dusmanSayisi();
    for (let i = 0; i < 3 / ADIM; i++) {
      d.heli.can = 100;
      for (const s of d.askerler) s.sayac = 99;
      d.adim(ADIM);
    }
    expect(b.asker).toBeGreaterThan(0);
    expect(b.asker).toBeLessThanOrEqual(3);
    expect(d.dusmanSayisi()).toBe(once); // içeridekiler de sayılır
  });

  it('ustalar hasarlı binayı onarır; düşman yaklaşınca kaçar', () => {
    const d = new Dunya(566, 51);
    d.basla();
    d.ara = 999;
    d.dalga = 2; // ilk dalgada binaya girilmez
    d.heli.x = d.heli.hx = 300;
    const b = d.binalar[2];
    const mx = b.x + 24;
    d.patlat(mx + 8, d.zemin - 22, 24, true, 3);
    d.patlat(mx - 6, d.zemin - 6, 22, true, 3, true); // temelin altını da oyar
    for (let i = 0; i < 2 / ADIM; i++) d.adim(ADIM);
    expect(d.hasarli(b)).toBe(true);
    const gonder = (): void => (d as unknown as { ustaGonder(): void }).ustaGonder();
    gonder();
    const ustalar = (): number => d.askerler.filter((s) => s.dost && s.rol >= 4).length;
    expect(ustalar()).toBe(2);
    gonder(); // aynı cepheye ikinci ekip çıkmaz
    expect(ustalar()).toBe(2);
    for (let i = 0; i < 25 / ADIM && (d.hasarli(b) || ustalar() > 0); i++) {
      d.heli.can = 100;
      d.adim(ADIM);
    }
    expect(d.hasarli(b)).toBe(false);
    expect(Array.from(b.h)).toEqual(Array.from(b.sablon));
    // Yeniden örülen hücreler bir kat sağlamdır (canı 3), dokunulmayanlar eskisi gibi
    expect(Array.from(b.kat).some((v) => v === 1)).toBe(true);
    expect(Array.from(b.kat).some((v) => v === 0)).toBe(true);
    expect(Array.from(b.kabuk).every((v, i) => !b.sablon[i] || v === 2 + b.kat[i])).toBe(true);
    expect(ustalar()).toBe(0); // işi bitirip üsse döndüler
    // Onarılan binaya yeniden girilebilir
    d.askerler.push({ x: b.x + b.kapi + 1, y: d.zemin, tip: 0, dost: false, durum: 0, t: 0, faz: 0, sayac: 99, hiz: 30, menzil: 40, nisanAci: 0, hedef: 0, yon: -1, kilik: 0, yukseklik: 0, seri: 0, rol: 0, atis: 0, engelli: false });
    for (let i = 0; i < 1 / ADIM; i++) d.adim(ADIM);
    expect(b.asker).toBe(1);
    // İçinde düşman olan binaya usta çıkmaz; hasarlı öteki binaya çıkar ama düşman görünce kaçar
    const b2 = d.binalar[3];
    d.patlat(b2.x + 20, d.zemin - 20, 24, true, 3);
    for (let i = 0; i < 2 / ADIM; i++) d.adim(ADIM);
    gonder();
    expect(ustalar()).toBe(2);
    // Düşman aracı (dostlar araca ateş etmez, yerinde kalır)
    d.araclar.push({ tip: 3, x: 640, y: d.zemin, can: 12, enCan: 12, dur: 640, sayac: 99, nisanT: 0, namlu: 0.2, yuk: 0, t: 0, sars: 0, engelli: false });
    for (let i = 0; i < 0.5 / ADIM; i++) d.adim(ADIM);
    expect(d.askerler.filter((s) => s.dost && s.rol >= 4).every((s) => s.seri === 3)).toBe(true);
  });

  it('penceredeki asker bina yıkılmadan vurulur; bina sonra kademeli çöker', () => {
    const d = new Dunya(566, 22);
    d.basla();
    d.ara = 999;
    const b = d.binalar[0];
    expect(b.asker).toBe(0); // binalar boş başlar
    const ilk = b.h.filter((v) => v > 0).length;
    const dolu = (): number => b.h.filter((v) => v > 0 && v !== 5).length;
    const xy = (i: number): [number, number] => {
      const cx = b.x + ((i % b.sutun) + 0.5) * 4;
      return [cx, d.yerY(cx) - (Math.floor(i / b.sutun) + 0.5) * 4];
    };
    b.asker = 2;
    d.adim(ADIM); // nöbetçiler pencerelere yerleşir
    expect(b.nobet.length).toBe(2);
    // Pencereye tek roket: oradaki asker gider, öteki ve bina kalır
    const [px, py] = xy(b.nobet[0]);
    d.patlat(px, py, 21, true, 4);
    expect(b.asker).toBe(1);
    expect(d.olu.piyade).toBe(1);
    expect(dolu()).toBeGreaterThan(ilk * 0.85);
    // Cephesi dökülen hücre yerinde durur ama içi açılmıştır
    expect(Array.from(b.kabuk).filter((v, i) => b.h[i] > 0 && b.h[i] !== 5 && v === 0).length).toBeGreaterThan(0);
    // Top mermisi pencereden girer: öteki nöbetçi de bina yıkılmadan vurulur
    const [qx, qy] = xy(b.nobet[0]);
    const once = dolu();
    for (let k = 0; k < 400 && b.asker > 0; k++) {
      d.mermiler.push({ tip: 0, x: qx - 12, y: qy - 6, vx: 400, vy: 200, omur: 0.3, yas: 0, hedef: null });
      d.heli.can = 100;
      d.adim(ADIM);
    }
    expect(b.asker).toBe(0);
    expect(d.olu.piyade).toBe(2);
    expect(dolu()).toBe(once);
    // Deliğin üstü hemen çökmez (lento); taşıyıcı gidince bina çöker
    const mx = b.x + (b.sutun * 4) / 2;
    b.asker = 1;
    d.adim(ADIM);
    for (let k = 0; k < 14 && !b.coktu; k++) d.patlat(mx + ((k % 4) - 1.5) * 10, d.yerY(mx) - 6 - (k % 2) * 8, 25, true, 5);
    expect(b.coktu).toBe(true);
    expect(dolu()).toBeLessThan(ilk * 0.45);
    expect(b.asker).toBe(0);
    // Havada asılı hücre kalmaz: her sağlam hücre taşıyıcıya en çok 2 hücre uzakta
    for (let i = b.sutun; i < b.h.length; i++) {
      if (!b.h[i] || b.h[i] === 5) continue;
      const c = i % b.sutun;
      let tasiyan = false;
      for (let e = -2; e <= 2; e++) {
        const j = i - b.sutun + e;
        if (c + e >= 0 && c + e < b.sutun && b.h[j] > 0 && b.h[j] !== 5 && (e === 0 || (b.h[i + e] > 0 && b.h[i + e] !== 5))) tasiyan = true;
      }
      expect(tasiyan).toBe(true);
    }
  });

  it('zincirleme mayın ve sandık çıkışı diziyi bozmaz', () => {
    // Oynanış testinde yakalandı: mayın patlarken krater başka gömüleri de
    // çıkarıp diziyi kısaltıyor, döngü olmayan elemana bakıyordu.
    for (const tohum of [1, 2, 3, 4]) {
      const d = new Dunya(566, tohum);
      d.basla();
      d.ara = 999;
      for (let tur = 0; tur < 6; tur++) {
        for (const g of [...d.gomuler]) d.patlat(g.x, d.yerY(g.x) - 1, 25, true, 0, true);
        for (let i = 0; i < 60; i++) {
          d.heli.can = 100;
          d.adim(ADIM);
        }
      }
      expect(d.gomuler.length).toBeLessThan(6);
    }
  });

  it('cephe geçişi: helikopter öbür cephedeki düşmanın önüne 2 saniyede varır; sürüklemek iptal eder', () => {
    const d = new Dunya(566, 61);
    d.basla();
    d.ara = 999;
    d.heli.x = d.heli.hx = 250; // sol cephede
    d.araclar.push({ tip: 3, x: 700, y: d.zemin, can: 12, enCan: 12, dur: 700, sayac: 99, nisanT: 0, namlu: 0.2, yuk: 0, t: 0, sars: 0, engelli: false });
    expect(d.cepheyeGit(1)).toBe(true);
    for (let i = 0; i < 2 / ADIM; i++) {
      d.heli.can = 100;
      d.adim(ADIM);
    }
    // Tankın siper tarafında, 45 birim geride
    expect(Math.abs(d.heli.x - 655)).toBeLessThan(25);
    expect(d.heli.gecis).toBe(0);
    // Geçiş sırasında sürüklemek denetimi geri verir
    expect(d.cepheyeGit(-1)).toBe(true);
    for (let i = 0; i < 0.4 / ADIM; i++) d.adim(ADIM);
    expect(d.heli.gecis).toBe(-1);
    d.surukle(5, 0);
    expect(d.heli.gecis).toBe(0);
  });

  it('3. dalga iki yarıdır: önce bir yan, haber verilir, sonra öbür yan', () => {
    const d = new Dunya(566, 62);
    d.basla();
    const sira: number[] = [];
    let haber = 0;
    for (let i = 0; i < 140 / ADIM && d.dalga < 4; i++) {
      d.heli.can = 100;
      d.siperCan = 100;
      const once = new Set(d.askerler);
      d.adim(ADIM);
      for (const o of d.olaylar) if (o.tip === 'cephe' && d.dalga === 3) haber++;
      d.olaylar.length = 0;
      if (d.dalga === 3) for (const s of d.askerler) if (!s.dost && !once.has(s) && s.rol < 4 && Math.abs(s.x - 480) > 400) sira.push(s.x > 480 ? 1 : -1);
      // Önceki dalgaları çabuk bitir
      if (d.dalga < 3 && i % 240 === 239) {
        d.askerler = d.askerler.filter((s) => s.dost);
        d.araclar.length = 0;
        for (const b of d.binalar) b.asker = 0;
      }
      if (d.dalga === 3 && i % 600 === 599) {
        d.askerler = d.askerler.filter((s) => s.dost);
        d.araclar.length = 0;
        for (const b of d.binalar) b.asker = 0;
      }
    }
    expect(haber).toBe(1);
    // Yan yalnız bir kez değişir
    let degisim = 0;
    for (let i = 1; i < sira.length; i++) if (sira[i] !== sira[i - 1]) degisim++;
    expect(sira.length).toBeGreaterThan(8);
    expect(degisim).toBe(1);
  });

  it('bomba sayısı sınırlıdır ve zamanla dolar', () => {
    const d = new Dunya(566, 13);
    d.basla();
    expect(d.bombaBirak()).toBe(true);
    expect(d.bombaBirak()).toBe(true);
    expect(d.bombaBirak()).toBe(true);
    expect(d.bombaBirak()).toBe(false);
    for (let i = 0; i < 3 / ADIM; i++) {
      d.heli.can = 100;
      d.adim(ADIM);
    }
    expect(d.bomba.adet).toBeGreaterThanOrEqual(1);
  });

  it('patlama zemini oyar ama siperin altını oymaz', () => {
    const d = new Dunya(566, 9);
    d.basla();
    const once = d.yerY(700);
    const siper = d.yerY(480);
    d.patlat(700, once - 2, 24, true, 3);
    d.patlat(480, siper - 2, 24, true, 3);
    d.patlat(430, siper - 2, 24, true, 3);
    expect(d.yerY(700)).toBeGreaterThan(once);
    expect(d.yerY(480)).toBe(siper);
    expect(d.yerY(430)).toBe(siper);
  });

  it('enkazdan mürettebat çıkar: tanktan yanan asker, kamyondan sağ atlayanlar', () => {
    type Ic = {
      dogur(tip: number, sira: number, yan: number): void;
      aracHasar(i: number, hasar: number): void;
      araclar: { x: number; yuk: number }[];
      askerler: { dost: boolean; durum: number; x: number }[];
      bezler: unknown[];
      kuyruk: unknown[];
    };
    let yanan = 0;
    let sag = 0;
    for (let tohum = 1; tohum <= 12; tohum++) {
      // Tank (tip 3): yanan mürettebat yarım saniye sonra çıkar, 2,3 sn koşup düşer
      const d = new Dunya(566, tohum);
      const ic = d as unknown as Ic;
      d.basla();
      ic.kuyruk.length = 0;
      ic.dogur(3, 0, 1);
      ic.araclar[0].x = 760;
      const skor = d.skor;
      ic.aracHasar(0, 999);
      expect(ic.askerler.filter((s) => !s.dost).length).toBe(0);
      for (let i = 0; i < 0.6 / ADIM; i++) d.adim(ADIM);
      const cikan = ic.askerler.filter((s) => !s.dost);
      expect(cikan.length).toBeLessThanOrEqual(1);
      if (cikan.length) {
        yanan++;
        expect(cikan[0].durum).toBe(3);
        const olen = cikan[0];
        for (let i = 0; i < 3 / ADIM; i++) d.adim(ADIM);
        expect(ic.askerler.includes(olen)).toBe(false); // kendiliğinden düşer
      }
      expect(d.skor).toBeGreaterThan(skor);

      // Kamyon (tip 2): 5 kişiden sağ kalan + savrulan = 5
      const k = new Dunya(566, tohum + 100);
      const kc = k as unknown as Ic;
      k.basla();
      kc.kuyruk.length = 0;
      kc.dogur(2, 0, 1);
      kc.araclar[0].x = 760;
      const bez = kc.bezler.length;
      kc.aracHasar(0, 999);
      const kalan = kc.askerler.filter((s) => !s.dost);
      expect(kalan.length + (kc.bezler.length - bez)).toBe(5);
      for (const s of kalan) expect(s.x).toBeGreaterThan(760); // geldikleri yana atlarlar
      sag += kalan.length;
    }
    expect(yanan).toBeGreaterThan(2);
    expect(yanan).toBeLessThan(11);
    expect(sag).toBeGreaterThan(6);
    expect(sag).toBeLessThan(32);
  });

  it('paraşütçü: serbest düşüş, açılma, yırtılan paraşüt', () => {
    type P = { dost: boolean; durum: number; seri: number; x: number; y: number; pvy?: number };
    const d = new Dunya(566, 33);
    const ic = d as unknown as { dogur(tip: number, sira: number, yan: number): void; askerler: P[]; kuyruk: unknown[] };
    d.basla();
    ic.kuyruk.length = 0;
    ic.askerler = ic.askerler.filter((s) => s.dost);
    d.heli.x = 300;
    ic.dogur(13, 0, 1);
    const inen = (): P[] => ic.askerler.filter((s) => !s.dost && s.durum === 4);
    // İlk atlayan önce serbest düşer (hızlanır), sonra paraşütü açılır ve yavaşlar
    let enHiz = 0;
    for (let i = 0; i < 12 / ADIM && !inen().some((s) => s.seri === 1 && (s.pvy ?? 99) < 40); i++) {
      ic.kuyruk.length = 0;
      d.adim(ADIM);
      for (const s of inen()) if (s.seri === 0) enHiz = Math.max(enHiz, s.pvy ?? 0);
    }
    expect(enHiz).toBeGreaterThan(60);
    const s = inen().find((o) => o.seri === 1)!;
    expect(s).toBeTruthy();
    // Uzağındaki patlama dokunmaz, havadaki asker yere ışınlanmaz
    const y0 = s.y;
    d.patlat(s.x + 60, s.y, 20, true, 4);
    expect(s.durum).toBe(4);
    expect(s.seri).toBe(1);
    expect(Math.abs(s.y - y0)).toBeLessThan(1);
    // Kubbesinin yanındaki patlama paraşütü yırtar: hızlanarak düşer ve yere çakılıp ölür
    const once = d.olu.piyade;
    d.patlat(s.x + 20, s.y - 36, 16, true, 4);
    expect(s.seri).toBe(3);
    for (let i = 0; i < 6 / ADIM && ic.askerler.includes(s); i++) {
      ic.kuyruk.length = 0;
      d.adim(ADIM);
    }
    expect(ic.askerler.includes(s)).toBe(false);
    expect(d.olu.piyade).toBeGreaterThan(once);
  });

  it('paraşütçü uçağı dört asker bırakır; süzülerek inip yürürler', () => {
    type Ic = {
      dogur(tip: number, sira: number, yan: number): void;
      havalar: { tip: number; yuk: number; x: number }[];
      askerler: { dost: boolean; durum: number; x: number; y: number }[];
      kuyruk: { tip: number }[];
      dalgaBaslat(): void;
      dalga: number;
    };
    const d = new Dunya(566, 21);
    const ic = d as unknown as Ic;
    d.basla();
    ic.kuyruk.length = 0;
    ic.askerler = ic.askerler.filter((s) => s.dost);
    d.heli.x = 300; // öbür cephede: karışmasın
    ic.dogur(13, 0, 1);
    expect(ic.havalar.length).toBe(1);
    let havada = 0;
    let enYuksek = 1e9;
    for (let i = 0; i < 16 / ADIM; i++) {
      d.heli.can = 100;
      d.siperCan = 100;
      ic.kuyruk.length = 0;
      d.adim(ADIM);
      const inen = ic.askerler.filter((s) => !s.dost && s.durum === 4);
      havada = Math.max(havada, inen.length);
      for (const s of inen) enYuksek = Math.min(enYuksek, s.y);
    }
    expect(havada).toBe(4);
    expect(enYuksek).toBeLessThan(120); // yüksekten atladılar
    // Uçak öbür kenardan çıktı; inenler sağ cephede, yerde
    expect(ic.havalar.filter((h) => h.tip === 13).length).toBe(0);
    expect(ic.askerler.filter((s) => !s.dost && s.durum === 4).length).toBe(0);

    // 4. dalgadan önce gelmez, 4. dalgada bir tane
    const k = new Dunya(566, 5);
    const kc = k as unknown as Ic;
    k.basla();
    for (let n = 1; n <= 4; n++) {
      kc.dalga = n - 1;
      kc.dalgaBaslat();
      expect(kc.kuyruk.filter((q) => q.tip === 13).length).toBe(n >= 4 ? 1 : 0);
    }
  });
});
