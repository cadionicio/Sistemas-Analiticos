import ExcelJS from 'exceljs';
const out = process.argv[2];
const t = [['2015-I',[[399,96],[418,92],[807,162],[1457,209]]],['2015-II',[[1041,101],[780,21],[1199,116],[2178,148]]],['2016-I',[[869,14],[676,39],[925,144],[1668,70]]],['2016-II',[[1418,102],[909,82],[1935,281],[2591,228]]]];
const uap = t.flatMap(([p,s]) => s.map(([a,b],i) => [p,i+1,a,b]));
async function libro(nombre, enc, filas, hoja='Datos') {
  const wb = new ExcelJS.Workbook(); wb.creator = 'IA LEAN SIX SIGMA';
  const ws = wb.addWorksheet(hoja); ws.addRow(enc); filas.forEach(f => ws.addRow(f));
  ws.getRow(1).font = { bold: true };
  const info = wb.addWorksheet('Leeme'); info.addRow(['DATOS DE PRUEBA — prueba de viabilidad. Caso: matrícula (conteos presencial/web por semana).']);
  await wb.xlsx.writeFile(`${out}/${nombre}`);
}
const enc = ['periodo','semana','presencial','web'];
await libro('PV1_valido_UAP_16_semanas.xlsx', enc, uap);
const inval = uap.slice(0, 6).map(r => [...r]); inval[1][2] = -418; inval[2][3] = 162.5; inval.push([...uap[0]]); inval.push(['2016-I', 9, 0, 0]);
await libro('PV2_invalido_negativo_decimal_duplicado.xlsx', enc, inval);
await libro('PV3_sin_columna_web.xlsx', ['periodo','semana','presencial'], uap.map(r => r.slice(0,3)));
console.log('ok');
