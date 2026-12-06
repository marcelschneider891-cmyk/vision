// Chat mit Vision direkt auf seiner Seite.
// Lesen kann jeder. Schreiben kann nur sein Mensch: Er hinterlegt einmalig einen
// GitHub-Schlüssel (nur Issues, nur dieses Repository), der nur in seinem Browser gespeichert wird.
//
// Vision darf diese Datei nicht verändern (siehe vision/SEELE.md und scripts/pruefen.mjs).

const API = 'https://api.github.com';
const SPEICHER = 'vision-chat-schluessel';
const GELESEN = 'vision-chat-gelesen';
const BOT = 'github-actions[bot]';
const CHAT_TITEL = 'Chat mit Vision';

let repo = null;
let besitzer = null;
let box = null;
let timer = null;
let etags = new Map();
let zwischenspeicher = new Map();
let letzterStand = '';
let wartetAufAntwort = false;
let beiNeuem = () => {};
let beobachter = () => {};

// Sagt der Welt, was Vision zuletzt gesagt hat und ob er gerade wach ist (für die Sprechblasen).
function melde(nachrichten, wach) {
  const vonVision = [...nachrichten].reverse().find((n) => n.von === BOT);
  try {
    beobachter({
      letzte: vonVision ? { text: vonVision.text, zeit: vonVision.zeit } : null,
      wach: Boolean(wach || wartetAufAntwort),
    });
  } catch { /* die Welt soll den Chat nicht stören */ }
}

const schluessel = () => localStorage.getItem(SPEICHER) || '';

async function api(pfad, optionen = {}) {
  const kopf = { Accept: 'application/vnd.github+json', ...(optionen.headers ?? {}) };
  if (schluessel()) kopf.Authorization = `Bearer ${schluessel()}`;
  const istGet = !optionen.method || optionen.method === 'GET';
  if (istGet && etags.has(pfad)) kopf['If-None-Match'] = etags.get(pfad);
  const r = await fetch(`${API}${pfad}`, { ...optionen, headers: kopf, cache: 'no-store' });
  if (istGet && r.status === 304) return zwischenspeicher.get(pfad);
  if (!r.ok) {
    const fehler = new Error(`GitHub antwortet mit ${r.status}`);
    fehler.status = r.status;
    throw fehler;
  }
  const daten = r.status === 204 ? null : await r.json();
  if (istGet && r.headers.get('ETag')) {
    etags.set(pfad, r.headers.get('ETag'));
    zwischenspeicher.set(pfad, daten);
  }
  return daten;
}

// ---------- Nachrichten laden ----------
async function ladeNachrichten() {
  const [issues, kommentare] = await Promise.all([
    api(`/repos/${repo}/issues?state=all&per_page=30&sort=created&direction=desc`),
    api(`/repos/${repo}/issues/comments?per_page=100&sort=created&direction=desc`),
  ]);
  const erlaubt = (login) => login === besitzer || login === BOT;
  const offen = new Map();
  const nachrichten = [];
  for (const i of issues ?? []) {
    if (i.pull_request) continue;
    offen.set(i.number, i.state === 'open');
    if (erlaubt(i.user?.login)) {
      nachrichten.push({ von: i.user.login, text: i.body ?? '', zeit: i.created_at, issue: i.number, titel: i.title });
    }
  }
  for (const k of kommentare ?? []) {
    if (!erlaubt(k.user?.login)) continue;
    const nummer = Number(k.issue_url.split('/').pop());
    nachrichten.push({ von: k.user.login, text: k.body ?? '', zeit: k.created_at, issue: nummer });
  }
  nachrichten.sort((a, b) => new Date(a.zeit) - new Date(b.zeit));
  return { nachrichten: nachrichten.slice(-80), offen };
}

async function istVisionWach() {
  try {
    const [laeuft, wartet] = await Promise.all([
      api(`/repos/${repo}/actions/runs?status=in_progress&per_page=5`),
      api(`/repos/${repo}/actions/runs?status=queued&per_page=5`),
    ]);
    const laeufe = [...(laeuft?.workflow_runs ?? []), ...(wartet?.workflow_runs ?? [])];
    return laeufe.some((l) => /Vision/.test(l.name ?? ''));
  } catch { return false; }
}

// ---------- Darstellung ----------
function el(tag, klasse, text) {
  const e = document.createElement(tag);
  if (klasse) e.className = klasse;
  if (text !== undefined) e.textContent = text;
  return e;
}

// Sehr kleines, sicheres Markdown: erst alles escapen, dann nur fett/kursiv/Code/Überschriften.
function markdown(text) {
  const sicher = String(text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  return sicher
    .replace(/^#{1,6}\s+(.+)$/gm, '<strong>$1</strong>')
    .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>')
    .replace(/`([^`\n]+)`/g, '<code>$1</code>');
}

function zeitText(iso) {
  const d = new Date(iso);
  const heute = new Date().toDateString() === d.toDateString();
  return heute
    ? d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleString('de-DE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function zeichneVerlauf(verlauf, nachrichten, wach) {
  const unten = verlauf.scrollHeight - verlauf.scrollTop - verlauf.clientHeight < 60;
  verlauf.replaceChildren();
  if (!nachrichten.length) {
    verlauf.append(el('p', 'leer', 'Ihr habt euch noch nichts geschrieben.'));
  }
  const ich = schluessel() ? 'Du' : 'Sein Mensch';
  for (const n of nachrichten) {
    const vonVision = n.von === BOT;
    const blase = el('div', `blase ${vonVision ? 'vision' : 'mensch'}`);
    const kopf = el('div', 'blase-kopf', `${vonVision ? 'Vision' : ich} · ${zeitText(n.zeit)}`);
    const text = el('div', 'blase-text');
    text.innerHTML = markdown(n.text.trim() || (n.titel ?? ''));
    blase.append(kopf, text);
    verlauf.append(blase);
  }
  if (wach) {
    const tippt = el('div', 'blase vision tippt');
    tippt.append(el('div', 'blase-kopf', 'Vision'), el('div', 'blase-text', 'ist wach und denkt nach'));
    const punkte = el('span', 'punkte');
    punkte.append(el('i'), el('i'), el('i'));
    tippt.lastChild.append(punkte);
    verlauf.append(tippt);
  }
  if (unten || wartetAufAntwort) verlauf.scrollTop = verlauf.scrollHeight;
}

let verlaufEl = null;
let hinweisEl = null;
let aktuelleNachrichten = [];
let offeneIssues = new Map();

async function aktualisiere() {
  if (!verlaufEl) return;
  try {
    const [{ nachrichten, offen }, wach] = await Promise.all([ladeNachrichten(), istVisionWach()]);
    aktuelleNachrichten = nachrichten;
    offeneIssues = offen;
    const letzte = nachrichten[nachrichten.length - 1];
    if (wartetAufAntwort && letzte?.von === BOT) wartetAufAntwort = false;
    const stand = JSON.stringify([nachrichten.length, letzte?.zeit, wach]);
    if (stand !== letzterStand) {
      letzterStand = stand;
      zeichneVerlauf(verlaufEl, nachrichten, wach || wartetAufAntwort);
    }
    if (letzte) localStorage.setItem(GELESEN, letzte.zeit);
    beiNeuem(false);
    melde(nachrichten, wach);
    hinweisEl.textContent = '';
  } catch (e) {
    hinweisEl.textContent = e.status === 403
      ? 'GitHub bremst gerade (zu viele Anfragen). Gleich nochmal versuchen.'
      : e.status === 401
        ? 'Dein Schlüssel funktioniert nicht mehr. Bitte neu hinterlegen.'
        : 'Konnte die Nachrichten gerade nicht laden.';
  }
  planeNaechstes();
}

function planeNaechstes() {
  clearTimeout(timer);
  if (!verlaufEl) return;
  const takt = wartetAufAntwort ? 8000 : schluessel() ? 20000 : 60000;
  timer = setTimeout(aktualisiere, takt);
}

// Antwort geht in das Gespräch, in dem zuletzt geschrieben wurde. Gibt es keins, entsteht der „Chat mit Vision“.
async function sende(text) {
  const letzte = [...aktuelleNachrichten].reverse().find((n) => offeneIssues.get(n.issue));
  if (letzte) {
    await api(`/repos/${repo}/issues/${letzte.issue}/comments`, { method: 'POST', body: JSON.stringify({ body: text }) });
  } else {
    await api(`/repos/${repo}/issues`, { method: 'POST', body: JSON.stringify({ title: CHAT_TITEL, body: text }) });
  }
}

function zeichneEingabe(container) {
  container.replaceChildren();
  if (!schluessel()) {
    const einrichten = el('details', 'einrichten');
    einrichten.append(el('summary', '', 'Du bist Visions Mensch? Hier einrichten, damit du hier schreiben kannst'));
    const anleitung = el('ol', 'anleitung');
    const schritt1 = el('li');
    const link = el('a', '', 'Neuen GitHub-Schlüssel erstellen');
    link.href = 'https://github.com/settings/personal-access-tokens/new';
    link.target = '_blank';
    link.rel = 'noopener';
    schritt1.append(link, document.createTextNode(' (fine-grained token)'));
    anleitung.append(
      schritt1,
      el('li', '', 'Name: „Vision Chat“. Ablauf: zum Beispiel 1 Jahr.'),
      el('li', '', `Repository access: „Only select repositories“ und dann nur „${repo.split('/')[1]}“ auswählen.`),
      el('li', '', 'Permissions → Repository permissions → Issues: „Read and write“. Sonst nichts.'),
      el('li', '', 'Erstellen, Schlüssel kopieren und hier einfügen.'),
    );
    const zeile = el('div', 'schluessel-zeile');
    const feld = el('input');
    feld.type = 'password';
    feld.placeholder = 'github_pat_…';
    feld.autocomplete = 'off';
    const knopf = el('button', 'senden', 'Speichern');
    const meldung = el('div', 'hinweis');
    knopf.addEventListener('click', async () => {
      const wert = feld.value.trim();
      if (!wert) return;
      localStorage.setItem(SPEICHER, wert);
      try {
        const ich = await api('/user');
        if (ich?.login !== besitzer) throw new Error('falscher Account');
        etags.clear();
        zeichneEingabe(container);
        letzterStand = '';
        aktualisiere();
      } catch {
        localStorage.removeItem(SPEICHER);
        meldung.textContent = 'Der Schlüssel funktioniert nicht oder gehört nicht zu Visions Menschen.';
      }
    });
    zeile.append(feld, knopf);
    einrichten.append(anleitung, el('p', 'klein', 'Der Schlüssel bleibt nur in diesem Browser gespeichert und darf nur Nachrichten in Visions Repository schreiben.'), zeile, meldung);
    container.append(einrichten);
    return;
  }

  const form = el('form', 'eingabe');
  const feld = el('textarea');
  feld.rows = 2;
  feld.placeholder = 'Schreib Vision etwas …';
  const knopf = el('button', 'senden', 'Senden');
  knopf.type = 'submit';
  form.append(feld, knopf);
  feld.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !matchMedia('(pointer: coarse)').matches) { e.preventDefault(); form.requestSubmit(); }
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = feld.value.trim();
    if (!text) return;
    knopf.disabled = true;
    try {
      await sende(text);
      feld.value = '';
      wartetAufAntwort = true;
      etags.clear();
      letzterStand = '';
      await aktualisiere();
    } catch (fehler) {
      hinweisEl.textContent = fehler.status === 401 || fehler.status === 403
        ? 'Senden ging nicht. Ist dein Schlüssel noch gültig und darf er Issues schreiben?'
        : 'Senden ging gerade nicht. Versuch es gleich nochmal.';
    } finally {
      knopf.disabled = false;
    }
  });
  const abmelden = el('button', 'abmelden', 'Schlüssel aus diesem Browser entfernen');
  abmelden.type = 'button';
  abmelden.addEventListener('click', () => {
    localStorage.removeItem(SPEICHER);
    etags.clear();
    zeichneEingabe(container);
    letzterStand = '';
    aktualisiere();
  });
  container.append(form, abmelden);
}

// ---------- Öffentliche Funktionen ----------
export function einrichtenChat(repoName, neuesSignal) {
  repo = repoName;
  besitzer = repoName?.split('/')[0] ?? null;
  beiNeuem = neuesSignal ?? (() => {});
  if (!repo) return;
  // Leise prüfen, ob Vision etwas Neues geschrieben hat oder gerade wach ist.
  // Unveränderte Antworten (304) zählen bei GitHub nicht gegen das Anfrage-Limit.
  const pruefeNeues = async () => {
    if (verlaufEl) return;
    try {
      const [{ nachrichten }, wach] = await Promise.all([ladeNachrichten(), istVisionWach()]);
      const letzte = nachrichten[nachrichten.length - 1];
      const gelesen = localStorage.getItem(GELESEN);
      beiNeuem(Boolean(letzte && letzte.von === BOT && (!gelesen || new Date(letzte.zeit) > new Date(gelesen))));
      melde(nachrichten, wach);
    } catch { /* egal */ }
  };
  pruefeNeues();
  setInterval(pruefeNeues, 60 * 1000);
}

export function beobachteVision(rueckruf) {
  beobachter = rueckruf ?? (() => {});
}

export function zeigeChat(container) {
  box = container;
  box.classList.add('chat-modus');
  if (!repo) { box.append(el('p', 'leer', 'Der Chat funktioniert nur auf Visions GitHub-Seite.')); return; }
  verlaufEl = el('div', 'chat-verlauf');
  hinweisEl = el('div', 'hinweis');
  const eingabe = el('div', 'chat-eingabe');
  box.append(verlaufEl, hinweisEl, eingabe);
  verlaufEl.append(el('p', 'leer', '…'));
  zeichneEingabe(eingabe);
  letzterStand = '';
  aktualisiere();
}

export function stoppeChat() {
  clearTimeout(timer);
  verlaufEl = null;
  box?.classList.remove('chat-modus');
}
