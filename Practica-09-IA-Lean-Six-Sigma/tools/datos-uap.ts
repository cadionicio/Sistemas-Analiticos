// Conteos históricos presencial/web por semana (caso matrícula UAP).
const t: [string, number[][]][] = [
  ['2015-I', [[399, 96], [418, 92], [807, 162], [1457, 209]]],
  ['2015-II', [[1041, 101], [780, 21], [1199, 116], [2178, 148]]],
  ['2016-I', [[869, 14], [676, 39], [925, 144], [1668, 70]]],
  ['2016-II', [[1418, 102], [909, 82], [1935, 281], [2591, 228]]],
];
export const UAP = t.flatMap(([periodo, s]) => s.map(([presencial, web], i) => ({ periodo, semana: i + 1, presencial, web })));
