// Diş kesiti çizimleri. Ana sayfadaki çene kesiti ve tedavi sayfalarındaki aşamalar aynı yolları kullanır.
export const G = 392, A = G / 3; // çizime üç diş sığar, dişler arası eşit
export const azi = 'M-60 150C-72 120-76 92-68 62C-62 40-40 38-28 48C-18 56-10 56 0 50C10 56 18 56 28 48C40 38 62 40 68 62C76 92 72 120 60 150C66 200 64 260 46 318C42 332 30 332 28 318C24 270 18 226 0 212C-18 226-24 270-28 318C-30 332-42 332-46 318C-64 260-66 200-60 150Z';
export const on = 'M-42 150C-54 112-58 78-52 52Q-49 42-38 42H38Q49 42 52 52C58 78 54 112 42 150C45 210 30 280 11 322Q0 337-11 322C-30 280-45 210-42 150Z';
export const tac = 'M-60 146C-72 118-76 92-68 62C-62 40-40 38-28 48C-18 56-10 56 0 50C10 56 18 56 28 48C40 38 62 40 68 62C76 92 72 118 60 146Q34 160 0 160T-60 146Z';
export const kanal = 'M-26 112Q-20 92-10 106Q0 112 10 106Q20 92 26 112Q32 134 40 164Q54 236 39 310Q40 240 24 188Q14 158 0 158Q-14 158-24 188Q-40 240-39 310Q-54 236-40 164Q-32 134-26 112Z';
export const vida = 'M-20 158H20L14 312Q0 328-14 312Z';
export const yiv = 'M-27 192L27 182M-26 216L26 206M-25 240L25 230M-23 264L23 254M-20 288L20 278';
export const x = (i: number) => +(A * (i + 0.5)).toFixed(1);
export const et = ([a, b]: number[]) => `M${(A * a - 1).toFixed(1)} 118h1${Array.from({ length: b - a }, () => `q${(A / 2).toFixed(2)} 68 ${A.toFixed(2)} 0`).join('')}h1V178H${(A * a - 1).toFixed(1)}Z`;
