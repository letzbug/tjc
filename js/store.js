// TORMAT · Datenschicht
// Jede Änderung landet sofort lokal und in einer Warteschlange (Outbox).
// Die Outbox wird an Supabase geschickt, sobald Netz da ist. So funktioniert
// der Messe-Modus auch ohne Empfang, und nichts geht verloren.
(function () {
  'use strict';
  const CFG = window.TORMAT_CONFIG || {};
  const TABLES = ['customers', 'purchases', 'machines', 'jobs', 'docs', 'wiki', 'sources', 'photos', 'case_messages'];
  const OPTIONAL = new Set(['case_messages']); // kommt mit Stufe 2, darf noch fehlen
  const K = { cache: 'tormat.cache.v1', out: 'tormat.outbox.v1', user: 'tormat.user.v1' };
  const empty = () => Object.fromEntries(TABLES.map(t => [t, []]));
  const ls = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* voll oder gesperrt */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* egal */ } }
  };
  const uuid = () => {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  };
  const isNet = e => !navigator.onLine || /fetch|network|load failed|timeout|aborted/i.test(String(e && (e.message || e)));

  const T = { mode: 'demo', user: null, data: empty(), outbox: [], state: 'idle', error: '', lastSync: null, fixCode: null, uuid, TABLES, missing: new Set() };
  const subs = new Set();
  T.on = f => subs.add(f);
  const emit = () => subs.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  let sb = null;

  T.status = () => ({ state: T.state, pending: T.outbox.length, error: T.error, lastSync: T.lastSync });

  function cascade(d, table, id) {
    if (table === 'customers') {
      const ms = d.machines.filter(m => m.customer_id === id).map(m => m.id);
      d.machines = d.machines.filter(m => m.customer_id !== id);
      d.purchases = d.purchases.filter(p => p.customer_id !== id);
      ms.forEach(mid => cascade(d, 'machines', mid));
    } else if (table === 'machines') {
      const js = d.jobs.filter(j => j.machine_id === id).map(j => j.id);
      d.jobs = d.jobs.filter(j => j.machine_id !== id);
      d.photos = d.photos.filter(p => p.machine_id !== id);
      js.forEach(jid => cascade(d, 'jobs', jid));
    } else if (table === 'jobs') {
      d.photos.forEach(p => { if (p.job_id === id) p.job_id = null; });
      d.case_messages = d.case_messages.filter(m => m.job_id !== id);
    }
  }
  function apply(d, op) {
    const arr = d[op.table];
    if (!arr) return;
    if (op.op === 'upsert') {
      const i = arr.findIndex(r => r.id === op.row.id);
      if (i >= 0) arr[i] = { ...arr[i], ...op.row }; else arr.push({ ...op.row });
    } else if (op.op === 'delete') {
      d[op.table] = arr.filter(r => r.id !== op.id);
      cascade(d, op.table, op.id);
    }
  }
  function save() { if (T.mode === 'live') { ls.set(K.cache, T.data); ls.set(K.out, T.outbox); } }

  let timer = null;
  const soon = () => { clearTimeout(timer); timer = setTimeout(() => T.flush(), 400); };

  T.put = (table, row) => {
    if (!row.id) row.id = uuid();
    const cur = T.data[table].find(r => r.id === row.id);
    const full = cur ? { ...cur, ...row } : { ...row };
    const op = { op: 'upsert', table, row: full };
    apply(T.data, op);
    if (T.mode === 'live') { T.outbox.push(op); save(); soon(); }
    emit();
    return full;
  };
  T.del = (table, id) => {
    const op = { op: 'delete', table, id };
    apply(T.data, op);
    if (T.mode === 'live') { T.outbox.push(op); save(); soon(); }
    emit();
  };

  let flushing = false;
  T.flush = async () => {
    if (T.mode !== 'live' || !T.user || flushing || !T.outbox.length) return;
    flushing = true;
    let single = false;
    T.state = 'syncing'; emit();
    try {
      while (T.outbox.length) {
        if (!navigator.onLine) { T.state = 'offline'; break; }
        const head = T.outbox[0];
        let n = 1, error = null;
        if (head.op === 'upsert') {
          while (!single && n < T.outbox.length && n < 200 && T.outbox[n].op === 'upsert' && T.outbox[n].table === head.table) n++;
          const rows = [...new Map(T.outbox.slice(0, n).map(o => [o.row.id, o.row])).values()];
          ({ error } = await sb.from(head.table).upsert(rows, { defaultToNull: false }));
        } else {
          ({ error } = await sb.from(head.table).delete().eq('id', head.id));
        }
        if (error) {
          const col = String(error.message || '').match(/find the '([a-z_]+)' column/i);
          if ((error.code === 'PGRST204' || col) && col) {
            // Spalte gibt es in der Datenbank noch nicht (Update-SQL fehlt): Feld weglassen, Rest speichern
            T.missing.add(head.table + '.' + col[1]);
            for (const o of T.outbox) if (o.table === head.table && o.row && col[1] in o.row) {
              // Baujahr nicht verlieren: zurück in den Modellnamen, bis das Feld existiert
              if (head.table === 'machines' && col[1] === 'year' && o.row.year && o.row.model && !String(o.row.model).endsWith(String(o.row.year))) o.row.model = `${o.row.model} ${o.row.year}`;
              delete o.row[col[1]];
            }
            save(); continue;
          }
          if (error.code === '23505' && head.table === 'customers') {
            if (n > 1) { single = true; continue; }
            head.tries = (head.tries || 0) + 1;
            if (T.fixCode && head.tries < 6) {
              const nc = T.fixCode(head.row, head.tries);
              head.row.code = nc;
              const r = T.data.customers.find(x => x.id === head.row.id);
              if (r) r.code = nc;
              save(); continue;
            }
          }
          if (isNet(error)) { T.state = 'offline'; break; }
          T.state = 'error'; T.error = error.message || String(error); break;
        }
        T.outbox.splice(0, n); single = false; save();
      }
      if (!T.outbox.length) { T.state = 'ok'; T.error = ''; }
    } catch (e) {
      T.state = isNet(e) ? 'offline' : 'error'; T.error = String(e.message || e);
    } finally { flushing = false; emit(); }
  };

  T.skip = async () => {
    T.outbox.shift(); T.state = 'ok'; T.error = ''; save(); emit();
    await T.flush(); await T.refresh();
  };

  async function fetchAll(t) {
    let out = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from(t).select('*').range(from, from + 999);
      if (error) { if (OPTIONAL.has(t) && !isNet(error)) { T.missing.add(t); return []; } throw error; }
      out = out.concat(data || []);
      if (!data || data.length < 1000) break;
    }
    return out;
  }
  let refreshing = null;
  T.refresh = () => {
    if (T.mode !== 'live' || !T.user) return Promise.resolve();
    if (refreshing) return refreshing;
    refreshing = (async () => {
      try {
        if (!navigator.onLine) { T.state = 'offline'; return; }
        T.state = 'syncing'; emit();
        await T.flush();
        if (T.state === 'error' || T.state === 'offline') return;
        const res = await Promise.all(TABLES.map(fetchAll));
        const d = {}; TABLES.forEach((t, i) => { d[t] = res[i]; });
        for (const op of T.outbox) apply(d, op);
        if (d.machines.length && !('year' in d.machines[0])) T.missing.add('machines.year'); else T.missing.delete('machines.year');
        T.data = d; T.lastSync = new Date();
        T.state = T.outbox.length ? 'pending' : 'ok'; T.error = '';
        save();
      } catch (e) {
        T.state = isNet(e) ? 'offline' : 'error'; T.error = String(e.message || e);
      } finally { refreshing = null; emit(); }
    })();
    return refreshing;
  };

  T.init = async () => {
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) {
      T.mode = 'demo'; T.data = window.TDemo ? window.TDemo.make() : empty(); T.state = 'ok'; emit();
      return 'demo';
    }
    T.mode = 'live';
    const cached = ls.get(K.cache, null);
    T.data = cached || empty();
    for (const t of TABLES) if (!Array.isArray(T.data[t])) T.data[t] = [];
    T.outbox = ls.get(K.out, []);
    if (!window.supabase || !window.supabase.createClient) {
      T.state = 'error'; T.error = 'Die Supabase-Bibliothek konnte nicht geladen werden. Bitte einmal mit Internet öffnen.';
      T.user = ls.get(K.user, null); emit();
      return T.user ? 'live' : 'login';
    }
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tormat.auth' } });
    try {
      const { data } = await sb.auth.getSession();
      T.user = data && data.session ? data.session.user : null;
    } catch (e) { T.user = null; }
    if (!T.user && !navigator.onLine) T.user = ls.get(K.user, null); // offline weiterarbeiten
    sb.auth.onAuthStateChange((ev, session) => {
      if (ev === 'SIGNED_OUT') { T.user = null; emit(); }
      else if (session && session.user) { T.user = session.user; ls.set(K.user, { id: session.user.id, email: session.user.email }); }
    });
    addEventListener('online', () => T.refresh());
    addEventListener('offline', () => { T.state = 'offline'; emit(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && (!T.lastSync || Date.now() - T.lastSync > 60000)) T.refresh();
    });
    emit();
    if (T.user) T.refresh();
    return T.user ? 'live' : 'login';
  };

  T.login = async (email, password) => {
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw error;
    T.user = data.user; ls.set(K.user, { id: data.user.id, email: data.user.email });
    emit();
    await T.refresh();
  };
  T.logout = async () => {
    try { await sb.auth.signOut(); } catch (e) { /* offline */ }
    T.user = null; T.data = empty(); T.outbox = [];
    ls.del(K.cache); ls.del(K.out); ls.del(K.user);
    emit();
  };
  T.email = () => (T.user && T.user.email) || '';
  T.token = async () => {
    if (T.mode !== 'live' || !sb) return '';
    const { data } = await sb.auth.getSession();
    return (data && data.session && data.session.access_token) || '';
  };

  // Dateien: Manuals, Fotos. Brauchen Netz.
  T.upload = async (kind, file, name) => {
    if (T.mode === 'demo') return URL.createObjectURL(file);
    if (!navigator.onLine) throw new Error('offline');
    const src = name || file.name || 'datei';
    const ext = (src.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'bin';
    const path = `${T.user.id}/${kind}/${uuid()}.${ext}`;
    const { error } = await sb.storage.from('files').upload(path, file, { contentType: file.type || undefined, upsert: false });
    if (error) throw error;
    return path;
  };
  T.url = async (path, secs) => {
    if (!path) return '';
    if (T.mode === 'demo' || path.startsWith('blob:')) return path;
    const { data, error } = await sb.storage.from('files').createSignedUrl(path, secs || 600);
    if (error) throw error;
    return data.signedUrl;
  };
  // Wie voll ist der Dateispeicher? Zählt alle Dateien in deinem Ordner.
  T.storageUsage = async () => {
    if (T.mode !== 'live' || !sb || !T.user) return null;
    let bytes = 0, files = 0;
    for (const kind of ['docs', 'photos']) {
      for (let offset = 0; ; offset += 1000) {
        const { data, error } = await sb.storage.from('files').list(`${T.user.id}/${kind}`, { limit: 1000, offset });
        if (error) throw error;
        for (const o of data || []) { const sz = o.metadata && (o.metadata.size || o.metadata.contentLength); if (sz) { bytes += +sz; files++; } }
        if (!data || data.length < 1000) break;
      }
    }
    return { bytes, files };
  };
  T.removeFile = async path => {
    if (!path || T.mode === 'demo' || path.startsWith('blob:')) return;
    try { await sb.storage.from('files').remove([path]); } catch (e) { /* bleibt liegen */ }
  };

  window.TStore = T;
})();
