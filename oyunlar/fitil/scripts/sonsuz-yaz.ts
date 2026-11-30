/**
 * Sonsuz Şenlik bölümlerini üretip JSON olarak yazar (ölçüm için):
 *   npx tsx scripts/sonsuz-yaz.ts <klasör> 1-40        (ya da: 1 2 5 61-65)
 *   npm run dogrula -- --dosya <klasör> --tohum 40 --acemi --acemi-tohum 40
 * Her bölüm için üretim süresi, denenen aday sayısı ve içerik özeti basılır;
 * başta 600 adayın statik geçerliliği sayılır. Üretici: src/levels/uretici.ts.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { adayBolum, sonsuzUret, sonsuzZorluk } from '../src/levels/uretici';
import { bolumDogrula } from '../src/levels/dogrulayici';

const [dir, ...parcalar] = process.argv.slice(2);
if (!dir || !parcalar.length) {
  console.error('kullanım: npx tsx scripts/sonsuz-yaz.ts <klasör> <n | a-b> …');
  process.exit(2);
}
mkdirSync(dir, { recursive: true });
const ns: number[] = [];
for (const p of parcalar) {
  const [a, b = a] = p.split('-').map(Number);
  for (let n = a; n <= b; n++) ns.push(n);
}

let gecerli = 0;
const hatalar = new Map<string, number>();
for (let k = 0; k < 600; k++) {
  const n = 1 + (k % 30);
  const e = bolumDogrula(adayBolum((777 + k * 104729) >>> 0, 1_000_000 + n, 'sonsuz', sonsuzZorluk(n)));
  if (!e.length) gecerli++;
  else {
    const ad = e[0].replace(/\(.*?\)|\d+/g, '#');
    hatalar.set(ad, (hatalar.get(ad) ?? 0) + 1);
  }
}
console.log(`statik geçerli aday: ${gecerli}/600`, [...hatalar]);

for (const n of ns) {
  const t0 = Date.now();
  const g = sonsuzUret(n);
  let r = g.next();
  let aday = 0;
  while (!r.done) {
    aday = r.value.aday;
    r = g.next();
  }
  const v = r.value;
  writeFileSync(`${dir}/s${String(n).padStart(3, '0')}.json`, JSON.stringify(v));
  const hedef = v.hedefler.map((x) => `${x.tur}${'renk' in x ? ':' + x.renk : ''}${'adet' in x ? '×' + x.adet : ''}`).join(' + ');
  console.log(`${n}\t${Date.now() - t0} ms\taday ${aday + 1}\t${v.w}×${v.h}\thamle ${v.hamle}\t${hedef}${v.havaOlaylari ? ' [' + v.havaOlaylari[0].tur + ']' : ''}${v.bayram ? ' [bayram]' : ''}`);
}
