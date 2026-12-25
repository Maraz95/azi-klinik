// Üst çenedeki 16 dişin yeri: yarım elips üzerine eşit boşlukla dizilir. Harita ve plak çizimi buradan okur.
const gen = [42, 44, 44, 34, 33, 34, 30, 36];
const yuk = [44, 47, 47, 42, 41, 42, 36, 38];
const olcu = [...gen.map((g, i) => [g, yuk[i]]), ...gen.map((g, i) => [g, yuk[i]]).reverse()];
export const A = 188, B = 252, M = 240, N = 300;
// Eşit boşluk için yay uzunluğu örneklenir.
const yay: [number, number][] = [[Math.PI, 0]];
for (let i = 1, x0 = M - A, y0 = N; i <= 2000; i++) {
  const a = Math.PI + (Math.PI * i) / 2000;
  const x = M + A * Math.cos(a), y = N + B * Math.sin(a);
  yay.push([a, yay[i - 1][1] + Math.hypot(x - x0, y - y0)]);
  x0 = x; y0 = y;
}
const toplam = olcu.reduce((s, [g]) => s + g, 0);
const bosluk = (yay[2000][1] - toplam) / 16;
let yer = bosluk / 2;
export const disler = olcu.map(([g, h], i) => {
  const hedef = yer + g / 2;
  yer += g + bosluk;
  const a = yay.find(([, u]) => u >= hedef)![0];
  const x = M + A * Math.cos(a), y = N + B * Math.sin(a);
  const aci = (Math.atan2(B * Math.cos(a), -A * Math.sin(a)) * 180) / Math.PI;
  return { i, g, h, x: +x.toFixed(1), y: +y.toFixed(1), aci: +aci.toFixed(1), azi: i < 3 || i > 12 };
});
