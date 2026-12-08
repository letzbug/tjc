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
  const sub = c => { const ms = mOf(c.id); const t = ms.length ? ms.map(mname).join(', ') : c.lead ? `Interessent: ${(c.lead.interest || []).join(', ') || 'offen'}` : 'noch keine Jukebox'; return [c.town, t].filter(Boolean).join(' · '); };
  const stc = s => `<span class="st ${STC[s] || 'n'}">${esc(s)}</span>`;
  const disc = (b, sz) => `<span class="disc" style="--c:${br(b).c}${sz ? `;--sz:${sz}px` : ''}" aria-hidden="true"></span>`;
  const mname = m => `${br(m.brand).n} ${m.model}${m.year ? ' · ' + m.year : ''}`;
  const YR = /^(.*\S)\s*[,(]?\s*((?:19[2-9]|20[0-4])\d)\)?\s*$/;
  function splitYear(model) { const x = String(model || '').match(YR); if (!x) return null; const mo = x[1].replace(/[\s,(–-]+$/, '').trim(); return mo ? { model: mo, year: +x[2] } : null; }
  const yearsOf = (b, m) => [...new Set(D().machines.filter(y => y.brand === b && y.model === m && y.year).map(y => y.year))].sort();
  const brandOpts = sel => Object.keys(BR).map(b => `<option value="${b}" ${b === sel ? 'selected' : ''}>${br(b).n}</option>`).join('');
  const modelList = () => `<datalist id="models">${[...new Set([...Object.values(BR).flatMap(x => x.m), ...D().machines.map(m => m.model)])].map(m => `<option value="${esc(m)}">`).join('')}</datalist>`;

  // ---------- Ansicht-Zustand ----------
  const view = { v: 'start', kf: 'alle', q: '', mb: '', db: '', wq: '', ms: 'brand' };
  const FOLD = { b: '', m: '', q: '' };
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
    return `<button class="strip${big ? ' big' : ''}" style="--sc:${br(m.brand).c}" data-act="mach" data-id="${esc(m.id)}"><span class="code">${esc(c.code)}</span><span><b>${esc(mname(m))}</b><span class="l2">${esc(j.symptom)}</span><span class="l2">${esc([name(c), c.town].filter(Boolean).join(', ') + due)}</span></span>${stc(j.status)}</button>`;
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
      return [name(c), person(c), c.town, c.code, c.phone, c.email, ...mOf(c.id).map(m => br(m.brand).n + ' ' + m.model + ' ' + (m.serial || '') + ' ' + (m.year || ''))].join(' ').toLowerCase().includes(q);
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
    const L = D().machines.filter(m => !view.mb || m.brand === view.mb).sort((a, b) => (view.ms === 'year' ? (a.year || 9999) - (b.year || 9999) : 0) || a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model, 'de', { numeric: true }) || (a.year || 0) - (b.year || 0));
    $$('#msort .chip').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.s === view.ms)));
    $('#mcount').textContent = pl(L.length, 'Jukebox', 'Jukeboxen');
    $('#mlist').innerHTML = L.map(m => { const c = cSafe(m.customer_id); return `<button class="mrow" data-act="mach" data-id="${esc(m.id)}">${disc(m.brand)}<span><b>${esc(mname(m))}</b><span class="s">${esc(c.code + ' · ' + name(c) + (c.town ? ', ' + c.town : ''))}</span></span>${lastState(m)}</button>`; }).join('') || '<div class="empty">Noch keine Jukebox erfasst. Du legst sie beim Kunden an.</div>';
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
  const wikiCard = (w, showFolder, compact) => {
    const head = `<div class="evh"><span class="wst ${w.verified ? 'ok' : 'no'}">${w.verified ? 'geprüft' : 'ungeprüft'}</span>${w.topic && !compact ? `<span class="tag" style="margin:0">${esc(w.topic)}</span>` : ''}${showFolder ? `<button class="chip sm" data-act="fold" data-b="${esc(w.brand)}" data-m="${esc(w.model)}">${disc(w.brand, 20)}${esc(br(w.brand).n + ' ' + w.model)}</button>` : ''}</div>`;
    const src = w.source || w.created_at ? `<p class="src">${w.source ? 'Quelle: ' + esc(w.source) : ''}${w.source && w.created_at ? ' · ' : ''}${w.created_at ? esc(de(String(w.created_at).slice(0, 10))) : ''}</p>` : '';
    const acts = `<div class="row">${w.verified ? '' : `<button class="btn g sm" data-act="confirmwiki" data-id="${esc(w.id)}">An der Box bestätigt</button>`}<button class="btn g sm" data-act="editwiki" data-id="${esc(w.id)}">Bearbeiten</button></div>`;
    return compact ? `<details class="wk wkd"><summary>${head}<h4>${esc(w.title)}</h4></summary><p>${esc(w.body)}</p>${src}${acts}</details>` : `<article class="wk">${head}<h4>${esc(w.title)}</h4><p>${esc(w.body)}</p>${src}${acts}</article>`;
  };
  function wikiGroups(b, m) {
    const q = FOLD.q.trim().toLowerCase();
    const all = wikiOf(b, m);
    const W = all.filter(w => !q || [w.title, w.body, w.topic, w.source].join(' ').toLowerCase().includes(q))
      .sort((x, y) => (Number(!!y.verified) - Number(!!x.verified)) || String(y.updated_at || y.created_at || '').localeCompare(String(x.updated_at || x.created_at || '')));
    if (!W.length) return all.length ? '<div class="empty">Kein Eintrag passt zur Suche.</div>' : '<div class="empty">Noch kein Eintrag. Schreib auf, was du an dieser Box gelernt hast.</div>';
    if (all.length <= 4) return `<div class="rack">${W.map(w => wikiCard(w, false)).join('')}</div>`;
    const groups = new Map();
    for (const w of W) { const t = w.topic || 'Sonstiges'; if (!groups.has(t)) groups.set(t, []); groups.get(t).push(w); }
    const rank = t => { const i = TOPICS.indexOf(t); return i < 0 ? 98 : i; };
    return [...groups.keys()].sort((a, c) => rank(a) - rank(c) || a.localeCompare(c)).map(t => { const g = groups.get(t), v = g.filter(w => w.verified).length; return `<details class="wgrp"${q ? ' open' : ''}><summary><b>${esc(t)}</b> <span class="s">${esc(pl(g.length, 'Eintrag', 'Einträge'))}${v ? ' · ' + v + ' geprüft' : ''}</span></summary><div class="rack">${g.map(w => wikiCard(w, false, true)).join('')}</div></details>`; }).join('');
  }
  function renderWissen() {
    const all = allFolders();
    brandChips($('#df'), 'db', b => all.filter(f => f.b === b).length);
    const F = all.filter(f => !view.db || f.b === view.db);
    $('#folders').innerHTML = F.map(f => {
      const w = wikiOf(f.b, f.m).length, d = docsOf(f.b, f.m).length, c = casesOf(f.b, f.m).length, x = D().machines.filter(y => y.brand === f.b && y.model === f.m).length;
      const parts = [[d, 'Dokument', 'Dokumente'], [w, 'Wiki-Eintrag', 'Wiki-Einträge'], [c, 'Fall', 'Fälle'], [x, 'Box', 'Boxen']].filter(z => z[0]).map(z => pl(...z));
      const ys = yearsOf(f.b, f.m);
      return `<button class="mrow" data-act="fold" data-b="${esc(f.b)}" data-m="${esc(f.m)}">${disc(f.b)}<span><b>${esc(br(f.b).n + ' ' + f.m)}</b><span class="s">${esc((parts.join(' · ') || 'leer') + (ys.length ? ' · ' + ys.join(', ') : ''))}</span></span>${w ? '<span class="st e">Wiki</span>' : ''}</button>`;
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
    $('#s2hint').innerHTML = AI.ready() ? '<b>Claude ist verbunden</b>In jedem Modell-Ordner kannst du recherchieren lassen und fehlende Manuals suchen. Was Claude findet, landet als ungeprüft im Wiki, bis du es an der Box bestätigst.' : '<b>Stufe 2</b>Mit verbundenem Claude-Worker gibt es hier Recherche auf Zuruf, Manual-Suche mit deiner Freigabe und Fälle mit Fotos von Handy und später der Meta-Brille.';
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
    const mach = `<div class="sec"><div class="sech"><h3>Jukeboxen</h3><button class="btn g sm" data-act="newmach" data-id="${esc(c.id)}">+ Jukebox</button></div>${ms.map(m => `<button class="mrow" data-act="mach" data-id="${esc(m.id)}">${disc(m.brand)}<span><b>${esc(mname(m))}</b><span class="s">${esc(m.serial ? 'S/N ' + m.serial : 'ohne Seriennummer')}</span></span>${lastState(m)}</button>`).join('') || '<div class="empty">Noch keine Jukebox.</div>'}</div>`;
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
    sheet(title(m ? 'Jukebox bearbeiten' : 'Neue Jukebox') + modelList() + `<form class="lf" id="mfm" data-cid="${esc(cid)}" data-id="${esc(mid || '')}" novalidate><div class="two"><label class="f">Marke<select id="mf-b">${brandOpts(m ? m.brand : 'S')}</select></label><label class="f">Modell *<input id="mf-m" list="models" value="${esc(m ? m.model : '')}" autocomplete="off" placeholder="z. B. LS2"></label></div><div class="two"><label class="f">Seriennummer<input id="mf-sn" value="${esc(m ? m.serial || '' : '')}" autocomplete="off"></label><label class="f">Baujahr<input id="mf-y" inputmode="numeric" value="${esc(m && m.year ? m.year : '')}" placeholder="z. B. 1960" autocomplete="off"></label></div>${T.missing.has('machines.year') ? '<p class="err">Das Baujahr wird erst gespeichert, wenn supabase/update3.sql in Supabase ausgeführt ist.</p>' : ''}<label class="f">Umbauten, eine pro Zeile<textarea id="mf-mods" placeholder="z. B. Freispiel-Umbau">${esc(m ? (m.mods || []).join('\n') : '')}</textarea></label><label class="f">Notiz<textarea id="mf-notes">${esc(m ? m.notes || '' : '')}</textarea></label><p class="err" id="mf-err" hidden></p><button class="btn" type="submit">${m ? 'Speichern' : 'Jukebox anlegen'}</button>${m ? `<div id="delm"><button class="btn g sm warn" type="button" data-act="delmach" data-id="${esc(m.id)}">Jukebox löschen</button></div>` : ''}</form>`);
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
    const tl = js.map(j => `<div class="ev ${j.status !== 'Erledigt' ? 'open' : ''}"><div class="evh"><b style="font-family:var(--fd);font-size:19px">${esc(de(j.date))}</b>${stc(j.status)}${j.due && j.status !== 'Erledigt' ? `<span class="s">bis ${esc(ds(j.due))}</span>` : ''}<span class="grow"></span><button class="btn g sm" data-act="editjob" data-id="${esc(j.id)}">Bearbeiten</button></div><p><b>Symptom:</b> ${esc(j.symptom)}</p>${j.cause ? `<p><b>Ursache:</b> ${esc(j.cause)}</p>` : ''}${j.fix ? `<p><b>Lösung:</b> ${esc(j.fix)}</p>` : ''}${(() => { const n = D().case_messages.filter(x => x.job_id === j.id).length; return j.status !== 'Erledigt' ? `<div class="row"><button class="btn sm" data-act="case" data-id="${esc(j.id)}">${n ? 'Fall mit Claude öffnen' : 'Fall mit Claude starten'}</button></div>` : n ? `<div class="row"><button class="btn g sm" data-act="case" data-id="${esc(j.id)}">Verlauf ansehen</button></div>` : ''; })()}</div>`).join('') || '<div class="empty">Noch kein Einsatz.</div>';
    sheet(head(`<div style="display:flex;gap:14px;align-items:center">${disc(m.brand, 64)}<div><h2 style="font-size:32px">${esc(br(m.brand).n + ' ' + m.model)}</h2><p class="s" style="margin:2px 0 0">${esc([m.year ? 'Baujahr ' + m.year : '', m.serial ? 'S/N ' + m.serial : 'ohne Seriennummer'].filter(Boolean).join(' · '))}</p></div></div>`) +
      `<button class="strip" style="--sc:${br(m.brand).c}" data-act="cust" data-id="${esc(c.id)}"><span class="code">${esc(c.code)}</span><span><b>${esc(name(c))}</b><span class="l2">${esc(c.town || '')}</span></span></button>` +
      `<div class="row"><button class="btn g sm" data-act="editmach" data-id="${esc(m.id)}">Bearbeiten</button><button class="btn g sm" data-act="fold" data-b="${esc(m.brand)}" data-m="${esc(m.model)}">Ordner ${esc(br(m.brand).n + ' ' + m.model)}</button></div>` +
      ((m.mods || []).length ? `<div class="sec"><h3>Umbauten</h3><div>${m.mods.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div></div>` : '') +
      (m.notes ? `<div class="sec"><h3>Notiz</h3><p style="margin:0;white-space:pre-wrap">${esc(m.notes)}</p></div>` : '') +
      `<div class="sec"><div class="sech"><h3>Einsätze</h3><button class="btn sm" data-act="newjob" data-id="${esc(m.id)}">Neuer Einsatz</button></div><div id="jform"></div><div class="tl">${tl}</div></div>` +
      `<div class="sec"><h3>Fotos</h3><div class="row"><label class="btn g sm">Foto vom Handy<input type="file" accept="image/*" id="ph" data-id="${esc(m.id)}" hidden></label><button class="btn g sm" disabled title="Kommt mit ATELIER TO GO">Foto von der Brille</button></div><p class="s" style="margin:0">Die Meta-Brille kommt über ATELIER TO GO dazu. Die Datenbank ist dafür schon vorbereitet.</p><div class="thumbs" id="phs"></div></div>` +
      `<div class="sec"><h3>Dokumente</h3>${docs.map(docRow).join('') || '<div class="empty">Kein Dokument für dieses Modell.</div>'}</div>` +
      `<div class="hint"><b>Fall mit Claude</b>Am Einsatz öffnest du den Fall. Claude bekommt Manual, Wiki und Reparaturgeschichte dieser Jukebox, aber nie Name oder Adresse des Kunden.</div>`);
    fillThumbs(m.id);
  }
  function jobForm(mid, jid) {
    const j = jid ? D().jobs.find(x => x.id === jid) : null;
    $('#jform').innerHTML = `<form class="lf panel" id="jf" data-mid="${esc(mid)}" data-id="${esc(jid || '')}"><label class="f">Symptom *<textarea id="j-sym" placeholder="Was passiert, was geht noch?">${esc(j ? j.symptom : '')}</textarea></label>${j ? `<label class="f">Ursache<textarea id="j-cause">${esc(j.cause || '')}</textarea></label><label class="f">Lösung<textarea id="j-fix">${esc(j.fix || '')}</textarea></label>` : ''}<div class="two"><label class="f">Status<select id="j-st">${STATUS.map(s => `<option ${j && j.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label><label class="f">Erledigen bis<input type="date" id="j-due" value="${esc(j ? j.due || '' : off(3))}"></label></div><div class="row"><button class="btn" type="submit">${j ? 'Speichern' : 'Einsatz anlegen'}</button>${j ? `<button class="btn g sm warn" type="button" data-act="deljob" data-id="${esc(j.id)}">Löschen</button>` : ''}</div></form>`;
    $('#j-sym').focus();
  }

  // Wissen
  function openFolder(b, m) {
    if (FOLD.b !== b || FOLD.m !== m) FOLD.q = '';
    FOLD.b = b; FOLD.m = m;
    const W = wikiOf(b, m), Dd = docsOf(b, m), C = casesOf(b, m), X = D().machines.filter(y => y.brand === b && y.model === m);
    sheet(head(`<div style="display:flex;gap:14px;align-items:center">${disc(b, 64)}<div><h2 style="font-size:32px">${esc(br(b).n + ' ' + m)}</h2><p class="s" style="margin:2px 0 0">${esc(pl(X.length, 'Box', 'Boxen'))} bei Kunden${yearsOf(b, m).length ? ' · Baujahr ' + esc(yearsOf(b, m).join(', ')) : ''}</p></div></div>`) +
      `<div class="sec"><div class="sech"><h3>Wiki</h3><div class="row">${AI.ready() && W.length >= 2 ? `<button class="btn g sm" data-act="tidy" data-b="${esc(b)}" data-m="${esc(m)}">Aufräumen</button>` : ''}<button class="btn g sm" data-act="newwiki" data-b="${esc(b)}" data-m="${esc(m)}">+ Eintrag</button></div></div>${W.length > 5 ? `<input id="fq" type="search" value="${esc(FOLD.q)}" placeholder="Im Wiki dieses Modells suchen" autocomplete="off" aria-label="Wiki dieses Modells durchsuchen">` : ''}<div id="tout"></div><div id="fwiki">${wikiGroups(b, m)}</div>${AI.ready() ? `<form class="lf panel" id="rf" data-b="${esc(b)}" data-m="${esc(m)}"><h3 style="font-size:22px">Claude recherchieren lassen</h3><label class="f">Was soll Claude herausfinden?<textarea id="r-q" placeholder="z. B. Typische Ursachen, wenn der Tormat nicht einschreibt"></textarea></label><label class="ok"><input type="checkbox" id="r-own" ${D().sources.length ? 'checked' : 'disabled'}><span>Nur in meinen Quellen suchen (${D().sources.length})</span></label><button class="btn" type="submit">Recherchieren</button></form><div id="rout"></div>` : `<div class="hint"><b>Recherchieren lassen</b>Mit verbundenem Claude-Worker sagst du hier zum Beispiel „Recherchiere Auto-Speed bei der ${esc(m)}“. Claude sucht in deinen Quellen und legt einen Eintrag an, als ungeprüft markiert, bis du ihn an der Box bestätigst.</div>`}</div>` +
      `<div class="sec"><div class="sech"><h3>Dokumente</h3><label class="btn g sm">PDF hinzufügen<input type="file" accept="application/pdf,image/*" class="upf" data-b="${esc(b)}" data-m="${esc(m)}" hidden></label></div>${Dd.map(docRow).join('') || '<div class="empty">Noch kein Dokument in diesem Ordner.</div>'}${AI.ready() ? `<div class="row"><button class="btn g sm" data-act="mansearch" data-b="${esc(b)}" data-m="${esc(m)}">Manual online suchen</button></div><div class="sec" id="mout"></div>` : `<div class="hint"><b>Manual fehlt?</b>Mit verbundenem Claude-Worker sucht Claude online und zeigt dir die Treffer mit Quelle, Variante und ob frei oder zu kaufen. Erst nach deinem Übernehmen landet die Datei hier.</div>`}</div>` +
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
      (live ? `<div class="sec"><h3>Claude (Stufe 2)</h3>${CFG.workerUrl ? `<div class="row"><button class="btn g sm" data-act="aiping">Verbindung testen</button></div><p class="s" id="aiout" style="margin:0;font-size:15px"></p>` : '<p style="margin:0">Noch nicht verbunden. Trag in js/config.js die workerUrl deines Cloudflare Workers ein.</p>'}${T.missing.has('case_messages') ? '<p class="err">In Supabase fehlt noch die Tabelle für Fälle. Bitte supabase/stufe2.sql im SQL Editor ausführen.</p>' : ''}</div>` : '') +
      (live ? `<div class="sec"><h3>Speicher</h3><div id="stor"><p class="s" style="margin:0">Wird berechnet …</p></div></div>` : '') +
      (() => { const n = D().machines.filter(m => !m.year && splitYear(m.model)).length; return `<div class="sec"><h3>Baujahr aus Modellnamen</h3>${T.missing.has('machines.year') ? '<p class="err">In Supabase fehlt noch das Feld für das Baujahr. Bitte zuerst supabase/update3.sql im SQL Editor ausführen.</p>' : ''}${n ? `<p style="margin:0">Bei ${esc(pl(n, 'Jukebox', 'Jukeboxen'))} steht das Baujahr noch im Modellnamen, zum Beispiel „Continental 1 1960“. Ich kann es ins eigene Feld übernehmen. Wiki-Einträge und Dokumente ziehen mit um.</p><div class="row"><button class="btn g sm" data-act="yearprev">Vorschau ansehen</button></div>` : '<p style="margin:0">Alle Modellnamen sind sauber.</p>'}</div>`; })() +
      `<div class="sec"><h3>Bestandskunden importieren</h3><p style="margin:0">CSV aus Excel oder Numbers, mit Spalten wie Vorname, Nachname, Firma, Straße, PLZ, Ort, Telefon, E-Mail, Notiz. Wenn Marke und Modell dabei sind, lege ich die Jukebox gleich mit an.</p><div class="row"><label class="btn g sm" for="imp2">CSV auswählen<input id="imp2" type="file" accept=".csv,text/csv,text/plain" hidden></label></div></div>` +
      `<div class="sec"><h3>Sicherung</h3><p style="margin:0">Alle Daten als JSON-Datei. Lege sie ab und zu in deine Cloud.</p><div class="row"><button class="btn g sm" data-act="backup">Sicherung herunterladen</button></div></div>` +
      (live ? `<div class="sec"><h3>Abmelden</h3><div class="row"><button class="btn g sm warn" data-act="logout">Abmelden</button></div><p class="s" style="margin:0">Beim Abmelden wird der Zwischenspeicher auf diesem Gerät geleert.</p></div>` : ''));
    fillStorage();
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
  const MAP = { first_name: ['vorname', 'first', 'firstname', 'first name', 'prénom', 'prenom'], last_name: ['nachname', 'name', 'last', 'lastname', 'last name', 'nom', 'familienname', 'nom de famille'], company: ['firma', 'company', 'société', 'societe', 'betrieb', 'unternehmen', 'entreprise'], street: ['straße', 'strasse', 'str', 'str.', 'adresse', 'address', 'street', 'rue'], zip: ['plz', 'postleitzahl', 'zip', 'code postal', 'cp'], town: ['ort', 'stadt', 'town', 'city', 'localité', 'localite', 'ville', 'wohnort'], phone: ['telefon', 'tel', 'tel.', 'phone', 'gsm', 'handy', 'mobil', 'téléphone', 'telephone'], email: ['e-mail', 'email', 'mail', 'courriel'], notes: ['notiz', 'notizen', 'bemerkung', 'notes', 'remarque', 'info'], brand: ['marke', 'brand', 'marque', 'hersteller'], model: ['modell', 'model', 'modèle', 'modele', 'typ'], serial: ['seriennummer', 'serial', 's/n', 'sn', 'numéro de série'], year: ['baujahr', 'jahr', 'year', 'année', 'annee', 'jahrgang'] };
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
    const labels = { first_name: 'Vorname', last_name: 'Nachname', company: 'Firma', street: 'Straße', zip: 'PLZ', town: 'Ort', phone: 'Telefon', email: 'E-Mail', notes: 'Notiz', brand: 'Marke', model: 'Modell', serial: 'Seriennummer', year: 'Baujahr' };
    const seen = [];
    for (const o of data) { o.dup = findDup(o, seen); seen.push(o); }
    const dups = data.filter(o => o.dup);
    const withBox = data.filter(o => o.model).length;
    sheet(title('Import prüfen') + `<p style="margin:0"><b>${esc(pl(data.length, 'Kunde', 'Kunden'))}</b> gefunden${withBox ? `, davon ${esc(pl(withBox, 'mit Jukebox', 'mit Jukebox'))}` : ''}.</p><p class="s" style="margin:0;font-size:15px">Erkannte Spalten: ${esc(Object.keys(idx).map(k => labels[k]).join(', '))}</p><div class="rack">${data.slice(0, 3).map(o => `<div class="strip" style="cursor:default;--sc:#6b6461"><span class="code">${esc(letter(o))}</span><span><b>${esc(o.company || [o.first_name, o.last_name].filter(Boolean).join(' '))}</b><span class="l2">${esc([o.town, o.model ? (br(brandCode(o.brand)).n + ' ' + o.model) : ''].filter(Boolean).join(' · '))}</span></span></div>`).join('')}</div>${dups.length ? `<div class="panel" style="display:grid;gap:10px"><p style="margin:0"><b>${esc(pl(dups.length, 'Kunde ist', 'Kunden sind'))} schon da</b> (gleiche E-Mail, Telefonnummer oder gleicher Name und Ort):</p><ul style="margin:0;padding-left:20px">${dups.slice(0, 8).map(o => `<li>${esc(o.company || [o.first_name, o.last_name].filter(Boolean).join(' '))} → ${esc(o.dup.code ? o.dup.code + ' · ' + name(o.dup) : 'doppelt in der Datei')}</li>`).join('')}${dups.length > 8 ? `<li>und ${dups.length - 8} weitere</li>` : ''}</ul><label class="ok"><input type="radio" name="dupm" value="skip" checked><span>Überspringen</span></label><label class="ok"><input type="radio" name="dupm" value="fill"><span>Nur leere Felder beim bestehenden Kunden ergänzen. Es wird nichts überschrieben.</span></label></div>` : ''}<p class="s" style="margin:0;font-size:15px">Als Einwilligung wird heute mit der Quelle „Import Bestandskunde“ eingetragen. Neue Kunden: ${data.length - dups.length}.</p><div class="row"><button class="btn" data-act="doimport">Importieren</button></div>`);
  }
  const normS = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
  const normP = s => String(s || '').replace(/\D/g, '').slice(-8);
  function findDup(o, seen) {
    const em = normS(o.email), ph = normP(o.phone), nm = normS(o.last_name) + '|' + normS(o.first_name) + '|' + normS(o.town), co = normS(o.company) + '|' + normS(o.town);
    const hit = c => (em && normS(c.email) === em) || (ph.length >= 6 && normP(c.phone) === ph) || (normS(c.last_name) && nm === normS(c.last_name) + '|' + normS(c.first_name) + '|' + normS(c.town)) || (normS(o.company) && co === normS(c.company) + '|' + normS(c.town));
    return D().customers.find(hit) || (seen || []).find(hit) || null;
  }
  function doImport() {
    if (!IMPORT) return;
    const mode = (document.querySelector('input[name=dupm]:checked') || {}).value || 'skip';
    let n = 0, mN = 0, filled = 0, skipped = 0;
    for (const o of IMPORT) {
      const yr = parseInt(o.year, 10), spl = !(yr >= 1900 && yr <= 2100) && splitYear(o.model || '');
      const box = o.model ? { brand: brandCode(o.brand) || 'X', model: spl ? spl.model : o.model, year: yr >= 1900 && yr <= 2100 ? yr : spl ? spl.year : null, serial: o.serial || '', mods: [], notes: '' } : null;
      if (o.dup) {
        if (mode !== 'fill' || !o.dup.id) { skipped++; continue; }
        const ex = cOf(o.dup.id); if (!ex) { skipped++; continue; }
        const patch = { id: ex.id };
        for (const k of ['first_name', 'company', 'street', 'zip', 'town', 'phone', 'email', 'notes']) if (!ex[k] && o[k]) patch[k] = o[k];
        if (Object.keys(patch).length > 1) { patch.updated_at = new Date().toISOString(); T.put('customers', patch); filled++; }
        if (box && !mOf(ex.id).some(x => x.brand === box.brand && normS(x.model) === normS(box.model))) { T.put('machines', { customer_id: ex.id, ...box }); mN++; }
        continue;
      }
      const row = { first_name: o.first_name || '', last_name: o.last_name, company: o.company || '', street: o.street || '', zip: o.zip || '', town: o.town || '', phone: o.phone || '', email: o.email || '', notes: o.notes || '', consent_date: today(), consent_source: 'Import Bestandskunde', lead: null };
      row.code = nextCode(row);
      const c = T.put('customers', row); n++;
      if (box) { T.put('machines', { customer_id: c.id, ...box }); mN++; }
    }
    IMPORT = null; close(); toast([`${pl(n, 'Kunde', 'Kunden')} neu`, filled ? `${filled} ergänzt` : '', skipped ? `${skipped} übersprungen` : '', mN ? pl(mN, 'Jukebox', 'Jukeboxen') : ''].filter(Boolean).join(', '));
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

  // ======================================================================
  // Stufe 2: Claude
  // ======================================================================
  const AI = {
    ready: () => T.mode === 'live' && !!CFG.workerUrl,
    base: () => String(CFG.workerUrl || '').replace(/\/+$/, ''),
    async headers() { const t = await T.token(); if (!t) throw new Error('Bitte neu anmelden'); return { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }; },
    async post(path, body) {
      const r = await fetch(AI.base() + path, { method: 'POST', headers: await AI.headers(), body: JSON.stringify(body) });
      let j = null; try { j = await r.json(); } catch (e) { /* leer */ }
      if (!r.ok) throw new Error((j && j.error) || 'Fehler ' + r.status);
      return j;
    },
    async pdf(url) {
      const r = await fetch(AI.base() + '/fetch', { method: 'POST', headers: await AI.headers(), body: JSON.stringify({ url }) });
      if (!r.ok) { let j = null; try { j = await r.json(); } catch (e) { /* leer */ } throw new Error((j && j.error) || 'Fehler ' + r.status); }
      return r.blob();
    },
    async stream(path, body, onText) {
      const r = await fetch(AI.base() + path, { method: 'POST', headers: await AI.headers(), body: JSON.stringify(body) });
      if (!r.ok) { let j = null; try { j = await r.json(); } catch (e) { /* leer */ } throw new Error((j && j.error) || 'Fehler ' + r.status); }
      const rd = r.body.getReader(), dec = new TextDecoder();
      let buf = '', full = '', stop = '';
      for (;;) {
        const { value, done } = await rd.read();
        if (done) break;
        buf += dec.decode(value, { stream: true }).replace(/\r/g, '');
        let i;
        while ((i = buf.indexOf('\n\n')) >= 0) {
          const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
          const line = chunk.split('\n').find(l => l.startsWith('data:'));
          if (!line) continue;
          let ev; try { ev = JSON.parse(line.slice(5)); } catch (e) { continue; }
          if (ev.type === 'content_block_delta' && ev.delta && ev.delta.type === 'text_delta') { full += ev.delta.text; onText(full); }
          else if (ev.type === 'message_delta' && ev.delta) stop = ev.delta.stop_reason || stop;
          else if (ev.type === 'error') throw new Error((ev.error && ev.error.message) || 'Claude-Fehler');
        }
      }
      return { text: full, stop };
    }
  };

  // Mini-Markdown für Claudes Antworten (erst escapen, dann formatieren)
  const inl = s => s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#{1,6}\s*/, '');
  function md(t) {
    let h = '', list = false;
    for (const l of esc(t).split('\n')) {
      const m = l.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)/);
      if (m) { if (!list) { h += '<ul>'; list = true; } h += `<li>${inl(m[1])}</li>`; }
      else { if (list) { h += '</ul>'; list = false; } if (l.trim()) h += `<p>${inl(l)}</p>`; }
    }
    return list ? h + '</ul>' : h;
  }
  const plain = t => String(t || '').replace(/\*\*/g, '').replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, '').replace(/#+\s*/g, '');
  function speak(t) {
    if (!('speechSynthesis' in window)) { toast('Vorlesen geht in diesem Browser nicht'); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(plain(t)); u.lang = 'de-DE';
    const v = speechSynthesis.getVoices().find(x => /^de/i.test(x.lang)); if (v) u.voice = v;
    speechSynthesis.speak(u);
  }

  // Zustand pro Fall: welches Material, gründlich, vorlesen
  const CS = new Map();
  const CASE = { id: null, busy: false, pending: [] };
  function caseSt(jid) {
    if (!CS.has(jid)) {
      const j = D().jobs.find(x => x.id === jid), m = j && mById(j.machine_id);
      const docs = m ? docsOf(m.brand, m.model).filter(d => d.path) : [];
      const first = docs.find(d => d.type === 'Service Manual') || docs[0];
      CS.set(jid, { docs: new Map(docs.map(d => [d.id, { on: !!first && d.id === first.id, pages: '' }])), deep: false, speak: false });
    }
    return CS.get(jid);
  }
  const msgsOf = jid => D().case_messages.filter(x => x.job_id === jid).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
  function parseRange(txt, n) {
    const out = [];
    for (const part of String(txt || '').split(/[,;\s]+/).filter(Boolean)) {
      const m = part.match(/^(\d+)(?:[-–](\d+))?$/); if (!m) continue;
      let a = +m[1], b = m[2] ? +m[2] : a; if (a > b) [a, b] = [b, a];
      for (let i = Math.max(1, a); i <= Math.min(n || b, b); i++) if (!out.includes(i - 1)) out.push(i - 1);
    }
    return out.sort((x, y) => x - y);
  }
  const countPages = (txt, n) => { const r = parseRange(txt, n || 9999); return r.length || n || 0; };
  function caseCost(jid) {
    const st = caseSt(jid); let docs = 0, pages = 0;
    for (const [id, o] of st.docs) if (o.on) { const d = D().docs.find(x => x.id === id); if (!d) continue; docs++; pages += o.pages ? countPages(o.pages, d.pages) : (d.pages || 0); }
    return docs ? `${pl(docs, 'Dokument', 'Dokumente')}${pages ? `, ca. ${pl(pages, 'Seite', 'Seiten')}` : ''}` : 'nur Verlauf, Wiki und Fälle';
  }
  // Wählt die passendsten Wiki-Einträge für einen Fall. Stabil pro Fall (Symptom und erste Nachricht), damit der Zwischenspeicher greift.
  const STOP = new Set(['und', 'oder', 'aber', 'nicht', 'eine', 'einen', 'einem', 'einer', 'dass', 'wird', 'werden', 'auch', 'sich', 'sind', 'beim', 'nach', 'über', 'unter', 'wenn', 'dann', 'noch', 'kein', 'keine', 'mehr', 'sehr', 'habe', 'haben', 'geht', 'läuft', 'laeuft', 'jukebox', 'box', 'seite', 'immer', 'schon', 'diese', 'dieser', 'durch', 'zwei']);
  const words = t => new Set((String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-z0-9-]{4,}/g) || []).filter(x => !STOP.has(x)));
  function wikiPick(m, j) {
    const all = wikiOf(m.brand, m.model);
    if (all.length <= 8) return { full: all, titles: [] };
    const first = msgsOf(j.id).find(x => x.role === 'user');
    const q = words(j.symptom + ' ' + (first ? first.body : ''));
    const score = w => { let n = 0; for (const x of words(w.title)) if (q.has(x)) n += 2; for (const x of words(w.body + ' ' + (w.topic || ''))) if (q.has(x)) n++; return n + (w.verified ? 0.5 : 0); };
    const ranked = all.map(w => [score(w), w]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
    return { full: ranked.slice(0, 8), titles: ranked.slice(8) };
  }
  function caseContext(j, st) {
    const m = mById(j.machine_id), B = br(m.brand).n, L = [];
    L.push(`Jukebox: ${B} ${m.model}${m.year ? `, Baujahr ${m.year}` : ''}${m.serial ? `, S/N ${m.serial}` : ''}`);
    if ((m.mods || []).length) L.push('Umbauten: ' + m.mods.join('; '));
    if (m.notes) L.push('Notiz zur Box: ' + m.notes);
    L.push(`Aktueller Fall vom ${de(j.date)}, Status ${j.status}: ${j.symptom}`);
    const prev = jOf(m.id).filter(x => x.id !== j.id);
    if (prev.length) { L.push('\nFrühere Einsätze an dieser Box:'); prev.slice(0, 10).forEach(x => L.push(`- ${de(x.date)}: ${x.symptom}${x.cause ? ` | Ursache: ${x.cause}` : ''}${x.fix ? ` | Lösung: ${x.fix}` : ''}`)); }
    const same = D().jobs.filter(x => x.id !== j.id && x.cause && (y => y && y.id !== m.id && y.brand === m.brand && y.model === m.model)(mById(x.machine_id)));
    if (same.length) { L.push(`\nGelöste Fälle an anderen ${B} ${m.model}:`); same.slice(0, 12).forEach(x => L.push(`- ${x.symptom} | Ursache: ${x.cause}${x.fix ? ` | Lösung: ${x.fix}` : ''}`)); }
    const W = wikiPick(m, j);
    if (W.full.length) { L.push(`\nWiki zu ${B} ${m.model}:`); W.full.forEach(w => L.push(`- [${w.verified ? 'geprüft' : 'ungeprüft'}] ${w.title}: ${w.body}${w.source ? ` (Quelle: ${w.source})` : ''}`)); }
    if (W.titles.length) { L.push(`\nWeitere Wiki-Einträge zu diesem Modell, hier nur mit Titel. Frag nach, wenn einer davon wichtig ist:`); W.titles.forEach(w => L.push(`- [${w.verified ? 'geprüft' : 'ungeprüft'}] ${w.title}`)); }
    const sel = [...st.docs].filter(([, o]) => o.on).map(([id, o]) => { const d = D().docs.find(x => x.id === id); return d ? `- ${d.title}${o.pages ? ` (nur Seiten ${o.pages} des Originals; in der Beilage beginnt die Zählung bei 1)` : ''}` : ''; }).filter(Boolean);
    if (sel.length) L.push('\nBeigefügte Dokumente:\n' + sel.join('\n'));
    return L.join('\n');
  }
  const DOCURL = new Map(), SLICE = new Map();
  async function signedDocUrl(d) {
    const c = DOCURL.get(d.id);
    if (c && c.exp > Date.now()) return c.url;
    const url = await T.url(d.path, 3600);
    DOCURL.set(d.id, { url, exp: Date.now() + 50 * 60000 });
    return url;
  }
  let pdfLibP = null;
  const loadPdfLib = () => pdfLibP || (pdfLibP = new Promise((res, rej) => {
    if (window.PDFLib) return res(window.PDFLib);
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
    s.onload = () => res(window.PDFLib); s.onerror = () => { pdfLibP = null; rej(new Error('pdf-lib')); };
    document.head.appendChild(s);
  }));
  function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  async function sliceDoc(d, pages) {
    const key = d.id + '|' + pages;
    if (SLICE.has(key)) return SLICE.get(key);
    const PDFLib = await loadPdfLib();
    const bytes = await (await fetch(await signedDocUrl(d))).arrayBuffer();
    const src = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
    const idx = parseRange(pages, src.getPageCount());
    if (!idx.length) throw new Error('Seitenangabe passt nicht');
    const out = await PDFLib.PDFDocument.create();
    out.setCreationDate(new Date(0)); out.setModificationDate(new Date(0)); out.setProducer('TORMAT'); out.setCreator('TORMAT');
    (await out.copyPages(src, idx)).forEach(pg => out.addPage(pg));
    const data = b64(await out.save());
    SLICE.set(key, data);
    return data;
  }
  async function caseDocs(jid) {
    const st = caseSt(jid), out = [];
    for (const [id, o] of st.docs) {
      if (!o.on) continue;
      const d = D().docs.find(x => x.id === id); if (!d || !d.path) continue;
      if (o.pages) {
        try { out.push({ title: `${d.title} (Seiten ${o.pages})`, data: await sliceDoc(d, o.pages) }); continue; }
        catch (e) { toast('Seitenauswahl ging nicht, ich schicke das ganze Dokument'); }
      }
      out.push({ title: d.title, url: await signedDocUrl(d) });
    }
    return out;
  }
  async function casePayload(jid, noDocs) {
    const j = D().jobs.find(x => x.id === jid), st = caseSt(jid), messages = [];
    for (const x of msgsOf(jid)) {
      const images = [];
      for (const pid of x.photo_ids || []) { const p = D().photos.find(y => y.id === pid); if (!p) continue; try { const u = await T.url(p.path, 3600); if (/^https:/.test(u)) images.push(u); } catch (e) { /* Foto fehlt */ } }
      messages.push({ role: x.role, text: x.body, images });
    }
    return { deep: st.deep, context: caseContext(j, st), docs: noDocs ? [] : await caseDocs(jid), messages };
  }
  async function fillImgs(root) {
    for (const img of root.querySelectorAll('img[data-path]')) {
      if (img.src) continue;
      const path = img.dataset.path; let u = PHURL.get(path);
      if (!u) { try { u = await T.url(path, 3600); PHURL.set(path, u); } catch (e) { continue; } }
      if (/^(https:|blob:)/.test(u)) img.src = u;
    }
  }
  const photoImg = p => `<img data-path="${esc(p.path)}" alt="Foto">`;
  function msgHTML(x) {
    const ph = (x.photo_ids || []).map(id => D().photos.find(p => p.id === id)).filter(Boolean);
    const time = (d => isNaN(d) ? '' : d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }))(new Date(x.created_at));
    if (x.role === 'user') return `<div class="msg me">${ph.length ? `<div class="thumbs">${ph.map(photoImg).join('')}</div>` : ''}<p>${esc(x.body)}</p><span class="s">${esc(time)}</span></div>`;
    return `<div class="msg ai"><div class="md">${md(x.body)}</div><div class="row" style="justify-content:space-between"><span class="s">Claude · ${esc(time)}</span><button class="mini2" data-act="speak" data-id="${esc(x.id)}">Vorlesen</button></div></div>`;
  }
  function renderMsgs(streamText) {
    const box = $('#msgs'); if (!box || !CASE.id) return;
    const L = msgsOf(CASE.id);
    let h = L.map(msgHTML).join('');
    if (streamText != null) h += `<div class="msg ai"><div class="md">${streamText ? md(streamText) : '<p class="s">Claude liest mit …</p>'}</div></div>`;
    box.innerHTML = h || '<div class="empty">Beschreib das Problem, schick ein Foto oder einen Messwert. Claude bekommt das Material oben, das Wiki und die Geschichte dieser Box, aber keine Kundendaten.</div>';
    fillImgs(box);
    const last = box.lastElementChild; if (last && streamText != null) last.scrollIntoView({ block: 'end' });
  }
  function pendingPhotos() {
    const used = new Set(msgsOf(CASE.id).flatMap(x => x.photo_ids || []));
    const glasses = D().photos.filter(p => p.job_id === CASE.id && p.source === 'glasses' && !used.has(p.id));
    const ids = new Set(CASE.pending.map(p => p.id));
    return [...CASE.pending, ...glasses.filter(p => !ids.has(p.id))];
  }
  function renderPend() {
    const box = $('#cpend'); if (!box) return;
    const P = pendingPhotos();
    box.innerHTML = P.map(p => `<figure>${photoImg(p)}<figcaption>${p.source === 'glasses' ? 'Brille' : 'Handy'}</figcaption></figure>`).join('');
    fillImgs(box);
  }
  function openCase(jid) {
    const j = D().jobs.find(x => x.id === jid); if (!j) return;
    const m = mById(j.machine_id); if (!m) return;
    if (CASE.id !== jid) CASE.pending = [];
    CASE.id = jid;
    const st = caseSt(jid);
    const docs = docsOf(m.brand, m.model).filter(d => d.path);
    const fresh = !msgsOf(jid).length;
    const docRows = docs.map(d => { const o = st.docs.get(d.id) || { on: false, pages: '' }; return `<div class="cdoc"><label class="ok"><input type="checkbox" data-cdoc="${esc(d.id)}" ${o.on ? 'checked' : ''}><span>${esc(d.title)}${d.pages ? ` <span class="s">${d.pages} S.</span>` : ''}</span></label><input data-cpg="${esc(d.id)}" value="${esc(o.pages)}" placeholder="alle Seiten" aria-label="Seiten, z. B. 8-17" inputmode="text"></div>`; }).join('');
    sheet(head(`<div><h2 style="font-size:30px">Fall · ${esc(mname(m))}</h2><p class="s" style="margin:2px 0 0">${esc(de(j.date))} · ${esc(j.status)}${m.serial ? ' · S/N ' + esc(m.serial) : ''}</p></div>`) +
      (AI.ready() ? '' : `<div class="hint"><b>Claude ist noch nicht verbunden</b>${T.mode === 'demo' ? 'Im Demo-Modus siehst du einen echten Beispielverlauf, Claude antwortet hier aber nicht.' : 'Trag in js/config.js die workerUrl deines Cloudflare Workers ein.'}</div>`) +
      `<details class="cset"${fresh ? ' open' : ''}><summary>Material für Claude: <span id="ccost">${esc(caseCost(jid))}</span></summary><div class="sec" style="margin-top:10px">${docRows || '<p class="s" style="margin:0">Für dieses Modell liegt noch kein Dokument in TORMAT. Claude arbeitet dann mit Wiki, Fällen und Allgemeinwissen.</p>'}${docs.length ? '<p class="s" style="margin:0">Seiten eingrenzen spart Kosten, z. B. „8-17“. Ein ganzes Manual mit 40 Seiten ist viel Lesestoff.</p>' : ''}<label class="ok"><input type="checkbox" id="c-deep" ${st.deep ? 'checked' : ''}><span>Gründlich: stärkeres Modell, langsamer und teurer</span></label><label class="ok"><input type="checkbox" id="c-speak" ${st.speak ? 'checked' : ''}><span>Antworten automatisch vorlesen</span></label></div></details>` +
      `<div class="msgs" id="msgs"></div>` +
      `<form class="composer" id="cform"><div class="thumbs" id="cpend"></div><textarea id="cmsg" rows="3" placeholder="Symptom, Messwert oder Frage">${fresh ? esc('Symptom: ' + j.symptom) : ''}</textarea><div class="row"><label class="btn g sm">Foto<input type="file" accept="image/*" id="cph" hidden></label><button class="btn g sm" type="button" disabled title="Kommt mit ATELIER TO GO">Brille</button><span class="grow"></span><button class="btn" type="submit" id="csend">Senden</button></div></form>` +
      `<div class="row"><button class="btn g sm" data-act="casesum" data-id="${esc(jid)}">Fall abschließen</button><button class="btn g sm" data-act="mach" data-id="${esc(m.id)}">Zur Jukebox</button></div><div id="csum"></div>`);
    renderMsgs(); renderPend();
    const box = $('#msgs'); if (box && box.lastElementChild) box.lastElementChild.scrollIntoView({ block: 'end' });
  }
  async function sendCase() {
    const ta = $('#cmsg'); if (!ta || CASE.busy) return;
    const text = ta.value.trim(), P = pendingPhotos();
    if (!text && !P.length) { ta.focus(); return; }
    if (!AI.ready()) { toast(T.mode === 'demo' ? 'Im Demo-Modus antwortet Claude nicht' : 'Claude ist noch nicht verbunden'); return; }
    if (!navigator.onLine) { toast('Für Claude braucht es Internet'); return; }
    const jid = CASE.id, st = caseSt(jid);
    CASE.busy = true; $('#csend').disabled = true; $('#csend').textContent = 'Claude liest …';
    T.put('case_messages', { job_id: jid, role: 'user', body: text || '(Foto)', photo_ids: P.map(p => p.id), created_at: new Date().toISOString() });
    CASE.pending = []; ta.value = ''; renderPend(); renderMsgs('');
    try {
      const payload = await casePayload(jid);
      const res = await AI.stream('/case', payload, t => { if (CASE.id === jid) renderMsgs(t); });
      T.put('case_messages', { job_id: jid, role: 'assistant', body: res.text || '(keine Antwort)', photo_ids: [], meta: { deep: !!payload.deep, stop: res.stop }, created_at: new Date().toISOString() });
      if (CASE.id === jid) renderMsgs();
      if (st.speak && res.text) speak(res.text);
    } catch (e) {
      if (CASE.id === jid) renderMsgs();
      toast('Claude: ' + (e.message || e));
    } finally {
      CASE.busy = false;
      const b = $('#csend'); if (b) { b.disabled = false; b.textContent = 'Senden'; }
    }
  }
  async function caseSummary(jid) {
    const out = $('#csum'); if (!out) return;
    if (!AI.ready()) { toast(T.mode === 'demo' ? 'Im Demo-Modus antwortet Claude nicht' : 'Claude ist noch nicht verbunden'); return; }
    if (!msgsOf(jid).length) { toast('Der Fall hat noch keinen Verlauf'); return; }
    out.innerHTML = '<p class="s">Claude fasst den Fall zusammen …</p>';
    try {
      const r = await AI.post('/summary', await casePayload(jid, true));
      const s = r.summary || {}, w = s.wiki || null, j = D().jobs.find(x => x.id === jid), m = mById(j.machine_id);
      out.innerHTML = `<form class="lf panel" id="csf" data-id="${esc(jid)}"><h3 style="font-size:22px">Fall abschließen</h3><label class="f">Ursache<textarea id="cs-cause">${esc(s.cause || '')}</textarea></label><label class="f">Lösung<textarea id="cs-fix">${esc(s.fix || '')}</textarea></label><label class="ok"><input type="checkbox" id="cs-w" ${w ? 'checked' : ''}><span>Als Wiki-Eintrag für ${esc(br(m.brand).n + ' ' + m.model)} speichern</span></label><div class="lf" id="cs-wf"><label class="f">Titel<input id="cs-title" value="${esc(w ? w.title || '' : '')}"></label><label class="f">Thema<input id="cs-topic" list="topics" value="${esc(w ? w.topic || '' : '')}"></label><label class="f">Text<textarea id="cs-body" style="min-height:120px">${esc(w ? w.body || '' : '')}</textarea></label><label class="f">Quelle<input id="cs-src" value="${esc(w ? w.source || 'eigener Fall' : 'eigener Fall')}"></label><label class="ok"><input type="checkbox" id="cs-ok" checked><span>Geprüft: an der Box bestätigt</span></label></div><datalist id="topics">${TOPICS.map(t => `<option value="${t}">`).join('')}</datalist><button class="btn" type="submit">Fall als erledigt speichern</button></form>`;
      out.scrollIntoView({ block: 'start' });
    } catch (e) { out.innerHTML = `<p class="err">${esc('Zusammenfassen ging nicht: ' + (e.message || e))}</p>`; }
  }
  async function doResearch(f) {
    const b = f.dataset.b, m = f.dataset.m, q = val('r-q'), out = $('#rout');
    if (!q) { $('#r-q').focus(); return; }
    if (!navigator.onLine) { toast('Für die Recherche braucht es Internet'); return; }
    const own = $('#r-own') && $('#r-own').checked;
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true; btn.textContent = 'Claude recherchiert …';
    out.innerHTML = '<p class="s">Das dauert meist eine halbe bis zwei Minuten.</p>';
    try {
      const r = await AI.post('/research', { brand: br(b).n, model: m, question: q, domains: own ? D().sources.map(x => x.host).filter(Boolean) : [] });
      const d = r.draft || {};
      const srcs = (Array.isArray(d.sources) ? d.sources : []).filter(x => x && /^https:\/\//.test(x.url));
      if (!d.title || !d.body) { out.innerHTML = `<p class="err">Claude hat nichts Belastbares gefunden.</p>${d.body ? `<p>${esc(d.body)}</p>` : ''}`; return; }
      const w = T.put('wiki', { brand: b, model: m, topic: String(d.topic || 'Sonstiges'), title: String(d.title), body: String(d.body), source: srcs.map(x => x.url).join(' · ') || 'Recherche', verified: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
      out.innerHTML = `<p class="s" style="margin:0;font-size:15px">Im Wiki gespeichert, als ungeprüft. Du kannst ihn bearbeiten, löschen oder an der Box bestätigen.</p>${wikiCard(w, false)}${srcs.length ? `<div class="sec"><b>Quellen</b>${srcs.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title || x.url)}</a>`).join('')}</div>` : ''}`;
      $('#r-q').value = '';
      const fw = $('#fwiki'); if (fw) fw.innerHTML = wikiGroups(b, m);
    } catch (e) { out.innerHTML = `<p class="err">${esc('Recherche ging nicht: ' + (e.message || e))}</p>`; }
    finally { btn.disabled = false; btn.textContent = 'Recherchieren'; }
  }
  async function manualSearch(b, m) {
    const out = $('#mout'); if (!out) return;
    if (!navigator.onLine) { toast('Für die Suche braucht es Internet'); return; }
    out.innerHTML = '<p class="s">Claude sucht nach Manuals für ' + esc(br(b).n + ' ' + m) + ' …</p>';
    try {
      const r = await AI.post('/manuals', { brand: br(b).n, model: m });
      const L = r.candidates || [];
      out.innerHTML = L.map((c, i) => `<div class="wk"><div class="evh"><span class="wst ${c.access === 'frei' ? 'ok' : 'no'}">${esc(c.access === 'frei' ? 'frei' : c.access === 'kaufen' ? 'zu kaufen' : 'unklar')}</span><span class="s">${esc(c.site || '')}</span></div><h4>${esc(c.title || 'Treffer')}</h4>${c.variant ? `<p>${esc(c.variant)}</p>` : ''}${c.note ? `<p class="src">${esc(c.note)}</p>` : ''}<div class="row">${/^https:\/\//.test(c.url) ? `<a class="btn g sm" href="${esc(c.url)}" target="_blank" rel="noopener">Ansehen</a>` : ''}${c.pdf && c.access !== 'kaufen' ? `<button class="btn sm" data-act="takeman" data-i="${i}" data-b="${esc(b)}" data-m="${esc(m)}">Übernehmen</button>` : ''}</div></div>`).join('') || '<div class="empty">Nichts Passendes gefunden.</div>';
      MANUALS = L;
    } catch (e) { out.innerHTML = `<p class="err">${esc('Suche ging nicht: ' + (e.message || e))}</p>`; }
  }
  let MANUALS = [];
  async function takeManual(t) {
    const c = MANUALS[+t.dataset.i]; if (!c) return;
    t.disabled = true; t.textContent = 'Lädt …';
    try {
      const blob = await AI.pdf(c.url);
      const path = await T.upload('docs', new File([blob], 'manual.pdf', { type: 'application/pdf' }), 'manual.pdf');
      T.put('docs', { brand: t.dataset.b, model: t.dataset.m, title: c.title || 'Manual', type: 'Service Manual', pages: null, size_bytes: blob.size, path, note: 'aus Manual-Suche: ' + (c.site || c.url) });
      toast('Manual übernommen'); openFolder(t.dataset.b, t.dataset.m);
    } catch (e) { t.disabled = false; t.textContent = 'Übernehmen'; toast('Übernehmen ging nicht: ' + (e.message || e)); }
  }

  async function fillStorage() {
    const box = $('#stor'); if (!box) return;
    try {
      const u = await T.storageUsage(); if (!u || !$('#stor')) return;
      const lim = (CFG.storageLimitMB || 1024) * 1048576, pct = Math.min(100, Math.round(u.bytes / lim * 100));
      $('#stor').innerHTML = `<div class="bar"><span style="width:${pct}%;background:${pct >= 70 ? 'var(--red)' : '#2f8f5b'}"></span></div><p style="margin:6px 0 0">${esc(size(u.bytes) || '0 KB')} von ${esc(size(lim))} belegt (${pct} %), ${esc(pl(u.files, 'Datei', 'Dateien'))}.</p>${pct >= 70 ? '<p class="err">Der Speicher wird knapp. Zeit, die Dateien nach Cloudflare R2 umzuziehen oder auf Supabase Pro zu wechseln.</p>' : ''}`;
    } catch (e) { if ($('#stor')) $('#stor').innerHTML = `<p class="s" style="margin:0">${navigator.onLine ? 'Konnte den Speicher nicht abfragen.' : 'Offline, Speicher unbekannt.'}</p>`; }
  }
  function yearPreview() {
    const L = D().machines.filter(m => !m.year && splitYear(m.model)).sort((a, b) => a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model, 'de', { numeric: true }));
    const blocked = T.missing.has('machines.year');
    sheet(title('Baujahr übernehmen') + `<p style="margin:0">Das Baujahr wandert vom Modellnamen ins eigene Feld. Was du abwählst, bleibt, wie es ist.</p><div class="rack">${L.map(m => { const sp = splitYear(m.model); return `<label class="ok panel" style="padding:10px 12px"><input type="checkbox" data-yr="${esc(m.id)}" checked><span>${esc(br(m.brand).n)} <s>${esc(m.model)}</s><br><b>${esc(sp.model)}</b> · ${sp.year}</span></label>`; }).join('')}</div><p class="s" style="margin:0;font-size:15px">Wiki-Einträge und Dokumente, die unter dem alten Namen liegen, ziehen in den neuen Ordner mit. Zur Sicherheit vorher eine Sicherung herunterladen.</p>${blocked ? '<p class="err">Erst supabase/update3.sql in Supabase ausführen, sonst würde das Baujahr nicht gespeichert.</p>' : ''}<div class="row"><button class="btn g sm" data-act="backup">Sicherung herunterladen</button><button class="btn" data-act="yearapply" ${blocked ? 'disabled' : ''}>Übernehmen</button></div>`);
  }
  function yearApply() {
    if (T.missing.has('machines.year')) return;
    const ids = $$('[data-yr]').filter(x => x.checked).map(x => x.dataset.yr);
    const rename = new Map(); let n = 0;
    for (const id of ids) {
      const m = mById(id); if (!m) continue;
      const sp = splitYear(m.model); if (!sp) continue;
      rename.set(m.brand + '|' + m.model, sp.model);
      T.put('machines', { id, model: sp.model, year: sp.year }); n++;
    }
    let moved = 0;
    for (const [key, nm] of rename) {
      const [b, old] = [key.slice(0, key.indexOf('|')), key.slice(key.indexOf('|') + 1)];
      for (const w of D().wiki.filter(x => x.brand === b && x.model === old)) { T.put('wiki', { id: w.id, model: nm }); moved++; }
      for (const d of D().docs.filter(x => x.brand === b && x.model === old)) { T.put('docs', { id: d.id, model: nm }); moved++; }
    }
    close(); toast(`${pl(n, 'Jukebox', 'Jukeboxen')} umgestellt${moved ? `, ${moved} Einträge mitgezogen` : ''}`);
  }
  function refreshWiki(id) {
    const fw = $('#fwiki'); if (fw && FOLD.b) fw.innerHTML = wikiGroups(FOLD.b, FOLD.m);
    const r = $('#rout'), w = D().wiki.find(x => x.id === id);
    if (r && w) { const b = r.querySelector(`[data-act=editwiki][data-id="${CSS.escape(id)}"]`); const art = b && b.closest('.wk'); if (art) art.outerHTML = wikiCard(w, false); }
  }
  let TIDY = [];
  async function tidy(b, m) {
    const out = $('#tout'); if (!out) return;
    if (!navigator.onLine) { toast('Zum Aufräumen braucht es Internet'); return; }
    out.innerHTML = '<p class="s">Claude liest die Einträge durch …</p>';
    try {
      const W = wikiOf(b, m);
      const r = await AI.post('/tidy', { brand: br(b).n, model: m, entries: W.map(w => ({ id: w.id, title: w.title, topic: w.topic, body: w.body, source: w.source, verified: !!w.verified })) });
      const byId = new Map(W.map(w => [w.id, w]));
      TIDY = (r.merges || []).filter(x => x.ids.every(i => byId.has(i)) && new Set(x.ids.map(i => !!byId.get(i).verified)).size === 1).map(x => ({ ...x, b, m }));
      out.innerHTML = TIDY.length ? `<p style="margin:0">Claude schlägt ${esc(pl(TIDY.length, 'Zusammenführung', 'Zusammenführungen'))} vor. Geprüfte und ungeprüfte Einträge werden nie gemischt.</p>` + TIDY.map((x, i) => `<div class="wk"><p class="s" style="margin:0;font-size:15px">Fasst zusammen: ${esc(x.ids.map(id => '„' + byId.get(id).title + '“').join(', '))}${x.reason ? '. ' + esc(x.reason) : ''}</p><h4>${esc(x.title)}</h4><p>${esc(x.body)}</p>${x.source ? `<p class="src">Quelle: ${esc(x.source)}</p>` : ''}<div class="row"><button class="btn sm" data-act="merge" data-i="${i}">Zusammenführen</button><button class="btn g sm" data-act="mergeno">Nein</button></div></div>`).join('') : '<p class="s" style="margin:0">Nichts zum Zusammenführen gefunden, das Wiki ist aufgeräumt.</p>';
    } catch (e) { out.innerHTML = `<p class="err">${esc('Aufräumen ging nicht: ' + (e.message || e))}</p>`; }
  }
  function mergeWiki(i) {
    const x = TIDY[i]; if (!x) return;
    const olds = x.ids.map(id => D().wiki.find(w => w.id === id)).filter(Boolean);
    if (olds.length < 2) { toast('Die Einträge gibt es nicht mehr'); return; }
    const now = new Date().toISOString();
    const nw = T.put('wiki', { brand: x.b, model: x.m, topic: x.topic || olds[0].topic, title: x.title, body: x.body, source: x.source || [...new Set(olds.map(o => o.source).filter(Boolean))].join(' · '), verified: !!olds[0].verified, created_at: now, updated_at: now });
    olds.forEach(o => T.del('wiki', o.id));
    TIDY[i] = null;
    const fw = $('#fwiki'); if (fw) fw.innerHTML = wikiGroups(x.b, x.m);
    const card = document.querySelector(`[data-act=merge][data-i="${i}"]`); if (card) card.closest('.wk').remove();
    toast('Zusammengeführt', () => { T.del('wiki', nw.id); olds.forEach(o => T.put('wiki', o)); const f2 = $('#fwiki'); if (f2) f2.innerHTML = wikiGroups(x.b, x.m); });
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
      case 'case': openCase(id); break;
      case 'confirmwiki': { const w = D().wiki.find(x => x.id === id); if (!w) break; T.put('wiki', { id, verified: true, updated_at: new Date().toISOString() }); refreshWiki(id); toast('Als geprüft markiert', () => { T.put('wiki', { id, verified: false }); refreshWiki(id); }); break; }
      case 'msort': view.ms = t.dataset.s; renderBoxen(); break;
      case 'tidy': tidy(t.dataset.b, t.dataset.m); break;
      case 'merge': mergeWiki(+t.dataset.i); break;
      case 'mergeno': { const c = t.closest('.wk'); if (c) c.remove(); break; }
      case 'yearprev': yearPreview(); break;
      case 'yearapply': yearApply(); break;
      case 'casesum': caseSummary(id); break;
      case 'speak': { const x = D().case_messages.find(y => y.id === id); if (x) speak(x.body); break; }
      case 'mansearch': manualSearch(t.dataset.b, t.dataset.m); break;
      case 'takeman': takeManual(t); break;
      case 'rclear': { const o = $('#rout'); if (o) o.innerHTML = ''; break; }
      case 'aiping': {
        const o = $('#aiout'); if (!o) break; o.textContent = 'Teste …';
        AI.post('/ping', {}).then(r => { o.textContent = `Verbunden: ${r.email}, Modell ${r.model}`; }).catch(err => { o.textContent = 'Keine Verbindung: ' + (err.message || err); });
        break;
      }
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
      const yy = parseInt(val('mf-y'), 10); row.year = yy >= 1900 && yy <= 2100 ? yy : null;
      const spl = !row.year && splitYear(row.model); if (spl) { row.model = spl.model; row.year = spl.year; }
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
    else if (f.id === 'cform') { sendCase(); }
    else if (f.id === 'csf') {
      const jid = f.dataset.id, j = D().jobs.find(x => x.id === jid); if (!j) return;
      const m = mById(j.machine_id);
      T.put('jobs', { id: jid, cause: val('cs-cause'), fix: val('cs-fix'), status: 'Erledigt', closed_at: j.closed_at || today() });
      if ($('#cs-w').checked && val('cs-title') && $('#cs-body').value.trim()) T.put('wiki', { brand: m.brand, model: m.model, topic: val('cs-topic'), title: val('cs-title'), body: $('#cs-body').value.trim(), source: val('cs-src'), verified: $('#cs-ok').checked, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
      openMach(m.id); toast('Fall abgeschlossen');
    }
    else if (f.id === 'rf') { doResearch(f); }
    else if (f.id === 'rdf') {
      if (!val('rd-title') || !$('#rd-body').value.trim()) { toast('Titel und Text brauchen Inhalt'); return; }
      T.put('wiki', { brand: f.dataset.b, model: f.dataset.m, topic: val('rd-topic'), title: val('rd-title'), body: $('#rd-body').value.trim(), source: val('rd-src') || 'Recherche', verified: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });
      openFolder(f.dataset.b, f.dataset.m); toast('Ins Wiki übernommen, ungeprüft');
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
    else if (el.id === 'cph') {
      const fl = el.files && el.files[0]; el.value = ''; if (!fl || !CASE.id) return;
      const j = D().jobs.find(x => x.id === CASE.id); if (!j) return;
      toast('Foto wird hochgeladen …');
      try {
        const img = await shrink(fl);
        const path = await T.upload('photos', img, 'foto.jpg');
        const p = T.put('photos', { machine_id: j.machine_id, job_id: j.id, path, source: 'phone', created_at: new Date().toISOString() });
        CASE.pending.push(p); renderPend(); toast('Foto liegt bereit, schreib dazu, was zu sehen ist');
      } catch (err) { toast(!navigator.onLine ? 'Für Fotos braucht es Internet' : 'Foto konnte nicht hochgeladen werden'); }
    }
    else if (el.dataset && el.dataset.cdoc) { const st = caseSt(CASE.id), o = st.docs.get(el.dataset.cdoc); if (o) o.on = el.checked; const c = $('#ccost'); if (c) c.textContent = caseCost(CASE.id); }
    else if (el.id === 'c-deep') { caseSt(CASE.id).deep = el.checked; }
    else if (el.id === 'c-speak') { caseSt(CASE.id).speak = el.checked; }
    else if (el.id === 'ev') {
      EVENT = el.value.trim(); try { localStorage.setItem('tormat.event', EVENT); } catch (x) { /* egal */ }
      renderMesse();
    }
  });
  $('#q').addEventListener('input', e => { view.q = e.target.value; renderKunden(); });
  $('#wq').addEventListener('input', e => { view.wq = e.target.value; renderWissen(); });
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.id === 'fq') { FOLD.q = el.value; const fw = $('#fwiki'); if (fw) fw.innerHTML = wikiGroups(FOLD.b, FOLD.m); return; }
    if (el.dataset && el.dataset.cpg && CASE.id) { const o = caseSt(CASE.id).docs.get(el.dataset.cpg); if (o) { o.pages = el.value.trim(); if (o.pages) { o.on = true; const cb = document.querySelector(`[data-cdoc="${CSS.escape(el.dataset.cpg)}"]`); if (cb) cb.checked = true; } } const c = $('#ccost'); if (c) c.textContent = caseCost(CASE.id); }
  });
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
