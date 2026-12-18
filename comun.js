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
