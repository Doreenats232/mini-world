// ---------- looks: every person is different, the same person always looks the same, children take after their parents ----------
const WOMEN = new Set('Ada Lena Zuri Mia Nia Amara Sana Yara Imani Noor Rosa Asha Lulu Grace Aya Zoe Ruth'.split(' '));
function seeded(s) { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) ^ 0x9e3779b9; return ((h >>> 0) % 10000) / 10000; }; }
function genes(seed, woman) {
  const R = seeded(seed), of = a => a[Math.floor(R() * a.length)];
  return { woman, skin: of(SKINS), hair: of(HAIRS), style: of(woman ? ['long', 'bun', 'ponytail', 'bob', 'afro', 'braids'] : ['short', 'short', 'flat', 'afro', 'bald']),
    eye: of([0.075, 0.09, 0.105]), tall: 0.93 + R() * (woman ? 0.1 : 0.15), wide: woman ? 0.82 + R() * 0.16 : 0.95 + R() * 0.17,
    shirt: woman ? of([0xe84393, 0x9b59b6, 0xf39c12, 0x16a085, 0xe74c3c, 0x3498db, 0xfdcb6e, 0xffffff]) : of(SHIRTS), pants: of(PANTS),
    skirt: woman && R() < 0.6, lips: of([0xb03a48, 0x8e2f3c, 0xd35d6e]), earring: woman && R() < 0.5 ? of([0xf1c40f, 0xecf0f1, 0x1abc9c]) : 0, beard: !woman && R() < 0.3 };
}
const DAD_GENES = () => genes('the-player', false);
function childGenes(kid, momName, momSeed) {
  const m = genes(momSeed, true), d = DAD_GENES(), R = seeded('kid' + kid.n + momName), woman = kid.g === 'g', g = genes('style' + kid.n + momName, woman);
  const either = k => R() < 0.5 ? m[k] : d[k], mix = (a, b) => [16, 8, 0].reduce((v, s) => v | ((((a >> s & 255) + (b >> s & 255)) >> 1) << s), 0);
  return Object.assign(g, { skin: mix(m.skin, d.skin), hair: either('hair'), eye: either('eye'), tall: (m.tall + d.tall) / 2, beard: false });
}
