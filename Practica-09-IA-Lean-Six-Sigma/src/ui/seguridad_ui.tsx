import { useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { Repositorio, MODELO_IA, puede, type Usuario, type Rol } from '../infra/repositorio';
import { cifrar, descifrar, validarContrasena } from '../infra/seguridad';
import { preguntarIA } from '../infra/ia';
import type { Herramienta } from '../dominio/catalogo';
import type { Corte, Resultado } from '../dominio/motor';
import { Plegable, Sem, Tabla, avisar } from './componentes';

export const ROLES: Record<Rol, { nombre: string; desc: string }> = {
  administrador: { nombre: 'Administrador', desc: 'Todo, más usuarios, permisos y clave del asistente de IA.' },
  analista: { nombre: 'Analista', desc: 'Carga datos, revisa herramientas, exporta y usa el asistente de IA.' },
  consulta: { nombre: 'Consulta', desc: 'Solo ve resultados y exporta reportes.' },
};

export function Ingreso({ repo, alEntrar }: { repo: Repositorio; alEntrar: (u: Usuario) => void }) {
  const [u, setU] = useState(''); const [c, setC] = useState(''); const [err, setErr] = useState<string | null>(null); const [ocup, setOcup] = useState(false);
  const entrar = async (usr = u, pwd = c, demo = false) => { setOcup(true); setErr(null); try { alEntrar(demo ? await repo.accesoDemostracion() : await repo.autenticar(usr, pwd)); } catch (e: any) { setErr(e.message); } finally { setOcup(false); } };
  return <div class="ingreso">
    <div class="ing-arte" aria-hidden="true"><div class="ing-ciclo">{['D', 'M', 'A', 'I', 'C'].map((l, i) => <span style={{ transform: `rotate(${i * 72}deg) translate(0,-92px) rotate(${-i * 72}deg)` }}>{l}</span>)}<b>IA</b></div>
      <h2>Mejora continua basada en datos</h2><p>Definir · Medir · Analizar · Mejorar · Controlar</p></div>
    <form class="ing-form" onSubmit={e => { e.preventDefault(); entrar(); }}>
      <div class="logo"><span class="logo-m">IA</span><div><b>LEAN SIX SIGMA</b><small>Acceso al sistema</small></div></div>
      <label>Usuario<input value={u} onInput={e => setU((e.target as HTMLInputElement).value)} autoComplete="username" autoFocus /></label>
      <label>Contraseña<input type="password" value={c} onInput={e => setC((e.target as HTMLInputElement).value)} autoComplete="current-password" /></label>
      <div class="accion-fila"><button class="prim" disabled={ocup || !u || !c}>{ocup ? 'Verificando…' : 'Ingresar'}</button>{err && <span class="resultado s-critico">{err}</span>}</div>
      <div class="ing-demo"><span class="ing-etq">Para revisar el sistema, entre aquí</span><button type="button" class="demo-acceso" disabled={ocup} onClick={() => entrar('', '', true)}>Acceso de demostración (todos los permisos) →</button>
        <small class="tenue">Entra sin contraseña con todas las funciones, incluida Administración. Las cuentas con contraseña están en el Manual de Usuario.</small></div>
    </form>
  </div>;
}

export function Administracion({ repo, actor, alCambiar }: { repo: Repositorio; actor: Usuario; alCambiar: () => void }) {
  const [t, setT] = useState('usuarios'); const [v, setV] = useState(0); const ref = () => { setV(x => x + 1); alCambiar(); };
  return <>
    <div class="p-cab"><div><div class="miga">Administración</div><h1>Usuarios, permisos y asistente de IA</h1><p class="sub">Solo visible para administradores. Cada cambio queda en la bitácora.</p></div></div>
    <div class="subtabs">{[['usuarios', 'Usuarios'], ['ia', 'Asistente de IA'], ['bitacora', 'Bitácora']].map(([k, n]) => <button class={t === k ? 'st on' : 'st'} onClick={() => setT(k)}>{n}</button>)}</div>
    {t === 'usuarios' && <Usuarios repo={repo} actor={actor} v={v} refrescar={ref} />}
    {t === 'ia' && <ConfigIA repo={repo} actor={actor} refrescar={ref} />}
    {t === 'bitacora' && <section class="bloque"><Tabla filas={repo.auditoria(200)} limite={15} cols={[{ titulo: 'Cuándo', valor: (a: any) => new Date(a.cuando).toLocaleString('es-PE') }, { titulo: 'Usuario', valor: (a: any) => a.usuario }, { titulo: 'Acción', valor: (a: any) => <code>{a.accion}</code> }, { titulo: 'Detalle', valor: (a: any) => a.detalle }]} /></section>}
  </>;
}

function Usuarios({ repo, actor, refrescar }: { repo: Repositorio; actor: Usuario; v: number; refrescar: () => void }) {
  const [msg, setMsg] = useState<{ s: 'bien' | 'critico'; t: string } | null>(null); const [nuevo, setNuevo] = useState({ usuario: '', nombre: '', rol: 'analista' as Rol, contrasena: '' }); const [reset, setReset] = useState<{ id: number; c: string } | null>(null);
  const hacer = async (f: () => Promise<void>, ok: string) => { try { await f(); setMsg({ s: 'bien', t: ok }); avisar(ok); refrescar(); } catch (e: any) { setMsg({ s: 'critico', t: e.message }); } };
  const us = repo.usuarios();
  return <>
    <section class="bloque"><h3>Cuentas</h3>
      <Tabla filas={us} limite={20} marca={x => x.activo ? 'bien' : 'sin_datos'} cols={[{ titulo: 'Usuario', valor: x => <b>{x.usuario}</b> }, { titulo: 'Nombre', valor: x => x.nombre },
        { titulo: 'Rol', valor: x => <select value={x.rol} disabled={x.id === actor.id} onChange={e => hacer(() => repo.actualizarUsuario(actor, x.id, { rol: (e.target as HTMLSelectElement).value as Rol }), `Rol de ${x.usuario} actualizado`)}>{(Object.keys(ROLES) as Rol[]).map(r => <option value={r}>{ROLES[r].nombre}</option>)}</select> },
        { titulo: 'Estado', valor: x => x.activo ? 'Activo' : 'Desactivado' }, { titulo: 'Último acceso', valor: x => x.ultimo_acceso ? new Date(x.ultimo_acceso).toLocaleString('es-PE') : '—' },
        { titulo: 'Acciones', valor: x => <span class="acciones-fila">{x.id !== actor.id && <button class="enlace" onClick={() => hacer(() => repo.actualizarUsuario(actor, x.id, { activo: !x.activo }), `${x.usuario} ${x.activo ? 'desactivado' : 'reactivado'}`)}>{x.activo ? 'Desactivar' : 'Reactivar'}</button>}
          <button class="enlace" onClick={() => setReset({ id: x.id, c: '' })}>Restablecer contraseña</button></span> }]} />
      {reset && <div class="fila-form"><label>Nueva contraseña para <b>{us.find(x => x.id === reset.id)?.usuario}</b><input type="password" value={reset.c} onInput={e => setReset({ ...reset, c: (e.target as HTMLInputElement).value })} /></label>
        <button class="prim" onClick={() => hacer(() => repo.restablecerContrasena(actor, reset.id, reset.c), 'Contraseña restablecida').then(() => setReset(null))}>Guardar</button><button class="enlace" onClick={() => setReset(null)}>Cancelar</button></div>}
      {msg && <p class={`resultado s-${msg.s}`}>{msg.t}</p>}
    </section>
    <Plegable titulo="Crear usuario"><div class="form-rejilla">
      <label>Usuario<input value={nuevo.usuario} onInput={e => setNuevo({ ...nuevo, usuario: (e.target as HTMLInputElement).value })} /></label>
      <label>Nombre<input value={nuevo.nombre} disabled={!nuevo.usuario} onInput={e => setNuevo({ ...nuevo, nombre: (e.target as HTMLInputElement).value })} /></label>
      <label>Rol<select value={nuevo.rol} disabled={!nuevo.usuario} onChange={e => setNuevo({ ...nuevo, rol: (e.target as HTMLSelectElement).value as Rol })}>{(Object.keys(ROLES) as Rol[]).map(r => <option value={r}>{ROLES[r].nombre}</option>)}</select></label>
      <label>Contraseña inicial<input type="password" value={nuevo.contrasena} disabled={!nuevo.usuario} onInput={e => setNuevo({ ...nuevo, contrasena: (e.target as HTMLInputElement).value })} /><small class="tenue">{validarContrasena(nuevo.contrasena) ?? 'Válida'}</small></label>
    </div><button class="prim" disabled={!nuevo.usuario || !!validarContrasena(nuevo.contrasena)} onClick={() => hacer(() => repo.crearUsuario(actor, nuevo), `Usuario ${nuevo.usuario} creado`).then(() => setNuevo({ usuario: '', nombre: '', rol: 'analista', contrasena: '' }))}>Crear usuario</button>
      <p class="tenue peq">{(Object.keys(ROLES) as Rol[]).map(r => `${ROLES[r].nombre}: ${ROLES[r].desc}`).join(' · ')}</p></Plegable>
  </>;
}

function ConfigIA({ repo, actor, refrescar }: { repo: Repositorio; actor: Usuario; refrescar: () => void }) {
  const actual = repo.claveIA(); const [modelo, setModelo] = useState(actual.modelo); const [clave, setClave] = useState(''); const [p1, setP1] = useState(''); const [p2, setP2] = useState(''); const [msg, setMsg] = useState<{ s: 'bien' | 'critico'; t: string } | null>(null);
  const guardar = async () => { try { if (!clave.startsWith('sk-')) throw new Error('La clave de Anthropic empieza con «sk-».'); const e = validarContrasena(p1); if (e) throw new Error('Contraseña de protección: ' + e); if (p1 !== p2) throw new Error('Las contraseñas de protección no coinciden.');
    await repo.guardarClaveIA(actor, await cifrar(clave, p1), modelo.trim() || MODELO_IA); setClave(''); setP1(''); setP2(''); setMsg({ s: 'bien', t: 'Clave guardada cifrada (AES-GCM 256). No se guarda en texto plano.' }); refrescar(); } catch (e: any) { setMsg({ s: 'critico', t: e.message }); } };
  return <section class="bloque"><h3>Asistente de IA generativa</h3>
    <p><Sem s={actual.cifrado ? 'bien' : 'sin_datos'} txt={actual.cifrado ? 'Clave configurada (cifrada)' : 'Sin clave configurada'} /> <span class="tenue">Modelo: {actual.modelo}</span></p>
    <p class="tenue">La clave de la API se cifra con una contraseña de protección (PBKDF2 + AES-GCM) y solo se descifra en memoria cuando un usuario autorizado consulta. Al asistente se envía únicamente el resumen de la herramienta, sin datos personales.</p>
    <div class="form-rejilla"><label>Modelo<input value={modelo} onInput={e => setModelo((e.target as HTMLInputElement).value)} /></label>
      <label>Clave de la API de Anthropic<input type="password" value={clave} placeholder="sk-ant-…" onInput={e => setClave((e.target as HTMLInputElement).value)} autoComplete="off" /></label>
      <label>Contraseña de protección<input type="password" value={p1} disabled={!clave} onInput={e => setP1((e.target as HTMLInputElement).value)} /></label>
      <label>Repetir contraseña<input type="password" value={p2} disabled={!p1} onInput={e => setP2((e.target as HTMLInputElement).value)} /></label></div>
    <div class="accion-fila"><button class="prim" disabled={!clave || !p1 || !p2} onClick={guardar}>Guardar clave cifrada</button>{actual.cifrado && <button class="enlace peligro" onClick={async () => { await repo.borrarClaveIA(actor); setMsg({ s: 'bien', t: 'Clave eliminada.' }); refrescar(); }}>Eliminar clave</button>}
      {msg && <span class={`resultado s-${msg.s}`}>{msg.t}</span>}</div>
  </section>;
}

let claveSesion: string | null = null; // clave descifrada solo en memoria durante la sesión
export const olvidarClaveIA = () => { claveSesion = null; };
export function AsistenteIA({ repo, usuario, h, r, corte }: { repo: Repositorio; usuario: Usuario; h: Herramienta; r: Resultado | undefined; corte: Corte }) {
  const [q, setQ] = useState('Explica este resultado en términos simples y dime qué decisión conviene tomar.'); const [pwd, setPwd] = useState(''); const [resp, setResp] = useState<{ t: string; m: string } | null>(null); const [err, setErr] = useState<string | null>(null); const [ocup, setOcup] = useState(false);
  if (!puede(usuario, 'asistente')) return <Plegable titulo="Asistente de IA"><p class="tenue">Su rol ({usuario.rol}) no tiene acceso al asistente.</p></Plegable>;
  const conf = repo.claveIA(); const P = corte.proyecto;
  const contexto = [`Organización: ${P.organizacion}. Proceso: ${P.proceso}. Indicador Y: ${P.y_nombre} (${P.y_unidad}), ${P.sentido}; meta ${P.meta}.`, `Herramienta: ${h.id} ${h.nombre} (etapa ${h.etapa}). Pregunta que responde: ${h.pregunta}`,
    `Estado: ${r?.veredicto ?? 'sin datos'}. Resultado: ${r?.resumen ?? '—'}`, `Recomendaciones del sistema: ${(r?.decision ?? []).join(' ')}`].join('\n');
  const enviar = async () => { setOcup(true); setErr(null); setResp(null);
    try { if (!claveSesion) claveSesion = await descifrar(conf.cifrado!, pwd); const x = await preguntarIA(claveSesion, conf.modelo, contexto, q); setResp({ t: x.texto, m: x.modelo }); repo.registrar(usuario.usuario, 'consulta_ia', `${h.id} · ${x.modelo}`); await repo.persistir(); }
    catch (e: any) { if (/protección/.test(e.message)) claveSesion = null; setErr(e.message); } finally { setOcup(false); } };
  return <Plegable titulo="Preguntar al asistente de IA">
    {!conf.cifrado ? <p class="vacio">El asistente no está configurado. Un administrador debe registrar la clave en <b>Administración → Asistente de IA</b>.</p> : <>
      <div class="chips-q">{['Explica este resultado en términos simples y dime qué decisión conviene tomar.', '¿Qué dato falta para confiar en este resultado?', '¿Qué riesgo tiene actuar ahora?'].map(t => <button class={`g-chip ${q === t ? 'on' : ''}`} onClick={() => setQ(t)}>{t.length > 46 ? t.slice(0, 44) + '…' : t}</button>)}</div>
      <textarea rows={3} value={q} onInput={e => setQ((e.target as HTMLTextAreaElement).value)} />
      {!claveSesion && <label class="fila-form">Contraseña de protección de la clave<input type="password" value={pwd} onInput={e => setPwd((e.target as HTMLInputElement).value)} /></label>}
      <div class="accion-fila"><button class="prim" disabled={ocup || !q || (!claveSesion && !pwd)} onClick={enviar}>{ocup ? 'Consultando…' : 'Preguntar'}</button>{err && <span class="resultado s-critico">{err}</span>}</div>
      {resp && <div class="resp-ia"><div class="tenue peq">Respuesta generada por IA ({resp.m}). Verifíquela con los datos antes de decidir.</div>{resp.t.split('\n').filter(Boolean).map(l => <p>{l}</p>)}</div>}
    </>}
  </Plegable>;
}

export function TerminosReferencia({ usuario }: { usuario: Usuario }): ComponentChildren {
  const completo = puede(usuario, 'cargar');
  const S = (t: string, c: ComponentChildren) => <section class="bloque"><h3>{t}</h3>{c}</section>;
  return <>
    <p class="tenue">Términos de referencia técnicos de desarrollo · <b>versión 1.0</b> · 03/12/2026. {completo ? '' : 'Su rol ve la versión resumida.'}</p>
    {S('1. Propósito', <p>Disponer de un sistema informático que guíe proyectos de mejora Lean Six Sigma (DMAIC) en cualquier organización, desde la carga validada de datos hasta la estimación de resultados y ahorros, con trazabilidad y reproducibilidad de cada cálculo.</p>)}
    {S('2. Alcance', <ul class="lista"><li>Proyectos DMAIC sobre procesos existentes; indicador Y de proporción o continuo.</li><li>Carga por Excel 05 (contrato 05-v1.1) con validación por hoja, fila y columna; base de datos SQLite local.</li><li>15 herramientas en 5 etapas; seguimiento, resultados, Excel 07 y 08.</li><li>Usuarios y permisos; asistente de IA; tipo de cambio en línea; simulación Monte Carlo.</li></ul>)}
    {S('3. Condiciones de operación', <ul class="lista"><li>EXE portable para Windows 10/11 de 64 bits, sin instalación; datos en %APPDATA%\IA Lean Six Sigma.</li><li>HTML de un solo archivo para Edge o Chrome; datos en el almacenamiento del navegador.</li><li>Internet para el tipo de cambio (BCRP/SBS) y el asistente de IA; sin conexión, el resto funciona.</li></ul>)}
    {completo && <>
      {S('4. Secuencia de desarrollo', <ol class="lista"><li>Preparación y megaprompt (ChatGPT).</li><li>Decisión técnica y prueba de viabilidad en Windows.</li><li>Análisis funcional, contrato de datos y catálogo.</li><li>Versión funcional y DMAIC completo con pruebas automáticas.</li><li>Seguimiento, ahorros y reportes.</li><li>Rediseño de experiencia de usuario, segundo caso y gráficos interactivos.</li><li>Seguridad, asistente de IA, términos de referencia y simulación.</li><li>Validación integral, documentos y entrega.</li></ol>)}
      {S('5. Requisitos', <ul class="lista"><li>RF-01 a RF-04: cargar, validar, evitar duplicados y registrar en base de datos con transacción atómica.</li><li>RF-05 y RF-06: conservar y recuperar; configurar para cualquier organización.</li><li>RF-07 a RF-11: DMAIC con 2 o más herramientas por etapa, seguimiento, variables y fórmulas, ahorros, Excel 07/08.</li><li>RF-12: conectividad. RF-13: leyenda de estados. RF-14: usuarios y permisos. RF-15: asistente de IA. RF-16: estos términos. RF-17: simulación.</li></ul>)}
      {S('6. Tecnologías validadas', <ul class="lista"><li>Electron 45 (EXE portable), Preact, TypeScript y Vite (HTML autocontenido).</li><li>SQLite compilado a WebAssembly (sql.js 1.17), ExcelJS 4.4, Chart.js 4.6 con zoom, KaTeX (MathML).</li><li>WebCrypto: PBKDF2 y AES-GCM. Pruebas: Vitest y Playwright.</li></ul>)}
      {S('7. Criterios de aceptación', <ul class="lista"><li>El EXE abre desde el ZIP extraído y el HTML desde el navegador.</li><li>El Excel 05 carga; uno con errores se rechaza indicando hoja, fila y columna; los datos se conservan al reabrir.</li><li>Las herramientas reproducen los valores de referencia (pruebas automáticas aprobadas).</li><li>Una operación no permitida se rechaza según el rol; la pantalla coincide con los Excel 07 y 08.</li></ul>)}
      {S('8. Limitaciones conocidas', <ul class="lista"><li>EXE sin firma digital: Windows puede mostrar un aviso de SmartScreen.</li><li>El tipo de cambio oficial se publica con un día de desfase; el asistente requiere una clave de API con saldo.</li><li>Los datos «después» de la demostración son simulados y están rotulados.</li></ul>)}
    </>}
  </>;
}
