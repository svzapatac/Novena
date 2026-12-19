/**
 * Servidor de la Novena en Google Sheets (sin base de datos).
 * Guarda a los niños y la asistencia en tres hojas de este mismo archivo:
 *   Personas, Asistencia y Alias (se crean solas).
 * Cambie el PIN antes de publicar. Cada celular lo necesita para conectarse.
 */
const PIN = 'CAMBIE-ESTE-PIN';

/* ---------- lógica (sin Google, para poder probarla) ---------- */
function norm_(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }

function applyOps(db, ops){
  let changed = false;
  ops.forEach(function(op){
    const ts = Number(op.ts) || 0;
    if(op.k === 'p'){
      const p = op.p; if(!p || !p.id || !p.name) return;
      const id = db.alias[p.id] || p.id, cur = db.people[id];
      const fields = {name: String(p.name), type: 'nino', gender: p.gender === 'F' ? 'F' : 'M', age: Number(p.age)};
      if(!cur){
        const dup = Object.keys(db.people).map(function(k){ return db.people[k]; })
          .find(function(x){ return !x.del && x.id !== id && norm_(x.name) === norm_(p.name); });
        if(dup){ db.alias[p.id] = dup.id; changed = true; return; }
        db.people[id] = Object.assign({id: id, del: false, ts: ts}, fields); changed = true;
      } else if(ts >= cur.ts){
        db.people[id] = Object.assign({}, cur, fields, {del: false, ts: ts}); changed = true;
      }
    } else if(op.k === 'd'){
      const id = db.alias[op.id] || op.id, cur = db.people[id];
      if(!cur){ db.people[id] = {id: id, name: '', type: 'nino', gender: 'M', age: 0, del: true, ts: ts}; changed = true; }
      else if(ts >= cur.ts){ cur.del = true; cur.ts = ts; changed = true; }
    } else if(op.k === 'a'){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(String(op.day))) return;
      const id = db.alias[op.id] || op.id, key = op.day + '|' + id, cur = db.att[key];
      if(!cur || ts >= cur.ts){ db.att[key] = {key: key, day: op.day, id: id, on: !!op.on, ts: ts}; changed = true; }
    }
  });
  return changed;
}

function publicState(db){
  const people = Object.keys(db.people).map(function(k){ return db.people[k]; })
    .filter(function(p){ return !p.del; })
    .map(function(p){ return {id: p.id, name: p.name, type: 'nino', gender: p.gender, age: p.age}; });
  const ok = {}; people.forEach(function(p){ ok[p.id] = true; });
  const att = {};
  Object.keys(db.att).forEach(function(k){
    const a = db.att[k];
    if(a.on && ok[a.id]){ (att[a.day] = att[a.day] || []).push(a.id); }
  });
  return {people: people, att: att};
}

/* ---------- lectura y escritura de las hojas ---------- */
function sheet_(name, header){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if(!sh){ sh = ss.insertSheet(name); sh.getRange(1, 1, 1, header.length).setValues([header]); sh.setFrozenRows(1); }
  return sh;
}
const H_P = ['id', 'nombre', 'tipo', 'genero', 'edad', 'borrado', 'ts'];
const H_A = ['clave', 'dia', 'id', 'asistio', 'ts'];
const H_L = ['id_viejo', 'id_nuevo'];

function rows_(name, header){
  const sh = sheet_(name, header), n = sh.getLastRow();
  return n < 2 ? [] : sh.getRange(2, 1, n - 1, header.length).getValues().map(function(r){ return r.map(String); });
}
function readDb(){
  const db = {people: {}, att: {}, alias: {}};
  rows_('Personas', H_P).forEach(function(r){
    db.people[r[0]] = {id: r[0], name: r[1], type: 'nino', gender: r[3], age: Number(r[4]), del: r[5] === 'TRUE', ts: Number(r[6])};
  });
  rows_('Asistencia', H_A).forEach(function(r){
    db.att[r[0]] = {key: r[0], day: r[1], id: r[2], on: r[3] === 'TRUE', ts: Number(r[4])};
  });
  rows_('Alias', H_L).forEach(function(r){ db.alias[r[0]] = r[1]; });
  return db;
}
function write_(name, header, rows){
  const sh = sheet_(name, header);
  if(sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, header.length).clearContent();
  if(rows.length){
    const rg = sh.getRange(2, 1, rows.length, header.length);
    rg.setNumberFormat('@');            // texto: evita que Sheets convierta fechas y números
    rg.setValues(rows.map(function(r){ return r.map(String); }));
  }
}
function writeDb(db){
  write_('Personas', H_P, Object.keys(db.people).map(function(k){ const p = db.people[k];
    return [p.id, p.name, 'nino', p.gender, p.age, p.del ? 'TRUE' : 'FALSE', p.ts]; }));
  write_('Asistencia', H_A, Object.keys(db.att).map(function(k){ const a = db.att[k];
    return [a.key, a.day, a.id, a.on ? 'TRUE' : 'FALSE', a.ts]; }));
  write_('Alias', H_L, Object.keys(db.alias).map(function(k){ return [k, db.alias[k]]; }));
}

/* ---------- entrada web ---------- */
function out_(obj){ return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
function doGet(){ return out_({ok: true, mensaje: 'Servidor de la Novena activo'}); }
function doPost(e){
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try{
    const body = JSON.parse(e.postData.contents);
    if(body.pin !== PIN) return out_({error: 'PIN'});
    const db = readDb();
    if(applyOps(db, body.ops || [])) writeDb(db);
    return out_(publicState(db));
  }catch(err){
    return out_({error: String(err)});
  }finally{
    lock.releaseLock();
  }
}
