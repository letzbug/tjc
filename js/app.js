// TORMAT · Oberfläche
(() => {
  'use strict';
  const T = window.TStore, CFG = window.TORMAT_CONFIG || {};
  const COMPANY = CFG.company || 'The Jukebox Cave', SIGN = CFG.signature || 'Frank';

  // ---------- Helfer ----------
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const today = () => iso(new Date());
  const off = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d); };
  const pd = s => { const [a, b, c] = String(s).slice(0, 10).split('-').map(Number); return new Date(a, b - 1, c); };
  const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], WDL = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const de = s => { if (!s) return '–'; const d = pd(s); return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`; };
  const ds = s => { if (!s) return ''; const d = pd(s); return `${WD[d.getDay()]} ${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`; };
  const nowT = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const eur = n => (+n || 0).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' €';
  const size = b => !b ? '' : b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
  const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  const BR = {
    S: { n: 'Seeburg', c: '#c8102e', m: ['M100A', 'M100C', 'KD200', '222', 'LS1', 'LS2', 'LS3', 'LS4'] },
    W: { n: 'Wurlitzer', c: '#d9650b', m: ['1015', '1100', '2000', '2100', '2500'] },
    A: { n: 'AMI', c: '#1f4fd1', m: ['Model A', 'Model C', 'H-200', 'I-200', 'Continental'] },
    R: { n: 'Rock-Ola', c: '#a77d00', m: ['1422', '1448', '1454', 'Tempo II'] },
    N: { n: 'NSM', c: '#3a3331', m: ['Prestige', 'Consul'] },
    X: { n: 'Andere', c: '#6b6461', m: [] }
  };
  const br = b => BR[b] || BR.X;
  const STATUS = ['Diagnose', 'Teile bestellt', 'Termin', 'Angebot', 'Erledigt'];
  const STC = { 'Diagnose': 'd', 'Teile bestellt': 't', 'Termin': 'm', 'Angebot': 'a', 'Erledigt': 'e' };
  const INT = ['Kaufen', 'Verkaufen', 'Reparatur', 'Teile', 'Restaurierung'];
  const TYPES = ['Service Manual', 'Schaltplan', 'Teilekatalog', 'Anleitung', 'Rechnung', 'Foto', 'Sonstiges'];
  const TOPICS = ['Verstärker', 'Kreditwerk', 'Tastenwerk', 'Tormat', 'Mechanik', 'Auto-Speed', 'Licht', 'Netzteil', 'Gehäuse', 'Sonstiges'];

  // ---------- Datenzugriff ----------
  const D = () => T.data;
  const cOf = id => D().customers.find(c => c.id === id);
  const cSafe = id => cOf(id) || { id: '', code: '?', last_name: 'Unbekannt', first_name: '', company: '', town: '' };
  const mById = id => D().machines.find(m => m.id === id);
  const mOf = cid => D().machines.filter(m => m.customer_id === cid);
  const jOf = mid => D().jobs.filter(j => j.machine_id === mid).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const openJ = () => D().jobs.filter(j => j.status !== 'Erledigt' && mById(j.machine_id)).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
  const name = c => c.company || [c.first_name, c.last_name].filter(Boolean).join(' ');
  const person = c => [c.first_name, c.last_name].filter(Boolean).join(' ');
  const letter = c => ((c.last_name || c.company || 'X').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z]/g, '').charAt(0) || 'X').toUpperCase();
  function nextCode(row, bump) {
    const L = letter(row); let n = 0;
    for (const k of D().customers) if (k.id !== row.id && k.code && k.code[0] === L) n = Math.max(n, parseInt(k.code.slice(1), 10) || 0);
    return L + (n + 1 + (bump || 0));
  }
  T.fixCode = (row, tries) => nextCode(row, tries);
  const sortC = (a, b) => (a.last_name || '').localeCompare(b.last_name || '', 'de') || (a.first_name || '').localeCompare(b.first_name || '', 'de');
  const hasOpen = c => mOf(c.id).some(m => jOf(m.id).some(j => j.status !== 'Erledigt'));
  const col = c => { const m = mOf(c.id)[0]; return m ? br(m.brand).c : c.lead ? '#1b49c9' : '#6b6461'; };
  const sub = c => { const ms = mOf(c.id); const t = ms.length ? ms.map(m => `${br(m.brand).n} ${m.model}`).join(', ') : c.lead ? `Interessent: ${(c.lead.interest || []).join(', ') || 'offen'}` : 'noch keine Jukebox'; return [c.town, t].filter(Boolean).join(' · '); };
  const stc = s => `<span class="st ${STC[s] || 'n'}">${esc(s)}</span>`;
  const disc = (b, sz) => `<span class="disc" style="--c:${br(b).c}${sz ? `;--sz:${sz}px` : ''}" aria-hidden="true"></span>`;
  const brandOpts = sel => Object.keys(BR).map(b => `<option value="${b}" ${b === sel ? 'selected' : ''}>${br(b).n}</option>`).join('');
  const modelList = () => `<datalist id="models">${[...new Set([...Object.values(BR).flatMap(x => x.m), ...D().machines.map(m => m.model)])].map(m => `<option value="${esc(m)}">`).join('')}</datalist>`;

  // ---------- Ansicht-Zustand ----------
  const view = { v: 'start', kf: 'alle', q: '', mb: '', db: '', wq: '' };
  let EVENT = '';
  try { EVENT = localStorage.getItem('tormat.event') || ''; } catch (e) { /* egal */ }

  // ---------- Strips ----------
  function custStrip(c) {
    const tag = hasOpen(c) ? stc('Einsatz offen') : c.lead && !c.lead.done ? '<span class="st n">Interessent</span>' : '';
    return `<button class="strip" style="--sc:${col(c)}" data-act="cust" data-id="${esc(c.id)}"><span class="code">${esc(c.code)}</span><span><b>${esc(name(c))}</b><span class="l2">${esc(sub(c))}</span></span>${tag}</button>`;
  }
  function jobStrip(j, big) {
    const m = mById(j.machine_id); if (!m) return '';
    const c = cSafe(m.customer_id);
    const due = j.due && j.status !== 'Erledigt' ? ` · bis ${ds(j.due)}` : '';
    return `<button class="strip${big ? ' big' : ''}" style="--sc:${br(m.brand).c}" data-act="mach" data-id="${esc(m.id)}"><span class="code">${esc(c.code)}</span><span><b>${esc(br(m.brand).n + ' ' + m.model)}</b><span class="l2">${esc(j.symptom)}</span><span class="l2">${esc([name(c), c.town].filter(Boolean).join(', ') + due)}</span></span>${stc(j.status)}</button>`;
  }

  // ---------- Start ----------
  function renderStart() {
    const d = new Date();
    $('#today').textContent = `${WDL[d.getDay()]}, ${d.getDate()}. ${MON[d.getMonth()]} ${d.getFullYear()}`;
    $('#disp').textContent = ds(today());
    $('#demonote').hidden = T.mode !== 'demo';
    const o = openJ(), top = o[0];
    if (top) {
      $('#nowmeta').textContent = top.due ? `fällig ${ds(top.due)}` : '';
      $('#nowstrip').innerHTML = jobStrip(top, true);
    } else {
      $('#nowmeta').textContent = '';
      $('#nowstrip').innerHTML = '<p style="color:#fff;margin:0">Kein offener Einsatz. Neue Einsätze legst du bei einer Jukebox an.</p>';
    }
    const calls = D().customers.filter(c => c.lead && !c.lead.done && c.lead.due && c.lead.due <= off(7)).sort((a, b) => a.lead.due.localeCompare(b.lead.due));
    const nums = [['Kunden', D().customers.length], ['Jukeboxen', D().machines.length], ['Offene Einsätze', o.length], ['Rückrufe fällig', calls.length]];
    $('#ctr').innerHTML = nums.map(([l, n]) => { const s = String(n).padStart(Math.max(2, String(n).length), '0'); return `<div class="c"><p>${l}</p><div class="dig" aria-label="${n}">${[...s].map(x => `<span>${x}</span>`).join('')}</div></div>`; }).join('');
    $('#nopen').textContent = `${o.length} offen`;
    $('#openlist').innerHTML = o.slice(1).map(j => jobStrip(j)).join('') || '<div class="empty">Sonst nichts offen.</div>';
    $('#calls').innerHTML = calls.map(c => `<button class="strip" style="--sc:#1b49c9" data-act="cust" data-id="${esc(c.id)}"><span class="code">${esc(c.code)}</span><span><b>${esc(person(c) || name(c))}</b><span class="l2">${esc(`Rückruf bis ${ds(c.lead.due)} · ${c.lead.note || ''}`)}</span></span><span class="st ${c.lead.due <= today() ? 'm' : 'n'}">${c.lead.due <= today() ? 'heute' : esc(ds(c.lead.due))}</span></button>`).join('') || '<div class="empty">Keine Rückrufe fällig.</div>';
    const done = D().jobs.filter(j => j.status === 'Erledigt').sort((a, b) => String(b.closed_at || b.date).localeCompare(String(a.closed_at || a.date))).slice(0, 2);
    $('#done').innerHTML = done.map(j => jobStrip(j)).join('') || '<div class="empty">Noch nichts erledigt.</div>';
  }

  // ---------- Kunden ----------
  function renderKunden() {
    const q = view.q.trim().toLowerCase();
    const L = D().customers.filter(c => {
      if (view.kf === 'offen' && !hasOpen(c)) return false;
      if (view.kf === 'lead' && !(c.lead && !c.lead.done)) return false;
      if (!q) return true;
      if ((c.code || '').toLowerCase() === q) return true;
      return [name(c), person(c), c.town, c.code, c.phone, c.email, ...mOf(c.id).map(m => br(m.brand).n + ' ' + m.model + ' ' + (m.serial || ''))].join(' ').toLowerCase().includes(q);
    }).sort(sortC);
    $('#kcount').textContent = `${L.length} von ${D().customers.length}`;
    let last = '', h = '';
    for (const c of L) { const l = letter(c); if (l !== last && !q) { h += `<h3 class="lt">${l}</h3>`; last = l; } h += custStrip(c); }
    $('#klist').innerHTML = h || (D().customers.length ? '<div class="empty">Kein Kunde passt.</div>' : '<div class="empty">Noch keine Kunden. Leg den ersten über „+ Kunde“ an oder importiere deine Liste als CSV.</div>');
  }

  // ---------- Boxen ----------
  function brandChips(el, key, count) {
    el.innerHTML = `<button class="chip" data-act="bf" data-k="${key}" data-b="" aria-pressed="${!view[key]}">Alle</button>` + Object.keys(BR).filter(b => count(b) > 0).map(b => `<button class="chip" data-act="bf" data-k="${key}" data-b="${b}" aria-pressed="${view[key] === b}">${disc(b, 24)}${br(b).n} <span class="s">${count(b)}</span></button>`).join('');
  }
  function lastState(m) { const j = jOf(m.id)[0]; return j && j.status !== 'Erledigt' ? stc(j.status) : '<span class="st e">läuft</span>'; }
  function renderBoxen() {
    brandChips($('#mf'), 'mb', b => D().machines.filter(m => m.brand === b).length);
    const L = D().machines.filter(m => !view.mb || m.brand === view.mb).sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model, 'de', { numeric: true }));
    $('#mcount').textContent = pl(L.length, 'Jukebox', 'Jukeboxen');
    $('#mlist').innerHTML = L.map(m => { const c = cSafe(m.customer_id); return `<button class="mrow" data-act="mach" data-id="${esc(m.id)}">${disc(m.brand)}<span><b>${esc(br(m.brand).n + ' ' + m.model)}</b><span class="s">${esc(c.code + ' · ' + name(c) + (c.town ? ', ' + c.town : ''))}</span></span>${lastState(m)}</button>`; }).join('') || '<div class="empty">Noch keine Jukebox erfasst. Du legst sie beim Kunden an.</div>';
  }

  // ---------- Wissen ----------
  const docsOf = (b, m) => D().docs.filter(d => d.brand === b && (d.model === m || d.model === '*'));
  const wikiOf = (b, m) => D().wiki.filter(w => w.brand === b && w.model === m);
  const casesOf = (b, m) => D().jobs.filter(j => { const x = mById(j.machine_id); return x && x.brand === b && x.model === m; }).sort((a, c) => String(c.date).localeCompare(String(a.date)));
  function allFolders() {
    const M = new Map();
    const add = (b, m) => { if (m && m !== '*' && !M.has(b + '|' + m)) M.set(b + '|' + m, { b, m }); };
    D().machines.forEach(x => add(x.brand, x.model)); D().docs.forEach(d => add(d.brand, d.model)); D().wiki.forEach(w => add(w.brand, w.model));
    return [...M.values()].sort((a, b) => (wikiOf(b.b, b.m).length - wikiOf(a.b, a.m).length) || a.b.localeCompare(b.b) || a.m.localeCompare(b.m, 'de', { numeric: true }));
  }
  const docRow = d => `<div class="mrow static">${disc(d.brand, 32)}<span><b style="font-size:18px">${esc(d.title)}</b><span class="s">${esc([d.type, d.pages ? d.pages + ' S.' : '', size(d.size_bytes), d.note].filter(Boolean).join(' · '))}</span></span><span class="row" style="gap:6px;flex-wrap:nowrap">${d.path ? `<button class="btn g sm" data-act="opendoc" data-id="${esc(d.id)}">Öffnen</button>` : ''}<button class="btn g sm" data-act="send" data-doc="${esc(d.id)}">Senden</button></span></div>`;
  const wikiCard = (w, showFolder) => `<article class="wk"><div class="evh"><span class="wst ${w.verified ? 'ok' : 'no'}">${w.verified ? 'geprüft' : 'ungeprüft'}</span>${w.topic ? `<span class="tag" style="margin:0">${esc(w.topic)}</span>` : ''}${showFolder ? `<button class="chip sm" data-act="fold" data-b="${esc(w.brand)}" data-m="${esc(w.model)}">${disc(w.brand, 20)}${esc(br(w.brand).n + ' ' + w.model)}</button>` : ''}<span class="grow"></span><button class="btn g sm" data-act="editwiki" data-id="${esc(w.id)}">Bearbeiten</button></div><h4>${esc(w.title)}</h4><p>${esc(w.body)}</p>${w.source || w.created_at ? `<p class="src">${w.source ? 'Quelle: ' + esc(w.source) : ''}${w.source && w.created_at ? ' · ' : ''}${w.created_at ? esc(de(String(w.created_at).slice(0, 10))) : ''}</p>` : ''}</article>`;
  function renderWissen() {
    const all = allFolders();
    brandChips($('#df'), 'db', b => all.filter(f => f.b === b).length);
    const F = all.filter(f => !view.db || f.b === view.db);
    $('#folders').innerHTML = F.map(f => {
      const w = wikiOf(f.b, f.m).length, d = docsOf(f.b, f.m).length, c = casesOf(f.b, f.m).length, x = D().machines.filter(y => y.brand === f.b && y.model === f.m).length;
      const parts = [[d, 'Dokument', 'Dokumente'], [w, 'Wiki-Eintrag', 'Wiki-Einträge'], [c, 'Fall', 'Fälle'], [x, 'Box', 'Boxen']].filter(z => z[0]).map(z => pl(...z));
      return `<button class="mrow" data-act="fold" data-b="${esc(f.b)}" data-m="${esc(f.m)}">${disc(f.b)}<span><b>${esc(br(f.b).n + ' ' + f.m)}</b><span class="s">${esc(parts.join(' · ') || 'leer')}</span></span>${w ? '<span class="st e">Wiki</span>' : ''}</button>`;
    }).join('') || '<div class="empty">Noch keine Ordner. Sie entstehen automatisch, sobald du Jukeboxen, Dokumente oder Wiki-Einträge anlegst.</div>';
    const hasLS2 = D().wiki.some(w => w.brand === 'S' && w.model === 'LS2');
    $('#wseed').innerHTML = hasLS2 || T.mode === 'demo' ? '' : `<div class="hint" style="margin-bottom:14px"><b>Startwissen laden</b>Vier Einträge zur Seeburg LS2 aus deinem Fall vom Dezember und dem Service Manual, drei davon geprüft.<div class="row" style="margin-top:10px"><button class="btn g sm" data-act="seedwiki">LS2-Wissen übernehmen</button></div></div>`;
    const q = view.wq.trim().toLowerCase(), r = $('#wres');
    if (!q) { r.hidden = true; r.innerHTML = ''; }
    else {
      const W = D().wiki.filter(w => [w.title, w.body, w.topic, w.model, br(w.brand).n, w.source].join(' ').toLowerCase().includes(q));
      const Dd = D().docs.filter(d => [d.title, d.model, d.type, br(d.brand).n].join(' ').toLowerCase().includes(q));
      r.hidden = false;
      r.innerHTML = `<h2>${pl(W.length + Dd.length, 'Treffer', 'Treffer')} <span class="s">für „${esc(view.wq.trim())}“</span></h2>` + W.map(w => wikiCard(w, true)).join('') + Dd.map(docRow).join('') + (W.length + Dd.length ? '' : '<div class="empty">Nichts gefunden. In Stufe 2 kann Claude dazu online recherchieren.</div>');
    }
    $('#srcs').innerHTML = D().sources.map(x => `<div class="srow"><span><b>${esc(x.host)}</b><br><span class="s">${esc(x.url)}</span></span><button class="btn g sm" data-act="srcdel" data-id="${esc(x.id)}">Entfernen</button></div>`).join('') || '<div class="empty">Noch keine Quelle. Füg Foren oder Seiten hinzu, denen du vertraust.</div>';
  }

  // ---------- Messe ----------
  function todaysLeads() { return D().customers.filter(c => c.lead && c.lead.date === today() && c.lead.event === EVENT).sort((a, b) => String(b.lead.t).localeCompare(String(a.lead.t))); }
  function renderMesse() {
    if (document.activeElement !== $('#ev')) $('#ev').value = EVENT;
    const L = todaysLeads();
    $('#lcount').textContent = L.length;
    $('#evname').textContent = EVENT;
    $('#leads').innerHTML = L.map(c => `<button class="strip" style="--sc:#1b49c9" data-act="cust" data-id="${esc(c.id)}"><span class="code">${esc(c.code)}</span><span><b>${esc(person(c) || name(c))}</b><span class="l2">${esc([c.lead.t, c.town, (c.lead.interest || []).join(', ')].filter(Boolean).join(' · '))}</span><span class="l2">${esc(c.lead.note || '')}</span></span><span class="st n">${esc((c.lead.brands || []).map(b => br(b).n).join(', ') || '–')}</span></button>`).join('') || `<div class="empty">${EVENT ? 'Noch niemand erfasst.' : 'Trag oben den Namen der Messe ein, dann kann es losgehen.'}</div>`;
  }
  function leadChips() {
    $('#l-int').innerHTML = INT.map(i => `<button type="button" class="chip" data-act="tog" data-val="${i}" aria-pressed="false">${i}</button>`).join('');
    $('#l-br').innerHTML = Object.keys(BR).map(b => `<button type="button" class="chip" data-act="tog" data-val="${b}" aria-pressed="false">${disc(b, 22)}${br(b).n}</button>`).join('');
    $('#l-due').value = off(7);
  }

  // ---------- Status ----------
  function renderStatus() {
    const s = T.status(), el = $('#sync');
    let txt, cls;
    if (T.mode === 'demo') { txt = 'Demo'; cls = 'demo'; }
    else if (s.state === 'error') { txt = 'Fehler'; cls = 'err'; }
    else if (s.state === 'offline' || !navigator.onLine) { txt = s.pending ? `offline · ${s.pending}` : 'offline'; cls = 'off'; }
    else if (s.state === 'syncing') { txt = 'speichert'; cls = 'busy'; }
    else if (s.pending) { txt = `${s.pending} offen`; cls = 'busy'; }
    else { txt = 'gespeichert'; cls = 'ok'; }
    el.textContent = txt; el.className = 'sync ' + cls;
  }
  function renderAll() { renderStatus(); renderStart(); renderKunden(); renderBoxen(); renderWissen(); renderMesse(); }

  // ---------- Navigation ----------
  const VIEWS = ['start', 'kunden', 'boxen', 'wissen', 'messe'];
  function go(v, push) {
    if (!VIEWS.includes(v)) v = 'start';
    view.v = v;
    for (const x of VIEWS) $('#v-' + x).hidden = x !== v;
    $$('.key').forEach(k => k.setAttribute('aria-pressed', String(k.dataset.v === v)));
    if (push && location.hash !== '#' + v) { try { history.replaceState(null, '', '#' + v); } catch (e) { location.hash = v; } }
    window.scrollTo(0, 0);
  }

  // ---------- Sheets ----------
  const dlg = $('#sheet');
  function sheet(html) { $('#sh').innerHTML = html; if (!dlg.open) { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } } $('#sh').scrollTop = 0; }
  const head = inner => `<div class="shh"><div>${inner}</div><button class="x" data-act="close" aria-label="Schließen">×</button></div>`;
  const title = t => head(`<h2 style="font-size:32px">${esc(t)}</h2>`);
  const close = () => { if (dlg.open) dlg.close(); };

  let tT = null, undoFn = null;
  function toast(msg, undo) { $('#tmsg').textContent = msg; undoFn = undo || null; $('#tbtn').hidden = !undo; const t = $('#toast'); t.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => t.classList.remove('on'), undo ? 6000 : 2800); }
  $('#tbtn').addEventListener('click', () => { if (undoFn) { undoFn(); undoFn = null; } $('#toast').classList.remove('on'); });
  async function copy(text, ok) { try { await navigator.clipboard.writeText(text); toast(ok); } catch (e) { toast('Kopieren nicht erlaubt, bitte markieren'); } }
  async function shareOrDownload(blob, filename, title) {
    const file = new File([blob], filename, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  // Kunde
  function openCust(id) {
    const c = cOf(id); if (!c) return;
    const ms = mOf(c.id);
    const buys = D().purchases.filter(p => p.customer_id === c.id).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    const addr = [c.street, [c.zip, c.town].filter(Boolean).join(' ')].filter(Boolean).join(', ');
    const contact = `<dl class="kv">${c.company && person(c) ? `<dt>Kontakt</dt><dd>${esc(person(c))}</dd>` : ''}<dt>Adresse</dt><dd>${esc(addr || '–')}</dd><dt>Telefon</dt><dd>${c.phone ? `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}">${esc(c.phone)}</a>` : '–'}</dd><dt>E-Mail</dt><dd>${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : '–'}</dd></dl>`;
    const lead = c.lead ? `<div class="sec"><div class="sech"><h3>Interesse</h3>${c.lead.done ? '<span class="st e">Rückruf erledigt</span>' : `<button class="btn g sm" data-act="leaddone" data-id="${esc(c.id)}">Rückruf erledigt</button>`}</div><div>${(c.lead.interest || []).map(i => `<span class="tag">${esc(i)}</span>`).join('')}${(c.lead.brands || []).map(b => `<span class="tag">${esc(br(b).n)}</span>`).join('')}</div>${c.lead.note ? `<p style="margin:0">${esc(c.lead.note)}</p>` : ''}<p class="s" style="margin:0">${esc(`${c.lead.event || 'Messe'}, ${de(c.lead.date)}${c.lead.due ? ` · Rückruf bis ${ds(c.lead.due)}` : ''}`)}</p></div>` : '';
    const mach = `<div class="sec"><div class="sech"><h3>Jukeboxen</h3><button class="btn g sm" data-act="newmach" data-id="${esc(c.id)}">+ Jukebox</button></div>${ms.map(m => `<button class="mrow" data-act="mach" data-id="${esc(m.id)}">${disc(m.brand)}<span><b>${esc(br(m.brand).n + ' ' + m.model)}</b><span class="s">${esc(m.serial ? 'S/N ' + m.serial : 'ohne Seriennummer')}</span></span>${lastState(m)}</button>`).join('') || '<div class="empty">Noch keine Jukebox.</div>'}</div>`;
    const buy = `<div class="sec"><div class="sech"><h3>Gekauft</h3><button class="btn g sm" data-act="newbuy" data-id="${esc(c.id)}">+ Kauf</button></div>${buys.length ? `<div class="scroll"><table>${buys.map(b => `<tr><td class="d">${esc(de(b.date))}</td><td>${esc(b.item)}</td><td class="n">${b.price != null && b.price !== '' ? esc(eur(b.price)) : ''}</td><td class="x0"><button class="mini" data-act="delbuy" data-id="${esc(b.id)}" aria-label="Kauf löschen">×</button></td></tr>`).join('')}</table></div>` : '<div class="empty">Noch nichts gekauft.</div>'}</div>`;
    const notes = c.notes ? `<div class="sec"><h3>Notiz</h3><p style="margin:0;white-space:pre-wrap">${esc(c.notes)}</p></div>` : '';
    const rg = `<div class="rgpd"><p style="margin:0"><b>Datenschutz</b><br><span class="s" style="font-size:15px">Einwilligung am ${esc(de(c.consent_date))}${c.consent_source ? ' (' + esc(c.consent_source) + ')' : ''}. Gespeichert sind Kontakt, Jukeboxen, Käufe und Einsätze.</span></p><div class="row"><button class="btn g sm" data-act="export" data-id="${esc(c.id)}">Daten kopieren</button><button class="btn g sm warn" data-act="delcust" data-id="${esc(c.id)}">Kunde löschen</button></div><div id="delc" hidden></div></div>`;
    sheet(head(`<div class="strip big" style="--sc:${col(c)};cursor:default"><span class="code">${esc(c.code)}</span><span><b>${esc(name(c))}</b><span class="l2">${esc(c.town || '')}</span></span></div>`) + contact + `<div class="row"><button class="btn g sm" data-act="editcust" data-id="${esc(c.id)}">Bearbeiten</button><button class="btn sm" data-act="send" data-cid="${esc(c.id)}">Dokument senden</button></div>` + lead + mach + buy + notes + rg);
  }
  function custForm(id) {
    const c = id ? cOf(id) : null, v = k => esc(c ? c[k] || '' : '');
    sheet(title(c ? 'Kunde bearbeiten' : 'Neuer Kunde') + `<form class="lf" id="cf" data-id="${esc(id || '')}" novalidate><div class="two"><label class="f">Vorname<input id="cf-first" value="${v('first_name')}" autocomplete="off"></label><label class="f">Nachname *<input id="cf-last" value="${v('last_name')}" autocomplete="off"></label></div><label class="f">Firma<input id="cf-co" value="${v('company')}" autocomplete="off"></label><label class="f">Straße und Nr.<input id="cf-street" value="${v('street')}" autocomplete="off"></label><div class="two"><label class="f">PLZ<input id="cf-zip" value="${v('zip')}" autocomplete="off" placeholder="L-9240"></label><label class="f">Ort *<input id="cf-town" value="${v('town')}" autocomplete="off"></label></div><div class="two"><label class="f">Telefon<input id="cf-tel" type="tel" inputmode="tel" value="${v('phone')}" autocomplete="off"></label><label class="f">E-Mail<input id="cf-mail" type="email" inputmode="email" value="${v('email')}" autocomplete="off"></label></div><label class="f">Notiz<textarea id="cf-notes">${v('notes')}</textarea></label>${c ? '' : '<label class="ok"><input type="checkbox" id="cf-ok"><span>Kunde ist einverstanden, dass seine Daten gespeichert werden.</span></label>'}<p class="err" id="cf-err" hidden></p><button class="btn" type="submit">${c ? 'Speichern' : 'Kunde anlegen'}</button></form>`);
  }
  function machForm(cid, mid) {
    const m = mid ? mById(mid) : null;
    sheet(title(m ? 'Jukebox bearbeiten' : 'Neue Jukebox') + modelList() + `<form class="lf" id="mfm" data-cid="${esc(cid)}" data-id="${esc(mid || '')}" novalidate><div class="two"><label class="f">Marke<select id="mf-b">${brandOpts(m ? m.brand : 'S')}</select></label><label class="f">Modell *<input id="mf-m" list="models" value="${esc(m ? m.model : '')}" autocomplete="off" placeholder="z. B. LS2"></label></div><label class="f">Seriennummer<input id="mf-sn" value="${esc(m ? m.serial || '' : '')}" autocomplete="off"></label><label class="f">Umbauten, eine pro Zeile<textarea id="mf-mods" placeholder="z. B. Freispiel-Umbau">${esc(m ? (m.mods || []).join('\n') : '')}</textarea></label><label class="f">Notiz<textarea id="mf-notes">${esc(m ? m.notes || '' : '')}</textarea></label><p class="err" id="mf-err" hidden></p><button class="btn" type="submit">${m ? 'Speichern' : 'Jukebox anlegen'}</button>${m ? `<div id="delm"><button class="btn g sm warn" type="button" data-act="delmach" data-id="${esc(m.id)}">Jukebox löschen</button></div>` : ''}</form>`);
  }
  function buyForm(cid) {
    sheet(title('Kauf eintragen') + `<form class="lf" id="bfm" data-cid="${esc(cid)}" novalidate><label class="f">Was *<input id="bf-item" autocomplete="off" placeholder="z. B. Seeburg LS2, restauriert"></label><div class="two"><label class="f">Datum<input id="bf-date" type="date" value="${today()}"></label><label class="f">Preis in €<input id="bf-price" inputmode="decimal" autocomplete="off" placeholder="z. B. 4900"></label></div><p class="err" id="bf-err" hidden></p><button class="btn" type="submit">Eintragen</button></form>`);
  }

  // Jukebox
  const PHURL = new Map();
  async function fillThumbs(mid) {
    const ph = D().photos.filter(p => p.machine_id === mid).sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    const box = $('#phs'); if (!box) return;
    box.innerHTML = ph.map(p => `<figure><img data-path="${esc(p.path)}" alt="Foto vom ${esc(de(String(p.created_at || '').slice(0, 10)))}"><figcaption>${p.source === 'glasses' ? 'Brille' : 'Handy'}, ${esc(de(String(p.created_at || '').slice(0, 10)))}</figcaption></figure>`).join('');
    for (const img of box.querySelectorAll('img')) {
      const path = img.dataset.path; let u = PHURL.get(path);
      if (!u) { try { u = await T.url(path, 3600); PHURL.set(path, u); } catch (e) { continue; } }
      if (/^(https:|blob:)/.test(u)) img.src = u;
    }
  }
  function openMach(id) {
    const m = mById(id); if (!m) return;
    const c = cSafe(m.customer_id), js = jOf(m.id), docs = docsOf(m.brand, m.model);
    const tl = js.map(j => `<div class="ev ${j.status !== 'Erledigt' ? 'open' : ''}"><div class="evh"><b style="font-family:var(--fd);font-size:19px">${esc(de(j.date))}</b>${stc(j.status)}${j.due && j.status !== 'Erledigt' ? `<span class="s">bis ${esc(ds(j.due))}</span>` : ''}<span class="grow"></span><button class="btn g sm" data-act="editjob" data-id="${esc(j.id)}">Bearbeiten</button></div><p><b>Symptom:</b> ${esc(j.symptom)}</p>${j.cause ? `<p><b>Ursache:</b> ${esc(j.cause)}</p>` : ''}${j.fix ? `<p><b>Lösung:</b> ${esc(j.fix)}</p>` : ''}</div>`).join('') || '<div class="empty">Noch kein Einsatz.</div>';
    sheet(head(`<div style="display:flex;gap:14px;align-items:center">${disc(m.brand, 64)}<div><h2 style="font-size:32px">${esc(br(m.brand).n + ' ' + m.model)}</h2><p class="s" style="margin:2px 0 0">${esc(m.serial ? 'S/N ' + m.serial : 'ohne Seriennummer')}</p></div></div>`) +
      `<button class="strip" style="--sc:${br(m.brand).c}" data-act="cust" data-id="${esc(c.id)}"><span class="code">${esc(c.code)}</span><span><b>${esc(name(c))}</b><span class="l2">${esc(c.town || '')}</span></span></button>` +
      `<div class="row"><button class="btn g sm" data-act="editmach" data-id="${esc(m.id)}">Bearbeiten</button><button class="btn g sm" data-act="fold" data-b="${esc(m.brand)}" data-m="${esc(m.model)}">Ordner ${esc(br(m.brand).n + ' ' + m.model)}</button></div>` +
      ((m.mods || []).length ? `<div class="sec"><h3>Umbauten</h3><div>${m.mods.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div></div>` : '') +
      (m.notes ? `<div class="sec"><h3>Notiz</h3><p style="margin:0;white-space:pre-wrap">${esc(m.notes)}</p></div>` : '') +
      `<div class="sec"><div class="sech"><h3>Einsätze</h3><button class="btn sm" data-act="newjob" data-id="${esc(m.id)}">Neuer Einsatz</button></div><div id="jform"></div><div class="tl">${tl}</div></div>` +
      `<div class="sec"><h3>Fotos</h3><div class="row"><label class="btn g sm">Foto vom Handy<input type="file" accept="image/*" id="ph" data-id="${esc(m.id)}" hidden></label><button class="btn g sm" disabled title="Kommt mit ATELIER TO GO">Foto von der Brille</button></div><p class="s" style="margin:0">Die Meta-Brille kommt über ATELIER TO GO dazu. Die Datenbank ist dafür schon vorbereitet.</p><div class="thumbs" id="phs"></div></div>` +
      `<div class="sec"><h3>Dokumente</h3>${docs.map(docRow).join('') || '<div class="empty">Kein Dokument für dieses Modell.</div>'}</div>` +
      `<div class="hint"><b>Stufe 2: Fall mit Claude</b>Hier öffnest du später einen Fall mit Fotos und Messwerten. Claude bekommt automatisch Manual, Wiki und Reparaturgeschichte dieser Jukebox, aber nie Name oder Adresse des Kunden.</div>`);
    fillThumbs(m.id);
  }
  function jobForm(mid, jid) {
    const j = jid ? D().jobs.find(x => x.id === jid) : null;
    $('#jform').innerHTML = `<form class="lf panel" id="jf" data-mid="${esc(mid)}" data-id="${esc(jid || '')}"><label class="f">Symptom *<textarea id="j-sym" placeholder="Was passiert, was geht noch?">${esc(j ? j.symptom : '')}</textarea></label>${j ? `<label class="f">Ursache<textarea id="j-cause">${esc(j.cause || '')}</textarea></label><label class="f">Lösung<textarea id="j-fix">${esc(j.fix || '')}</textarea></label>` : ''}<div class="two"><label class="f">Status<select id="j-st">${STATUS.map(s => `<option ${j && j.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label><label class="f">Erledigen bis<input type="date" id="j-due" value="${esc(j ? j.due || '' : off(3))}"></label></div><div class="row"><button class="btn" type="submit">${j ? 'Speichern' : 'Einsatz anlegen'}</button>${j ? `<button class="btn g sm warn" type="button" data-act="deljob" data-id="${esc(j.id)}">Löschen</button>` : ''}</div></form>`;
    $('#j-sym').focus();
  }

  // Wissen
  function openFolder(b, m) {
    const W = wikiOf(b, m), Dd = docsOf(b, m), C = casesOf(b, m), X = D().machines.filter(y => y.brand === b && y.model === m);
    sheet(head(`<div style="display:flex;gap:14px;align-items:center">${disc(b, 64)}<div><h2 style="font-size:32px">${esc(br(b).n + ' ' + m)}</h2><p class="s" style="margin:2px 0 0">${esc(pl(X.length, 'Box', 'Boxen'))} bei Kunden</p></div></div>`) +
      `<div class="sec"><div class="sech"><h3>Wiki</h3><button class="btn g sm" data-act="newwiki" data-b="${esc(b)}" data-m="${esc(m)}">+ Eintrag</button></div>${W.map(w => wikiCard(w, false)).join('') || '<div class="empty">Noch kein Eintrag. Schreib auf, was du an dieser Box gelernt hast.</div>'}<div class="hint"><b>Recherchieren lassen</b>In Stufe 2 sagst du zum Beispiel „Recherchiere Auto-Speed bei der ${esc(m)}“. Claude sucht in deinen Quellen und legt hier einen Eintrag an, als ungeprüft markiert, bis du ihn an der Box bestätigst.</div></div>` +
      `<div class="sec"><div class="sech"><h3>Dokumente</h3><label class="btn g sm">PDF hinzufügen<input type="file" accept="application/pdf,image/*" class="upf" data-b="${esc(b)}" data-m="${esc(m)}" hidden></label></div>${Dd.map(docRow).join('') || '<div class="empty">Noch kein Dokument in diesem Ordner.</div>'}<div class="hint"><b>Manual fehlt?</b>In Stufe 2 sucht Claude online und zeigt dir die Treffer mit Quelle, Variante und ob frei oder zu kaufen. Erst nach deinem Übernehmen landet die Datei hier.</div></div>` +
      `<div class="sec"><h3>Fälle</h3><div class="tl">${C.map(j => { const x = mById(j.machine_id), c = cSafe(x.customer_id); return `<div class="ev ${j.status !== 'Erledigt' ? 'open' : ''}"><div class="evh"><b style="font-family:var(--fd);font-size:19px">${esc(de(j.date))}</b>${stc(j.status)}<button class="chip sm" data-act="mach" data-id="${esc(x.id)}">${esc(c.code + (x.serial ? ' · ' + x.serial : ''))}</button></div><p><b>Symptom:</b> ${esc(j.symptom)}</p>${j.cause ? `<p><b>Ursache:</b> ${esc(j.cause)}</p>` : ''}${j.fix ? `<p><b>Lösung:</b> ${esc(j.fix)}</p>` : ''}</div>`; }).join('') || '<div class="empty">Noch kein Fall zu diesem Modell.</div>'}</div></div>`);
  }
  function wikiForm(id, b, m) {
    const w = id ? D().wiki.find(x => x.id === id) : null;
    sheet(title(w ? 'Eintrag bearbeiten' : 'Neuer Wiki-Eintrag') + modelList() + `<datalist id="topics">${TOPICS.map(t => `<option value="${t}">`).join('')}</datalist><form class="lf" id="wf" data-id="${esc(id || '')}" novalidate><div class="two"><label class="f">Marke<select id="wf-b">${brandOpts(w ? w.brand : b || 'S')}</select></label><label class="f">Modell *<input id="wf-m" list="models" value="${esc(w ? w.model : m || '')}" autocomplete="off"></label></div><label class="f">Thema<input id="wf-topic" list="topics" value="${esc(w ? w.topic || '' : '')}" autocomplete="off"></label><label class="f">Titel *<input id="wf-title" value="${esc(w ? w.title : '')}" autocomplete="off" placeholder="Kurz, als Erkenntnis formuliert"></label><label class="f">Text *<textarea id="wf-body" style="min-height:140px">${esc(w ? w.body : '')}</textarea></label><label class="f">Quelle<input id="wf-src" value="${esc(w ? w.source || '' : '')}" autocomplete="off" placeholder="z. B. Service Manual S. 8, eigener Fall oder Link"></label><label class="ok"><input type="checkbox" id="wf-ok" ${w && w.verified ? 'checked' : ''}><span>Geprüft: an der Box bestätigt</span></label><p class="err" id="wf-err" hidden></p><div class="row"><button class="btn" type="submit">Speichern</button>${w ? `<button class="btn g sm warn" type="button" data-act="delwiki" data-id="${esc(w.id)}">Löschen</button>` : ''}</div></form>`);
  }
  let upFile = null;
  function docForm(file, b, m) {
    upFile = file;
    sheet(title('Dokument einordnen') + modelList() + `<form class="lf" id="uf" novalidate><p style="margin:0">${esc(file.name)} · ${esc(size(file.size))}</p><label class="f">Titel<input id="u-t" value="${esc(file.name.replace(/\.[^.]+$/, ''))}"></label><div class="two"><label class="f">Marke<select id="u-b">${brandOpts(b || 'S')}</select></label><label class="f">Modell<input id="u-m" list="models" value="${esc(m || '')}" placeholder="leer = alle Modelle"></label></div><div class="two"><label class="f">Art<select id="u-type">${TYPES.map(t => `<option>${t}</option>`).join('')}</select></label><label class="f">Seiten<input id="u-p" inputmode="numeric" autocomplete="off"></label></div><p class="err" id="u-err" hidden></p><button class="btn" type="submit">Hochladen</button></form>`);
  }
  async function openDoc(id) {
    const d = D().docs.find(x => x.id === id); if (!d || !d.path) return;
    const w = window.open('', '_blank');
    try {
      const u = await T.url(d.path, 900);
      if (w) w.location.href = u; else location.href = u;
    } catch (e) { if (w) w.close(); toast(navigator.onLine ? 'Dokument konnte nicht geöffnet werden' : 'Zum Öffnen braucht es Internet'); }
  }
  function openSend(docId, cid) {
    if (!D().docs.length) { toast('Noch keine Dokumente vorhanden'); return; }
    const docs = D().docs.slice().sort((a, b) => a.brand.localeCompare(b.brand) || a.title.localeCompare(b.title, 'de'));
    const custs = D().customers.slice().sort(sortC);
    sheet(title('Dokument senden') + `<form class="lf" id="sf"><label class="f">Dokument<select id="s-doc">${docs.map(d => `<option value="${esc(d.id)}" ${d.id === docId ? 'selected' : ''}>${esc(`${br(d.brand).n} ${d.model === '*' ? '' : d.model} · ${d.title}`)}</option>`).join('')}</select></label><label class="f">An<select id="s-c">${custs.map(c => `<option value="${esc(c.id)}" ${c.id === cid ? 'selected' : ''}>${esc(`${c.code} · ${name(c)}`)}</option>`).join('')}</select></label><label class="f">Link gültig<select id="s-days"><option value="3">3 Tage</option><option value="7" selected>7 Tage</option><option value="30">30 Tage</option></select></label><button class="btn" type="submit">Link erstellen</button></form><div id="sout"></div>`);
  }

  // Einstellungen, Import, Sicherung
  function openSettings() {
    const s = T.status();
    const live = T.mode === 'live';
    sheet(title('Daten und Sicherung') +
      (live ? `<div class="panel" style="display:grid;gap:8px"><p style="margin:0"><b>Angemeldet</b> als ${esc(T.email() || '…')}</p><p class="s" style="margin:0;font-size:15px">${s.lastSync ? 'Zuletzt abgeglichen ' + esc(s.lastSync.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })) : 'Noch nicht abgeglichen'} · ${s.pending ? esc(pl(s.pending, 'Änderung wartet', 'Änderungen warten')) : 'alles gespeichert'}${navigator.onLine ? '' : ' · offline'}</p>${s.state === 'error' ? `<p class="err">${esc(s.error)}</p><div class="row"><button class="btn g sm" data-act="sync">Nochmal versuchen</button><button class="btn g sm warn" data-act="skip">Diese Änderung verwerfen</button></div>` : `<div class="row"><button class="btn g sm" data-act="sync">Jetzt abgleichen</button></div>`}</div>`
        : `<div class="hint"><b>Demo-Modus</b>Es ist noch keine Datenbank verbunden. Alles hier ist erfunden und wird nicht gespeichert. Trag in js/config.js die Project URL und den anon Key deines Supabase-Projekts ein, dann arbeitest du mit deinen echten Daten.</div>`) +
      `<div class="sec"><h3>Bestandskunden importieren</h3><p style="margin:0">CSV aus Excel oder Numbers, mit Spalten wie Vorname, Nachname, Firma, Straße, PLZ, Ort, Telefon, E-Mail, Notiz. Wenn Marke und Modell dabei sind, lege ich die Jukebox gleich mit an.</p><div class="row"><label class="btn g sm" for="imp2">CSV auswählen<input id="imp2" type="file" accept=".csv,text/csv,text/plain" hidden></label></div></div>` +
      `<div class="sec"><h3>Sicherung</h3><p style="margin:0">Alle Daten als JSON-Datei. Lege sie ab und zu in deine Cloud.</p><div class="row"><button class="btn g sm" data-act="backup">Sicherung herunterladen</button></div></div>` +
      (live ? `<div class="sec"><h3>Abmelden</h3><div class="row"><button class="btn g sm warn" data-act="logout">Abmelden</button></div><p class="s" style="margin:0">Beim Abmelden wird der Zwischenspeicher auf diesem Gerät geleert.</p></div>` : ''));
  }
  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    const first = text.split(/\r?\n/)[0] || '';
    const delim = [';', ',', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0];
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
      else if (ch === '"') q = true;
      else if (ch === delim) { row.push(f); f = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += ch;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim()));
  }
  const MAP = { first_name: ['vorname', 'first', 'firstname', 'first name', 'prénom', 'prenom'], last_name: ['nachname', 'name', 'last', 'lastname', 'last name', 'nom', 'familienname', 'nom de famille'], company: ['firma', 'company', 'société', 'societe', 'betrieb', 'unternehmen', 'entreprise'], street: ['straße', 'strasse', 'str', 'str.', 'adresse', 'address', 'street', 'rue'], zip: ['plz', 'postleitzahl', 'zip', 'code postal', 'cp'], town: ['ort', 'stadt', 'town', 'city', 'localité', 'localite', 'ville', 'wohnort'], phone: ['telefon', 'tel', 'tel.', 'phone', 'gsm', 'handy', 'mobil', 'téléphone', 'telephone'], email: ['e-mail', 'email', 'mail', 'courriel'], notes: ['notiz', 'notizen', 'bemerkung', 'notes', 'remarque', 'info'], brand: ['marke', 'brand', 'marque', 'hersteller'], model: ['modell', 'model', 'modèle', 'modele', 'typ'], serial: ['seriennummer', 'serial', 's/n', 'sn', 'numéro de série'] };
  const brandCode = s => { s = String(s || '').toLowerCase(); if (!s) return ''; if (s.includes('seeburg')) return 'S'; if (s.includes('wurlitzer')) return 'W'; if (s.includes('ami') || s.includes('rowe')) return 'A'; if (s.replace(/[\s-]/g, '').includes('rockola')) return 'R'; if (s.includes('nsm')) return 'N'; return 'X'; };
  let IMPORT = null;
  function importPreview(text) {
    const rows = parseCSV(text);
    if (rows.length < 2) { toast('Die Datei hat keine Datenzeilen'); return; }
    const hdr = rows[0].map(h => h.trim().toLowerCase());
    const idx = {};
    for (const k in MAP) { const i = hdr.findIndex(h => MAP[k].includes(h)); if (i >= 0) idx[k] = i; }
    if (idx.first_name === undefined && idx.last_name === undefined && idx.company === undefined) { toast('Keine Spalte für Name oder Firma gefunden'); return; }
    const data = rows.slice(1).map(r => { const o = {}; for (const k in idx) o[k] = (r[idx[k]] || '').trim(); if (!o.last_name) o.last_name = o.company || o.first_name || ''; return o; }).filter(o => o.last_name);
    IMPORT = data;
    const labels = { first_name: 'Vorname', last_name: 'Nachname', company: 'Firma', street: 'Straße', zip: 'PLZ', town: 'Ort', phone: 'Telefon', email: 'E-Mail', notes: 'Notiz', brand: 'Marke', model: 'Modell', serial: 'Seriennummer' };
    const withBox = data.filter(o => o.model).length;
    sheet(title('Import prüfen') + `<p style="margin:0"><b>${esc(pl(data.length, 'Kunde', 'Kunden'))}</b> gefunden${withBox ? `, davon ${esc(pl(withBox, 'mit Jukebox', 'mit Jukebox'))}` : ''}.</p><p class="s" style="margin:0;font-size:15px">Erkannte Spalten: ${esc(Object.keys(idx).map(k => labels[k]).join(', '))}</p><div class="rack">${data.slice(0, 3).map(o => `<div class="strip" style="cursor:default;--sc:#6b6461"><span class="code">${esc(letter(o))}</span><span><b>${esc(o.company || [o.first_name, o.last_name].filter(Boolean).join(' '))}</b><span class="l2">${esc([o.town, o.model ? (br(brandCode(o.brand)).n + ' ' + o.model) : ''].filter(Boolean).join(' · '))}</span></span></div>`).join('')}</div><p class="s" style="margin:0;font-size:15px">Als Einwilligung wird heute mit der Quelle „Import Bestandskunde“ eingetragen.</p><div class="row"><button class="btn" data-act="doimport">${esc(pl(data.length, 'Kunden', 'Kunden'))} importieren</button></div>`);
  }
  function doImport() {
    if (!IMPORT) return;
    let n = 0, mN = 0;
    for (const o of IMPORT) {
      const row = { first_name: o.first_name || '', last_name: o.last_name, company: o.company || '', street: o.street || '', zip: o.zip || '', town: o.town || '', phone: o.phone || '', email: o.email || '', notes: o.notes || '', consent_date: today(), consent_source: 'Import Bestandskunde', lead: null };
      row.code = nextCode(row);
      const c = T.put('customers', row); n++;
      if (o.model) { T.put('machines', { customer_id: c.id, brand: brandCode(o.brand) || 'X', model: o.model, serial: o.serial || '', mods: [], notes: '' }); mN++; }
    }
    IMPORT = null; close(); toast(`${pl(n, 'Kunde', 'Kunden')} importiert${mN ? `, ${pl(mN, 'Jukebox', 'Jukeboxen')}` : ''}`);
  }

  // PDF Tagesbericht
  const P = s => String(s ?? '').replace(/[–—]/g, '-').replace(/→/g, '->').replace(/€/g, 'EUR').replace(/[‘’]/g, "'").replace(/[“”„]/g, '"').replace(/[^\x00-\xFF]/g, '?');
  function pdfReport() {
    const L = todaysLeads().slice().reverse();
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
    const hdr = () => { doc.setFillColor(200, 16, 46); doc.rect(0, 0, 210, 30, 'F'); doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.text(P(COMPANY.toUpperCase()), 14, 14); doc.setFontSize(11); doc.setFont('helvetica', 'normal'); doc.text(P(`Messe-Tagesbericht · ${EVENT}`), 14, 23); doc.text(P(de(today())), 196, 14, { align: 'right' }); doc.text(`${L.length} Kontakte`, 196, 23, { align: 'right' }); };
    hdr(); let y = 42;
    for (const c of L) {
      const note = doc.splitTextToSize(P(c.lead.note || '-'), 182);
      const h = 30 + note.length * 5;
      if (y + h > 282) { doc.addPage(); hdr(); y = 42; }
      doc.setDrawColor(200, 16, 46); doc.setLineWidth(.6); doc.line(14, y, 196, y); doc.line(14, y + h - 4, 196, y + h - 4);
      doc.setTextColor(30, 23, 22); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text(P(`${c.code}   ${person(c) || name(c)}`), 14, y + 7);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.text(P(`erfasst ${c.lead.t || ''}${c.lead.due ? ' · Rückruf bis ' + de(c.lead.due) : ''}`), 196, y + 7, { align: 'right' });
      doc.text(P([c.phone, c.email, c.town].filter(Boolean).join('   ')), 14, y + 13);
      doc.text(P(`Interesse: ${(c.lead.interest || []).join(', ') || '-'}    Marke: ${(c.lead.brands || []).map(b => br(b).n).join(', ') || '-'}`), 14, y + 19);
      doc.text(note, 14, y + 25);
      y += h + 4;
    }
    if (!L.length) { doc.setTextColor(30, 23, 22); doc.setFontSize(12); doc.text('Heute noch keine Kontakte erfasst.', 14, y); }
    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) { doc.setPage(i); doc.setFontSize(9); doc.setTextColor(120, 110, 105); doc.text(P(`Einwilligung zur Kontaktaufnahme liegt für alle Einträge vor · ${COMPANY} · Seite ${i}/${pages}`), 14, 290); }
    return doc.output('blob');
  }

  // ---------- Klicks ----------
  document.addEventListener('click', e => {
    const t = e.target.closest('[data-act]'); if (!t) return;
    const a = t.dataset.act, id = t.dataset.id;
    switch (a) {
      case 'go': go(t.dataset.v, true); break;
      case 'close': close(); break;
      case 'cust': openCust(id); break;
      case 'mach': openMach(id); break;
      case 'fold': openFolder(t.dataset.b, t.dataset.m); break;
      case 'newcust': custForm(null); break;
      case 'editcust': custForm(id); break;
      case 'newmach': machForm(id, null); break;
      case 'editmach': { const m = mById(id); if (m) machForm(m.customer_id, id); break; }
      case 'newbuy': buyForm(id); break;
      case 'delbuy': { const b = D().purchases.find(x => x.id === id); if (!b) break; T.del('purchases', id); openCust(b.customer_id); toast('Kauf gelöscht', () => { T.put('purchases', b); openCust(b.customer_id); }); break; }
      case 'newjob': jobForm(id, null); break;
      case 'editjob': { const j = D().jobs.find(x => x.id === id); if (j) jobForm(j.machine_id, id); break; }
      case 'deljob': { const j = D().jobs.find(x => x.id === id); if (!j) break; T.del('jobs', id); openMach(j.machine_id); toast('Einsatz gelöscht', () => { T.put('jobs', j); openMach(j.machine_id); }); break; }
      case 'delmach': {
        const box = $('#delm'); const m = mById(id); if (!m || !box) break;
        box.innerHTML = `<p style="margin:0 0 8px;font-weight:600">${esc(br(m.brand).n + ' ' + m.model)} mit allen Einsätzen und Fotos löschen?</p><div class="row"><button class="btn" type="button" data-act="delmachyes" data-id="${esc(id)}">Löschen</button><button class="btn g sm" type="button" data-act="editmach" data-id="${esc(id)}">Abbrechen</button></div>`; break;
      }
      case 'delmachyes': { const m = mById(id); if (!m) break; D().photos.filter(p => p.machine_id === id).forEach(p => T.removeFile(p.path)); T.del('machines', id); openCust(m.customer_id); toast('Jukebox gelöscht'); break; }
      case 'kf': view.kf = t.dataset.f; $$('#kf .chip').forEach(x => x.setAttribute('aria-pressed', String(x === t))); renderKunden(); break;
      case 'bf': view[t.dataset.k] = t.dataset.b; t.dataset.k === 'mb' ? renderBoxen() : renderWissen(); break;
      case 'tog': t.setAttribute('aria-pressed', String(t.getAttribute('aria-pressed') !== 'true')); break;
      case 'pdf': {
        if (!window.jspdf) { toast('PDF-Baustein fehlt, bitte einmal mit Internet öffnen'); break; }
        let blob; try { blob = pdfReport(); } catch (err) { toast('PDF konnte nicht erstellt werden'); break; }
        shareOrDownload(blob, `Messe-Tagesbericht ${today()}.pdf`, `Messe-Tagesbericht ${EVENT}`); break;
      }
      case 'leaddone': { const c = cOf(id); if (!c) break; T.put('customers', { id, lead: { ...c.lead, done: true }, updated_at: new Date().toISOString() }); openCust(id); toast('Rückruf erledigt'); break; }
      case 'export': { const c = cOf(id); if (!c) break; const ms = mOf(id); copy(JSON.stringify({ kunde: c, jukeboxen: ms, einsaetze: ms.flatMap(m => jOf(m.id)), kaeufe: D().purchases.filter(p => p.customer_id === id) }, null, 2), 'Alle Daten des Kunden kopiert'); break; }
      case 'delcust': { const c = cOf(id); const box = $('#delc'); if (!c || !box) break; box.hidden = false; box.innerHTML = `<p style="margin:0;font-weight:600">${esc(c.code)} mit Jukeboxen, Käufen und Einsätzen endgültig löschen?</p><div class="row"><button class="btn" data-act="delcustyes" data-id="${esc(id)}">Löschen</button><button class="btn g sm" data-act="delno">Abbrechen</button></div>`; break; }
      case 'delno': { const b = $('#delc'); if (b) b.hidden = true; break; }
      case 'delcustyes': { mOf(id).forEach(m => D().photos.filter(p => p.machine_id === m.id).forEach(p => T.removeFile(p.path))); T.del('customers', id); close(); toast('Kunde gelöscht'); break; }
      case 'send': openSend(t.dataset.doc || (D().docs[0] && D().docs[0].id), t.dataset.cid || ''); break;
      case 'opendoc': openDoc(id); break;
      case 'copymsg': copy($('#sout-t').textContent, 'Nachricht kopiert'); break;
      case 'sharemsg': if (navigator.share) navigator.share({ text: $('#sout-t').textContent }).catch(() => {}); break;
      case 'newwiki': wikiForm(null, t.dataset.b, t.dataset.m); break;
      case 'editwiki': wikiForm(id); break;
      case 'delwiki': { const w = D().wiki.find(x => x.id === id); if (!w) break; T.del('wiki', id); close(); toast('Eintrag gelöscht', () => T.put('wiki', w)); break; }
      case 'seedwiki': { window.TDemo.seedWiki(today()).forEach(w => { w.created_at = w.updated_at = new Date().toISOString(); T.put('wiki', w); }); toast('LS2-Wissen übernommen'); break; }
      case 'srcdel': T.del('sources', id); break;
      case 'settings': openSettings(); break;
      case 'sync': T.refresh().then(() => { if (dlg.open) openSettings(); }); toast('Gleiche ab …'); break;
      case 'skip': T.skip().then(() => { if (dlg.open) openSettings(); }); break;
      case 'backup': shareOrDownload(new Blob([JSON.stringify({ app: 'TORMAT', firma: COMPANY, exportiert: new Date().toISOString(), daten: D() }, null, 2)], { type: 'application/json' }), `TORMAT Sicherung ${today()}.json`, 'TORMAT Sicherung'); break;
      case 'logout': {
        if (T.outbox.length && !t.dataset.sure) { t.dataset.sure = '1'; t.textContent = `${T.outbox.length} Änderungen noch nicht gespeichert. Trotzdem abmelden?`; break; }
        T.logout().then(() => { close(); showLogin(); }); break;
      }
      case 'doimport': doImport(); break;
    }
  });

  // ---------- Formulare ----------
  const val = id => ($('#' + id) ? $('#' + id).value.trim() : '');
  const fail = (id, msg) => { const e = $('#' + id); e.textContent = msg; e.hidden = false; };
  document.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    if (f.id === 'lf') {
      const nm = val('l-name');
      const msg = !EVENT ? 'Bitte zuerst den Namen der Messe eintragen.' : !nm ? 'Bitte einen Namen eintragen.' : !val('l-tel') && !val('l-mail') ? 'Bitte Telefon oder E-Mail eintragen.' : !$('#l-ok').checked ? 'Ohne Einverständnis darf ich nichts speichern.' : '';
      if (msg) { fail('l-err', msg); return; }
      $('#l-err').hidden = true;
      const parts = nm.split(/\s+/); const last = parts.length > 1 ? parts.pop() : parts[0]; const first = parts.length > 1 || nm.split(/\s+/).length > 1 ? parts.join(' ') : '';
      const sel = el => $$(el + ' .chip[aria-pressed=true]').map(x => x.dataset.val);
      const row = { first_name: first, last_name: last, company: '', street: '', zip: '', town: val('l-town'), phone: val('l-tel'), email: val('l-mail'), notes: '', consent_date: today(), consent_source: 'Messe: ' + EVENT, lead: { event: EVENT, date: today(), t: nowT(), interest: sel('#l-int'), brands: sel('#l-br'), note: val('l-note'), due: val('l-due') || null, done: false } };
      row.code = nextCode(row);
      const c = T.put('customers', row);
      f.reset(); leadChips(); $('#ev').value = EVENT;
      toast(`Eingetragen als ${c.code}`, () => T.del('customers', c.id));
      $('#l-name').focus();
    }
    else if (f.id === 'cf') {
      const id = f.dataset.id;
      const msg = !val('cf-last') ? 'Bitte einen Nachnamen eintragen.' : !val('cf-town') ? 'Bitte den Ort eintragen.' : !id && !$('#cf-ok').checked ? 'Ohne Einverständnis darf ich nichts speichern.' : '';
      if (msg) { fail('cf-err', msg); return; }
      const row = { first_name: val('cf-first'), last_name: val('cf-last'), company: val('cf-co'), street: val('cf-street'), zip: val('cf-zip'), town: val('cf-town'), phone: val('cf-tel'), email: val('cf-mail'), notes: $('#cf-notes').value.trim(), updated_at: new Date().toISOString() };
      if (id) { row.id = id; const old = cOf(id); if (old && letter(old) !== letter(row)) row.code = nextCode({ ...row }); }
      else { row.consent_date = today(); row.consent_source = 'Werkstatt'; row.lead = null; row.code = nextCode(row); }
      const c = T.put('customers', row);
      openCust(c.id); toast(id ? 'Gespeichert' : `Angelegt als ${c.code}`);
    }
    else if (f.id === 'mfm') {
      if (!val('mf-m')) { fail('mf-err', 'Bitte das Modell eintragen.'); return; }
      const row = { customer_id: f.dataset.cid, brand: $('#mf-b').value, model: val('mf-m'), serial: val('mf-sn'), mods: $('#mf-mods').value.split('\n').map(s => s.trim()).filter(Boolean), notes: $('#mf-notes').value.trim() };
      if (f.dataset.id) row.id = f.dataset.id;
      const m = T.put('machines', row);
      openMach(m.id); toast(f.dataset.id ? 'Gespeichert' : 'Jukebox angelegt');
    }
    else if (f.id === 'bfm') {
      if (!val('bf-item')) { fail('bf-err', 'Bitte eintragen, was gekauft wurde.'); return; }
      const p = val('bf-price').replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
      T.put('purchases', { customer_id: f.dataset.cid, date: val('bf-date') || today(), item: val('bf-item'), price: p ? Number(p) || null : null });
      openCust(f.dataset.cid); toast('Kauf eingetragen');
    }
    else if (f.id === 'jf') {
      const sym = val('j-sym'); if (!sym) { $('#j-sym').focus(); return; }
      const st = $('#j-st').value, id = f.dataset.id, old = id ? D().jobs.find(x => x.id === id) : null;
      const row = { machine_id: f.dataset.mid, symptom: sym, status: st, due: val('j-due') || null };
      if (id) { row.id = id; row.cause = val('j-cause'); row.fix = val('j-fix'); }
      else { row.date = today(); row.cause = ''; row.fix = ''; }
      row.closed_at = st === 'Erledigt' ? (old && old.closed_at) || today() : null;
      T.put('jobs', row);
      openMach(f.dataset.mid); toast(id ? 'Gespeichert' : 'Einsatz angelegt');
    }
    else if (f.id === 'wf') {
      const msg = !val('wf-m') ? 'Bitte das Modell eintragen.' : !val('wf-title') ? 'Bitte einen Titel eintragen.' : !val('wf-body') ? 'Bitte den Text eintragen.' : '';
      if (msg) { fail('wf-err', msg); return; }
      const row = { brand: $('#wf-b').value, model: val('wf-m'), topic: val('wf-topic'), title: val('wf-title'), body: $('#wf-body').value.trim(), source: val('wf-src'), verified: $('#wf-ok').checked, updated_at: new Date().toISOString() };
      if (f.dataset.id) row.id = f.dataset.id; else row.created_at = new Date().toISOString();
      const w = T.put('wiki', row);
      openFolder(w.brand, w.model); toast('Gespeichert');
    }
    else if (f.id === 'uf') {
      if (!upFile) return;
      const btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'Lädt hoch …';
      try {
        const path = await T.upload('docs', upFile);
        const row = { brand: $('#u-b').value, model: val('u-m') || '*', title: val('u-t') || upFile.name, type: $('#u-type').value, pages: parseInt(val('u-p'), 10) || null, size_bytes: upFile.size, path, note: '' };
        T.put('docs', row); view.db = row.brand; upFile = null;
        if (row.model !== '*') openFolder(row.brand, row.model); else close();
        toast('Dokument hochgeladen');
      } catch (err) {
        btn.disabled = false; btn.textContent = 'Hochladen';
        fail('u-err', String(err && err.message) === 'offline' || !navigator.onLine ? 'Zum Hochladen braucht es Internet.' : 'Hochladen hat nicht geklappt: ' + (err && err.message || err));
      }
    }
    else if (f.id === 'sf') {
      const d = D().docs.find(x => x.id === $('#s-doc').value), c = cOf($('#s-c').value), days = +$('#s-days').value;
      if (!d || !c) return;
      let link = '';
      if (d.path && T.mode === 'live') {
        try { link = await T.url(d.path, days * 86400); } catch (err) { $('#sout').innerHTML = `<p class="err">${navigator.onLine ? 'Link konnte nicht erstellt werden.' : 'Für den Link braucht es Internet.'}</p>`; return; }
      } else link = 'https://tormat.example/demo-link';
      const until = de(off(days));
      const text = `Hallo ${c.first_name || name(c)},\n\nhier ist das Dokument „${d.title}“ für Ihre ${br(d.brand).n}${d.model === '*' ? '' : ' ' + d.model}:\n${link}\n\nDer Link ist bis ${until} gültig.\n\nViele Grüße\n${SIGN}\n${COMPANY}`;
      const mail = c.email ? `mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent(d.title)}&body=${encodeURIComponent(text)}` : '';
      $('#sout').innerHTML = `<div class="sec"><h3>Nachricht</h3><pre class="out" id="sout-t">${esc(text)}</pre><div class="row"><button class="btn" data-act="copymsg">Text kopieren</button>${navigator.share ? '<button class="btn g sm" data-act="sharemsg">Teilen</button>' : ''}${mail ? `<a class="btn g sm" href="${esc(mail)}">Per E-Mail</a>` : ''}</div>${link.includes('example') ? '<p class="s" style="margin:0">Demo-Link. Mit verbundener Datenbank ist das ein echter Link, der nach Ablauf nicht mehr funktioniert.</p>' : ''}</div>`;
    }
    else if (f.id === 'srcf') {
      const u = val('src-u'); let host = '';
      try { const x = new URL(u); if (x.protocol !== 'https:') throw new Error('x'); host = x.hostname; } catch (_) { fail('src-err', 'Bitte eine vollständige Adresse mit https:// eintragen.'); return; }
      $('#src-err').hidden = true; T.put('sources', { url: u, host }); $('#src-u').value = ''; toast('Quelle hinzugefügt');
    }
    else if (f.id === 'lg') {
      const btn = f.querySelector('button'); btn.disabled = true; btn.textContent = 'Melde an …'; $('#lg-err').hidden = true;
      try { await T.login(val('lg-mail'), $('#lg-pw').value); $('#login').hidden = true; $('#lg-pw').value = ''; renderAll(); }
      catch (err) { fail('lg-err', navigator.onLine ? 'Anmelden hat nicht geklappt. E-Mail und Passwort prüfen.' : 'Zum ersten Anmelden braucht es Internet.'); }
      finally { btn.disabled = false; btn.textContent = 'Anmelden'; }
    }
  });

  // ---------- Dateien ----------
  async function shrink(file) {
    try {
      if (!window.createImageBitmap || !/^image\/(jpeg|png|webp)/.test(file.type)) return file;
      const bmp = await createImageBitmap(file); const s = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
      if (s === 1 && file.size < 1500000) return file;
      const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * s); cv.height = Math.round(bmp.height * s);
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', .85));
      return blob ? new File([blob], 'foto.jpg', { type: 'image/jpeg' }) : file;
    } catch (e) { return file; }
  }
  document.addEventListener('change', async e => {
    const el = e.target;
    if (el.id === 'imp' || el.id === 'imp2') {
      const fl = el.files && el.files[0]; el.value = ''; if (!fl) return;
      const text = await fl.text(); importPreview(text);
    }
    else if (el.id === 'up' || el.classList.contains('upf')) {
      const fl = el.files && el.files[0]; el.value = ''; if (!fl) return;
      docForm(fl, el.dataset.b, el.dataset.m);
    }
    else if (el.id === 'ph') {
      const fl = el.files && el.files[0]; el.value = ''; if (!fl) return;
      const mid = el.dataset.id;
      toast('Foto wird gespeichert …');
      try {
        const img = await shrink(fl);
        const path = await T.upload('photos', img, 'foto.jpg');
        T.put('photos', { machine_id: mid, path, source: 'phone', created_at: new Date().toISOString() });
        fillThumbs(mid); toast('Foto gespeichert');
      } catch (err) { toast(!navigator.onLine ? 'Für Fotos braucht es Internet' : 'Foto konnte nicht gespeichert werden'); }
    }
    else if (el.id === 'ev') {
      EVENT = el.value.trim(); try { localStorage.setItem('tormat.event', EVENT); } catch (x) { /* egal */ }
      renderMesse();
    }
  });
  $('#q').addEventListener('input', e => { view.q = e.target.value; renderKunden(); });
  $('#wq').addEventListener('input', e => { view.wq = e.target.value; renderWissen(); });
  $('#ev').addEventListener('input', e => { EVENT = e.target.value.trim(); try { localStorage.setItem('tormat.event', EVENT); } catch (x) { /* egal */ } $('#evname').textContent = EVENT; });
  dlg.addEventListener('click', e => { if (e.target === dlg) close(); });
  addEventListener('hashchange', () => go(location.hash.slice(1), false));
  addEventListener('online', renderStatus); addEventListener('offline', renderStatus);

  // ---------- Start ----------
  function showLogin() { $('#login').hidden = false; setTimeout(() => $('#lg-mail').focus(), 50); }
  $('#company').textContent = COMPANY; $('#fcompany').textContent = COMPANY;
  if (CFG.credit) $('#credit').textContent = CFG.credit;
  leadChips();
  T.on(() => { if (!$('#login').hidden && T.user) $('#login').hidden = true; renderAll(); });
  go(location.hash.slice(1) || 'start', false);
  renderAll();
  T.init().then(state => { if (state === 'login') showLogin(); renderAll(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
