// Lückensatz-Übungen (Fälle, Adjektive und die Grammatikübungen): Übersicht und Runde. Satzdaten werden nur
// mit textContent geschrieben. Alle Übungen nutzen dieselbe Ansicht; die Beschreibung aus grammatik.js legt
// Titel, Art, Spalten und Ansichtsnamen fest.
import { app, commit, navigate, onLeave } from '../main.js';
import { localDate, rate } from '../scheduler.js';
import { touchDay } from '../store.js';
import {
  buildCaseRound, caseItems, caseRoundCounts, fullSentence, gapText, GAP, splitOption, optionParts, germanCaseName,
  shuffleWords, checkOrder,
} from '../faelle.js';
import { withSpeaker, TURN_GUARD_MS } from './modes.js';
import { stat, progress, renderSummary } from './roundparts.js';
import { el, button, count, errorLine, ignoreEarlyTaps } from './dom.js';
import { REGELN } from '../regeln.js';

let cround = null;
const BACK_TEXT = 'Πίσω στη γραμματική';

// Sätze und Ladefehler einer Übung.
const dataOf = (ex) => app.uebungen[ex.key] ?? { saetze: [], fehler: [] };

function loadError(ex) {
  const [first] = dataOf(ex).fehler;
  return first ? errorLine(ex.loadErrorText, first.grund) : null;
}

// Erklärung der Deklination (Griechisch, die deutschen Begriffe in Klammern).
const DECLENSION_TEXT = {
  schwach: 'Ασθενής κλίση (schwach): μετά από der/die/das',
  gemischt: 'Μικτή κλίση (gemischt): μετά από ein/kein/mein',
  stark: 'Ισχυρή κλίση (stark): χωρίς άρθρο',
};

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

/** Startseite einer Übung. */
export function renderOverview(ex, container) {
  container.append(el('h1', null, ex.title));
  const error = loadError(ex);
  if (error) {
    container.append(
      error,
      button(BACK_TEXT, 'secondary big', () => navigate('grammatik')),
    );
    return;
  }
  const today = localDate(new Date());
  const sentences = dataOf(ex).saetze;
  const items = caseItems(sentences, app.state);
  const { next, fresh, due, moreDue } = caseRoundCounts(sentences, app.state, today);
  const stats = el('div', 'stats verb-stats');
  stats.append(stat(next - fresh, 'για επανάληψη'), stat(fresh, fresh === 1 ? 'νέα' : 'νέες'));
  container.append(el('p', 'verb-next', `Επόμενος γύρος: ${count(next, 'άσκηση', 'ασκήσεις')}`), stats);
  if (moreDue) container.append(el('p', 'muted verb-due-total', `${due} συνολικά για επανάληψη`));

  const actions = el('div', 'actions');
  const start = button('Ξεκίνα τον γύρο', 'primary big', () => navigate(ex.roundView));
  if (items.length === 0) {
    start.disabled = true;
    actions.append(el('p', 'muted center', 'Δεν υπάρχουν προτάσεις για αυτό το επίπεδο.'));
  } else if (next === 0) {
    start.disabled = true;
    actions.append(el('p', 'muted center', 'Για σήμερα τελείωσες.'));
  }
  actions.append(start, button(BACK_TEXT, 'secondary big', () => navigate('grammatik')));
  const rule = ruleBox(ex);
  if (rule) container.append(rule);
  container.append(actions);
}

// „Ποιος είναι ο κανόνας;“: die Regel der Übung zum Aufklappen (Tabelle, Merksätze, Beispiele).
function ruleBox(ex) {
  const regel = REGELN[ex.key];
  if (!regel) return null;
  const box = el('details', 'rule');
  box.append(el('summary', null, 'Ποιος είναι ο κανόνας;'), el('p', null, regel.kurz));
  if (regel.tabelle) {
    const table = el('table', 'rule-table');
    const head = el('tr');
    head.append(...regel.tabelle.kopf.map((text) => el('th', null, text)));
    table.append(head);
    for (const zeile of regel.tabelle.zeilen) {
      const row = el('tr');
      row.append(el('th', null, zeile[0]), ...zeile.slice(1).map((text) => el('td', null, text)));
      table.append(row);
    }
    const wrap = el('div', 'rule-table-wrap');
    wrap.append(table);
    box.append(wrap);
  }
  const list = el('ul', 'rule-points');
  list.append(...regel.punkte.map((text) => el('li', null, text)));
  box.append(list);
  for (const beispiel of regel.beispiele) {
    const line = el('p', 'rule-example');
    line.append(withLang(el('span', 'rule-example-de', beispiel.de), 'de'), el('span', 'rule-example-el', beispiel.el));
    box.append(line);
  }
  return box;
}

// ---------------------------------------------------------------------------------------
// Runde

export function renderRound(ex, container) {
  const today = localDate(new Date());
  const tasks = loadError(ex) ? [] : buildCaseRound(dataOf(ex).saetze, app.state, today);
  if (tasks.length === 0) {
    cround = null;
    container.append(
      el('p', 'placeholder', 'Σήμερα δεν έχεις προτάσεις για επανάληψη και δεν υπάρχουν άλλες νέες.'),
      button('Πίσω', 'primary big', () => navigate(ex.view)),
    );
    return;
  }
  if (!commit(touchDay(app.state, today))) return; // another tab saved: home is shown
  cround = {
    ex,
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
  renderTask(box, r.ex, item.satz, (rating) => finishTask(r, item, rating));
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
      button('Άλλος ένας γύρος', 'secondary big', () => navigate(r.ex.roundView)),
      button('Τέλος', 'primary big', () => navigate(r.ex.view)),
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

// One column of buttons (articles, noun forms or adjective forms); one of them can be picked, and changed.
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

// The labels shown after checking: the etikett (Greek) and, where the exercise wants them, the German
// case name and the declension line.
function resolutionLabel(ex, satz) {
  const label = el('div', 'case-label');
  label.append(withLang(el('p', 'muted', satz.etikett), 'el'));
  const german = ex.fallname ? germanCaseName(satz.etikett) : '';
  if (german) label.append(withLang(el('p', 'muted case-label-de', german), 'de'));
  if (ex.deklination && DECLENSION_TEXT[satz.deklination]) {
    label.append(withLang(el('p', 'muted', DECLENSION_TEXT[satz.deklination]), 'el'));
  }
  return label;
}

function verdictNode(right) {
  const verdict = el('p', `feedback-title ${right ? 'good' : 'bad'}`, right ? 'Σωστό' : 'Λάθος');
  verdict.setAttribute('role', 'status');
  return verdict;
}

// "Συνέχεια" takes the place of "Έλεγχος": the second tap of a double tap is ignored.
const continueButton = (done, rating) => button('Συνέχεια', 'primary', ignoreEarlyTaps(() => done(rating), TURN_GUARD_MS));

function renderTask(container, ex, satz, done) {
  if (ex.art === 'bauen') renderBuildTask(container, ex, satz, done);
  else renderChoiceTask(container, ex, satz, done);
}

// Sentence with a gap and the Greek translation; returns the parts the task changes later.
function taskShell(container, satz) {
  const body = el('div', 'step-body');
  const answers = el('div', 'step-answers');
  container.append(body, answers);
  const sentenceBox = el('div', 'case-sentence-box');
  const open = sentenceNode(satz, '', false);
  sentenceBox.append(open.line);
  body.append(sentenceBox, withLang(el('p', 'case-el', satz.el), 'el'));
  return { body, answers, sentenceBox, open };
}

// The solved sentence with the speaker button, in place of the open one.
function showSolvedSentence(sentenceBox, satz) {
  sentenceBox.replaceChildren(withSpeaker(sentenceNode(satz, gapText(satz), true).line, fullSentence(satz)));
}

// Picking from options: one column per entry of ex.spalten (two columns split article and noun).
function renderChoiceTask(container, ex, satz, done) {
  const { body, answers, sentenceBox, open } = taskShell(container, satz);
  const split = ex.spalten.length === 2;
  const parts = split ? optionParts(satz) : null;
  const solutions = split ? Object.values(splitOption(satz.luecke)) : [satz.luecke];
  let checked = false;
  const check = button('Έλεγχος', 'primary', evaluate);
  check.disabled = true;
  const update = () => {
    open.gap.textContent = columns.map((c) => c.picked()).filter(Boolean).join(' ');
    check.disabled = !columns.every((c) => c.picked());
  };
  const columns = split
    ? [pickColumn(ex.spalten[0], shuffle(parts.artikel), update), pickColumn(ex.spalten[1], shuffle(parts.nomen), update)]
    : [pickColumn(ex.spalten[0], shuffle(satz.optionen), update)];
  const grid = el('div', split ? 'case-cols' : 'case-cols single');
  grid.append(...columns.map((c) => c.col));
  answers.append(grid, check);

  function evaluate() {
    if (checked || !columns.every((c) => c.picked())) return;
    checked = true;
    const right = columns.every((c, i) => c.picked() === solutions[i]);
    columns.forEach((c, i) => c.resolve(solutions[i]));
    showSolvedSentence(sentenceBox, satz);
    body.append(verdictNode(right), resolutionLabel(ex, satz));
    check.replaceWith(continueButton(done, right ? 'gewusst' : 'nicht'));
  }
}

// Putting words in order: tap a word to append it to the answer, tap it in the answer to take it back.
function renderBuildTask(container, ex, satz, done) {
  const { body, answers, sentenceBox, open } = taskShell(container, satz);
  const words = shuffleWords(satz, Math.random);
  const hint = el('p', 'instruction', 'Πάτα τις λέξεις με τη σωστή σειρά.');
  const line = el('div', 'build-line');
  line.setAttribute('aria-label', 'Η απάντησή σου');
  const pool = el('div', 'build-pool');
  body.append(hint, line, pool);

  const placed = []; // indices into words, in answer order
  let checked = false;
  const wordTile = (text, onTap) => {
    const b = el('button', 'tile word', text);
    b.type = 'button';
    b.lang = 'de';
    b.addEventListener('click', onTap);
    return b;
  };
  const poolTiles = words.map((text, i) => wordTile(text, () => place(i)));
  pool.append(...poolTiles);
  const check = button('Έλεγχος', 'primary', evaluate);
  check.disabled = true;
  answers.append(check);

  function redraw() {
    line.replaceChildren(...placed.map((i, pos) => wordTile(words[i], () => takeBack(pos))));
    poolTiles.forEach((b, i) => {
      const used = placed.includes(i);
      b.disabled = used;
      b.classList.toggle('used', used);
    });
    open.gap.textContent = placed.map((i) => words[i]).join(' ');
    check.disabled = placed.length !== words.length;
  }
  function place(i) {
    if (checked || placed.includes(i)) return;
    placed.push(i);
    redraw();
  }
  function takeBack(pos) {
    if (checked) return;
    placed.splice(pos, 1);
    redraw();
  }
  function evaluate() {
    if (checked || placed.length !== words.length) return;
    checked = true;
    const answer = placed.map((i) => words[i]);
    const right = checkOrder(satz, answer);
    hint.remove();
    pool.remove();
    // A right answer in another accepted order is shown as the learner built it.
    showSolvedSentence(sentenceBox, right ? { ...satz, luecke: answer.join(' ') } : satz);
    body.append(verdictNode(right));
    if (right) {
      line.remove();
    } else {
      for (const b of line.children) b.disabled = true;
      line.classList.add('bad');
      body.append(line);
    }
    body.append(resolutionLabel(ex, satz));
    check.replaceWith(continueButton(done, right ? 'gewusst' : 'nicht'));
  }
}
