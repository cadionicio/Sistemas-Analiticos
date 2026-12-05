import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { Repositorio, puede, type ProyectoResumen, type Usuario } from '../infra/repositorio';
import { Ingreso, Administracion, AsistenteIA, TerminosReferencia, olvidarClaveIA, ROLES } from './seguridad_ui';
import { leerLibro, descargar } from '../infra/excel';
import { sha256 } from '../infra/huella';
import { tipoCambio, type ResultadoTC } from '../infra/red';
import { excel07, excel08 } from '../infra/exportar';
import { validar05, HOJAS, VERSION_CONTRATO, type Resultado05 } from '../dominio/contrato05';
import { calcular, type Corte, type Resultado, type Semaforo } from '../dominio/motor';
import { ETAPAS, HERRAMIENTAS, NATURALEZAS } from '../dominio/catalogo';
import { Avisos, Kpi, Plegable, Punto, Sem, SEM, Tabla, Tex, avisar, fmt } from './componentes';
import { VistaHerramienta } from './herramientas';
import demoUrl from '../recursos/05_Datos_de_Carga_para_Pruebas.xlsx?url';
import plantillaUrl from '../recursos/Plantilla_Excel05_en_blanco.xlsx?url';
import demo2Url from '../recursos/05_Demo2_Lavanderia_LAVACLIN.xlsx?url';
import corte2Url from '../recursos/05_Demo1_corte2_datos_nuevos.xlsx?url';
import erroresUrl from '../recursos/05_PRUEBA_con_errores.xlsx?url';
export const ARCHIVOS = [
  { url: demoUrl, nombre: '05_Datos_de_Carga_para_Pruebas.xlsx', desc: 'Demostración 1 · Universidad: matrícula web (proporción, carta P)' },
  { url: demo2Url, nombre: '05_Demo2_Lavanderia_LAVACLIN.xlsx', desc: 'Demostración 2 · Lavandería: saldo de prendas (continuo, carta X̄–R)' },
  { url: corte2Url, nombre: '05_Demo1_corte2_datos_nuevos.xlsx', desc: 'Datos nuevos de la demostración 1 (4 semanas más): prueba la actualización' },
  { url: erroresUrl, nombre: '05_PRUEBA_con_errores.xlsx', desc: 'Archivo con 4 errores a propósito: prueba la validación' },
  { url: plantillaUrl, nombre: 'Plantilla_Excel05_en_blanco.xlsx', desc: 'Plantilla en blanco con diccionario de datos, para su organización' },
];
const bajar = async (a: { url: string; nombre: string }) => descargar(a.nombre, await (await fetch(a.url)).arrayBuffer());
async function cargarDemo(repo: Repositorio, url: string, nombre: string, actor: Usuario): Promise<number> {
  const buf = await (await fetch(url)).arrayBuffer(); const v = validar05(await leerLibro(buf)); const h = await sha256(buf);
  const id = repo.idPorCodigo(String(v.proyecto!.codigo)); if (id && repo.existeHuella(id, h)) return id;
  return (await repo.confirmar(`${nombre} (demostración)`, h, v, actor.usuario, actor)).proyectoId;
}

export const VERSION_APP = '1.0.0';
type Tab = 'inicio' | 'datos' | 'dmaic' | 'resultados' | 'ayuda' | 'admin';
const ORDEN: Semaforo[] = ['critico', 'atencion', 'bien', 'sin_datos'];
const peor = (ss: Semaforo[]) => { const c = ss.filter(s => s !== 'sin_datos'); return c.length ? ORDEN.find(o => c.includes(o))! : 'sin_datos'; };

export function App() {
  const [repo, setRepo] = useState<Repositorio | null>(null); const [fallo, setFallo] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('inicio'); const [pid, setPid] = useState<number | null>(null); const [ver, setVer] = useState(0);
  const [etapa, setEtapa] = useState('D'); const [herr, setHerr] = useState('D1');
  const [tc, setTc] = useState<ResultadoTC | null>(null); const [red, setRed] = useState<'consultando' | 'ok' | 'sin'>('consultando'); const [guardado, setGuardado] = useState('Guardado');
  const [sesion, setSesion] = useState<Usuario | null>(null);

  useEffect(() => { Repositorio.abrir().then(r => { setRepo(r); const ps = r.proyectos(); const p = Number(r.preferencia('proyecto_activo'));
    setPid(ps.some(x => x.id === p) ? p : ps[0]?.id ?? null); }).catch(e => setFallo(String(e?.message ?? e))); consultar(); }, []);
  async function consultar() { setRed('consultando'); const r = await tipoCambio(); setTc(r); setRed(r.vigente ? 'ok' : 'sin'); }

  const proyectos: ProyectoResumen[] = useMemo(() => repo?.proyectos() ?? [], [repo, ver]);
  const corte: Corte | null = useMemo(() => (repo && pid ? repo.corte(pid) : null), [repo, pid, ver]);
  const R: Record<string, Resultado> = useMemo(() => (corte ? calcular(corte) : {}), [corte]);
  const rev: Set<string> = useMemo(() => (repo && corte ? repo.revisados(corte.lote.id) : new Set()), [repo, corte, ver]);
  const activar = (id: number) => { setPid(id); repo?.preferencia('proyecto_activo', String(id)); };
  const tras = (id: number, msg: string) => { setVer(v => v + 1); activar(id); setGuardado(`Guardado ${new Date().toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' })}`); avisar(msg); };
  const irHerr = (id: string) => { const h = HERRAMIENTAS.find(x => x.id === id)!; setEtapa(h.etapa); setHerr(id); setTab('dmaic'); window.scrollTo(0, 0); };
  const siguiente = HERRAMIENTAS.find(h => !rev.has(h.id)) ?? null;

  if (fallo) return <div class="centro"><h1>IA LEAN SIX SIGMA</h1><p class="error-linea">No se pudo abrir la base de datos: {fallo}. Cierre y vuelva a abrir la aplicación.</p></div>;
  if (!repo) return <div class="centro"><p>Abriendo…</p></div>;
  if (!sesion) return <><Ingreso repo={repo} alEntrar={u => { setSesion(u); setTab('inicio'); setVer(v => v + 1); }} /><Avisos /></>;
  const salir = () => { repo.registrar(sesion.usuario, 'cierre_sesion', ''); void repo.persistir(); olvidarClaveIA(); setSesion(null); };

  const tabs: [Tab, string][] = ([['inicio', 'Inicio'], ['datos', '1  Datos'], ['dmaic', '2  DMAIC'], ['resultados', '3  Resultados'], ['ayuda', 'Ayuda'], ['admin', 'Administración']] as [Tab, string][])
    .filter(([t]) => (t !== 'datos' || puede(sesion, 'cargar')) && (t !== 'admin' || puede(sesion, 'administrar')));
  return <>
    <header class="cab">
      <div class="cab-fila">
        <div class="logo"><span class="logo-m">IA</span><div><b>LEAN SIX SIGMA</b><small>v{VERSION_APP}</small></div></div>
        <nav class="tabs" role="tablist">{tabs.filter(([t]) => corte || !['dmaic', 'resultados'].includes(t)).map(([t, n]) => <button role="tab" aria-selected={tab === t} class={tab === t ? 'tab on' : 'tab'} onClick={() => setTab(t)}>{n}</button>)}</nav>
        <div class="estado">
          {proyectos.length > 0 && <select class="sel-proy" value={pid ?? ''} onChange={e => { activar(Number((e.target as HTMLSelectElement).value)); setVer(v => v + 1); }} aria-label="Proyecto activo">{proyectos.map(p => <option value={p.id}>{p.codigo} · {p.organizacion.length > 28 ? p.organizacion.slice(0, 26) + '…' : p.organizacion}</option>)}</select>}
          <button class={`chip red-${red}`} onClick={consultar} title={tc?.vigente ? `${tc.vigente.tipo} · ${tc.vigente.fuente} · ${tc.vigente.fechaDato}` : 'Pulse para reintentar'}><i />{red === 'consultando' ? 'Conectando…' : red === 'ok' ? `En línea · TC ${fmt(tc!.vigente!.pen, 3)}` : 'Sin conexión'}</button>
          <span class="chip" title={`${guardado} · ${repo.backend}`}>✓ Guardado</span>
          <span class="chip usuario" title={`${sesion.nombre} · ${ROLES[sesion.rol].desc}`}>{sesion.usuario} · {ROLES[sesion.rol].nombre}</span><button class="enlace" onClick={salir}>Salir</button>
        </div>
      </div>
      {tab === 'dmaic' && corte && <Progreso R={R} rev={rev} etapa={etapa} ir={(e) => { setEtapa(e); setHerr(HERRAMIENTAS.find(h => h.etapa === e)!.id); }} />}
    </header>
    <main class="pagina">
      {tab === 'inicio' && (corte ? <Inicio corte={corte} R={R} rev={rev} tc={tc} siguiente={siguiente} irHerr={irHerr} />
        : <Bienvenida repo={repo} sesion={sesion} alCargar={(id) => { tras(id, 'Demostración cargada'); }} irDatos={() => setTab('datos')} />)}
      {tab === 'datos' && puede(sesion, 'cargar') && <Datos repo={repo} sesion={sesion} pid={pid} alConfirmar={(id, m) => tras(id, m)} irDmaic={() => { setTab('dmaic'); setEtapa('D'); setHerr('D1'); }} />}
      {tab === 'dmaic' && corte && <Dmaic repo={repo} sesion={sesion} corte={corte} R={R} rev={rev} tc={tc} etapa={etapa} herr={herr} setHerr={setHerr} irHerr={irHerr}
        marcar={async (id, v) => { await repo.marcarRevisado(corte.lote.id, id, v, sesion.usuario, sesion); setVer(x => x + 1); if (v) { const i = HERRAMIENTAS.findIndex(h => h.id === id); const n = HERRAMIENTAS[i + 1]; const cierra = n && n.etapa !== HERRAMIENTAS[i].etapa; const eA = ETAPAS.find(x => x.id === HERRAMIENTAS[i].etapa)!.nombre;
          avisar(!n ? 'DMAIC completo: vea los resultados' : cierra ? `Etapa ${eA} revisada · sigue ${ETAPAS.find(x => x.id === n.etapa)!.nombre}` : `Sigue: ${n.nombre.split(' (')[0]}`); if (n) irHerr(n.id); else setTab('resultados'); } }} />}
      {tab === 'resultados' && corte && <Resultados corte={corte} R={R} tc={tc} rev={rev} irHerr={irHerr} />}
      {tab === 'ayuda' && <Ayuda sesion={sesion} />}
      {tab === 'admin' && puede(sesion, 'administrar') && <Administracion repo={repo} actor={sesion} alCambiar={() => setVer(v => v + 1)} />}
    </main>
    <Avisos />
  </>;
}

/** Barra de progreso DMAIC: secuencia, avance por revisión y semáforo del hallazgo por etapa. */
function Progreso({ R, rev, etapa, ir }: { R: Record<string, Resultado>; rev: Set<string>; etapa: string; ir: (e: string) => void }) {
  const tot = HERRAMIENTAS.length, hechos = HERRAMIENTAS.filter(h => rev.has(h.id)).length;
  return <div class="progreso"><div class="prog-fila">
    {ETAPAS.map((e, i) => { const hs = HERRAMIENTAS.filter(h => h.etapa === e.id); const n = hs.filter(h => rev.has(h.id)).length; const s = peor(hs.map(h => R[h.id]?.semaforo ?? 'sin_datos'));
      const hecho = n === hs.length; return <>{i > 0 && <span class={`conector ${hecho || n ? 'lleno' : ''}`} />}
        <button class={`paso ${etapa === e.id ? 'actual' : ''} ${hecho ? 'hecho' : ''}`} onClick={() => ir(e.id)} title={`${e.nombre}: ${SEM[s].txt}`}>
          <span class={`p-num s-${s}`}>{hecho ? '✓' : i + 1}</span><span class="p-txt"><b>{e.nombre}</b><small>{n}/{hs.length} revisadas · {SEM[s].txt}</small></span></button></>; })}
    <div class="prog-total"><b>{Math.round(hechos / tot * 100)} %</b><small>{hechos} de {tot}</small></div></div>
    <div class="prog-barra"><div style={{ width: `${hechos / tot * 100}%` }} /></div></div>;
}

function Cabecera({ titulo, sub, children, miga }: { titulo: string; sub?: string; children?: ComponentChildren; miga?: string }) {
  return <div class="p-cab"><div>{miga && <div class="miga">{miga}</div>}<h1>{titulo}</h1>{sub && <p class="sub">{sub}</p>}</div>{children && <div class="p-acc">{children}</div>}</div>;
}

function Bienvenida({ repo, sesion, alCargar, irDatos }: { repo: Repositorio; sesion: Usuario; alCargar: (id: number) => void; irDatos: () => void }) {
  const [estado, setEstado] = useState<string | null>(null);
  const demo = async (i: number) => { setEstado('Cargando…'); try { alCargar(await cargarDemo(repo, ARCHIVOS[i].url, ARCHIVOS[i].nombre, sesion)); } catch (e: any) { setEstado(`No se pudo cargar: ${e.message}`); } };
  return <div class="bienvenida">
    <div class="b-texto"><h1>Mejore cualquier proceso con DMAIC</h1><p class="sub">Cargue los datos de su proceso en Excel y el sistema lo guía paso a paso hasta los resultados y ahorros.</p>
      <ol class="b-pasos"><li><b>Datos:</b> cargue y valide su Excel</li><li><b>DMAIC:</b> revise cada herramienta en orden</li><li><b>Resultados:</b> vea el impacto y exporte</li></ol></div>
    <div class="b-card"><h2>Pruebe con un caso real</h2><p>Elija una demostración; luego podrá cargar sus propios datos.</p>
      <button class="demo" onClick={() => demo(0)}><b>Universidad</b><span>Matrícula por canal web · servicios</span><i>→</i></button>
      <button class="demo" onClick={() => demo(1)}><b>Lavandería</b><span>Saldo de prendas no recogidas · operaciones</span><i>→</i></button>
      {estado && <p class="junto">{estado}</p>}
      <div class="b-sec"><button class="enlace" onClick={irDatos}>Cargar mi propio Excel</button> · <button class="enlace" onClick={() => bajar(ARCHIVOS[4])}>Descargar plantilla</button></div></div>
  </div>;
}

function Inicio({ corte, R, rev, tc, siguiente, irHerr }: { corte: Corte; R: Record<string, Resultado>; rev: Set<string>; tc: ResultadoTC | null; siguiente: any; irHerr: (id: string) => void }) {
  const P = corte.proyecto, u = String(P.y_unidad); const d1 = R.D1?.datos, i2 = R.I2?.datos, c2 = R.C2?.datos; const okE = i2 && !('ok' in i2);
  const hechos = HERRAMIENTAS.filter(h => rev.has(h.id)).length;
  return <>
    <Cabecera titulo={String(P.nombre)} sub={`${P.organizacion} · ${P.proceso}`}>
      {siguiente ? <button class="prim" onClick={() => irHerr(siguiente.id)}>{hechos ? 'Continuar' : 'Empezar'}: {siguiente.nombre.split(' (')[0]} →</button> : <span class="sem s-bien"><i>●</i>DMAIC revisado</span>}
    </Cabecera>
    <section class="avance"><div class="av-num">{Math.round(hechos / HERRAMIENTAS.length * 100)}<small>%</small></div>
      <div class="av-txt"><b>Avance del proyecto</b><span>{hechos} de {HERRAMIENTAS.length} herramientas revisadas</span><div class="prog-barra"><div style={{ width: `${hechos / HERRAMIENTAS.length * 100}%` }} /></div></div></section>
    <div class="kpis">
      <Kpi titulo="Línea base" simbolo="Y_0" valor={`${fmt(d1?.Y0)} ${u}`} sub={String(P.y_nombre)} s={R.M2?.semaforo} />
      <Kpi titulo="Meta" simbolo="Y^{*}" valor={`${fmt(d1?.meta)} ${u}`} sub={`Brecha ${fmt(d1?.brecha)} ${P.y_tipo === 'proporcion' ? 'pp' : u}`} />
      <Kpi titulo="Después de la mejora" simbolo="\bar{Y}_{II}" valor={c2 ? `${fmt(c2.Y2)} ${u}` : '—'} sub={c2 ? String(P.naturaleza_fase2 ?? '').toLowerCase() : 'Sin datos de fase II'} s={R.C2?.semaforo} />
      <Kpi titulo="Ahorro anual" simbolo="A" valor={okE ? `${P.moneda} ${fmt(i2.A, 0)}` : '—'} sub={okE && tc?.vigente ? `≈ US$ ${fmt(i2.A / tc.vigente.pen, 0)} · proyectado` : 'Proyectado'} s={R.I2?.semaforo} />
    </div>
    <h2 class="sec">Pasos por etapa</h2>
    <div class="etapas">{ETAPAS.map((e, i) => { const hs = HERRAMIENTAS.filter(h => h.etapa === e.id); const s = peor(hs.map(h => R[h.id]?.semaforo ?? 'sin_datos'));
      return <div class={`etapa e-${s}`}><div class="e-cab"><span class="e-num">{i + 1}</span><b>{e.nombre}</b><Sem s={s} /></div>
        <ul>{hs.map(h => <li><button class="e-h" onClick={() => irHerr(h.id)}><Punto s={R[h.id]?.semaforo ?? 'sin_datos'} /><span>{h.nombre.split(' (')[0].split(' — ')[0]}</span>{rev.has(h.id) && <span class="visto" title="Revisado">✓</span>}</button></li>)}</ul></div>; })}</div>
    <Plegable titulo="Ver el resultado de cada paso" cuenta={HERRAMIENTAS.length}>
      <Tabla filas={HERRAMIENTAS} limite={14} marca={h => R[h.id]?.semaforo} cols={[{ titulo: 'Paso', valor: h => <button class="enlace" onClick={() => irHerr(h.id)}>{h.id} · {h.nombre}</button> }, { titulo: 'Hallazgo', valor: h => R[h.id]?.veredicto ?? '—' }, { titulo: 'Resultado', valor: h => <span class="tenue">{R[h.id]?.resumen}</span> }]} />
    </Plegable>
  </>;
}

function Dmaic({ repo, sesion, corte, R, rev, tc, etapa, herr, setHerr, marcar, irHerr }: { repo: Repositorio; sesion: Usuario; corte: Corte; R: Record<string, Resultado>; rev: Set<string>; tc: ResultadoTC | null; etapa: string; herr: string; setHerr: (h: string) => void; marcar: (id: string, v: boolean) => void; irHerr: (id: string) => void }) {
  const e = ETAPAS.find(x => x.id === etapa)!; const hs = HERRAMIENTAS.filter(h => h.etapa === etapa); const h = hs.find(x => x.id === herr) ?? hs[0];
  const i = HERRAMIENTAS.findIndex(x => x.id === h.id); const ant = HERRAMIENTAS[i - 1];
  const antPend = HERRAMIENTAS.slice(0, i).filter(x => !rev.has(x.id));
  return <>
    {antPend.length > 0 && <p class="linea-aviso"><Sem s="atencion" txt="" /> Orden sugerido: quedan {antPend.length} herramienta(s) anteriores sin revisar. <button class="enlace" onClick={() => irHerr(antPend[0].id)}>Ir a {antPend[0].nombre.split(' (')[0]}</button></p>}
    <div class="subtabs" role="tablist">{hs.map(x => <button role="tab" aria-selected={x.id === h.id} class={x.id === h.id ? 'st on' : 'st'} onClick={() => setHerr(x.id)}><Punto s={R[x.id]?.semaforo ?? 'sin_datos'} />{x.nombre.split(' (')[0].split(' — ')[0]}{rev.has(x.id) && <span class="visto">✓</span>}</button>)}
      <span class="miga-d">{e.nombre} · {e.proposito}</span></div>
    <VistaHerramienta h={h} r={R[h.id]} corte={corte} tc={tc} ia={<AsistenteIA repo={repo} usuario={sesion} h={h} r={R[h.id]} corte={corte} />} pie={<>
      {ant ? <button class="enlace" onClick={() => irHerr(ant.id)}>← {ant.nombre.split(' (')[0]}</button> : <span />}
      {rev.has(h.id) ? <span class="pie-der"><span class="sem s-bien"><i>✓</i>Revisado</span><button class="enlace" onClick={() => marcar(h.id, false)}>Desmarcar</button></span>
        : puede(sesion, 'revisar') ? <button class="prim" onClick={() => marcar(h.id, true)}>Marcar como revisado y continuar →</button> : <span class="tenue">Rol de consulta: solo lectura</span>}</>} />
  </>;
}

function Datos({ repo, sesion, pid, alConfirmar, irDmaic }: { repo: Repositorio; sesion: Usuario; pid: number | null; alConfirmar: (id: number, m: string) => void; irDmaic: () => void }) {
  const [arch, setArch] = useState<{ nombre: string; huella: string } | null>(null); const [v, setV] = useState<Resultado05 | null>(null);
  const [dup, setDup] = useState(false); const [ocup, setOcup] = useState<string | null>(null); const [res, setRes] = useState<{ s: Semaforo; t: string } | null>(null);
  async function elegir(f?: File) { setV(null); setRes(null); setDup(false); if (!f) return;
    try { setOcup('Leyendo…'); const buf = await f.arrayBuffer(); const h = await sha256(buf); setArch({ nombre: f.name, huella: h }); setOcup('Validando…'); const r = validar05(await leerLibro(buf)); setV(r);
      if (r.proyecto) setDup(repo.existeHuella(repo.idPorCodigo(String(r.proyecto.codigo)), h)); } catch (e: any) { setRes({ s: 'critico', t: `No es un Excel válido (.xlsx): ${e.message}` }); } finally { setOcup(null); } }
  async function confirmar() { if (!v || !arch) return; setOcup('Guardando…');
    try { const r = await repo.confirmar(arch.nombre, arch.huella, v, sesion.usuario, sesion); setRes({ s: 'bien', t: r.nuevo ? 'Proyecto creado y guardado.' : 'Nuevo corte guardado; resultados recalculados.' }); setV(null); alConfirmar(r.proyectoId, r.nuevo ? 'Proyecto creado' : 'Datos actualizados'); }
    catch (e: any) { setRes({ s: 'critico', t: `No se guardó: ${e.message}. Se conservan los datos anteriores.` }); } finally { setOcup(null); } }
  const bloq = v?.errores.filter(e => e.bloqueante) ?? []; const adv = v?.errores.filter(e => !e.bloqueante) ?? [];
  const paso = !v ? 1 : bloq.length || dup ? 2 : 3; const lotes = pid ? repo.lotes(pid) : [];
  const filas = v ? v.resumen.filter(r => r.hoja !== 'Proyecto').reduce((a, r) => ({ l: a.l + r.leidas, v: a.v + r.validas, x: a.x + r.rechazadas }), { l: 0, v: 0, x: 0 }) : null;
  return <>
    <Cabecera titulo="Cargar datos" sub="Un Excel 05 por proyecto. Se valida antes de guardar." miga="Paso 1 de 3" />
    <ol class="pasos-h">{['Elegir archivo', 'Revisar validación', 'Confirmar'].map((t, i) => <li class={paso > i + 1 ? 'hecho' : paso === i + 1 ? 'actual' : ''}><span>{paso > i + 1 ? '✓' : i + 1}</span>{t}</li>)}</ol>
    <div class="carga">
      <section class="bloque"><h3>1. Elegir archivo</h3>
        <label class="soltar"><input type="file" accept=".xlsx" onChange={e => { elegir((e.target as HTMLInputElement).files?.[0]); (e.target as HTMLInputElement).value = ''; }} />
          <b>{arch ? arch.nombre : 'Elegir Excel (.xlsx)'}</b><span class="tenue">{arch ? `Huella ${arch.huella.slice(0, 10)}… · pulse para cambiar` : 'Hojas obligatorias: Proyecto y Mediciones'}</span></label>
        {ocup && <p class="ocupado">{ocup}</p>}
        {v && !bloq.length && !dup && <><h3>3. Confirmar</h3><p class="tenue">{repo.idPorCodigo(String(v.proyecto!.codigo)) ? `Se agregará un nuevo corte a ${v.proyecto!.codigo}; el anterior queda en el historial.` : `Se creará el proyecto ${v.proyecto!.codigo}.`}</p></>}
        <div class="accion-fila">{res?.s === 'bien' ? <button class="prim" onClick={irDmaic}>Comenzar DMAIC →</button> : <button class="prim" disabled={!v || !!bloq.length || dup || !!ocup} onClick={confirmar}>Confirmar carga</button>}
          {res && <span class={`resultado s-${res.s}`}>{res.t}</span>}</div>
      </section>
      <section class="bloque"><h3>2. Validación y pruebas de carga</h3>
        {!v ? <p class="vacio">Elija un archivo para validarlo. No se guarda nada hasta confirmar.</p> : <>
          <div class={`val-res v-${bloq.length ? 'critico' : dup ? 'atencion' : 'bien'}`}><Sem s={bloq.length ? 'critico' : dup ? 'atencion' : 'bien'} txt={bloq.length ? `${bloq.length} error(es): carga detenida` : dup ? 'Archivo ya cargado' : 'Listo para confirmar'} />
            <span>{filas!.v} filas válidas · {filas!.x} rechazadas · {filas!.l} leídas</span></div>
          {bloq.length > 0 && <><p class="tenue">Corrija estas celdas en el Excel y vuelva a elegirlo. Los datos anteriores se conservan.</p>
            <Tabla filas={bloq} limite={5} cols={[{ titulo: 'Hoja', valor: x => x.hoja }, { titulo: 'Fila', num: true, valor: x => x.fila ?? '—' }, { titulo: 'Columna', valor: x => <code>{x.columna ?? '—'}</code> }, { titulo: 'Qué corregir', valor: x => x.motivo }]} /></>}
          {dup && <p class="tenue">Este mismo archivo ya está guardado en el proyecto. No se registrará dos veces.</p>}
          {adv.length > 0 && <Plegable titulo="Avisos (no impiden guardar)" cuenta={adv.length}><ul class="lista">{adv.map(a => <li>{a.hoja}: {a.motivo}</li>)}</ul></Plegable>}
          <Plegable titulo="Detalle por hoja" cuenta={v.resumen.length}><Tabla filas={v.resumen} limite={10} marca={r => !r.presente ? 'sin_datos' : r.rechazadas ? 'critico' : 'bien'} cols={[{ titulo: 'Hoja', valor: r => r.hoja }, { titulo: 'Leídas', num: true, valor: r => r.leidas }, { titulo: 'Válidas', num: true, valor: r => r.validas }, { titulo: 'Rechazadas', num: true, valor: r => r.rechazadas }]} /></Plegable>
        </>}
      </section>
    </div>
    <Plegable titulo="Archivos de prueba y plantilla" cuenta={ARCHIVOS.length} abierto={!pid}><p class="tenue">Descárguelos, ábralos en Excel si desea revisarlos y cárguelos aquí arriba.</p>
      <ul class="archivos">{ARCHIVOS.map(a => <li><span><b>{a.nombre}</b><small>{a.desc}</small></span><button class="sec-btn" onClick={() => bajar(a)}>Descargar</button></li>)}</ul></Plegable>
    {lotes.length > 0 && <Plegable titulo="Historial de cargas del proyecto" cuenta={lotes.length}><Tabla filas={lotes} limite={5} cols={[{ titulo: 'Corte', valor: l => `#${l.id}${l.id === lotes[0].id ? ' (vigente)' : ''}` }, { titulo: 'Archivo', valor: l => l.archivo }, { titulo: 'Fecha', valor: l => new Date(l.confirmado_en).toLocaleString('es-PE') }]} />
      <details class="mas"><summary>Ver bitácora de auditoría</summary><Tabla filas={repo.auditoria()} limite={5} cols={[{ titulo: 'Cuándo', valor: (a: any) => new Date(a.cuando).toLocaleString('es-PE') }, { titulo: 'Acción', valor: (a: any) => a.accion }, { titulo: 'Detalle', valor: (a: any) => a.detalle }]} /></details></Plegable>}
  </>;
}

function Resultados({ corte, R, tc, rev, irHerr }: { corte: Corte; R: Record<string, Resultado>; tc: ResultadoTC | null; rev: Set<string>; irHerr: (id: string) => void }) {
  const [msg, setMsg] = useState<Record<number, { s: Semaforo; t: string }>>({});
  const ex = async (n: 7 | 8) => { try { const b = n === 7 ? await excel07(corte, R, tc) : await excel08(corte, R); const nom = n === 7 ? '07_Resultados_del_Aplicativo.xlsx' : '08_Resultados_por_Etapa_y_Herramienta_Lean_Six_Sigma.xlsx';
    descargar(nom, b); setMsg(m => ({ ...m, [n]: { s: 'bien', t: `Generado: ${nom}` } })); avisar('Reporte generado'); } catch (e: any) { setMsg(m => ({ ...m, [n]: { s: 'critico', t: e.message } })); } };
  const P = corte.proyecto, u = String(P.y_unidad), d1 = R.D1?.datos, i2 = R.I2?.datos, c2 = R.C2?.datos; const okE = i2 && !('ok' in i2); const pend = HERRAMIENTAS.length - rev.size;
  const clave: Record<string, string> = { D: 'D1', M: 'M1', A: 'A2', I: 'I1', C: 'C2' };
  return <>
    <Cabecera titulo="Resultados del proyecto" sub={`${P.nombre} · corte #${corte.lote.id} del ${new Date(corte.lote.confirmado_en).toLocaleDateString('es-PE')}`} miga="Paso 3 de 3" />
    {pend > 0 && <p class="linea-aviso"><Sem s="atencion" txt="" /> Quedan {pend} herramientas sin revisar. Puede exportar igual.</p>}
    <div class="kpis">
      <Kpi titulo="Antes" simbolo="Y_0" valor={`${fmt(d1?.Y0)} ${u}`} sub={String(P.y_nombre)} s={R.M2?.semaforo} />
      <Kpi titulo="Meta" simbolo="Y^{*}" valor={`${fmt(d1?.meta)} ${u}`} sub={P.sentido === 'menor_es_mejor' ? 'Menor es mejor' : 'Mayor es mejor'} />
      <Kpi titulo="Después" simbolo="\bar{Y}_{II}" valor={c2 ? `${fmt(c2.Y2)} ${u}` : '—'} sub={c2 ? `${String(P.naturaleza_fase2 ?? '').toLowerCase()}` : 'Sin datos posteriores'} s={R.C2?.semaforo} />
      <Kpi titulo="Ahorro anual" simbolo="A" valor={okE ? `${P.moneda} ${fmt(i2.A, 0)}` : '—'} sub={okE ? (tc?.vigente ? `≈ US$ ${fmt(i2.A / tc.vigente.pen, 0)} · VAN ${fmt(i2.VAN, 0)}` : `VAN ${fmt(i2.VAN, 0)}`) : ''} s={R.I2?.semaforo} />
    </div>
    <h2 class="sec">Pasos desarrollados y conclusión por etapa</h2>
    <div class="conclusiones">{ETAPAS.map((e, i) => { const r = R[clave[e.id]]; const hs = HERRAMIENTAS.filter(h => h.etapa === e.id);
      return <div class={`concl c-${r?.semaforo ?? 'sin_datos'}`}><div class="cc-cab"><span class="e-num">{i + 1}</span><b>{e.nombre}</b><Sem s={r?.semaforo ?? 'sin_datos'} txt={r?.veredicto} /></div>
        <p>{r?.resumen}</p><div class="cc-h">{hs.map(h => <button class="e-h mini" onClick={() => irHerr(h.id)}><Punto s={R[h.id]?.semaforo ?? 'sin_datos'} />{h.nombre.split(' (')[0].split(' — ')[0]}</button>)}</div></div>; })}</div>
    <h2 class="sec">Exportar</h2>
    <div class="reportes">
      <section class="rep"><h3>Resultados globales · Excel 07</h3><p class="tenue">Antes y después, ahorro en soles y dólares, VAN y estado de cada herramienta, con fórmulas.</p>
        <div class="accion-fila"><button class="prim" onClick={() => ex(7)}>Exportar Excel 07</button>{msg[7] && <span class={`resultado s-${msg[7].s}`}>{msg[7].t}</span>}</div>{!tc?.vigente && <p class="tenue peq">Sin conexión: se omitirá el ahorro en dólares.</p>}</section>
      <section class="rep"><h3>Detalle por herramienta · Excel 08</h3><p class="tenue">Una hoja por herramienta con su decisión, fórmulas en LaTeX y datos calculados.</p>
        <div class="accion-fila"><button class="sec-btn" onClick={() => ex(8)}>Exportar Excel 08</button>{msg[8] && <span class={`resultado s-${msg[8].s}`}>{msg[8].t}</span>}</div></section>
    </div>
  </>;
}

function Ayuda({ sesion }: { sesion: Usuario }) {
  const [t, setT] = useState('uso');
  const vars = new Map<string, { s: string; n: string; d: string; u: string }>(); for (const h of HERRAMIENTAS) for (const v of h.variables) vars.set(v.simbolo + v.nombre, { s: v.simbolo, n: v.nombre, d: v.significado, u: v.unidad });
  const sub: [string, string][] = [['uso', 'Cómo usar'], ['colores', 'Colores'], ['glosario', 'Glosario'], ['excel', 'Excel 05'], ['tdr', 'Términos de referencia'], ['acerca', 'Acerca de']];
  return <>
    <Cabecera titulo="Ayuda" sub="Guía breve; el detalle completo está en el Manual de Usuario." />
    <div class="subtabs">{sub.map(([k, n]) => <button class={t === k ? 'st on' : 'st'} onClick={() => setT(k)}>{n}</button>)}</div>
    {t === 'uso' && <section class="bloque"><ol class="b-pasos largo"><li><b>Datos</b>: elija su Excel 05; si hay errores, la tabla indica hoja, fila y columna a corregir.</li><li><b>Inicio</b>: vea el avance y pulse <i>Continuar</i>.</li>
      <li><b>DMAIC</b>: cada herramienta muestra primero el veredicto en color, luego cifras y gráfico. Pulse <i>Marcar como revisado y continuar</i>.</li><li><b>Reportes</b>: exporte el Excel 07 y el 08.</li></ol></section>}
    {t === 'colores' && <section class="bloque"><p>El color solo indica estado; siempre va con texto.</p><ul class="ley">{(['bien', 'atencion', 'critico', 'sin_datos'] as Semaforo[]).map(s => <li><Sem s={s} /> {{ bien: 'El resultado es bueno o la herramienta está completa.', atencion: 'Algo pasa: revise antes de decidir.', critico: 'Resultado malo o datos con problemas: requiere acción.', sin_datos: 'Falta información para calcular.' }[s]}</li>)}</ul>
      <h3>Naturaleza del dato</h3><ul class="ley">{NATURALEZAS.map(n => <li><span class="nat">{n.id}</span> {n.significado}</li>)}</ul></section>}
    {t === 'glosario' && <section class="bloque"><Tabla filas={[...vars.values()]} limite={12} cols={[{ titulo: 'Símbolo', valor: v => <Tex tex={v.s} /> }, { titulo: 'Variable', valor: v => <b>{v.n}</b> }, { titulo: 'Significado', valor: v => v.d }, { titulo: 'Unidad', valor: v => <span class="tenue">{v.u}</span> }]} /></section>}
    {t === 'excel' && <section class="bloque"><p class="tenue">Contrato {VERSION_CONTRATO}. Hojas y columnas se leen por nombre.</p>{HOJAS.map(h => <Plegable titulo={`${h.nombre}${h.obligatoria ? ' (obligatoria)' : ''}`} cuenta={h.columnas.length}><p class="tenue">{h.descripcion}</p>
      <Tabla filas={h.columnas} limite={40} cols={[{ titulo: 'Columna', valor: c => <code>{c.clave}</code> }, { titulo: 'Tipo', valor: c => c.tipo }, { titulo: 'Obligatoria', valor: c => typeof c.obligatorio === 'boolean' ? (c.obligatorio ? 'Sí' : 'No') : 'Según y_tipo' }, { titulo: 'Descripción', valor: c => c.descripcion }]} /></Plegable>)}</section>}
    {t === 'tdr' && <TerminosReferencia usuario={sesion} />}
    {t === 'acerca' && <section class="bloque"><p>IA LEAN SIX SIGMA v{VERSION_APP} · GE803U Sistemas Analíticos · Práctica 09 · UNI-FIIS 2026-II.</p><p class="tenue">Base de datos SQLite local. En línea: tipo de cambio oficial SBS (BCRP) y asistente de IA generativa (Anthropic Claude). Usuarios con roles y bitácora de auditoría.</p></section>}
  </>;
}
