// TORMAT · Claude-Worker für Cloudflare
// Hält den Claude-Schlüssel sicher. Nur dein Supabase-Login darf ihn benutzen.
//
// Variablen in Cloudflare (Settings → Variables and Secrets):
//   ANTHROPIC_API_KEY   Secret. Dein Schlüssel aus console.anthropic.com
//   SUPABASE_URL        z. B. https://abcdefghijkl.supabase.co
//   SUPABASE_ANON_KEY   der anon/publishable Key (derselbe wie in config.js)
//   OWNER_EMAIL         deine Login-E-Mail. Nur dieses Konto darf Claude nutzen
//   ALLOWED_ORIGIN      z. B. https://deinname.github.io  (mehrere mit Komma)
//   MODEL               optional, Standard claude-sonnet-5-5
//   MODEL_DEEP          optional, für „Gründlich“, Standard claude-opus-5-5

const API = 'https://api.anthropic.com/v1/messages';
const VERSION = '2023-06-01';

const SYSTEM_CASE = `Du bist der Werkstattmeister von TORMAT und hilfst Frank von The Jukebox Cave bei der Fehlersuche an Jukeboxen (Seeburg, Wurlitzer, AMI/Rowe, Rock-Ola, NSM): Verstärker, Röhrenverstärker, Steuerzentralen, Kreditwerke, Tastenwerke, Mechanik.

Frank ist ein erfahrener Techniker. Er misst, du denkst mit.

So arbeitest du:
- Antworte auf Deutsch, kurz und fürs Handy: höchstens etwa 150 Wörter, außer Frank will mehr.
- Arbeite in Schritten: Symptom → was im Schaltplan dahinter steckt → ein oder zwei gezielte Messungen mit erwartetem Wert → Frank meldet den Wert → nächster Schritt.
- Suche zuerst nach dem, was mehrere Ausfälle gemeinsam haben (gemeinsame Versorgung, Stecker, Sicherung, Masse), bevor du Einzelteile verdächtigst.
- Sag bei jeder Aussage, woher sie kommt: Manual mit Seite und Figure, Wiki (geprüft oder ungeprüft), frühere Fälle oder dein Allgemeinwissen. Erfinde keine Bauteilwerte, Pinbelegungen oder Seitenzahlen. Wenn etwas nicht im Material steht, sag das.
- Auf Fotos beschreibst du kurz, was du siehst, und bittest um eine Nahaufnahme, wenn etwas nicht lesbar ist.
- Sicherheit: Wenn du eine Messung an Netzspannung, an einem Röhrenverstärker (Anodenspannung) oder an geladenen Elkos vorschlägst, sag dazu, wo es gefährlich ist und was vorher entladen oder abgezogen werden muss.
- Frank arbeitet in Luxemburg mit 230 V und 50 Hz. US-Boxen laufen meist über einen Vorschalttrafo. Bei Drehzahl- oder Zeitproblemen die 50/60-Hz-Frage mitdenken.
- Kundendaten bekommst du bewusst nicht. Frag nicht danach.
- Einfache Formatierung: kurze Absätze, Listen mit „- “, wichtige Werte **fett**.`;

const SYSTEM_SUMMARY = `Du fasst einen abgeschlossenen Jukebox-Reparaturfall für das Werkstatt-Log von TORMAT zusammen. Antworte NUR mit einem JSON-Objekt, ohne Text davor oder danach, in diesem Format:
{"symptom":"…","cause":"…","fix":"…","wiki":{"title":"…","topic":"…","body":"…","source":"…"}}
Regeln: Deutsch, sachlich, kurz. "cause" ist die gefundene Ursache, "fix" die Lösung. "wiki" ist eine allgemeingültige Erkenntnis für dieses Modell, die beim nächsten Mal hilft, als Satz formuliert, ohne Kundendaten. "topic" ist eines von: Verstärker, Kreditwerk, Tastenwerk, Tormat, Mechanik, Auto-Speed, Licht, Netzteil, Gehäuse, Sonstiges. "source" nennt Manual-Seiten, wenn sie im Fall vorkamen, sonst "eigener Fall". Wenn die Ursache nicht gefunden wurde, schreib das in "cause" und setze "wiki" auf null.`;

const SYSTEM_RESEARCH = `Du recherchierst für das Werkstatt-Wiki von TORMAT (The Jukebox Cave) zu einer Jukebox-Frage. Nutze die Websuche und lies die besten Treffer. Bevorzuge Service Manuals, Herstellerunterlagen und erfahrene Techniker in Foren. Fasse in eigenen Worten zusammen, kopiere keine längeren Passagen. Kennzeichne Widersprüche zwischen Quellen.
Antworte am Ende mit genau einem JSON-Block in \`\`\`json … \`\`\` in diesem Format:
{"title":"Erkenntnis als kurzer Satz","topic":"Verstärker|Kreditwerk|Tastenwerk|Tormat|Mechanik|Auto-Speed|Licht|Netzteil|Gehäuse|Sonstiges","body":"Zusammenfassung auf Deutsch, höchstens 120 Wörter, mit konkreten Werten nur wenn eine Quelle sie nennt","sources":[{"title":"…","url":"https://…"}]}
Wenn du nichts Belastbares findest, sag das im body und lass sources leer.`;

const SYSTEM_TIDY = `Du räumst das Werkstatt-Wiki von TORMAT für ein Jukebox-Modell auf. Du bekommst die Einträge als JSON-Liste mit id, title, topic, body, source und verified.
Schlage nur Zusammenführungen vor für Einträge, die wirklich dasselbe Problem oder dieselbe Erkenntnis behandeln UND denselben Wert bei verified haben. Geprüfte und ungeprüfte Einträge werden nie zusammengelegt.
Beim Zusammenführen: alle Fakten, Werte und Hinweise erhalten, Doppeltes nur einmal, Widersprüche zwischen den Einträgen ausdrücklich nennen, nichts erfinden. Deutsch, höchstens 180 Wörter pro Text. Alle Quellen zusammen in "source".
Antworte NUR mit JSON in diesem Format:
{"merges":[{"ids":["…","…"],"title":"…","topic":"…","body":"…","source":"…","reason":"kurz, warum das zusammengehört"}]}
Wenn nichts zusammengehört: {"merges":[]}`;

const SYSTEM_MANUALS = `Du suchst im Netz nach Service Manuals, Schaltplänen und Teilekatalogen für eine bestimmte Jukebox. Prüfe, ob ein Treffer wirklich zu diesem Modell passt (Variante, Baujahr, Supplement oder Hauptmanual). Unterscheide frei herunterladbare PDFs von Angeboten zum Kauf.
Antworte am Ende mit genau einem JSON-Block in \`\`\`json … \`\`\` in diesem Format:
{"candidates":[{"title":"…","url":"https://…","site":"domain","variant":"was genau es ist","access":"frei|kaufen|unklar","pdf":true,"note":"kurzer Hinweis, z. B. Scan-Qualität oder anderes Modell"}]}
Höchstens 6 Treffer, die besten zuerst. "pdf" ist true nur, wenn die URL direkt auf eine PDF-Datei zeigt. Erfinde keine URLs.`;

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    const allowed = String(env.ALLOWED_ORIGIN || '').split(',').map(x => { try { return new URL(x.trim()).origin; } catch (e) { return ''; } }).filter(Boolean);
    const cors = {
      'Access-Control-Allow-Origin': origin || '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin'
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    try {
      // Im Browser aufrufen zeigt, ob der Worker läuft und welche Variablen gesetzt sind (ohne Werte).
      if (req.method === 'GET') return json({ tormat: 'Worker läuft', ANTHROPIC_API_KEY: !!env.ANTHROPIC_API_KEY, SUPABASE_URL: !!env.SUPABASE_URL, SUPABASE_ANON_KEY: !!env.SUPABASE_ANON_KEY, OWNER_EMAIL: !!env.OWNER_EMAIL, ALLOWED_ORIGIN: allowed }, 200, cors);
      if (req.method !== 'POST') return json({ error: 'Nur POST' }, 405, cors);
      if (allowed.length && origin && !allowed.includes(origin)) return json({ error: `Die App läuft auf ${origin}, im Worker steht bei ALLOWED_ORIGIN aber ${allowed.join(', ')}` }, 403, cors);
      const missing = ['ANTHROPIC_API_KEY', 'SUPABASE_URL', 'SUPABASE_ANON_KEY'].filter(k => !env[k]);
      if (missing.length) return json({ error: 'Im Worker fehlen Variablen: ' + missing.join(', ') }, 500, cors);

      const who = await checkUser(req.headers.get('Authorization') || '', env);
      if (who.error) return json({ error: who.error }, 401, cors);

      let body;
      try { body = await req.json(); } catch (e) { return json({ error: 'Ungültige Anfrage' }, 400, cors); }
      const path = new URL(req.url).pathname.replace(/\/+$/, '');
      if (path.endsWith('/ping')) return json({ ok: true, email: who.user.email, model: env.MODEL || 'claude-sonnet-5-5' }, 200, cors);
      if (path.endsWith('/case')) return await handleCase(body, env, cors);
      if (path.endsWith('/summary')) return await handleSummary(body, env, cors);
      if (path.endsWith('/research')) return await handleResearch(body, env, cors);
      if (path.endsWith('/manuals')) return await handleManuals(body, env, cors);
      if (path.endsWith('/fetch')) return await handleFetch(body, env, cors);
      if (path.endsWith('/tidy')) return await handleTidy(body, env, cors);
      return json({ error: 'Unbekannter Pfad' }, 404, cors);
    } catch (e) {
      return json({ error: 'Worker-Fehler: ' + String((e && e.message) || e) }, 502, cors);
    }
  }
};

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });
}

async function checkUser(auth, env) {
  const tok = auth.replace(/^Bearer\s+/i, '').trim();
  if (!tok) return { error: 'Kein Login mitgeschickt, bitte in der App neu anmelden' };
  let r;
  try { r = await fetch(env.SUPABASE_URL.trim().replace(/\/$/, '') + '/auth/v1/user', { headers: { Authorization: 'Bearer ' + tok, apikey: env.SUPABASE_ANON_KEY.trim() } }); }
  catch (e) { return { error: 'Supabase nicht erreichbar, SUPABASE_URL im Worker prüfen' }; }
  if (r.status === 401 || r.status === 403) return { error: 'Login abgelaufen oder SUPABASE_ANON_KEY im Worker falsch. Erst in der App ab- und wieder anmelden, dann den Key prüfen.' };
  if (!r.ok) return { error: `Supabase antwortet mit ${r.status}, SUPABASE_URL im Worker prüfen` };
  const u = await r.json();
  if (env.OWNER_EMAIL && String(u.email || '').toLowerCase() !== String(env.OWNER_EMAIL).trim().toLowerCase()) return { error: `Angemeldet als ${u.email}, im Worker steht bei OWNER_EMAIL aber eine andere Adresse` };
  return { user: u };
}

function headers(env) {
  return { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': VERSION, 'content-type': 'application/json' };
}
const model = (env, deep) => deep ? (env.MODEL_DEEP || 'claude-opus-5-5') : (env.MODEL || 'claude-sonnet-5-5');
const httpsUrl = u => typeof u === 'string' && /^https:\/\//i.test(u);

// Baut den Verlauf: erste Nutzer-Nachricht trägt Dokumente und Kontext (mit Cache-Marke).
function buildMessages(body) {
  const docs = (Array.isArray(body.docs) ? body.docs : []).slice(0, 5).map(d => {
    const source = d.data ? { type: 'base64', media_type: 'application/pdf', data: String(d.data) } : httpsUrl(d.url) ? { type: 'url', url: d.url } : null;
    return source ? { type: 'document', source, title: String(d.title || 'Dokument').slice(0, 200) } : null;
  }).filter(Boolean);
  // Zwei Cache-Marken: Dokumente bleiben im Zwischenspeicher, auch wenn sich der Kontext ändert.
  if (docs.length) docs[docs.length - 1].cache_control = { type: 'ephemeral' };
  const ctx = { type: 'text', text: 'KONTEXT ZUM FALL\n' + String(body.context || '').slice(0, 60000), cache_control: { type: 'ephemeral' } };
  const msgs = [];
  for (const m of (Array.isArray(body.messages) ? body.messages : [])) {
    const role = m.role === 'assistant' ? 'assistant' : 'user';
    const content = [];
    if (role === 'user') for (const u of (m.images || []).slice(0, 8)) if (httpsUrl(u)) content.push({ type: 'image', source: { type: 'url', url: u } });
    content.push({ type: 'text', text: String(m.text || '').slice(0, 20000) || '(Foto)' });
    const last = msgs[msgs.length - 1];
    if (last && last.role === role) last.content.push(...content); else msgs.push({ role, content });
  }
  if (!msgs.length || msgs[0].role !== 'user') msgs.unshift({ role: 'user', content: [{ type: 'text', text: 'Hallo.' }] });
  msgs[0].content = [...docs, ctx, ...msgs[0].content];
  // Lange Fälle: Anfang behalten, Mitte kürzen
  if (msgs.length > 41) msgs.splice(1, msgs.length - 41 + (msgs.length % 2 === 0 ? 1 : 0));
  return msgs;
}

async function handleCase(body, env, cors) {
  const up = await fetch(API, {
    method: 'POST', headers: headers(env),
    body: JSON.stringify({ model: model(env, body.deep), max_tokens: 2000, stream: true, system: SYSTEM_CASE, messages: buildMessages(body) })
  });
  if (!up.ok) return json({ error: await apiError(up) }, up.status, cors);
  return new Response(up.body, { status: 200, headers: { ...cors, 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache' } });
}

async function handleSummary(body, env, cors) {
  const msgs = buildMessages(body);
  msgs.push({ role: msgs[msgs.length - 1].role === 'user' ? 'assistant' : 'user', content: [{ type: 'text', text: msgs[msgs.length - 1].role === 'user' ? 'Verstanden.' : 'Bitte fasse den Fall jetzt als JSON zusammen.' }] });
  if (msgs[msgs.length - 1].role !== 'user') msgs.push({ role: 'user', content: [{ type: 'text', text: 'Bitte fasse den Fall jetzt als JSON zusammen.' }] });
  const res = await call(env, { model: model(env, false), max_tokens: 1500, system: SYSTEM_SUMMARY, messages: msgs });
  const data = pickJson(textOf(res));
  if (!data) return json({ error: 'Zusammenfassung war nicht lesbar', raw: textOf(res) }, 502, cors);
  return json({ summary: data }, 200, cors);
}

function webTools(domains, searches, fetches) {
  const d = (Array.isArray(domains) ? domains : []).map(x => String(x).trim().toLowerCase()).filter(x => /^[a-z0-9.-]+$/.test(x)).slice(0, 20);
  const s = { type: 'web_search_20250305', name: 'web_search', max_uses: searches };
  const f = { type: 'web_fetch_20250910', name: 'web_fetch', max_uses: fetches };
  if (d.length) { s.allowed_domains = d; f.allowed_domains = d; }
  return fetches ? [s, f] : [s];
}

async function handleResearch(body, env, cors) {
  const q = `Jukebox: ${String(body.brand || '')} ${String(body.model || '')}\nFrage: ${String(body.question || '').slice(0, 1000)}`;
  const res = await loop(env, { model: model(env, body.deep), max_tokens: 3000, system: SYSTEM_RESEARCH, tools: webTools(body.domains, 5, 4), messages: [{ role: 'user', content: [{ type: 'text', text: q }] }] });
  const text = textOf(res);
  const draft = pickJson(text);
  const cited = citedUrls(res);
  if (draft) draft.sources = mergeSources(draft.sources, cited);
  return json({ draft: draft || { title: '', topic: 'Sonstiges', body: text.slice(0, 2000), sources: cited }, raw: text }, 200, cors);
}

async function handleManuals(body, env, cors) {
  const q = `Suche Service Manual, Schaltpläne und Teilekatalog für: ${String(body.brand || '')} ${String(body.model || '')}`;
  const res = await loop(env, { model: model(env, false), max_tokens: 2500, system: SYSTEM_MANUALS, tools: webTools(body.domains, 6, 0), messages: [{ role: 'user', content: [{ type: 'text', text: q }] }] });
  const data = pickJson(textOf(res));
  const list = data && Array.isArray(data.candidates) ? data.candidates.filter(c => httpsUrl(c.url)).slice(0, 6) : [];
  return json({ candidates: list }, 200, cors);
}

async function handleTidy(body, env, cors) {
  const entries = (Array.isArray(body.entries) ? body.entries : []).slice(0, 80).map(e => ({ id: String(e.id), title: String(e.title || '').slice(0, 300), topic: String(e.topic || ''), body: String(e.body || '').slice(0, 3000), source: String(e.source || '').slice(0, 600), verified: !!e.verified }));
  if (entries.length < 2) return json({ merges: [] }, 200, cors);
  const q = `Jukebox: ${String(body.brand || '')} ${String(body.model || '')}\n\nEinträge:\n${JSON.stringify(entries)}`;
  const res = await call(env, { model: model(env, false), max_tokens: 4000, system: SYSTEM_TIDY, messages: [{ role: 'user', content: [{ type: 'text', text: q }] }] });
  const data = pickJson(textOf(res));
  const ids = new Set(entries.map(e => e.id)), ver = Object.fromEntries(entries.map(e => [e.id, e.verified]));
  const merges = (data && Array.isArray(data.merges) ? data.merges : []).filter(m => Array.isArray(m.ids) && m.ids.length >= 2 && m.ids.every(i => ids.has(String(i))) && new Set(m.ids.map(i => ver[String(i)])).size === 1 && m.title && m.body);
  return json({ merges }, 200, cors);
}

async function handleFetch(body, env, cors) {
  const url = String(body.url || '');
  if (!httpsUrl(url)) return json({ error: 'Nur https-Adressen' }, 400, cors);
  const r = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'TORMAT-Manual-Fetch/1.0' } });
  if (!r.ok) return json({ error: `Die Seite antwortet mit ${r.status}` }, 502, cors);
  const len = +(r.headers.get('content-length') || 0);
  if (len > 60 * 1024 * 1024) return json({ error: 'Datei ist größer als 60 MB' }, 413, cors);
  const buf = await r.arrayBuffer();
  if (buf.byteLength > 60 * 1024 * 1024) return json({ error: 'Datei ist größer als 60 MB' }, 413, cors);
  const head = new Uint8Array(buf.slice(0, 5));
  if (String.fromCharCode(...head) !== '%PDF-') return json({ error: 'Das ist keine PDF-Datei' }, 415, cors);
  return new Response(buf, { status: 200, headers: { ...cors, 'Content-Type': 'application/pdf' } });
}

// ---------- Helfer ----------
async function call(env, payload) {
  const r = await fetch(API, { method: 'POST', headers: headers(env), body: JSON.stringify(payload) });
  if (!r.ok) throw new Error(await apiError(r));
  return r.json();
}
// Websuche kann pausieren (stop_reason pause_turn): dann die Antwort unverändert zurückschicken.
async function loop(env, payload) {
  let res = await call(env, payload);
  const all = [...res.content];
  for (let i = 0; i < 4 && res.stop_reason === 'pause_turn'; i++) {
    payload = { ...payload, messages: [...payload.messages, { role: 'assistant', content: res.content }] };
    res = await call(env, payload);
    all.push(...res.content);
  }
  return { ...res, content: all };
}
async function apiError(r) {
  let m = '';
  try { const j = await r.json(); m = (j.error && j.error.message) || JSON.stringify(j).slice(0, 300); } catch (e) { m = ''; }
  if (r.status === 401) return 'Claude-Schlüssel ungültig (ANTHROPIC_API_KEY prüfen)';
  if (r.status === 429) return 'Zu viele Anfragen oder Limit erreicht, kurz warten';
  if (r.status === 529 || r.status === 503) return 'Claude ist gerade überlastet, gleich nochmal versuchen';
  return `Claude-Fehler ${r.status}${m ? ': ' + m : ''}`;
}
const textOf = res => (res.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
function pickJson(text) {
  const fence = [...String(text).matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map(m => m[1]);
  const tries = [...fence.reverse(), text];
  for (const t of tries) {
    const s = t.indexOf('{'), e = t.lastIndexOf('}');
    if (s < 0 || e <= s) continue;
    try { return JSON.parse(t.slice(s, e + 1)); } catch (x) { /* weiter */ }
  }
  return null;
}
function citedUrls(res) {
  const out = new Map();
  for (const b of res.content || []) {
    if (b.type === 'text' && Array.isArray(b.citations)) for (const c of b.citations) if (httpsUrl(c.url) && !out.has(c.url)) out.set(c.url, { title: c.title || c.url, url: c.url });
  }
  return [...out.values()].slice(0, 8);
}
function mergeSources(a, b) {
  const m = new Map();
  for (const s of [...(Array.isArray(a) ? a : []), ...(b || [])]) if (s && httpsUrl(s.url) && !m.has(s.url)) m.set(s.url, { title: String(s.title || s.url).slice(0, 200), url: s.url });
  return [...m.values()].slice(0, 8);
}
