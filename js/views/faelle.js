// Fälle: Lückensätze, Übersicht und Runde. Satzdaten werden nur mit textContent geschrieben.
import { app, commit, navigate, onLeave } from '../main.js';
import { localDate, rate } from '../scheduler.js';
import { touchDay } from '../store.js';
import {
  buildCaseRound, caseItems, caseRoundCounts, fullSentence, gapText, GAP, splitOption, optionParts, germanCaseName,
} from '../faelle.js';
import { withSpeaker, TURN_GUARD_MS } from './modes.js';
import { stat, progress, renderSummary } from './roundparts.js';
import { el, button, count, errorLine, ignoreEarlyTaps } from './dom.js';

let cround = null;

export function caseLoadError() {
  const [first] = app.faelleFehler;
  return first ? errorLine('Οι ασκήσεις για τις πτώσεις δεν φορτώθηκαν.', first.grund) : null;
}

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function withLang(node, lang) {
  node.lang = lang;
  return node;
}

/** Startseite der Fälle. */
export function renderCases(container) {
  container.append(el('h1', null, 'Πτώσεις'));
  const error = caseLoadError();
  if (error) {
    container.append(
      error,
      button('Πίσω στα ρήματα', 'secondary big', () => navigate('verbs')),
    );
    return;
  }
  const today = localDate(new Date());
  const items = caseItems(app.faelle, app.state);
  const { next, fresh, due, moreDue } = caseRoundCounts(app.faelle, app.state, today);
  const stats = el('div', 'stats verb-stats');
  stats.append(stat(next - fresh, 'για επανάληψη'), stat(fresh, fresh === 1 ? 'νέα' : 'νέες'));
  container.append(el('p', 'verb-next', `Επόμενος γύρος: ${count(next, 'άσκηση', 'ασκήσεις')}`), stats);
  if (moreDue) container.append(el('p', 'muted verb-due-total', `${due} συνολικά για επανάληψη`));

  const actions = el('div', 'actions');
  const start = button('Ξεκίνα τον γύρο', 'primary big', () => navigate('faelleround'));
  if (items.length === 0) {
    start.disabled = true;
    actions.append(el('p', 'muted center', 'Δεν υπάρχουν προτάσεις για αυτό το επίπεδο.'));
  } else if (next === 0) {
    start.disabled = true;
    actions.append(el('p', 'muted center', 'Για σήμερα τελείωσες.'));
  }
  actions.append(start, button('Πίσω στα ρήματα', 'secondary big', () => navigate('verbs')));
  container.append(actions);
}

// ---------------------------------------------------------------------------------------
// Runde

export function renderCaseRound(container) {
  const today = localDate(new Date());
  const tasks = caseLoadError() ? [] : buildCaseRound(app.faelle, app.state, today);
  if (tasks.length === 0) {
    cround = null;
    container.append(
      el('p', 'placeholder', 'Σήμερα δεν έχεις προτάσεις για επανάληψη και δεν υπάρχουν άλλες νέες.'),
      button('Πίσω', 'primary big', () => navigate('faelle')),
    );
    return;
  }
  if (!commit(touchDay(app.state, today))) return; // another tab saved: home is shown
  cround = {
    container,
    tasks,
    index: 0,
    counts: { gewusst: 0, nicht: 0 },
    undo: null, // snapshot taken before the last rated task
  };
  const current = cround;
  onLeave(() => {
    if (cround === current) cround = null;
  });
  showTask(cround);
}

const undoOf = (r) => (r.undo ? () => undoLastTask(r) : null);

function showTask(r) {
  if (cround !== r) return; // the user has left this round
  r.container.replaceChildren();
  window.scrollTo(0, 0);
  if (r.index >= r.tasks.length) {
    showSummary(r);
    return;
  }
  const item = r.tasks[r.index];
  const box = el('div', 'step verb-task');
  r.container.append(progress('Άσκηση', r.index, r.tasks.length, undoOf(r)), box);
  renderCaseTask(box, item.satz, (rating) => finishTask(r, item, rating));
}

function finishTask(r, item, rating) {
  if (cround !== r) return;
  const today = localDate(new Date());
  r.undo = { index: r.index, key: item.key, entry: app.state.cards[item.key], counts: { ...r.counts } };
  const cards = { ...app.state.cards, [item.key]: rate(app.state.cards[item.key], rating, today) };
  if (!commit({ ...app.state, cards })) return; // another tab saved: home is shown
  r.counts[rating] += 1;
  r.index += 1;
  showTask(r);
}

// Puts the learning state and the round back to the moment before the last rated task.
function undoLastTask(r) {
  const snap = r.undo;
  if (!snap) return;
  const cards = { ...app.state.cards };
  if (snap.entry === undefined) delete cards[snap.key];
  else cards[snap.key] = snap.entry;
  if (!commit({ ...app.state, cards })) return; // another tab saved: home is shown
  cround = r; // the summary may already have closed the round
  Object.assign(r, { index: snap.index, counts: snap.counts, undo: null });
  showTask(r);
}

function showSummary(r) {
  const { counts } = r;
  renderSummary(r.container, {
    onUndo: undoOf(r),
    rows: [
      ['Ασκήσεις', r.tasks.length],
      ['Τις ήξερες', counts.gewusst],
      ['Δεν τις ήξερες', counts.nicht],
    ],
    actions: [
      button('Άλλος ένας γύρος', 'secondary big', () => navigate('faelleround')),
      button('Τέλος', 'primary big', () => navigate('faelle')),
    ],
  });
  cround = null;
}

// ---------------------------------------------------------------------------------------
// Eine Aufgabe: Satz mit Lücke, Optionen, danach Auflösung.

// The gap shows what is picked so far; after checking it shows the solution.
function sentenceNode(satz, gapContent, filled) {
  const [before, after] = satz.de.split(GAP);
  const line = withLang(el('p', 'case-sentence'), 'de');
  const gap = el('span', filled ? 'case-gap filled' : 'case-gap', gapContent);
  line.append(document.createTextNode(before), gap, document.createTextNode(after));
  return { line, gap };
}

// One column of buttons (articles or noun forms); one of them can be picked, and changed.
function pickColumn(title, values, onChange) {
  const col = el('div', 'case-col');
  col.append(el('p', 'case-col-title', title));
  let picked = null;
  const buttons = values.map((value) => {
    const b = el('button', 'choice', value);
    b.type = 'button';
    b.lang = 'de';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      picked = value;
      for (const other of buttons) {
        other.classList.toggle('selected', other === b);
        other.setAttribute('aria-pressed', String(other === b));
      }
      onChange();
    });
    col.append(b);
    return b;
  });
  return {
    col,
    picked: () => picked,
    // Locks the column: the right value turns green, a wrong pick red.
    resolve(solution) {
      buttons.forEach((b, i) => {
        b.disabled = true;
        b.classList.remove('selected');
        if (values[i] === solution) b.classList.add('correct');
        else if (values[i] === picked) b.classList.add('wrong');
      });
    },
  };
}

function renderCaseTask(container, satz, done) {
  const body = el('div', 'step-body');
  const answers = el('div', 'step-answers');
  container.append(body, answers);

  const sentenceBox = el('div', 'case-sentence-box');
  const open = sentenceNode(satz, '', false);
  sentenceBox.append(open.line);
  body.append(sentenceBox, withLang(el('p', 'case-el', satz.el), 'el'));

  const parts = optionParts(satz);
  const solution = splitOption(satz.luecke);
  let checked = false;
  const check = button('Έλεγχος', 'primary', evaluate);
  check.disabled = true;
  const update = () => {
    open.gap.textContent = [artikel.picked(), nomen.picked()].filter(Boolean).join(' ');
    check.disabled = !(artikel.picked() && nomen.picked());
  };
  const artikel = pickColumn('Άρθρο', shuffle(parts.artikel), update);
  const nomen = pickColumn('Ουσιαστικό', shuffle(parts.nomen), update);
  const grid = el('div', 'case-cols');
  grid.append(artikel.col, nomen.col);
  answers.append(grid, check);

  function evaluate() {
    if (checked || !artikel.picked() || !nomen.picked()) return;
    checked = true;
    const right = artikel.picked() === solution.artikel && nomen.picked() === solution.nomen;
    artikel.resolve(solution.artikel);
    nomen.resolve(solution.nomen);
    sentenceBox.replaceChildren(withSpeaker(sentenceNode(satz, gapText(satz), true).line, fullSentence(satz)));
    // The case in Greek and, on its own line, in German (German text keeps its larger size).
    const label = el('div', 'case-label');
    label.append(withLang(el('p', 'muted', satz.etikett), 'el'));
    const german = germanCaseName(satz.etikett);
    if (german) label.append(withLang(el('p', 'muted case-label-de', german), 'de'));
    const verdict = el('p', `feedback-title ${right ? 'good' : 'bad'}`, right ? 'Σωστό' : 'Λάθος');
    verdict.setAttribute('role', 'status');
    body.append(verdict, label);
    const rating = right ? 'gewusst' : 'nicht';
    // "Συνέχεια" takes the place of "Έλεγχος": the second tap of a double tap is ignored.
    check.replaceWith(button('Συνέχεια', 'primary', ignoreEarlyTaps(() => done(rating), TURN_GUARD_MS)));
  }
}
