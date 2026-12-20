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

function addLights(){
  const el = document.querySelector('.lights'); if(!el) return;
  el.innerHTML = '<span></span>'.repeat(40);
}
document.addEventListener('DOMContentLoaded', addLights);

/* Suma niños y asistencias de otro registro sin borrar lo que ya hay. Si apply es false, solo cuenta. */
function mergeData(s, apply){
  const byName = new Map(kids().map(p => [norm(p.name), p.id])), used = new Set(state.people.map(p=>p.id));
  const map = {}, nuevos = [];
  s.people.forEach(p => {
    if(p.type === 'adulto') return;
    const k = norm(p.name);
    if(byName.has(k)){ map[p.id] = byName.get(k); return; }
    const id = used.has(p.id) ? 'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6) : p.id;
    used.add(id); map[p.id] = id; byName.set(k,id); nuevos.push({...p, id});
  });
  if(apply){
    state.people.push(...nuevos);
    DAYS.forEach(d => {
      const arr = state.att[d] = state.att[d] || [];
      (s.att[d] || []).forEach(id => { const m = map[id]; if(m && !arr.includes(m)) arr.push(m); });
    });
    saveState();
  }
  return nuevos.length;
}
/* Enlace de carga: ...#cargar=<base64url de {d:"2026-12-17",p:[[nombre,edad,"M"|"F"],...]}> */
const APPLIED_KEY = 'novena-enlaces-aplicados';
function importFromHash(){
  const m = location.hash.match(/^#cargar=([\w-]+)$/); if(!m) return null;
  /* Si este celular ya cargó este mismo enlace, no se vuelve a aplicar (así no se deshace lo que ya registraron) */
  let h = 5381; for(const ch of m[1]) h = ((h * 33) ^ ch.charCodeAt(0)) >>> 0;
  const tok = m[1].length + ':' + h;
  let done = []; try{ done = JSON.parse(localStorage.getItem(APPLIED_KEY)) || []; }catch(e){}
  if(done.includes(tok) && state.people.length > 0){ history.replaceState(null, '', location.pathname + location.search); return null; }
  try{
    let b = m[1].replace(/-/g,'+').replace(/_/g,'/'); while(b.length % 4) b += '=';
    const bytes = Uint8Array.from(atob(b), ch => ch.charCodeAt(0));
    const o = JSON.parse(new TextDecoder().decode(bytes));
    const people = o.p.map((x,i) => ({id:'c'+Date.now().toString(36)+i, name:x[0], type:'nino', age:x[1], gender:x[2]}));
    const att = {};
    if(o.d) att[o.d] = people.map(p=>p.id);
    if(o.a) Object.keys(o.a).forEach(day => att[day] = o.a[day].map(i => people[i].id));   // a: asistencia por día, por posición en la lista
    if(o.x) Object.keys(o.x).forEach(day => att[day] = o.x[day].map(i => people[i].id));   // x: otros días, por posición en la lista
    const n = mergeData({people, att}, true);
    history.replaceState(null, '', location.pathname + location.search);
    try{ localStorage.setItem(APPLIED_KEY, JSON.stringify(done.concat(tok).slice(-20))); }catch(e){}
    return n;
  }catch(e){ return -1; }
}

/* pide al navegador que no borre los datos guardados por falta de espacio */
try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist(); }catch(e){}

/* Enlace con TODOS los datos de este celular (niños y asistencia de todos los días) para que otro celular los cargue */
function shareLink(){
  const list = kids(), pos = {}; list.forEach((p,i) => pos[p.id] = i);
  const a = {};
  DAYS.forEach(d => { const ix = (state.att[d]||[]).filter(id => id in pos).map(id => pos[id]); if(ix.length) a[d] = ix; });
  const o = {p: list.map(p => [p.name, p.age, p.gender]), a};
  const t = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  return location.origin + location.pathname.replace(/[^/]*$/, '') + 'index.html#cargar=' + t;
}
/* si abren un enlace de carga con la página ya abierta, se recarga para aplicarlo */
window.addEventListener('hashchange', () => { if(/^#cargar=/.test(location.hash)) location.reload(); });
