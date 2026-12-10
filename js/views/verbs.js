// Verb drill: overview and a round in one of three ways (sprechen, schreiben, aufdecken).
// The printable list lives in verblist.js. Verb data is only ever written with textContent.
import { app, commit, navigate, onLeave } from '../main.js';
import { localDate, rate, isDue } from '../scheduler.js';
import { touchDay } from '../store.js';
import { verbItems, buildVerbRound, checkForm, matchSpoken, rateForms } from '../verbs.js';
import { markDifferences } from '../normalize.js';
import { germanText, withSpeaker, RATING_BUTTONS, TURN_GUARD_MS } from './modes.js';
import { stat, progress, renderSummary } from './roundparts.js';
import { el, button, count, errorLine, ignoreEarlyTaps, withGerman } from './dom.js';

const MODES = [
  { key: 'sprechen', label: 'Προφορικά' },
  { key: 'schreiben', label: 'Γραπτά' },
  { key: 'aufdecken', label: 'Νοερά' },
];
const TYPED_FEEDBACK_MS = 1100;
const SPEAK_HINT = 'Πάτα το μικρόφωνο στο γερμανικό πληκτρολόγιο και πες όλους τους τύπους με τη σειρά.';
const KEYBOARD_QUESTION = 'Πώς βάζω γερμανικό πληκτρολόγιο;';
const KEYBOARD_HELP = 'Στο iPhone: Ρυθμίσεις › Γενικά › Πληκτρολόγιο › Πληκτρολόγια › Προσθήκη νέου πληκτρολογίου › Γερμανικά. '
  + 'Στην ίδια σελίδα άνοιξε την «Ενεργοποίηση υπαγόρευσης», αλλιώς δεν εμφανίζεται το μικρόφωνο. '
  + 'Μετά αλλάζεις πληκτρολόγιο με το κουμπί της υδρογείου, κάτω αριστερά. Τότε η υπαγόρευση καταλαβαίνει γερμανικά.';
const KEYBOARD_HELP_ANDROID = 'Στο Android (Gboard): πάτα το γρανάζι πάνω στο πληκτρολόγιο › Γλώσσες › Προσθήκη πληκτρολογίου › Γερμανικά. '
  + 'Αλλάζεις γλώσσα με το κουμπί της υδρογείου ή κρατώντας πατημένο το πλήκτρο διαστήματος. Το μικρόφωνο είναι πάνω δεξιά στο πληκτρολόγιο.';
const MIC_BROKEN_TEXT = 'Η αναγνώριση φωνής του προγράμματος περιήγησης δεν λειτουργεί εδώ. Χρησιμοποίησε το μικρόφωνο του πληκτρολογίου.';
const NOTHING_HEARD_TEXT = 'Δεν ακούστηκε τίποτα. Δοκίμασε ξανά.';

let vround = null;
let micBroken = false; // set once the browser's speech recognition failed; lasts for the session
// One recogniser for the whole visit: iOS stops delivering results once a second one is made.
let recognizer = null;
let recognition = null; // the recogniser while a session belongs to the task on screen
let recSession = 0; // counts sessions; handlers of an older session do nothing
let recRunning = false; // between start() and the browser's end event
let writeTimer = null; // pending move to the next person in Schreiben

const ratingLabel = (rating) => RATING_BUTTONS.find((b) => b.rating === rating).label;
const splitVariants = (text) => text.split(' / ').map((v) => v.trim()).filter(Boolean);
const sameText = (a, b) => a.trim().toLowerCase().replace(/\s+/g, ' ') === b.trim().toLowerCase().replace(/\s+/g, ' ');

function german(tag, className, text) {
  const node = el(tag, className, text);
  node.lang = 'de';
  return node;
}

/** The load error of verben.json as an error line (technical reason folded away), or null. */
export function verbLoadError() {
  const [first] = app.verbFehler;
  return first ? errorLine('Τα ρήματα δεν φορτώθηκαν.', first.grund) : null;
}

/**
 * Sizes for the start pages: `next` tasks in the next round (of them `fresh` new ones) and
 * `due`, all verb/tense combinations due today (a round takes only part of them).
 */
export function verbRoundCounts(today) {
  const { cards } = app.state;
  const next = buildVerbRound(app.verbs, app.state, today, {});
  const due = verbItems(app.verbs, app.state).filter((it) => cards[it.key] && isDue(cards[it.key], today)).length;
  const fresh = next.filter((it) => !cards[it.key]).length;
  // The round leaves some due combinations for later: the total is worth showing.
  const moreDue = due > next.length - fresh;
  return { next: next.length, fresh, due, moreDue };
}

function modeChooser() {
  const box = el('section', 'setting');
  box.append(el('h2', null, 'Τρόπος'));
  const row = el('div', 'verb-modes');
  const buttons = MODES.map(({ key, label }) => {
    const b = button(label, 'level', () => {
      commit({ ...app.state, settings: { ...app.state.settings, verbModus: key } });
      update();
    });
    b.dataset.mode = key;
    row.append(b);
    return b;
  });
  const update = () => {
    for (const b of buttons) {
      const active = b.dataset.mode === app.state.settings.verbModus;
      b.classList.toggle('active', active);
      b.setAttribute('aria-pressed', String(active));
    }
  };
  update();
  box.append(row);
  return box;
}

/** Start page of the verb drill. */
export function renderVerbs(container) {
  container.append(el('h1', null, 'Ρήματα'));
  const error = verbLoadError();
  if (error) {
    container.append(error);
    return;
  }
  const today = localDate(new Date());
  const items = verbItems(app.verbs, app.state);
  const { next, fresh, due, moreDue } = verbRoundCounts(today);
  const stats = el('div', 'stats verb-stats');
  stats.append(stat(next - fresh, 'για επανάληψη'), stat(fresh, fresh === 1 ? 'νέα' : 'νέες'));
  container.append(el('p', 'verb-next', `Επόμενος γύρος: ${count(next, 'άσκηση', 'ασκήσεις')}`), stats);
  if (moreDue) container.append(el('p', 'muted verb-due-total', `${due} συνολικά για επανάληψη`));
  container.append(modeChooser());

  const actions = el('div', 'actions');
  const start = button('Ξεκίνα τον γύρο', 'primary big', () => navigate('verbround'));
  if (items.length === 0) {
    start.disabled = true;
    actions.append(el('p', 'muted center', 'Δεν έχεις διαλέξει χρόνο ή δεν υπάρχουν ρήματα για αυτό το επίπεδο.'));
  } else if (next === 0) {
    start.disabled = true;
    actions.append(el('p', 'muted center', 'Για σήμερα τελείωσες.'));
  }
  actions.append(start, button('Όλοι οι πίνακες σε λίστα', 'secondary big', () => navigate('verblist')));
  container.append(actions);
}

// ---------------------------------------------------------------------------------------
// Round

function stopRecognition() {
  if (!recognition) return;
  const rec = recognition;
  recognition = null;
  recSession += 1;
  try {
    rec.stop(); // stop, not abort: iOS copes badly with abort
  } catch {
    // already stopped
  }
}

export function renderVerbRound(container) {
  stopRecognition();
  const today = localDate(new Date());
  const tasks = verbLoadError() ? [] : buildVerbRound(app.verbs, app.state, today, {});
  if (tasks.length === 0) {
    vround = null;
    container.append(
      el('p', 'placeholder', 'Σήμερα δεν έχεις ρήματα για επανάληψη και δεν υπάρχουν άλλα νέα.'),
      button('Πίσω', 'primary big', () => navigate('verbs')),
    );
    return;
  }
  if (!commit(touchDay(app.state, today))) return; // another tab saved: home is shown
  vround = {
    container,
    tasks,
    index: 0,
    counts: { gewusst: 0, fast: 0, nicht: 0 },
    undo: null, // snapshot taken before the last rated task
  };
  const current = vround;
  // Leaving the round (any navigation) stops the microphone and a pending Schreiben timer.
  onLeave(() => {
    stopRecognition();
    clearTimeout(writeTimer);
    writeTimer = null;
    if (vround === current) vround = null;
  });
  showTask(vround);
}

const undoOf = (r) => (r.undo ? () => undoLastTask(r) : null);

function showTask(r) {
  if (vround !== r) return; // the user has left this round
  stopRecognition();
  r.container.replaceChildren();
  window.scrollTo(0, 0);
  if (r.index >= r.tasks.length) {
    showSummary(r);
    return;
  }
  const item = r.tasks[r.index];
  const mode = app.state.settings.verbModus;
  const box = el('div', 'step verb-task');
  r.container.append(progress('Άσκηση', r.index, r.tasks.length, undoOf(r)), box);
  const done = (rating) => finishTask(r, item, rating);
  if (mode === 'sprechen') renderSpeak(box, item, done);
  else if (mode === 'schreiben') renderWrite(box, item, done, () => vround === r && box.isConnected);
  else renderReveal(box, item, done);
}

function finishTask(r, item, rating) {
  if (vround !== r) return;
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
  vround = r; // the summary may already have closed the round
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
      ['Σχεδόν', counts.fast],
      ['Δεν τις ήξερες', counts.nicht],
    ],
    actions: [
      button('Άλλος ένας γύρος', 'secondary big', () => navigate('verbround')),
      button('Τέλος', 'primary big', () => navigate('verbs')),
    ],
  });
  vround = null;
}

// ---------------------------------------------------------------------------------------
// Task parts shared by the three ways

function greek(tag, className, text) {
  const node = el(tag, className, text);
  node.lang = 'el';
  return node;
}

// Verb (German infinitive large, Greek below) and the tense name (Greek, German in brackets).
function taskHead(item, sticky) {
  const head = el('div', `verb-head${sticky ? ' sticky' : ''}`);
  head.append(
    germanText('p', 'verb-de', item.verb.de),
    greek('p', 'verb-el', item.verb.el),
    withGerman('p', 'verb-tense', item.tense.name),
  );
  return head;
}

function personsLine(tense) {
  return german('p', 'verb-persons', tense.persons.join(' · '));
}

function hintLine(verb) {
  return verb.hinweis ? el('p', 'hint verb-hint', verb.hinweis) : null;
}

// Table of all forms of the tense, one row per person, each with a speaker button.
function formsTable(item) {
  const list = el('ul', 'verb-forms');
  item.tense.persons.forEach((person, i) => {
    const row = el('li', 'verb-row');
    row.append(german('span', 'verb-person', person), germanText('span', 'verb-form', item.verb.formen[item.tense.key][i]));
    list.append(row);
  });
  return list;
}

// Correct form with the characters highlighted that differ from what was said or typed.
function markedSolution(said, solution) {
  const node = german('span', 'verb-form');
  if (!said) {
    node.textContent = solution;
  } else {
    for (const part of markDifferences(said, solution)) {
      node.append(part.diff ? el('mark', null, part.text) : document.createTextNode(part.text));
    }
  }
  return withSpeaker(node, solution);
}

// Per person: right or wrong, the correct form, and what was said or typed when it differs.
function resultTable(item, results, saidLabel) {
  const forms = item.verb.formen[item.tense.key];
  const list = el('ul', 'verb-forms results');
  item.tense.persons.forEach((person, i) => {
    const res = results[i];
    const row = el('li', `verb-row ${res.ok ? 'good' : 'bad'}`);
    const top = el('div', 'verb-row-head');
    top.append(german('span', 'verb-person', person), el('span', 'verb-verdict', res.ok ? '✓ σωστό' : '✗ λάθος'));
    const solution = el('p', 'verb-solution');
    solution.append(markedSolution(res.gesagt, res.loesung));
    const others = splitVariants(forms[i]).filter((v) => v !== res.loesung);
    if (others.length) {
      const also = el('span', 'verb-also', ' επίσης: ');
      also.append(german('span', null, others.join(', ')));
      solution.append(also);
    }
    row.append(top, solution);
    if (!sameText(res.gesagt, res.loesung)) {
      const said = el('p', 'verb-said', `${saidLabel}: `);
      said.append(res.gesagt ? german('span', 'verb-said-text', res.gesagt) : el('span', 'muted', 'τίποτα'));
      row.append(said);
    }
    list.append(row);
  });
  return list;
}

// Shown after sprechen and schreiben: results, rating, hint, "Συνέχεια".
function showResults(body, answers, item, results, saidLabel, done) {
  const rating = rateForms(results);
  const wrong = results.filter((r) => !r.ok).length;
  const box = el('div', `feedback ${rating === 'gewusst' ? 'good' : 'bad'}`);
  box.setAttribute('role', 'status');
  box.append(el('p', 'feedback-title', wrong === 0
    ? 'Όλα σωστά'
    : `${wrong} από ${results.length} λάθος, μετράει ως «${ratingLabel(rating)}»`));
  body.append(box, resultTable(item, results, saidLabel));
  const hint = hintLine(item.verb);
  if (hint) body.append(hint);
  answers.replaceChildren(button('Συνέχεια', 'primary', () => done(rating)));
}

function taskShell(container, item, sticky) {
  const body = el('div', 'step-body');
  const answers = el('div', 'step-answers');
  body.append(taskHead(item, sticky));
  container.append(body, answers);
  return { body, answers };
}

// ---------------------------------------------------------------------------------------
// Aufdecken

function renderReveal(container, item, done) {
  const { body, answers } = taskShell(container, item, false);
  const persons = personsLine(item.tense);
  body.append(persons);
  const reveal = () => {
    persons.remove();
    body.append(formsTable(item));
    const hint = hintLine(item.verb);
    if (hint) body.append(hint);
    const row = el('div', 'rating-row');
    // The ratings take the place of the reveal button: the second tap of a double tap is ignored.
    for (const { rating, label, className } of RATING_BUTTONS) {
      row.append(button(label, className, ignoreEarlyTaps(() => done(rating), TURN_GUARD_MS)));
    }
    answers.replaceChildren(row);
  };
  answers.append(button('Δείξε τους τύπους', 'primary', reveal));
}

// ---------------------------------------------------------------------------------------
// Schreiben: one person after the other in one input that stays in place.

function setInputAttributes(input) {
  input.type = 'text';
  input.lang = 'de';
  for (const [name, value] of Object.entries({
    autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', inputmode: 'text',
  })) input.setAttribute(name, value);
}

// isActive() is false once the learner has left the round; a pending timer then does nothing.
function renderWrite(container, item, done, isActive) {
  const { body, answers } = taskShell(container, item, true);
  const forms = item.verb.formen[item.tense.key];
  const persons = item.tense.persons;
  const results = [];
  let index = 0;
  let showing = false; // feedback for the last form is on screen

  // No autofocus: the keyboard would push verb and tense out of view.
  const form = el('form', 'type-form verb-write');
  form.noValidate = true;
  const label = german('label', 'type-label verb-write-person'); // the person: ich, du, ...
  const input = el('input', 'type-input');
  input.id = 'verb-input';
  label.htmlFor = input.id;
  setInputAttributes(input);
  const submit = el('button', 'primary');
  submit.type = 'submit';
  const feedback = el('div', 'verb-write-feedback');
  feedback.setAttribute('role', 'status');
  const doneList = el('ul', 'verb-forms verb-done');
  form.append(label, input, submit);
  body.append(form, feedback, doneList);

  const prepare = () => {
    label.textContent = persons[index];
    input.value = '';
    input.setAttribute('enterkeyhint', index === persons.length - 1 ? 'done' : 'next');
    submit.textContent = 'Έλεγχος';
    submit.disabled = true;
    feedback.replaceChildren();
  };

  const doneRow = (i) => {
    const res = results[i];
    const row = el('li', `verb-row ${res.ok ? 'good' : 'bad'}`);
    row.append(german('span', 'verb-person', persons[i]), german('span', 'verb-form', res.loesung),
      el('span', 'verb-verdict', res.ok ? '✓' : '✗'));
    return row;
  };

  const advance = () => {
    clearTimeout(writeTimer);
    writeTimer = null;
    if (!showing || !isActive()) return;
    showing = false;
    doneList.append(doneRow(index));
    index += 1;
    if (index < persons.length) {
      prepare();
      return;
    }
    input.blur();
    form.remove();
    feedback.remove();
    doneList.remove();
    showResults(body, answers, item, results, 'Έγραψες', done);
  };

  const check = () => {
    const value = input.value;
    if (value.trim() === '') return;
    const res = checkForm(value, forms[index]);
    results.push({ ok: res.ok, gesagt: value.trim(), loesung: res.loesung });
    showing = true;
    const line = el('p', `verb-write-line ${res.ok ? 'good' : 'bad'}`, res.ok ? 'Σωστό: ' : 'Λάθος, το σωστό είναι: ');
    line.append(markedSolution(res.ok ? '' : value, res.loesung));
    feedback.replaceChildren(line);
    submit.textContent = 'Συνέχεια';
    submit.disabled = false;
    writeTimer = setTimeout(advance, TYPED_FEEDBACK_MS);
  };

  input.addEventListener('input', () => {
    if (!showing) submit.disabled = input.value.trim() === '';
  });
  // Typing the next form while the feedback is still shown moves on at once; the
  // new character then lands in the cleared field. Deleting or other edits do not move on.
  input.addEventListener('beforeinput', (event) => {
    if (showing && String(event.inputType).startsWith('insert')) advance();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (showing) advance();
    else check();
  });

  prepare();
}

// ---------------------------------------------------------------------------------------
// Sprechen: dictation into one text field; optionally the browser's speech recognition.

function recognitionClass() {
  if (micBroken || !window.isSecureContext) return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

const MIC_LABEL = 'Μίλα στο μικρόφωνο';

function getRecognizer(Rec) {
  if (!recognizer) {
    recognizer = new Rec();
    recognizer.addEventListener('end', () => {
      recRunning = false;
    });
  }
  return recognizer;
}

// One tap records one stretch of speech (continuous mode is unreliable on iOS) and appends
// it to the field. Interim results are shown at once, because iOS often marks nothing final.
function micButton(notice, getText, setText) {
  const Rec = recognitionClass();
  if (!Rec) return null;
  const b = button(MIC_LABEL, 'secondary verb-mic', () => (recognition ? stopListening() : startListening()));
  b.setAttribute('aria-pressed', 'false');
  const setListening = (on) => {
    b.textContent = on ? 'Σταμάτα' : MIC_LABEL;
    b.setAttribute('aria-pressed', String(on));
  };
  const showNotice = (text) => {
    notice.textContent = text;
    notice.hidden = false;
  };
  const fail = () => {
    micBroken = true;
    recognition = null;
    recSession += 1;
    b.remove();
    showNotice(MIC_BROKEN_TEXT);
  };
  const finish = (my, heard) => {
    if (my !== recSession) return;
    recognition = null;
    recSession += 1;
    if (!b.isConnected) return;
    setListening(false);
    if (!heard) showNotice(NOTHING_HEARD_TEXT);
  };
  let heard = false;
  function stopListening() {
    const rec = recognition;
    const my = recSession;
    try {
      rec?.stop();
    } catch {
      // already ended
    }
    // iOS sometimes never sends the end event: free the button anyway.
    setTimeout(() => {
      if (my !== recSession) return;
      try {
        rec?.abort();
      } catch {
        // already ended
      }
      recRunning = false;
      finish(my, heard);
    }, 1500);
  }
  function startListening() {
    let rec;
    try {
      rec = getRecognizer(Rec);
    } catch {
      fail();
      return;
    }
    recSession += 1;
    const my = recSession;
    const base = getText().trim();
    heard = false;
    recognition = rec;
    notice.hidden = true;
    setListening(true);
    const begin = () => {
      if (my !== recSession) return;
      // Handlers are set only now, so a winding-down session cannot end this one.
      rec.onresult = (event) => {
        if (my !== recSession) return;
        let said = '';
        for (let i = 0; i < event.results.length; i++) said += ` ${event.results[i][0].transcript}`;
        said = said.trim();
        if (!said) return;
        heard = true;
        setText(base ? `${base} ${said}` : said);
      };
      rec.onerror = (event) => {
        if (my !== recSession) return;
        const error = event?.error;
        // Nothing heard or stopped: the recognition itself works; the end event follows.
        if (error === 'no-speech' || error === 'aborted') return;
        fail();
      };
      rec.onend = () => finish(my, heard);
      try {
        rec.lang = 'de-DE';
        rec.continuous = false;
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        rec.start();
        recRunning = true;
      } catch {
        fail();
      }
    };
    if (recRunning) {
      // The last session is still winding down: end it first, then start.
      try {
        rec.abort();
      } catch {
        // already ended
      }
      recRunning = false;
      setTimeout(begin, 400);
    } else {
      begin();
    }
  }
  return b;
}

// Folded help: how to get the German keyboard (and with it German dictation) on iPhone and Android.
function keyboardHelp() {
  const box = el('details', 'keyboard-help');
  box.append(el('summary', null, KEYBOARD_QUESTION), el('p', null, KEYBOARD_HELP), el('p', null, KEYBOARD_HELP_ANDROID));
  return box;
}

function renderSpeak(container, item, done) {
  const { body, answers } = taskShell(container, item, false);
  const forms = item.verb.formen[item.tense.key];
  body.append(personsLine(item.tense));
  const hint = el('label', 'instruction verb-speak-hint', SPEAK_HINT);
  const area = el('textarea', 'verb-speak');
  area.id = 'verb-speak';
  hint.htmlFor = area.id;
  area.lang = 'de';
  area.rows = 4;
  for (const [name, value] of Object.entries({
    autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false',
  })) area.setAttribute(name, value);
  const notice = el('p', 'verb-mic-notice');
  notice.setAttribute('role', 'status');
  notice.hidden = true;
  const check = button('Έλεγχος', 'primary', evaluate);
  check.disabled = true;
  const update = () => {
    check.disabled = area.value.trim() === '';
  };
  area.addEventListener('input', update);
  const mic = micButton(notice, () => area.value, (text) => {
    area.value = text;
    update();
  });
  body.append(hint, keyboardHelp(), area, notice);
  if (mic) body.append(mic);
  answers.append(check);

  function evaluate() {
    if (area.value.trim() === '') return;
    stopRecognition();
    area.readOnly = true;
    area.blur();
    mic?.remove();
    const results = matchSpoken(area.value, forms);
    showResults(body, answers, item, results, 'Είπες', done);
  }
}
