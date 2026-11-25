// Firebase falso para os testes de ponta a ponta (tests/e2e/test_site.py).
// O Playwright entrega este arquivo no lugar de firebase-app.js, firebase-auth.js e firebase-database.js.
// Banco e usuário ficam no localStorage do navegador de teste, para sobreviver às trocas de página.

const DB_KEY = "__fakeDB";
const USER_KEY = "__fakeUser";

function lerDB() { return JSON.parse(localStorage.getItem(DB_KEY) || "{}"); }
function salvarDB(db) { localStorage.setItem(DB_KEY, JSON.stringify(db)); notificar(); }
function partes(path) { return String(path || "").split("/").filter(Boolean); }
function clone(v) { return v === undefined ? null : JSON.parse(JSON.stringify(v)); }

function ler(path) {
  let n = lerDB();
  for (const p of partes(path)) { if (n == null || typeof n !== "object") return null; n = n[p]; }
  return n === undefined ? null : n;
}
function escrever(path, valor) {
  const db = lerDB();
  const ps = partes(path);
  if (ps.length === 0) { salvarDB(valor ?? {}); return; }
  let n = db;
  ps.slice(0, -1).forEach(p => { if (typeof n[p] !== "object" || n[p] === null) n[p] = {}; n = n[p]; });
  if (valor === null || valor === undefined) delete n[ps.at(-1)];
  else n[ps.at(-1)] = clone(valor);
  salvarDB(db);
}

// ---------- app ----------
export function initializeApp(config) { return { options: config }; }

// ---------- auth ----------
const ouvintesAuth = [];
function usuarioAtual() { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); }
function definirUsuario(u) {
  if (u) localStorage.setItem(USER_KEY, JSON.stringify(u)); else localStorage.removeItem(USER_KEY);
  authObj.currentUser = u;
  ouvintesAuth.forEach(cb => setTimeout(() => cb(u), 0));
}
const authObj = { currentUser: usuarioAtual() };
export function getAuth() { authObj.currentUser = usuarioAtual(); return authObj; }
export function onAuthStateChanged(auth, cb) {
  ouvintesAuth.push(cb);
  setTimeout(() => cb(usuarioAtual()), 0);
  return () => { const i = ouvintesAuth.indexOf(cb); if (i >= 0) ouvintesAuth.splice(i, 1); };
}
function erroAuth(code) { const e = new Error(code); e.code = code; return e; }
export async function signInWithEmailAndPassword(auth, email, senha) {
  const contas = JSON.parse(localStorage.getItem("__fakeContas") || "{}");
  const c = contas[email];
  if (!c || c.senha !== senha) throw erroAuth("auth/invalid-credential");
  const user = { uid: c.uid, email, displayName: c.nome || null };
  definirUsuario(user);
  return { user };
}
export async function createUserWithEmailAndPassword(auth, email, senha) {
  const contas = JSON.parse(localStorage.getItem("__fakeContas") || "{}");
  if (contas[email]) throw erroAuth("auth/email-already-in-use");
  const uid = "uid_" + Math.random().toString(36).slice(2, 10);
  contas[email] = { uid, senha };
  localStorage.setItem("__fakeContas", JSON.stringify(contas));
  const user = { uid, email, displayName: null };
  definirUsuario(user);
  return { user };
}
export class GoogleAuthProvider {}
export async function signInWithPopup() {
  const user = { uid: "uid_google", email: "google@teste.local", displayName: "Teste Google" };
  definirUsuario(user);
  return { user };
}
export async function signOut() { definirUsuario(null); }
export async function updateProfile() {}

// ---------- database ----------
const ouvintesDB = [];
function notificar() {
  ouvintesDB.forEach(({ path, cb }) => setTimeout(() => cb(snapshot(path)), 0));
}
function snapshot(path) {
  const v = clone(ler(path));
  return { exists: () => v !== null, val: () => v, key: partes(path).at(-1) || null };
}
export function getDatabase() { return {}; }
export function ref(db, path = "") { return { path: partes(path).join("/"), key: partes(path).at(-1) || null }; }
export async function get(r) { return snapshot(r.path); }
export async function set(r, valor) { escrever(r.path, valor); }
export async function update(r, valores) {
  Object.entries(valores || {}).forEach(([k, v]) => escrever(`${r.path}/${k}`, v));
}
export async function remove(r) { escrever(r.path, null); }
export function push(r) {
  const key = "-fake" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  return ref(null, `${r.path}/${key}`);
}
export function onValue(r, cb) {
  const item = { path: r.path, cb };
  ouvintesDB.push(item);
  setTimeout(() => cb(snapshot(r.path)), 0);
  return () => { const i = ouvintesDB.indexOf(item); if (i >= 0) ouvintesDB.splice(i, 1); };
}
