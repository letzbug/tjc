// TORMAT · Verbindung zur Datenbank
//
// Leer lassen = Demo-Modus mit erfundenen Daten (nichts wird gespeichert).
// Sobald beide Werte eingetragen sind, arbeitet die App mit deinem Supabase-Projekt.
//
// Eintragen darfst du NUR die Project URL und den "anon" bzw. "publishable" Key.
// Den "service_role" bzw. "secret" Key NIEMALS hier eintragen: diese Datei ist öffentlich.

window.TORMAT_CONFIG = {
  supabaseUrl: 'https://gtjpbozffrbwqrhfeisv.supabase.co',        // z. B. 'https://abcdefghijkl.supabase.co'
  supabaseAnonKey: 'sb_publishable_HdLsZItWdQnYwnqrFmh95w_JEJJvwZp',    // der lange anon/publishable Key
  workerUrl: 'https://tormat-claude.letzbug.workers.dev',

  company: 'The Jukebox Cave',
  signature: 'Frank',
  credit: 'Built by Frank G – Certified IBM AI Developer'
};
