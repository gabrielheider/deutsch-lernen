// Fälle: Lückensätze, Format, Auswahl, Runden, Prüfung. Rein, ohne DOM und ohne Node-APIs.
import { LEVELS } from './decks.js';
import { isDue } from './scheduler.js';

export const CASES = ['Ονομαστική', 'Αιτιατική', 'Δοτική', 'Γενική'];
export const GAP = '___';

const REQUIRED_CASES = ['Ονομαστική', 'Αιτιατική', 'Δοτική'];
const ID_PATTERN = /^f-\d{4}$/;
const ADJ_ID_PATTERN = /^j-\d{4}$/;
export const DECLENSIONS = ['schwach', 'gemischt', 'stark'];

const isFilled = (v) => typeof v === 'string' && v.trim() !== '';
const countGaps = (text) => text.split(GAP).length - 1;

/** Der Fall eines Etiketts: sein erstes Wort, wenn es in CASES steht, sonst null. */
export function caseOf(etikett) {
  if (typeof etikett !== 'string') return null;
  const first = etikett.trim().split(/\s+/)[0];
  return CASES.includes(first) ? first : null;
}

// Gemeinsame Prüfung; `kind` beschreibt die Eigenheiten (Fälle oder Adjektive).
const CASE_KIND = { idPattern: ID_PATTERN, idForm: 'f-0001', ref: 'nomen' };
const ADJ_KIND = { idPattern: ADJ_ID_PATTERN, idForm: 'j-0001', ref: 'karte', adjective: true };
const BUILD_FORBIDDEN = /[.,;!?]/;

/** Beschreibt eine Übung der Art „wahl“ (Lücke mit 2 bis 4 Optionen). */
export const choiceKind = (idPattern, idForm) => ({ idPattern, idForm, ref: 'gruppe', plain: true });
/** Beschreibt eine Übung der Art „bauen“ (Wörter in die richtige Reihenfolge bringen). */
export const buildKind = (idPattern, idForm) => ({ idPattern, idForm, ref: 'gruppe', plain: true, build: true });

const wordsOf = (text) => text.split(' ');
const sortedWords = (words) => [...words].sort().join('\u0000');

// Felder der Art „bauen“: keine Optionen, 3 bis 6 Wörter ohne Satzzeichen, Alternativen mit denselben Wörtern.
function validateBuildFields(satz, label) {
  const errors = [];
  if (satz.optionen !== undefined) errors.push(`${label}: "optionen" ist bei dieser Übung nicht erlaubt.`);
  if (!isFilled(satz.luecke)) return errors;
  const words = wordsOf(satz.luecke);
  if (words.some((w) => w === '' || w !== w.trim())) {
    errors.push(`${label}: "luecke" muss aus Wörtern bestehen, getrennt durch einzelne Leerzeichen.`);
    return errors;
  }
  if (words.length < 3 || words.length > 6) errors.push(`${label}: "luecke" braucht 3 bis 6 Wörter, nicht ${words.length}.`);
  if (BUILD_FORBIDDEN.test(satz.luecke)) errors.push(`${label}: "luecke" darf keine Satzzeichen (. , ; ! ?) enthalten.`);
  if (satz.alternativen === undefined) return errors;
  if (!Array.isArray(satz.alternativen) || !satz.alternativen.every((a) => typeof a === 'string')) {
    errors.push(`${label}: "alternativen" muss eine Liste von Texten sein.`);
    return errors;
  }
  satz.alternativen.forEach((alt, i) => {
    if (alt === satz.luecke) errors.push(`${label}: Alternative ${i + 1} ist gleich "luecke".`);
    else if (sortedWords(wordsOf(alt)) !== sortedWords(words)) {
      errors.push(`${label}: Alternative ${i + 1} hat nicht genau die Wörter von "luecke".`);
    }
  });
  return errors;
}

function validateSatz(satz, index, seenIds, kind = CASE_KIND) {
  if (satz === null || typeof satz !== 'object' || Array.isArray(satz)) {
    return [`Satz Nr. ${index + 1}: ist kein Objekt.`];
  }
  const label = isFilled(satz.id) ? satz.id : `Satz Nr. ${index + 1}`;
  const errors = [];
  for (const field of ['id', kind.ref, 'de', 'luecke', 'el', 'etikett', 'stufe']) {
    if (!isFilled(satz[field])) errors.push(`${label}: Pflichtfeld "${field}" fehlt oder ist leer.`);
  }
  if (isFilled(satz.id)) {
    if (!kind.idPattern.test(satz.id)) errors.push(`${label}: Id muss die Form ${kind.idForm} haben.`);
    if (seenIds.has(satz.id)) errors.push(`${label}: Id kommt mehrfach vor.`);
    seenIds.add(satz.id);
  }
  if (isFilled(satz.stufe) && !['A1', 'A2'].includes(satz.stufe)) {
    errors.push(`${label}: stufe muss A1 oder A2 sein, nicht "${satz.stufe}".`);
  }
  if (isFilled(satz.de) && countGaps(satz.de) !== 1) {
    errors.push(`${label}: "de" muss genau eine Lücke "${GAP}" enthalten.`);
  }
  if (kind.adjective && !DECLENSIONS.includes(satz.deklination)) {
    errors.push(`${label}: deklination muss ${DECLENSIONS.join(', ')} sein.`);
  }
  if (!kind.plain && isFilled(satz.etikett) && !caseOf(satz.etikett)) {
    errors.push(`${label}: etikett muss mit einem Fall beginnen (${CASES.join(', ')}).`);
  }
  if (kind.build) {
    errors.push(...validateBuildFields(satz, label));
    return errors;
  }
  if (!Array.isArray(satz.optionen)) {
    errors.push(`${label}: "optionen" fehlt oder ist keine Liste.`);
    return errors;
  }
  if (kind.plain ? satz.optionen.length < 2 || satz.optionen.length > 4
    : kind.adjective ? satz.optionen.length !== 4 : satz.optionen.length < 3 || satz.optionen.length > 4) {
    errors.push(`${label}: "optionen" braucht ${kind.plain ? '2 bis 4' : kind.adjective ? 'genau 4' : '3 oder 4'} Einträge.`);
  }
  if (kind.adjective && [satz.luecke, ...satz.optionen].some((v) => typeof v === 'string' && /\s/.test(v.trim()))) {
    errors.push(`${label}: "luecke" und jede Option müssen ein einzelnes Wort sein.`);
  }
  if (!satz.optionen.every(isFilled)) {
    errors.push(`${label}: "optionen" enthält einen leeren Eintrag.`);
    return errors;
  }
  if ([satz.luecke, ...satz.optionen].some((v) => typeof v === 'string' && v !== v.trim())) {
    errors.push(`${label}: "luecke" und "optionen" dürfen keinen Leerraum am Rand haben.`);
    return errors;
  }
  const options = satz.optionen.map((o) => o.trim());
  if (new Set(options).size !== options.length) errors.push(`${label}: "optionen" enthält doppelte Einträge.`);
  if (isFilled(satz.luecke) && options.filter((o) => o === satz.luecke.trim()).length !== 1) {
    errors.push(`${label}: "luecke" muss genau einmal in "optionen" stehen.`);
  }
  return errors;
}

/** Prüft die Sätze einer Übung der Art „wahl“ oder „bauen“ (kind aus choiceKind bzw. buildKind). */
export function validateExercise(data, kind, name) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return [`${name}: Datei ist kein Objekt.`];
  if (!Array.isArray(data.saetze)) return [`${name}: "saetze" fehlt oder ist keine Liste.`];
  const seenIds = new Set();
  return data.saetze.flatMap((satz, index) => validateSatz(satz, index, seenIds, kind));
}

/** Prüft faelle.json. Gibt deutsche Fehlertexte zurück; leer heißt gültig. */
export function validateCases(data) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return ['Fälle: Datei ist kein Objekt.'];
  }
  if (!Array.isArray(data.saetze)) return ['Fälle: "saetze" fehlt oder ist keine Liste.'];
  const seenIds = new Set();
  return data.saetze.flatMap((satz, index) => validateSatz(satz, index, seenIds));
}

/** Prüft adjektive.json (Lückensätze für Adjektivendungen). Deutsche Fehlertexte; leer heißt gültig. */
export function validateAdjectives(data) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return ['Adjektive: Datei ist kein Objekt.'];
  }
  if (!Array.isArray(data.saetze)) return ['Adjektive: "saetze" fehlt oder ist keine Liste.'];
  const seenIds = new Set();
  return data.saetze.flatMap((satz, index) => validateSatz(satz, index, seenIds, ADJ_KIND));
}

/**
 * Prüft die Bezüge zu den Stapelkarten (cards: flache Liste mit id, art, stufe) und die Abdeckung:
 * je Nomen mindestens ein Satz für Nominativ, Akkusativ und Dativ (im Etikett griechisch benannt).
 */
export function checkCaseReferences(saetze, cards) {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const errors = [];
  const covered = new Map();
  for (const satz of saetze) {
    const card = byId.get(satz.nomen);
    if (!card) {
      errors.push(`${satz.id}: Nomen "${satz.nomen}" gibt es in keinem Stapel.`);
      continue;
    }
    if (card.art !== 'nomen') errors.push(`${satz.id}: "${satz.nomen}" ist kein Nomen (art "${card.art}").`);
    if (LEVELS.indexOf(satz.stufe) < LEVELS.indexOf(card.stufe)) {
      errors.push(`${satz.id}: Stufe ${satz.stufe} liegt unter der Stufe ${card.stufe} des Nomens ${satz.nomen}.`);
    }
    if (!covered.has(satz.nomen)) covered.set(satz.nomen, new Set());
    const fall = caseOf(satz.etikett);
    if (fall) covered.get(satz.nomen).add(fall);
  }
  for (const [nomen, set] of covered) {
    for (const fall of REQUIRED_CASES) {
      if (!set.has(fall)) errors.push(`${nomen}: Es fehlt ein Satz für ${fall}.`);
    }
  }
  return errors;
}

/**
 * Prüft die Bezüge der Adjektivsätze zu den Stapelkarten: Karte vorhanden, art "adjektiv",
 * Stufe nicht unter der der Karte; je Karte kommen alle drei Deklinationen vor.
 */
export function checkAdjectiveReferences(saetze, cards) {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const errors = [];
  const covered = new Map();
  for (const satz of saetze) {
    const card = byId.get(satz.karte);
    if (!card) {
      errors.push(`${satz.id}: Karte "${satz.karte}" gibt es in keinem Stapel.`);
      continue;
    }
    if (card.art !== 'adjektiv') errors.push(`${satz.id}: "${satz.karte}" ist kein Adjektiv (art "${card.art}").`);
    if (LEVELS.indexOf(satz.stufe) < LEVELS.indexOf(card.stufe)) {
      errors.push(`${satz.id}: Stufe ${satz.stufe} liegt unter der Stufe ${card.stufe} der Karte ${satz.karte}.`);
    }
    if (!covered.has(satz.karte)) covered.set(satz.karte, new Set());
    covered.get(satz.karte).add(satz.deklination);
  }
  for (const [karte, set] of covered) {
    for (const deklination of DECLENSIONS) {
      if (!set.has(deklination)) errors.push(`${karte}: Es fehlt ein Satz mit Deklination ${deklination}.`);
    }
  }
  return errors;
}

export async function loadSentences(fetchJson, datei, validate) {
  try {
    const data = await fetchJson(`daten/${datei}`);
    const problems = validate(data);
    if (problems.length > 0) return { saetze: [], fehler: [{ datei, grund: problems.join(' ') }] };
    return { saetze: data.saetze, fehler: [] };
  } catch (error) {
    const grund = error instanceof Error ? error.message : String(error);
    return { saetze: [], fehler: [{ datei, grund }] };
  }
}

/** Lädt daten/faelle.json. Fehler landen in `fehler`, `saetze` ist dann leer. */
export const loadCases = (fetchJson) => loadSentences(fetchJson, 'faelle.json', validateCases);

/** Lädt daten/adjektive.json. Fehler landen in `fehler`, `saetze` ist dann leer. */
export const loadAdjectives = (fetchJson) => loadSentences(fetchJson, 'adjektive.json', validateAdjectives);

/** Wovon es je Runde nur eine neue Aufgabe gibt: die Karte (Adjektive), das Nomen (Fälle) oder die Gruppe. */
const subjectOf = (satz) => satz.karte ?? satz.nomen ?? satz.gruppe;

/** Alle angebotenen Sätze bis zur eingestellten Stufe, in Dateireihenfolge. */
export function caseItems(saetze, state) {
  const max = LEVELS.indexOf(state?.settings?.stufe);
  return saetze
    .filter((satz) => LEVELS.indexOf(satz.stufe) <= max)
    .map((satz) => ({ key: satz.id, satz }));
}

/**
 * Fällige Sätze zuerst (älteste zuerst, höchstens maxDue), dann neue (höchstens maxNew,
 * höchstens einer je Karte bzw. Nomen). Die Runde ist deterministisch.
 */
export function buildCaseRound(saetze, state, today, { maxNew = 4, maxDue = 12 } = {}) {
  const cards = state?.cards ?? {};
  const items = caseItems(saetze, state);
  const due = items
    .filter((it) => cards[it.key] && isDue(cards[it.key], today))
    .sort((a, b) => (cards[a.key].faellig < cards[b.key].faellig ? -1 : cards[a.key].faellig > cards[b.key].faellig ? 1 : 0))
    .slice(0, maxDue);
  const fresh = [];
  const usedNouns = new Set();
  for (const it of items) {
    if (fresh.length >= maxNew) break;
    if (cards[it.key] || usedNouns.has(subjectOf(it.satz))) continue;
    usedNouns.add(subjectOf(it.satz));
    fresh.push(it);
  }
  return [...due, ...fresh];
}

/** Zahlen für die Übersicht: gleiche Bedeutung wie verbRoundCounts. */
export function caseRoundCounts(saetze, state, today) {
  const cards = state?.cards ?? {};
  const next = buildCaseRound(saetze, state, today);
  const due = caseItems(saetze, state).filter((it) => cards[it.key] && isDue(cards[it.key], today)).length;
  const fresh = next.filter((it) => !cards[it.key]).length;
  const moreDue = due > next.length - fresh;
  return { next: next.length, fresh, due, moreDue };
}

/** Der Text in der Lücke: am Satzanfang mit großem Anfangsbuchstaben (Akzent bleibt). */
export function gapText(satz) {
  if (!/^\s*___/.test(satz.de)) return satz.luecke;
  const [first = '', ...rest] = Array.from(satz.luecke);
  return first.toUpperCase() + rest.join('');
}

/** Der ganze Satz mit der richtigen Lösung in der Lücke. */
export function fullSentence(satz) {
  const text = gapText(satz);
  return satz.de.replace(GAP, () => text);
}

/** Teilt eine Option in Artikel (erstes Wort) und Nomen (der Rest). */
export function splitOption(option) {
  const text = option.trim();
  const at = text.indexOf(' ');
  return at < 0 ? { artikel: '', nomen: text } : { artikel: text.slice(0, at), nomen: text.slice(at + 1).trim() };
}

/** Die verschiedenen Artikel und Nomenformen aus den Optionen eines Satzes, in Optionsreihenfolge. */
export function optionParts(satz) {
  const parts = satz.optionen.map(splitOption);
  return {
    artikel: [...new Set(parts.map((p) => p.artikel))],
    nomen: [...new Set(parts.map((p) => p.nomen))],
  };
}

const GERMAN_CASES = { 'Ονομαστική': 'Nominativ', 'Αιτιατική': 'Akkusativ', 'Δοτική': 'Dativ', 'Γενική': 'Genitiv' };

/** Der Fall des Etiketts auf Deutsch, mit Zahl: „Dativ Plural“. Leer bei unbekanntem Fall. */
export function germanCaseName(etikett) {
  const name = GERMAN_CASES[caseOf(etikett)];
  if (!name) return '';
  return `${name} ${/πληθυντικός/.test(etikett) ? 'Plural' : 'Singular'}`;
}

/** Die Wörter der Lösung in der Reihenfolge von `luecke`. */
export const solutionWords = (satz) => wordsOf(satz.luecke);

/** Ist die Reihenfolge (Liste von Wörtern) die Lösung oder eine der Alternativen? Wort für Wort, exakt. */
export function checkOrder(satz, words) {
  return [satz.luecke, ...(satz.alternativen ?? [])].some((ok) => {
    const target = wordsOf(ok);
    return target.length === words.length && target.every((w, i) => w === words[i]);
  });
}

/**
 * Die Wörter von `luecke` gemischt (rng liefert Zahlen in [0, 1)). Das Ergebnis ist nie eine richtige
 * Reihenfolge, solange eine falsche möglich ist (mindestens zwei verschiedene Wörter).
 */
export function shuffleWords(satz, rng) {
  const out = solutionWords(satz);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  for (let turn = 1; turn < out.length && checkOrder(satz, out); turn++) out.push(out.shift());
  // Every rotation can be an accepted order: then swap pairs until the order is wrong.
  for (let i = 0; i < out.length && checkOrder(satz, out); i++) {
    for (let j = i + 1; j < out.length && checkOrder(satz, out); j++) {
      [out[i], out[j]] = [out[j], out[i]];
      if (checkOrder(satz, out)) [out[i], out[j]] = [out[j], out[i]];
    }
  }
  return out;
}
