// TORMAT · Demo-Daten
// Nur aktiv, solange in js/config.js keine Supabase-Daten stehen.
// Alle Personen und Firmen sind erfunden. Echt ist nur der LS2-Fall vom Dezember 2026 und das Wissen dazu.
(function () {
  'use strict';
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const off = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return iso(d); };
  const id = () => window.TStore.uuid();

  function make() {
    let seed = 20261208;
    const r = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const pick = a => a[Math.floor(r() * a.length)];
    const D = { customers: [], purchases: [], machines: [], jobs: [], docs: [], wiki: [], sources: [], photos: [], case_messages: [] };
    const MODELS = { S: ['M100C', 'KD200', '222', 'LS1', 'LS2', 'LS3'], W: ['1015', '1100', '2000', '2100'], A: ['Model A', 'Model C', 'H-200', 'Continental'], R: ['1448', '1454', 'Tempo II'], N: ['Prestige', 'Consul'] };
    const cust = o => { const c = { id: id(), code: '', first_name: '', last_name: '', company: '', street: '', zip: '', town: '', phone: '', email: '', consent_date: off(-200), consent_source: 'Werkstatt', notes: '', lead: null, ...o }; D.customers.push(c); return c; };
    const mach = (c, brand, model, mods = [], serial) => { const m = { id: id(), customer_id: c.id, brand, model, serial: serial || `${brand}${10000 + Math.floor(r() * 89999)}`, mods, notes: '' }; D.machines.push(m); return m; };
    const job = (m, o) => { const j = { id: id(), machine_id: m.id, date: off(0), symptom: '', cause: '', fix: '', status: 'Diagnose', due: null, closed_at: null, ...o }; D.jobs.push(j); return j; };
    const buy = (c, date, item, price) => D.purchases.push({ id: id(), customer_id: c.id, date, item, price });
    const tel = () => `+352 691 555 ${100 + Math.floor(r() * 900)}`;
    let c, m;

    c = cust({ first_name: 'Marc', last_name: 'Weber', company: 'Café Haff', street: 'Grand-Rue 12', zip: 'L-9240', town: 'Diekirch', phone: '+352 691 555 101', email: 'kontakt@cafe-haff.example', consent_date: off(-410), notes: 'Box steht im Gastraum, Zugang ab 10 Uhr.' });
    buy(c, off(-410), 'Seeburg LS2, restauriert', 4900); buy(c, off(-200), 'Titelstreifen-Set 160', 45);
    m = mach(c, 'S', 'LS2', ['Freispiel-Umbau: zwei Hebelschalter am Latch-Magneten', 'Relais mit Gleichrichter an den Kreditkontakten'], 'LS2-021874');
    const ls2 = job(m, { date: off(-1), closed_at: off(-1), status: 'Erledigt', symptom: 'Latch-Magnet zieht nicht an, Wahl wird nicht eingeschrieben. Manueller Scan geht, Verstärker läuft.', cause: 'Münzprüfer-Stecker am Münzprüfer abgezogen. Die 24 V AC für die Preiseinheit laufen über die Brücke Pin 6–7 im Münzprüfer, die Credit Unit war stromlos.', fix: 'Stecker eingesteckt, Box läuft wieder. Freispiel-Umbau dokumentiert.' });

    const say = (role, min, body) => D.case_messages.push({ id: id(), job_id: ls2.id, role, body, photo_ids: [], created_at: off(-1) + 'T08:' + String(min).padStart(2, '0') + ':00' });
    say('user', 10, 'Seeburg LS2: Der Tastenmagnet zieht nicht an. Alle Elkos sind neu, manueller Scan geht, Verstärker läuft. Es ist ein Freispiel-Umbau drin, normalerweise wird beim zweiten Tastendruck eingeschrieben, das klappt aber auch nicht.');
    say('assistant', 11, 'Das sieht nach **einem** Fehler aus, nicht nach zwei: Ohne Latch springt die erste Taste zurück, dann kann auch nichts eingeschrieben werden (Manual S. 9–10, Figure 3).\n\nLatch-Magnet und Subtrahier-Kreis teilen sich nur wenig:\n- die 24 V AC aus dem SCC8 über die 15-A-Sicherung\n- den Münzprüfer-Stecker mit der Brücke **Pin 6–7**\n- den Kredit (7U1/7U2) und das Timing-Relais (3U21/3U11)\n\nErste Messung: Anschluss des Latch-Magneten mit dem Draht zum 180-Ω-Widerstand gegen Chassis. Erwartet **etwa 24 V AC** (Manual S. 8, Figure 2).');
    say('user', 25, 'Die Credit Unit ist wie tot, das Relais zieht gar nicht an. Und der Münzprüfer-Stecker ist am Münzprüfer nicht eingesteckt.');
    say('assistant', 26, 'Damit ist es sehr wahrscheinlich gefunden: Ohne den Stecker fehlt die Brücke **Pin 6–7**, und die ganze Preiseinheit bekommt keine 24 V. Das erklärt Kredit, Latch und Einschreiben auf einmal.\n\n- Stecker und Kabel kurz ansehen, dann einstecken\n- Box einschalten: Freispiel-Relais zieht an, Lampe „Select Any Single“ leuchtet\n- Eine Wahl machen und schauen, ob der Schlitten losfährt');
    say('user', 40, 'Läuft wieder. Danke!');

    c = cust({ first_name: 'Sandra', last_name: 'Hoffmann', company: 'Brasserie um Eck', street: "Rue de l'Alzette 40", zip: 'L-4011', town: 'Esch-sur-Alzette', phone: '+352 691 555 214', email: 'sandra@um-eck.example', consent_date: off(-700), consent_source: 'Empfehlung' });
    buy(c, off(-700), 'Wurlitzer 1015, Service', 380);
    m = mach(c, 'W', '1015', ['Bubble Tubes erneuert']);
    job(m, { date: off(-6), symptom: 'Verstärker brummt, Bubble Tubes flackern.', cause: 'Siebelkos im Netzteil vermutlich trocken.', status: 'Teile bestellt', due: off(2) });

    c = cust({ first_name: 'Romain', last_name: 'Thill', street: 'Rue du Moulin 3', zip: 'L-9051', town: 'Ettelbruck', phone: '+352 691 555 330', email: 'romain.thill@example.lu', consent_date: off(-90), consent_source: 'Telefon' });
    m = mach(c, 'R', '1448');
    job(m, { date: off(-3), symptom: 'Wechsler bleibt beim Plattenwechsel hängen, Motor läuft weiter.', status: 'Diagnose', due: off(1) });

    c = cust({ first_name: 'Patrick', last_name: 'Kayser', company: 'Bowling Strassen', street: "Route d'Arlon 210", zip: 'L-8010', town: 'Strassen', phone: '+352 691 555 412', email: 'technik@bowling.example', consent_date: off(-950) });
    buy(c, off(-950), 'AMI Continental, restauriert', 5600); buy(c, off(-300), 'Service-Pauschale', 180);
    mach(c, 'A', 'Continental'); m = mach(c, 'N', 'Prestige');
    job(m, { date: off(-2), symptom: 'Titelanzeige dunkel, Musik läuft normal.', status: 'Termin', due: off(3) });

    c = cust({ first_name: 'Tom', last_name: 'Faber', company: 'Diner am Bahnhof', street: 'Rue de la Gare 7', zip: 'L-7535', town: 'Mersch', phone: '+352 691 555 518', email: 'tom@diner-bahnhof.example', consent_date: off(-500), consent_source: 'Messe' });
    mach(c, 'S', 'LS3'); m = mach(c, 'A', 'Model C');
    job(m, { date: off(-9), symptom: 'Kreditwerk zählt die Münzen nicht.', status: 'Diagnose', due: off(4) });

    c = cust({ first_name: 'Georges', last_name: 'Lentz', street: 'Rue des Prés 15', zip: 'B-6700', town: 'Arlon', phone: '+32 470 55 51 60', email: 'g.lentz@example.be', consent_date: off(-20), consent_source: 'Messe' });
    m = mach(c, 'W', '2100');
    job(m, { date: off(-14), symptom: 'Komplettrestaurierung angefragt: Gehäuse, Verstärker, Mechanik.', status: 'Angebot', due: off(6) });

    c = cust({ first_name: 'Carole', last_name: 'Molitor', street: 'Route du Vin 22', zip: 'L-5501', town: 'Remich', phone: '+352 691 555 777', email: 'carole.molitor@example.lu', consent_date: off(-260) });
    buy(c, off(-40), 'Verstärker überholt', 420);
    m = mach(c, 'S', '222');
    job(m, { date: off(-40), closed_at: off(-38), status: 'Erledigt', symptom: 'Röhrenverstärker brummt stark.', cause: 'Siebelkos und Koppelkondensatoren gealtert.', fix: 'Elkos und Koppelkondensatoren neu, Röhren gemessen.' });

    c = cust({ first_name: 'Joëlle', last_name: 'Reuter', street: 'Hauptstraße 88', zip: 'D-54290', town: 'Trier', phone: '+49 151 555 0142', email: 'j.reuter@example.de', consent_date: off(-150), consent_source: 'Empfehlung' });
    buy(c, off(-150), 'Seeburg M100C, restauriert', 6200); mach(c, 'S', 'M100C');

    const EV = 'Retro-Börse Ettelbruck';
    const lead = (f, l, town, o, ev, day, t) => cust({ first_name: f, last_name: l, town, phone: tel(), email: `${f}.${l}@example.lu`.toLowerCase(), consent_date: day, consent_source: 'Messe: ' + ev, lead: { event: ev, date: day, t, done: false, ...o } });
    lead('Nadine', 'Kremer', 'Wiltz', { interest: ['Kaufen'], brands: ['W'], note: 'Sucht eine Wurlitzer 1015 für den Partyraum, gerne mit Lieferung.', due: off(5) }, EV, off(0), '10:42');
    lead('Steve', 'Hermes', 'Bettembourg', { interest: ['Reparatur'], brands: ['S'], note: 'Seeburg 222, Verstärker ohne Ton. Kann die Box selbst bringen.', due: off(2) }, EV, off(0), '11:15');
    lead('Julie', 'Majerus', 'Thionville', { interest: ['Teile'], brands: ['A', 'R'], note: 'Braucht Titelstreifen und Lampen für AMI und Rock-Ola.', due: off(7) }, EV, off(0), '12:03');
    lead('Fernand', 'Wirtz', 'Mondorf-les-Bains', { interest: ['Verkaufen'], brands: ['S'], note: 'Will seine Seeburg M100C abgeben, Zustand unbekannt.', due: off(1) }, 'Oldtimer-Markt Mondorf', off(-12), '14:20');
    lead('Anne', 'Goergen', 'Grevenmacher', { interest: ['Restaurierung'], brands: ['R'], note: 'Rock-Ola 1454 vom Vater, soll wieder spielen.', due: off(0) }, 'Oldtimer-Markt Mondorf', off(-12), '15:05');

    const T = [['L-1009', 'Luxembourg'], ['L-4002', 'Esch-sur-Alzette'], ['L-4501', 'Differdange'], ['L-3401', 'Dudelange'], ['L-9001', 'Ettelbruck'], ['L-9201', 'Diekirch'], ['L-9501', 'Wiltz'], ['L-6401', 'Echternach'], ['L-5501', 'Remich'], ['L-6701', 'Grevenmacher'], ['L-7501', 'Mersch'], ['L-9701', 'Clervaux'], ['L-5601', 'Mondorf-les-Bains'], ['L-3201', 'Bettembourg'], ['L-8001', 'Strassen'], ['L-8001', 'Bertrange'], ['D-54290', 'Trier'], ['B-6700', 'Arlon'], ['F-57100', 'Thionville']];
    const STR = ['Rue de la Gare', 'Grand-Rue', 'Rue Principale', "Route d'Arlon", 'Avenue de la Liberté', 'Rue du Moulin', 'Hauptstraße', "Rue de l'Église", 'Rue des Prés', 'Op der Hiel'];
    const F = ['Marc', 'Paul', 'Jean', 'Luc', 'Nico', 'Tom', 'Pierre', 'Anne', 'Marie', 'Sandra', 'Carole', 'Michel', 'Guy', 'Romain', 'Patrick', 'Joëlle', 'Martine', 'Steve', 'Yves', 'Christiane', 'Fernand', 'Serge', 'Laurent', 'Sophie', 'Julie', 'Daniel', 'Georges', 'Lisa', 'Ben', 'Claudine'];
    const L = ['Schmit', 'Muller', 'Weber', 'Wagner', 'Hoffmann', 'Thill', 'Kremer', 'Reuter', 'Schroeder', 'Klein', 'Becker', 'Meyer', 'Hansen', 'Lentz', 'Kieffer', 'Faber', 'Weis', 'Majerus', 'Steffen', 'Feltgen', 'Bauler', 'Hilbert', 'Molitor', 'Simon', 'Wirtz', 'Ries', 'Goergen', 'Kayser', 'Back', 'Jacoby', 'Pettinger', 'Theis', 'Hermes', 'Lambert', 'Ferreira', 'Rossi', 'Marx', 'Fischer', 'Nilles', 'Zeimet'];
    const BUY = [['Service-Pauschale', 180], ['Titelstreifen-Set 160', 45], ['Tonabnehmer-Nadel', 38], ['Verstärker überholt', 420], ['Lampen-Set', 29], ['Transport', 90]];
    const W = { S: .36, W: .24, A: .16, R: .15, N: .09 };
    const brand = () => { let v = r(); for (const k in W) { if ((v -= W[k]) < 0) return k; } return 'S'; };
    const used = new Set();
    while (D.customers.length < 148) {
      const [zip, town] = pick(T); const f = pick(F), l = pick(L);
      if (used.has(f + l)) continue; used.add(f + l);
      c = cust({ first_name: f, last_name: l, street: `${pick(STR)} ${1 + Math.floor(r() * 120)}`, zip, town, phone: tel(), email: `${f}.${l}@example.lu`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''), consent_date: off(-30 - Math.floor(r() * 1400)), consent_source: pick(['Werkstatt', 'Messe', 'Empfehlung', 'Telefon']) });
      const v = r(); const n = v < .12 ? 2 : v < .86 ? 1 : 0;
      for (let i = 0; i < n; i++) { const b = brand(); mach(c, b, pick(MODELS[b])); }
      if (r() < .45) { const k = 1 + Math.floor(r() * 2); for (let i = 0; i < k; i++) { const b = pick(BUY); buy(c, off(-20 - Math.floor(r() * 900)), b[0], b[1]); } }
    }
    const DOCS = [['S', 'LS2', 'Service Manual Supplement LS2', 'Service Manual', 39, 1782579], ['S', 'LS1', 'Service Manual LS1', 'Service Manual', 112, 8800000], ['S', '222', 'Service Manual 222', 'Service Manual', 96, 6400000], ['S', '*', 'Tormat-Speicher, Funktion und Fehlersuche', 'Schaltplan', 12, 1150000], ['W', '1015', 'Service Manual 1015', 'Service Manual', 64, 5450000], ['W', '2100', 'Verstärker 2100', 'Schaltplan', 4, 940000], ['A', 'Model C', 'Parts Catalog Model C', 'Teilekatalog', 48, 3460000], ['A', 'Continental', 'Service Manual Continental', 'Service Manual', 80, 7340000], ['R', '1448', 'Schaltplan 1448', 'Schaltplan', 6, 1470000], ['R', '1454', 'Service Manual 1454', 'Service Manual', 72, 6080000], ['N', 'Prestige', 'Bedienungsanleitung Prestige', 'Anleitung', 24, 2100000]];
    D.docs = DOCS.map(d => ({ id: id(), brand: d[0], model: d[1], title: d[2], type: d[3], pages: d[4], size_bytes: d[5], path: '', note: 'Demo-Platzhalter' }));
    D.wiki = window.TDemo.seedWiki(off(-1));
    D.customers.sort((a, b) => a.last_name.localeCompare(b.last_name, 'de') || a.first_name.localeCompare(b.first_name, 'de'));
    const max = {};
    for (const k of D.customers) { const L0 = k.last_name.normalize('NFD').replace(/[̀-ͯ]/g, '')[0].toUpperCase(); max[L0] = (max[L0] || 0) + 1; k.code = L0 + max[L0]; }
    return D;
  }

  // Das echte Wissen aus dem LS2-Fall. Wird im Demo-Modus gezeigt und kann
  // in der echten Datenbank mit einem Knopf im Bereich "Wissen" geladen werden.
  function seedWiki(date) {
    const w = (topic, verified, title, body, source) => ({ id: id(), brand: 'S', model: 'LS2', topic, verified, title, body, source, created_at: date + 'T12:00:00Z', updated_at: date + 'T12:00:00Z' });
    return [
      w('Kreditwerk', true, 'Preiseinheit tot? Zuerst den Münzprüfer-Stecker prüfen', 'Die 24 V AC für die Preiseinheit kommen aus dem SCC8 über die 15-A-Sicherung und laufen durch den Münzprüfer-Stecker (Brücke Pin 6–7). Ist der Stecker ab, ist die ganze Preiseinheit stromlos: kein Kredit, der Latch-Magnet zieht nicht an, nichts wird eingeschrieben. Der manuelle Scan läuft trotzdem.', 'Service Manual Supplement LS2, Seite 8 (Figure 2) und eigener Fall vom Dezember 2026'),
      w('Tastenwerk', true, 'Der Latch-Magnet zieht mit dem Kredit an, nicht mit der Taste', 'Im Original hängt der Latch-Magnet K3401 parallel zur Lampe „Select Any Single“ (über 180 Ω) hinter dem Kreditkontakt 7U1 und dem Kontakt 3U21 des Timing-Relais. Seine Masse läuft über Kontakt 1B1 der Credit-Taste im Serviceschalter. Ein Freispiel-Umbau kann das ändern, deshalb vorher nachsehen, wie die Box verdrahtet ist.', 'Service Manual Supplement LS2, Seite 8 (Figure 2)'),
      w('Tormat', true, 'Eingeschrieben wird nur mit Buchstabe und Zahl gleichzeitig', 'Der Subtrahier-Magnet bekommt erst Masse, wenn Buchstaben- und Zahlen-Startschalter gleichzeitig geschlossen sind und Kredit da ist (Kontakt 7U2). Sein Kontakt 1U1 löst dann den Einschreibimpuls in den Tormat aus. Hält der Latch-Magnet die erste Taste nicht fest, wird nichts eingeschrieben.', 'Service Manual Supplement LS2, Seite 9–10 und 15 (Figure 3 und 8)'),
      w('Auto-Speed', false, '33er laufen falsch: Frequenz am Auto-Speed SAS2 einstellen', 'Bei 33⅓ schaltet das Power-Relais im SAS2 den Motor auf etwa 44,5 Hz Rechteck um. Einstellen mit Strobe-Scheibe auf dem Teller und dem Regler SPEED, bis sich innerer und äußerer Ring gegenläufig bewegen. Die Strobe-Scheibe muss zur Netzfrequenz des Lichts passen, für 50 Hz gibt es laut Manual eine eigene Teilenummer.', 'Service Manual Supplement LS2, Abschnitt 55-24 (Auto Speed). Noch nicht an der Box gemacht.')
    ];
  }

  window.TDemo = { make, seedWiki };
})();
