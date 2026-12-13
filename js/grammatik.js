// Die Liste der Grammatikübungen (Beschreibungen) und das gemeinsame Laden. Rein, ohne DOM.
// Eine Beschreibung legt fest, was eine Übung von den anderen unterscheidet; die Ansicht und die
// Rundenfunktionen sind für alle gleich.
import {
  validateCases, validateAdjectives, validateExercise, choiceKind, buildKind, loadSentences, caseRoundCounts,
} from './faelle.js';

/**
 * art: 'luecke' (Artikel und Nomen bzw. ein Adjektiv), 'wahl' (eine Spalte) oder 'bauen' (Wörter ordnen).
 * spalten: Spaltentitel der Aufgabe; zwei Titel heißen zwei Spalten (Artikel und Nomen der Optionen).
 * fallname / deklination: ob nach dem Prüfen der deutsche Fallname bzw. die Deklinationszeile erscheint.
 */
const wahl = (key, name, idForm, title, spalte, view) => ({
  key,
  name,
  datei: `g-${key}.json`,
  title,
  art: 'wahl',
  spalten: [spalte],
  fallname: false,
  deklination: false,
  view: `g-${view}`,
  roundView: `g-${view}-round`,
  loadErrorText: 'Οι ασκήσεις δεν φορτώθηκαν.',
  validate: (data) => validateExercise(data, choiceKind(new RegExp(`^${idForm.slice(0, 2)}-\\d{4}$`), idForm), name),
});

/** Zu welchem Niveau eine Übung gehört (nur Anzeige; sichtbar sind die Übungen auf jeder Stufe). */
export const NIVEAU = {
  faelle: 'A1–A2', adjektive: 'A2', begleiter: 'A2', perfekt: 'A1–A2', wechsel: 'A2', pronomen: 'A1–A2',
  komparativ: 'A2', konnektoren: 'A1–B1', verbpraep: 'A2–B1', wortstellung: 'A2–B1',
};

export const EXERCISES = [
  {
    key: 'faelle',
    name: 'Fälle',
    datei: 'faelle.json',
    title: 'Πτώσεις',
    art: 'luecke',
    spalten: ['Άρθρο', 'Ουσιαστικό'],
    fallname: true,
    deklination: false,
    view: 'faelle',
    roundView: 'faelleround',
    loadErrorText: 'Οι ασκήσεις για τις πτώσεις δεν φορτώθηκαν.',
    validate: validateCases,
  },
  {
    key: 'adjektive',
    name: 'Adjektive',
    datei: 'adjektive.json',
    title: 'Επίθετα',
    art: 'luecke',
    spalten: ['Επίθετο'],
    fallname: true,
    deklination: true,
    view: 'adjektive',
    roundView: 'adjektivround',
    loadErrorText: 'Οι ασκήσεις για τα επίθετα δεν φορτώθηκαν.',
    validate: validateAdjectives,
  },
  {
    // Begleitwort und Adjektiv zusammen: zwei Spalten wie bei den Fällen, die Optionen sind je zwei Wörter.
    ...wahl('begleiter', 'Begleitwort und Adjektiv', 'ba-0001', 'Άρθρο και επίθετο μαζί', 'Άρθρο ή κτητικό', 'begleiter'),
    spalten: ['Άρθρο ή κτητικό', 'Επίθετο'],
    fallname: true,
  },
  wahl('perfekt', 'Perfekt', 'pf-0001', 'Παρακείμενος: haben ή sein', 'Βοηθητικό ρήμα', 'perfekt'),
  wahl('wechsel', 'Wechselpräpositionen', 'wp-0001', 'Προθέσεις: πού ή προς τα πού', 'Άρθρο', 'wechsel'),
  wahl('pronomen', 'Personalpronomen', 'pr-0001', 'Προσωπικές αντωνυμίες', 'Αντωνυμία', 'pronomen'),
  wahl('komparativ', 'Komparativ und Superlativ', 'ko-0001', 'Συγκριτικός και υπερθετικός', 'Τύπος', 'komparativ'),
  wahl('konnektoren', 'Konnektoren', 'kn-0001', 'Σύνδεσμοι', 'Σύνδεσμος', 'konnektoren'),
  wahl('verbpraep', 'Verben mit Präposition', 'vp-0001', 'Ρήματα με πρόθεση', 'Πρόθεση', 'verbpraep'),
  {
    key: 'wortstellung',
    name: 'Wortstellung',
    datei: 'g-wortstellung.json',
    title: 'Σειρά των λέξεων',
    art: 'bauen',
    spalten: [],
    fallname: false,
    deklination: false,
    view: 'g-wortstellung',
    roundView: 'g-wortstellung-round',
    loadErrorText: 'Οι ασκήσεις δεν φορτώθηκαν.',
    validate: (data) => validateExercise(data, buildKind(/^ws-\d{4}$/, 'ws-0001'), 'Wortstellung'),
  },
];

/** Die leere Ablage der Übungen: für jede Übung keine Sätze und keine Fehler. */
export const emptyExercises = () => Object.fromEntries(EXERCISES.map((ex) => [ex.key, { saetze: [], fehler: [] }]));

/** Lädt alle Übungen parallel. Wirft nie; eine fehlende oder ungültige Datei trifft nur ihre Übung. */
export async function loadExercises(fetchJson) {
  const results = await Promise.all(EXERCISES.map((ex) => loadSentences(fetchJson, ex.datei, ex.validate)));
  return Object.fromEntries(EXERCISES.map((ex, i) => [ex.key, results[i]]));
}

/** Zahl der fälligen Aufgaben über alle Übungen (mit Stufenfilter). */
export function grammarDue(exercises, state, today) {
  return EXERCISES.reduce((sum, ex) => sum + caseRoundCounts(exercises[ex.key]?.saetze ?? [], state, today).due, 0);
}
