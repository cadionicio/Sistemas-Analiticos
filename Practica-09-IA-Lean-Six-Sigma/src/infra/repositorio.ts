// Repositorio SQLite (sql.js/WASM). Esquema derivado del contrato del Excel 05 (fuente única de verdad).
// Persistencia: EXE → archivo .sqlite en %APPDATA% (escritura atómica); navegador → IndexedDB.
import initSqlJs, { type Database } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { HOJAS, type Registro, type Resultado05 } from '../dominio/contrato05';
import { hashContrasena, verificarContrasena, validarContrasena, type Cifrado } from './seguridad';

declare global { interface Window { ialsNative?: { cargarBD(): Promise<Uint8Array | null>; guardarBD(b: Uint8Array): Promise<string>; ruta(): Promise<string>; red?: (u: string, ms: number) => Promise<any> } } }
export const VERSION_ESQUEMA = 3;
export type Rol = 'administrador' | 'analista' | 'consulta';
export interface Usuario { id: number; usuario: string; nombre: string; rol: Rol; activo: boolean; creado_en?: string; ultimo_acceso?: string | null }
export const MODELO_IA = 'claude-sonnet-5-5';
/** Cuentas iniciales (se deben cambiar las contraseñas al poner el sistema en uso). */
export const USUARIOS_INICIALES: [string, string, Rol, string][] = [['admin', 'Administrador del sistema', 'administrador', 'Admin2026'], ['analista', 'Analista de mejora (demostración)', 'analista', 'Analista2026'], ['consulta', 'Usuario de consulta', 'consulta', 'Consulta2026']];
/** Matriz de permisos por rol. La verifica el repositorio (componente que autoriza), no solo la interfaz. */
export const PERMISOS: Record<Rol, string[]> = { administrador: ['ver', 'cargar', 'revisar', 'exportar', 'asistente', 'administrar'], analista: ['ver', 'cargar', 'revisar', 'exportar', 'asistente'], consulta: ['ver', 'exportar'] };
export const puede = (u: Usuario | null, p: string) => !!u && PERMISOS[u.rol].includes(p);
export function exigir(u: Usuario | null, p: string) { if (!puede(u, p)) throw new Error(`Operación no permitida para el rol «${u?.rol ?? 'sin sesión'}».`); }
/** Migración aditiva: agrega a cada tabla las columnas nuevas del contrato (los datos existentes se conservan). */
function migrar(db: Database) {
  for (const h of HOJAS.filter(h => h.forma === 'tabla')) {
    const t = `h_${h.nombre.toLowerCase()}`; const r = db.exec(`PRAGMA table_info(${t})`); const existentes = new Set(r.length ? r[0].values.map(v => String(v[1])) : []);
    for (const c of h.columnas) if (!existentes.has(c.clave)) db.exec(`ALTER TABLE ${t} ADD COLUMN "${c.clave}" ${c.tipo === 'entero' ? 'INTEGER' : c.tipo === 'decimal' ? 'REAL' : 'TEXT'}`);
  }
  for (const c of HOJAS[0].columnas) { const r = db.exec('PRAGMA table_info(proyecto)'); if (r.length && !r[0].values.some(v => v[1] === c.clave)) db.exec(`ALTER TABLE proyecto ADD COLUMN "${c.clave}" ${c.tipo === 'entero' ? 'INTEGER' : c.tipo === 'decimal' ? 'REAL' : 'TEXT'}`); }
}

const tipoSQL = (t: string) => (t === 'entero' ? 'INTEGER' : t === 'decimal' ? 'REAL' : 'TEXT');
const q = (s: string) => `"${s}"`;
const lit = (s: string) => `'${s.replace(/'/g, "''")}'`;
const tabla = (hoja: string) => `h_${hoja.toLowerCase()}`;
function restricciones(c: { clave: string; min?: number; max?: number; opciones?: string[] }) {
  const r: string[] = [];
  if (c.min !== undefined) r.push(`${q(c.clave)} >= ${c.min}`); if (c.max !== undefined) r.push(`${q(c.clave)} <= ${c.max}`);
  if (c.opciones) r.push(`${q(c.clave)} IN (${c.opciones.map(lit).join(',')})`);
  return r.length ? ` CHECK(${q(c.clave)} IS NULL OR (${r.join(' AND ')}))` : '';
}
export function ddl(): string {
  const P = HOJAS[0];
  let s = `PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS meta(clave TEXT PRIMARY KEY, valor TEXT);
CREATE TABLE IF NOT EXISTS proyecto(id INTEGER PRIMARY KEY, ${P.columnas.map(c => `${q(c.clave)} ${tipoSQL(c.tipo)}${restricciones(c)}`).join(', ')}, creado_en TEXT NOT NULL, actualizado_en TEXT NOT NULL, UNIQUE(codigo));
CREATE TABLE IF NOT EXISTS lote(id INTEGER PRIMARY KEY, proyecto_id INTEGER NOT NULL REFERENCES proyecto(id), archivo TEXT NOT NULL, huella TEXT NOT NULL,
  confirmado_en TEXT NOT NULL, usuario TEXT, resumen TEXT NOT NULL, configuracion TEXT NOT NULL, UNIQUE(proyecto_id, huella));
CREATE TABLE IF NOT EXISTS revision(lote_id INTEGER NOT NULL REFERENCES lote(id) ON DELETE CASCADE, herramienta TEXT NOT NULL, revisado_en TEXT NOT NULL, usuario TEXT, PRIMARY KEY(lote_id, herramienta));
CREATE TABLE IF NOT EXISTS auditoria(id INTEGER PRIMARY KEY, cuando TEXT NOT NULL, usuario TEXT, accion TEXT NOT NULL, detalle TEXT);
CREATE TABLE IF NOT EXISTS usuario(id INTEGER PRIMARY KEY, usuario TEXT NOT NULL UNIQUE, nombre TEXT NOT NULL, rol TEXT NOT NULL CHECK(rol IN ('administrador','analista','consulta')),
  activo INTEGER NOT NULL DEFAULT 1 CHECK(activo IN (0,1)), sal TEXT NOT NULL, hash TEXT NOT NULL, creado_en TEXT NOT NULL, ultimo_acceso TEXT);
`;
  for (const h of HOJAS.filter(h => h.forma === 'tabla'))
    s += `CREATE TABLE IF NOT EXISTS ${tabla(h.nombre)}(lote_id INTEGER NOT NULL REFERENCES lote(id) ON DELETE CASCADE, fila INTEGER NOT NULL, ${h.columnas.map(c => `${q(c.clave)} ${tipoSQL(c.tipo)}${restricciones(c)}`).join(', ')}, PRIMARY KEY(lote_id, fila));\n`;
  return s;
}

const IDB = { db: 'ia_lean_six_sigma', store: 'bd', key: 'principal' };
function idb(): Promise<IDBDatabase> { return new Promise((ok, ko) => { const r = indexedDB.open(IDB.db, 1); r.onupgradeneeded = () => r.result.createObjectStore(IDB.store); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); }); }
async function idbGet(): Promise<Uint8Array | null> { const d = await idb(); return new Promise((ok, ko) => { const x = d.transaction(IDB.store).objectStore(IDB.store).get(IDB.key); x.onsuccess = () => ok(x.result ?? null); x.onerror = () => ko(x.error); }); }
async function idbPut(b: Uint8Array): Promise<void> { const d = await idb(); return new Promise((ok, ko) => { const t = d.transaction(IDB.store, 'readwrite'); t.objectStore(IDB.store).put(b, IDB.key); t.oncomplete = () => ok(); t.onerror = () => ko(t.error); }); }

export interface ProyectoResumen { id: number; codigo: string; nombre: string; organizacion: string; proceso: string; lotes: number; ultimo: string | null }
export interface LoteInfo { id: number; archivo: string; huella: string; confirmado_en: string; resumen: any }

export class Repositorio {
  private constructor(private db: Database, readonly backend: string) {}
  static async abrir(): Promise<Repositorio> {
    const SQL = await initSqlJs({ locateFile: () => wasmUrl });
    const n = window.ialsNative; const bytes = n ? await n.cargarBD() : await idbGet();
    let db = bytes ? new SQL.Database(bytes) : new SQL.Database();
    // Una base de la prueba de viabilidad (esquema 0) se conserva aparte y se inicia una nueva.
    const v = db.exec("SELECT name FROM sqlite_master WHERE name='meta'"); const vieja = bytes && !v.length;
    if (vieja) db = new SQL.Database();
    db.exec(ddl()); migrar(db); db.run('INSERT OR REPLACE INTO meta VALUES(?,?)', ['version_esquema', String(VERSION_ESQUEMA)]);
    const repo = new Repositorio(db, n ? `Archivo SQLite: ${await n.ruta()}` : 'IndexedDB del navegador (SQLite-WASM)');
    if (!repo.filas('SELECT 1 FROM usuario LIMIT 1').length) { await repo.sembrarUsuarios(); }
    else if (vieja) await repo.persistir();
    return repo;
  }
  async persistir() { const b = this.db.export(); if (window.ialsNative) await window.ialsNative.guardarBD(b); else await idbPut(b); }
  private filas<T = any>(sql: string, p: any[] = []): T[] { const r = this.db.exec(sql, p); if (!r.length) return []; return r[0].values.map(v => Object.fromEntries(r[0].columns.map((c, i) => [c, v[i]]))) as T[]; }

  proyectos(): ProyectoResumen[] { return this.filas(`SELECT p.id, p.codigo, p.nombre, p.organizacion, p.proceso, COUNT(l.id) lotes, MAX(l.confirmado_en) ultimo FROM proyecto p LEFT JOIN lote l ON l.proyecto_id=p.id GROUP BY p.id ORDER BY ultimo DESC`); }
  idPorCodigo(codigo: string): number | null { return this.filas<{ id: number }>('SELECT id FROM proyecto WHERE codigo=?', [codigo])[0]?.id ?? null; }
  existeHuella(pid: number | null, h: string) { return pid !== null && this.filas('SELECT 1 FROM lote WHERE proyecto_id=? AND huella=?', [pid, h]).length > 0; }
  lotes(pid: number): LoteInfo[] { return this.filas<any>('SELECT id, archivo, huella, confirmado_en, resumen FROM lote WHERE proyecto_id=? ORDER BY id DESC', [pid]).map(l => ({ ...l, resumen: JSON.parse(l.resumen) })); }

  /** Confirma un libro validado como un nuevo corte del proyecto (transacción atómica). */
  async confirmar(archivo: string, huella: string, v: Resultado05, usuario = 'demo', actor: Usuario | null = null): Promise<{ proyectoId: number; loteId: number; nuevo: boolean }> {
    if (actor) exigir(actor, 'cargar');
    if (v.bloqueado || !v.proyecto) throw new Error('El libro tiene errores bloqueantes.');
    const P = v.proyecto, cols = HOJAS[0].columnas.map(c => c.clave), ahora = new Date().toISOString();
    this.db.exec('BEGIN');
    try {
      let pid = this.idPorCodigo(String(P.codigo)); const nuevo = pid === null;
      if (nuevo) { this.db.run(`INSERT INTO proyecto(${cols.map(q).join(',')}, creado_en, actualizado_en) VALUES(${cols.map(() => '?').join(',')}, ?, ?)`, [...cols.map(c => P[c] ?? null), ahora, ahora]); pid = this.filas<{ id: number }>('SELECT last_insert_rowid() id')[0].id; }
      else this.db.run(`UPDATE proyecto SET ${cols.map(c => `${q(c)}=?`).join(',')}, actualizado_en=? WHERE id=?`, [...cols.map(c => P[c] ?? null), ahora, pid]);
      this.db.run('INSERT INTO lote(proyecto_id, archivo, huella, confirmado_en, usuario, resumen, configuracion) VALUES(?,?,?,?,?,?,?)', [pid, archivo, huella, ahora, usuario, JSON.stringify(v.resumen), JSON.stringify(P)]);
      const lid = this.filas<{ id: number }>('SELECT last_insert_rowid() id')[0].id;
      for (const h of HOJAS.filter(h => h.forma === 'tabla')) {
        const filas = v.tablas[h.nombre] ?? []; if (!filas.length) continue;
        const cs = h.columnas.map(c => c.clave); const st = this.db.prepare(`INSERT INTO ${tabla(h.nombre)}(lote_id, fila, ${cs.map(q).join(',')}) VALUES(?,?,${cs.map(() => '?').join(',')})`);
        filas.forEach((f, i) => st.run([lid, i + 1, ...cs.map(c => f[c] ?? null)])); st.free();
      }
      this.db.run('INSERT INTO auditoria(cuando, usuario, accion, detalle) VALUES(?,?,?,?)', [ahora, usuario, nuevo ? 'crear_proyecto_y_cargar' : 'cargar_corte', `${P.codigo} · ${archivo} · lote ${lid}`]);
      this.db.exec('COMMIT');
      await this.persistir();
      return { proyectoId: pid!, loteId: lid, nuevo };
    } catch (e) { this.db.exec('ROLLBACK'); throw e; }
  }
  /** Corte vigente = último lote confirmado del proyecto. */
  corte(pid: number): { proyecto: Registro; tablas: Record<string, Registro[]>; lote: { id: number; archivo: string; confirmado_en: string } } | null {
    const l = this.filas<any>('SELECT id, archivo, confirmado_en, configuracion FROM lote WHERE proyecto_id=? ORDER BY id DESC LIMIT 1', [pid])[0]; if (!l) return null;
    const tablas: Record<string, Registro[]> = {};
    for (const h of HOJAS.filter(h => h.forma === 'tabla')) tablas[h.nombre] = this.filas(`SELECT ${h.columnas.map(c => q(c.clave)).join(',')} FROM ${tabla(h.nombre)} WHERE lote_id=? ORDER BY fila`, [l.id]);
    return { proyecto: JSON.parse(l.configuracion), tablas, lote: { id: l.id, archivo: l.archivo, confirmado_en: l.confirmado_en } };
  }
  /** Revisión del usuario: marca una herramienta como revisada en el corte vigente (el progreso se reinicia con un corte nuevo). */
  async marcarRevisado(loteId: number, herramienta: string, revisado: boolean, usuario = 'demo', actor: Usuario | null = null) {
    if (actor) exigir(actor, 'revisar');
    if (revisado) this.db.run('INSERT OR REPLACE INTO revision VALUES(?,?,?,?)', [loteId, herramienta, new Date().toISOString(), usuario]);
    else this.db.run('DELETE FROM revision WHERE lote_id=? AND herramienta=?', [loteId, herramienta]);
    await this.persistir();
  }
  revisados(loteId: number): Set<string> { return new Set(this.filas<{ herramienta: string }>('SELECT herramienta FROM revision WHERE lote_id=?', [loteId]).map(x => x.herramienta)); }
  // ───── Usuarios y permisos ─────
  async sembrarUsuarios() {
    for (const [u, n, r, c] of USUARIOS_INICIALES) { const h = await hashContrasena(c); this.db.run('INSERT OR IGNORE INTO usuario(usuario,nombre,rol,activo,sal,hash,creado_en) VALUES(?,?,?,?,?,?,?)', [u, n, r, 1, h.sal, h.hash, new Date().toISOString()]); }
    this.registrar('sistema', 'crear_usuarios_iniciales', USUARIOS_INICIALES.map(x => x[0]).join(', ')); await this.persistir();
  }
  usuarios(): Usuario[] { return this.filas<any>('SELECT id, usuario, nombre, rol, activo, creado_en, ultimo_acceso FROM usuario ORDER BY id').map(u => ({ ...u, activo: !!u.activo })); }
  async autenticar(usuario: string, contrasena: string): Promise<Usuario> {
    const u = this.filas<any>('SELECT * FROM usuario WHERE usuario=?', [usuario.trim().toLowerCase()])[0];
    if (!u || !(await verificarContrasena(contrasena, u.sal, u.hash))) { this.registrar(usuario, 'acceso_denegado', 'Usuario o contraseña incorrectos'); await this.persistir(); throw new Error('Usuario o contraseña incorrectos.'); }
    if (!u.activo) { this.registrar(usuario, 'acceso_denegado', 'Cuenta desactivada'); await this.persistir(); throw new Error('La cuenta está desactivada. Consulte al administrador.'); }
    this.db.run('UPDATE usuario SET ultimo_acceso=? WHERE id=?', [new Date().toISOString(), u.id]); this.registrar(u.usuario, 'inicio_sesion', u.rol); await this.persistir();
    return { id: u.id, usuario: u.usuario, nombre: u.nombre, rol: u.rol, activo: true };
  }
  /** Acceso de demostración pública: cuenta «demo» con TODOS los permisos (rol administrador). Se crea si no existe, con contraseña aleatoria (solo entra por el botón). */
  async accesoDemostracion(): Promise<Usuario> {
    let u = this.filas<any>("SELECT * FROM usuario WHERE usuario='demo'")[0];
    if (!u) { const h = await hashContrasena(crypto.randomUUID() + 'A1'); this.db.run('INSERT INTO usuario(usuario,nombre,rol,activo,sal,hash,creado_en) VALUES(?,?,?,?,?,?,?)', ['demo', 'Demostración (todos los permisos)', 'administrador', 1, h.sal, h.hash, new Date().toISOString()]); u = this.filas<any>("SELECT * FROM usuario WHERE usuario='demo'")[0]; }
    this.db.run("UPDATE usuario SET rol='administrador', activo=1, ultimo_acceso=? WHERE id=?", [new Date().toISOString(), u.id]);
    this.registrar('demo', 'inicio_sesion', 'acceso de demostración (todos los permisos)'); await this.persistir();
    return { id: u.id, usuario: 'demo', nombre: u.nombre, rol: 'administrador', activo: true };
  }
  private adminsActivos(excepto?: number) { return this.filas<any>("SELECT COUNT(*) n FROM usuario WHERE rol='administrador' AND activo=1 AND id<>?", [excepto ?? -1])[0].n as number; }
  async crearUsuario(actor: Usuario, d: { usuario: string; nombre: string; rol: Rol; contrasena: string }) {
    exigir(actor, 'administrar'); const e = validarContrasena(d.contrasena); if (e) throw new Error(e);
    const u = d.usuario.trim().toLowerCase(); if (!/^[a-z0-9._-]{3,30}$/.test(u)) throw new Error('El usuario debe tener 3 a 30 caracteres: letras, números, punto, guion o guion bajo.');
    if (this.filas('SELECT 1 FROM usuario WHERE usuario=?', [u]).length) throw new Error('Ese usuario ya existe.');
    const h = await hashContrasena(d.contrasena); this.db.run('INSERT INTO usuario(usuario,nombre,rol,activo,sal,hash,creado_en) VALUES(?,?,?,?,?,?,?)', [u, d.nombre.trim() || u, d.rol, 1, h.sal, h.hash, new Date().toISOString()]);
    this.registrar(actor.usuario, 'crear_usuario', `${u} (${d.rol})`); await this.persistir();
  }
  async actualizarUsuario(actor: Usuario, id: number, c: { rol?: Rol; activo?: boolean }) {
    exigir(actor, 'administrar'); const u = this.filas<any>('SELECT * FROM usuario WHERE id=?', [id])[0]; if (!u) throw new Error('Usuario no encontrado.');
    const quitaAdmin = u.rol === 'administrador' && u.activo && ((c.rol && c.rol !== 'administrador') || c.activo === false);
    if (quitaAdmin && this.adminsActivos(id) === 0) throw new Error('No se puede: es el último administrador activo. Cree o active otro administrador primero.');
    if (c.rol) this.db.run('UPDATE usuario SET rol=? WHERE id=?', [c.rol, id]); if (c.activo !== undefined) this.db.run('UPDATE usuario SET activo=? WHERE id=?', [c.activo ? 1 : 0, id]);
    this.registrar(actor.usuario, 'actualizar_usuario', `${u.usuario}: ${c.rol ? 'rol ' + c.rol : ''}${c.activo !== undefined ? (c.activo ? 'reactivado' : 'desactivado') : ''}`); await this.persistir();
  }
  async restablecerContrasena(actor: Usuario, id: number, nueva: string) {
    if (actor.id !== id) exigir(actor, 'administrar'); const e = validarContrasena(nueva); if (e) throw new Error(e);
    const h = await hashContrasena(nueva); this.db.run('UPDATE usuario SET sal=?, hash=? WHERE id=?', [h.sal, h.hash, id]);
    this.registrar(actor.usuario, 'restablecer_contrasena', `usuario id ${id}`); await this.persistir();
  }
  // ───── Asistente de IA: solo se guarda la clave cifrada ─────
  async guardarClaveIA(actor: Usuario, c: Cifrado, modelo: string) { exigir(actor, 'administrar'); this.db.run('INSERT OR REPLACE INTO meta VALUES(?,?)', ['ia_clave_cifrada', JSON.stringify(c)]); this.db.run('INSERT OR REPLACE INTO meta VALUES(?,?)', ['ia_modelo', modelo]); this.registrar(actor.usuario, 'configurar_asistente_ia', `modelo ${modelo}; clave cifrada AES-GCM`); await this.persistir(); }
  async borrarClaveIA(actor: Usuario) { exigir(actor, 'administrar'); this.db.run("DELETE FROM meta WHERE clave='ia_clave_cifrada'"); this.registrar(actor.usuario, 'borrar_clave_ia', ''); await this.persistir(); }
  claveIA(): { cifrado: Cifrado | null; modelo: string } { const c = this.filas<{ valor: string }>("SELECT valor FROM meta WHERE clave='ia_clave_cifrada'")[0]?.valor; return { cifrado: c ? JSON.parse(c) : null, modelo: this.filas<{ valor: string }>("SELECT valor FROM meta WHERE clave='ia_modelo'")[0]?.valor ?? MODELO_IA }; }
  registrar(usuario: string, accion: string, detalle: string) { this.db.run('INSERT INTO auditoria(cuando, usuario, accion, detalle) VALUES(?,?,?,?)', [new Date().toISOString(), usuario, accion, detalle]); }
  auditoria(n = 50) { return this.filas('SELECT cuando, usuario, accion, detalle FROM auditoria ORDER BY id DESC LIMIT ?', [n]); }
  preferencia(clave: string, valor?: string): string | null {
    if (valor !== undefined) { this.db.run('INSERT OR REPLACE INTO meta VALUES(?,?)', [`pref_${clave}`, valor]); void this.persistir(); return valor; }
    return this.filas<{ valor: string }>('SELECT valor FROM meta WHERE clave=?', [`pref_${clave}`])[0]?.valor ?? null;
  }
}
