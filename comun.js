/* Código compartido por la página de registro y la de resultados */
const DAYS = ['2026-12-17','2026-12-18','2026-12-19','2026-12-20','2026-12-21','2026-12-22','2026-12-23','2026-12-24'];
const KEY = 'novena-asistencia-v1';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const plural = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

function loadState(){
  try{ const s = JSON.parse(localStorage.getItem(KEY)); if(s && Array.isArray(s.people) && s.att) return s; }catch(e){}
  return {people:[], att:{}};
}
let state = loadState();
function saveState(){
  try{ localStorage.setItem(KEY, JSON.stringify(state)); return true; }
  catch(e){ alert('No se pudo guardar en este celular. Avise a la persona encargada.'); return false; }
}
function todayKey(){
  const d = new Date(), p = n => String(n).padStart(2,'0');
  return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());
}
function dayLabel(k, long){
  const [y,m,d] = k.split('-').map(Number);
  const t = new Date(y,m-1,d).toLocaleDateString('es-CO', long ? {weekday:'long',day:'numeric',month:'long'} : {weekday:'short',day:'numeric',month:'short'});
  return t.charAt(0).toUpperCase() + t.slice(1);
}
const attOf = day => new Set(state.att[day] || []);
/* Solo se lleva asistencia de niños; si quedó algún adulto de pruebas anteriores, se ignora */
const kids = () => state.people.filter(p => p.type !== 'adulto');
const kind = p => p.type === 'adulto' ? 'A' : (p.gender === 'F' ? 'F' : 'M');
const kindLabel = p => p.type === 'adulto' ? 'Adulto' : (p.gender === 'F' ? 'Niña' : 'Niño');
const kindIcon = p => p.type === 'adulto' ? '🧑' : (p.gender === 'F' ? '👧' : '👦');
const AGE_BANDS = ['0-4','5-8','9-12','13-17'];
const bandOf = a => a<=4 ? '0-4' : a<=8 ? '5-8' : a<=12 ? '9-12' : '13-17';

function counts(day){
  const a = attOf(day), c = {M:0,F:0,ages:{}};
  kids().forEach(p => {
    if(!a.has(p.id)) return;
    c[kind(p)]++;
    if(p.type==='nino' && p.age!=null){ const b = bandOf(p.age); c.ages[b] = (c.ages[b]||0)+1; }
  });
  c.total = c.M + c.F;
  return c;
}
function personTotals(){
  return kids().map(p => {
    const days = DAYS.filter(d => (state.att[d]||[]).includes(p.id));
    return {p, days, n: days.length};
  }).sort((a,b) => b.n - a.n || a.p.name.localeCompare(b.p.name,'es'));
}
function personSub(p){ return kindLabel(p) + (p.type==='nino' && p.age!=null ? ' · '+plural(p.age,'año','años') : ''); }

function download(name, text, type){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text],{type}));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
const csvCell = v => '"'+String(v).replace(/"/g,'""')+'"';
function exportCsv(){
  const head = ['Nombre','Tipo','Edad',...DAYS.map(d=>'Dic '+ +d.slice(8)),'Total novenas'];
  const lines = personTotals().map(r => [r.p.name,kindLabel(r.p),r.p.age??'',...DAYS.map(d=>r.days.includes(d)?1:0),r.n].map(csvCell).join(','));
  download('asistencia-novena.csv','\ufeff'+[head.map(csvCell).join(','),...lines].join('\n'),'text/csv;charset=utf-8');
}
function exportJson(){ download('copia-novena-'+todayKey()+'.json', JSON.stringify(state), 'application/json'); }


/* ---------- cambios (se guardan aquí y, si está conectado, se envían a Google Sheets) ---------- */
const slug = s => norm(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function newId(name){
  const base = 'n-' + slug(name);
  return state.people.some(p => p.id === base) ? base + '-' + Math.random().toString(36).slice(2,6) : base;
}
function setAtt(day, id, on){
  const arr = state.att[day] = state.att[day] || [], i = arr.indexOf(id);
  if(on && i < 0) arr.push(id);
  if(!on && i >= 0) arr.splice(i,1);
}
function applyLocal(op){
  if(op.k === 'p'){
    const i = state.people.findIndex(x => x.id === op.p.id);
    if(i >= 0) state.people[i] = {...state.people[i], ...op.p}; else state.people.push({...op.p});
  } else if(op.k === 'd'){
    state.people = state.people.filter(x => x.id !== op.id);
    Object.keys(state.att).forEach(d => state.att[d] = state.att[d].filter(i => i !== op.id));
  } else if(op.k === 'a'){ setAtt(op.day, op.id, op.on); }
}
const personOp = p => ({k:'p', p:{id:p.id, name:p.name, type:'nino', gender:p.gender, age:p.age}});
function actAtt(day, id, on){ setAtt(day, id, on); saveState(); pushOp({k:'a', day, id, on}); }
function actPerson(p){ const op = personOp(p); applyLocal(op); saveState(); pushOp(op); }
function actDelete(id){ applyLocal({k:'d', id}); saveState(); pushOp({k:'d', id}); }
function actWipe(){ state.people.map(p => p.id).forEach(actDelete); state = {people:[], att:{}}; saveState(); }

/* Suma niños y asistencias de otro registro sin borrar lo que ya hay. Si apply es false, solo cuenta. */
function mergeData(s, apply){
  const byName = new Map(kids().map(p => [norm(p.name), p.id])), used = new Set(state.people.map(p=>p.id));
  const map = {}, nuevos = [];
  s.people.forEach(p => {
    if(p.type === 'adulto') return;
    const k = norm(p.name);
    if(byName.has(k)){ map[p.id] = byName.get(k); return; }
    const id = used.has(p.id) ? newId(p.name) : p.id;
    used.add(id); map[p.id] = id; byName.set(k,id); nuevos.push({...p, id});
  });
  if(apply){
    nuevos.forEach(actPerson);
    DAYS.forEach(d => (s.att[d] || []).forEach(id => { const m = map[id]; if(m && !attOf(d).has(m)) actAtt(d, m, true); }));
  }
  return nuevos.length;
}
const b64u = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const unb64u = t => { let b = t.replace(/-/g,'+').replace(/_/g,'/'); while(b.length % 4) b += '=';
  return new TextDecoder().decode(Uint8Array.from(atob(b), ch => ch.charCodeAt(0))); };

/* Enlace de carga: ...#cargar=<base64url de {d:"2026-12-17",p:[[nombre,edad,"M"|"F"],...]}> */
function importFromHash(){
  const m = location.hash.match(/^#cargar=([\w-]+)$/); if(!m) return null;
  try{
    const o = JSON.parse(unb64u(m[1]));
    const people = o.p.map(x => ({id:'n-'+slug(x[0]), name:x[0], type:'nino', age:x[1], gender:x[2]}));
    const n = mergeData({people, att:{[o.d]: people.map(p=>p.id)}}, true);
    history.replaceState(null, '', location.pathname + location.search);
    return n;
  }catch(e){ return -1; }
}

/* ---------- conexión con Google Sheets (para que todos los celulares vean lo mismo) ---------- */
const SYNC_KEY = 'novena-sync-v1', Q_KEY = 'novena-queue-v1';
const readJ = (k,d) => { try{ const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; }catch(e){ return d; } };
let syncCfg = readJ(SYNC_KEY, null), queue = readJ(Q_KEY, []), syncing = false, onSynced = null;
const saveQ = () => { try{ localStorage.setItem(Q_KEY, JSON.stringify(queue)); }catch(e){} };
const STATUS = {
  none:'💾 Guardado solo en este celular', ok:'☁️ Todo sincronizado', sync:'🔄 Sincronizando…',
  pending:'⏳ Enviando cambios…', offline:'⚠️ Sin internet: se enviará cuando vuelva', pin:'🔒 PIN incorrecto: revise la conexión', error:'⚠️ No se pudo sincronizar, reintentando…'
};
function setStatus(s){ const el = $('syncStatus'); if(el) el.textContent = STATUS[s] || ''; }
function pushOp(op){
  if(!syncCfg) return;
  op.ts = op.ts || Date.now(); queue.push(op); saveQ(); setStatus('pending');
  clearTimeout(pushOp.t); pushOp.t = setTimeout(syncNow, 400);
}
async function syncNow(){
  if(!syncCfg || syncing) return;
  syncing = true; setStatus(queue.length ? 'pending' : 'sync');
  const sent = queue.length, ops = queue.slice(0, sent);
  try{
    const res = await fetch(syncCfg.url, {method:'POST', headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify({pin:syncCfg.pin, ops})});
    const d = await res.json();
    if(d.error){ setStatus(d.error === 'PIN' ? 'pin' : 'error'); return; }
    queue = queue.slice(sent); saveQ();
    state = {people: d.people, att: d.att};
    queue.forEach(applyLocal);
    saveState();
    setStatus(queue.length ? 'pending' : 'ok');
    if(onSynced) onSynced();
    if(queue.length) setTimeout(syncNow, 300);
  }catch(e){ setStatus(navigator.onLine === false ? 'offline' : 'error'); }
  finally{ syncing = false; }
}
function connectSync(url, pin){
  syncCfg = {url:String(url).trim(), pin:String(pin).trim()};
  localStorage.setItem(SYNC_KEY, JSON.stringify(syncCfg));
  /* lo que ya hay en este aparato se sube con fecha vieja, para no pisar lo que ya esté en la hoja */
  kids().forEach(p => queue.push({...personOp(p), ts:1}));
  Object.keys(state.att).forEach(d => state.att[d].forEach(id => queue.push({k:'a', ts:1, day:d, id, on:true})));
  saveQ(); setStatus('pending'); syncNow();
}
function disconnectSync(){
  syncCfg = null; queue = [];
  localStorage.removeItem(SYNC_KEY); localStorage.removeItem(Q_KEY); setStatus('none');
}
function connectLink(){
  return location.origin + location.pathname.replace(/[^/]*$/, '') + 'index.html#conectar=' + b64u(JSON.stringify({u:syncCfg.url, p:syncCfg.pin}));
}
function connectFromHash(){
  const m = location.hash.match(/^#conectar=([\w-]+)$/); if(!m) return false;
  try{
    const o = JSON.parse(unb64u(m[1]));
    history.replaceState(null, '', location.pathname + location.search);
    connectSync(o.u, o.p); return true;
  }catch(e){ return false; }
}
function initSync(everyMs){
  setStatus(syncCfg ? (queue.length ? 'pending' : 'ok') : 'none');
  if(syncCfg) syncNow();
  setInterval(() => { if(syncCfg && !document.hidden) syncNow(); }, everyMs || 20000);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) syncNow(); });
  window.addEventListener('online', syncNow);
}

function addLights(){
  const el = document.querySelector('.lights'); if(!el) return;
  el.innerHTML = '<span></span>'.repeat(40);
}
document.addEventListener('DOMContentLoaded', addLights);

/* si abren un enlace de carga o conexión con la página ya abierta, se recarga para aplicarlo */
window.addEventListener('hashchange', () => { if(/^#(cargar|conectar)=/.test(location.hash)) location.reload(); });
