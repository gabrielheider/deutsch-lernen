// Game modes. renderStep draws one step of a round and reports its ratings through onDone.
// Card data is only ever written with textContent: deck files may be edited by hand.
import { app, commit } from '../main.js';
import { toggleMarked } from '../store.js';
import { pickDistractors, shuffleTokens, checkSentence, cardsOverlap } from '../session.js';
import { checkAnswer, markDifferences } from '../normalize.js';
import { germanVoiceAvailable, speak } from '../speech.js';
import { el, button, ignoreEarlyTaps } from './dom.js';

// Buttons that appear where the learner just tapped ignore taps for this long.
export const TURN_GUARD_MS = 350;

export const RATING_BUTTONS = [
  { rating: 'nicht', label: 'Δεν το ήξερα', className: 'rate-nicht' },
  { rating: 'fast', label: 'Σχεδόν', className: 'rate-fast' },
  { rating: 'gewusst', label: 'Το ήξερα', className: 'rate-gewusst' },
];

const MISMATCH_MS = 700;

// Text node that is marked as German (lang="de") when it shows the German side.
function sideText(tag, className, text, german) {
  const node = el(tag, className, text);
  if (german) node.lang = 'de';
  return node;
}

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function speakerIcon() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', 'M4 9v6h4l5 4V5L8 9H4zm12.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z');
  path.setAttribute('fill', 'currentColor');
  svg.append(path);
  return svg;
}

// Appends a speaker button to `node`. It only appears when sound is on and a German voice exists.
export function withSpeaker(node, text) {
  const b = el('button', 'speak');
  b.type = 'button';
  b.setAttribute('aria-label', 'Άκου');
  b.hidden = true;
  b.append(speakerIcon());
  b.addEventListener('click', (event) => {
    event.stopPropagation(); // the speaker may sit on a card that turns when tapped
    speak(text);
  });
  b.addEventListener('keydown', (event) => event.stopPropagation());
  germanVoiceAvailable().then((available) => {
    b.hidden = !(available && app.state.settings.ton);
  });
  node.append(b);
  return node;
}

// German text with a speaker button next to it.
export function germanText(tag, className, text) {
  return withSpeaker(sideText(tag, className, text, true), text);
}

function markButton(cardId) {
  const b = el('button', 'mark');
  b.type = 'button';
  const update = () => {
    const marked = Boolean(app.state.markiert[cardId]);
    b.textContent = marked ? '★ Σημειωμένη' : '☆ Σημείωσε την κάρτα';
    b.setAttribute('aria-pressed', String(marked));
  };
  b.addEventListener('click', () => {
    commit(toggleMarked(app.state, cardId));
    update();
  });
  update();
  return b;
}

// Shell shared by all modes: mark button on top (not for several cards), the card in the
// middle, buttons at the bottom.
function stepShell(container, card) {
  const root = el('div', 'step');
  const top = el('div', 'step-top');
  if (card) top.append(markButton(card.id));
  const body = el('div', 'step-body');
  const answers = el('div', 'step-answers');
  root.append(top, body, answers);
  container.append(root);
  return { body, answers };
}

function details(card) {
  const box = el('div', 'details');
  if (card.bsp) {
    const example = el('div', 'example');
    if (card.bsp.de) example.append(germanText('p', 'example-de', card.bsp.de));
    if (card.bsp.el) example.append(el('p', 'example-el', card.bsp.el));
    box.append(example);
  }
  if (card.hinweis) box.append(el('p', 'hint', card.hinweis));
  return box;
}

// Greek prompt at the top of the type and build modes.
function promptCard(text) {
  const face = el('div', 'card card-compact');
  face.append(el('p', 'card-front', text));
  return face;
}

function weiter(answers, results, onDone) {
  answers.replaceChildren(button('Συνέχεια', 'primary', () => onDone(results)));
}

function renderFlip(container, card, richtung, neu, onDone) {
  const deFirst = richtung !== 'el-de';
  const front = deFirst ? card.de : card.el;
  const back = deFirst ? card.el : card.de;
  const { body, answers } = stepShell(container, card);

  if (neu) body.append(el('p', 'badge', 'Νέα κάρτα'));
  const face = el('div', 'card');
  face.setAttribute('role', 'button');
  face.tabIndex = 0;
  face.append(deFirst ? germanText('p', 'card-front', front) : sideText('p', 'card-front', front, false));
  const tapHint = el('p', 'muted center', 'Πάτα την κάρτα για να τη γυρίσεις');
  face.append(tapHint);
  body.append(face);

  let turned = false;
  const turn = () => {
    if (turned) return;
    turned = true;
    face.classList.add('turned');
    face.removeAttribute('role');
    face.removeAttribute('tabindex');
    tapHint.remove();
    const backNode = deFirst ? sideText('p', 'card-back', back, false) : germanText('p', 'card-back', back);
    face.append(el('hr'), backNode, details(card));
    answers.replaceChildren();
    // These buttons take the place of "Γύρισε την κάρτα" (turn over): the second tap of a double tap is ignored.
    const late = (fn) => ignoreEarlyTaps(fn, TURN_GUARD_MS);
    if (neu) {
      answers.append(
        button('Το ξέρω ήδη', 'secondary', late(() => onDone([{ cardId: card.id, rating: 'kenneSchon' }]))),
        button('Συνέχεια', 'primary', late(() => onDone([]))),
      );
    } else {
      const row = el('div', 'rating-row');
      for (const { rating, label, className } of RATING_BUTTONS) {
        row.append(button(label, className, late(() => onDone([{ cardId: card.id, rating }]))));
      }
      answers.append(row);
    }
  };
  face.addEventListener('click', turn);
  face.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      turn();
    }
  });
  answers.append(button('Γύρισε την κάρτα', 'primary', turn));
}

function renderChoice(container, card, richtung, allCards, onDone) {
  const distractors = pickDistractors(card, allCards, Math.random);
  if (distractors.length === 0) {
    renderFlip(container, card, richtung, false, onDone);
    return;
  }
  const deFirst = richtung !== 'el-de';
  const answerOf = (c) => (deFirst ? c.el : c.de);
  const { body, answers } = stepShell(container, card);

  const face = el('div', 'card');
  face.append(deFirst ? germanText('p', 'card-front', card.de) : sideText('p', 'card-front', card.el, false));
  body.append(face);

  const list = el('div', 'choices');
  const options = shuffle([card, ...distractors]);
  const optionButtons = options.map((option) => {
    const b = sideText('button', 'choice', answerOf(option), !deFirst);
    b.type = 'button';
    b.addEventListener('click', () => choose(option, b));
    return b;
  });
  list.append(...optionButtons);
  answers.append(list);

  function choose(option, chosenButton) {
    const right = option === card;
    optionButtons.forEach((b, i) => {
      b.disabled = true;
      if (options[i] === card) b.classList.add('correct');
    });
    if (!right) chosenButton.classList.add('wrong');
    face.append(details(card));
    const rating = right ? 'gewusst' : 'nicht';
    answers.append(button('Συνέχεια', 'primary', () => onDone([{ cardId: card.id, rating }])));
  }
}

const ratingForMisses = (misses) => (misses === 0 ? 'gewusst' : misses === 1 ? 'fast' : 'nicht');

// Six German and six Greek tiles; a wrong pairing counts against the card tapped first.
function renderPairs(container, cards, onDone) {
  const { body, answers } = stepShell(container, null);
  body.append(el('p', 'instruction', 'Βρες τα ζευγάρια: πάτα μια λέξη και μετά τη μετάφρασή της.'));
  const misses = new Map(cards.map((card) => [card.id, 0]));
  let selected = null;
  let left = cards.length;

  const tile = (card, german) => {
    const t = { card, german, done: false, node: sideText('button', 'tile', german ? card.de : card.el, german) };
    t.node.type = 'button';
    t.node.setAttribute('aria-pressed', 'false');
    t.node.addEventListener('click', () => tap(t));
    return t;
  };
  const germanCol = el('div', 'pair-col');
  const greekCol = el('div', 'pair-col');
  germanCol.append(...shuffle(cards).map((card) => tile(card, true).node));
  greekCol.append(...shuffle(cards).map((card) => tile(card, false).node));
  const grid = el('div', 'pairs');
  grid.append(germanCol, greekCol);
  body.append(grid);

  const setSelected = (t) => {
    if (selected) {
      selected.node.classList.remove('selected');
      selected.node.setAttribute('aria-pressed', 'false');
    }
    selected = t;
    if (t) {
      t.node.classList.add('selected');
      t.node.setAttribute('aria-pressed', 'true');
    }
  };

  function tap(t) {
    if (t.done) return;
    if (!selected || selected.german === t.german) {
      setSelected(selected === t ? null : t);
      return;
    }
    const first = selected;
    setSelected(null);
    const [g, d] = first.german ? [first, t] : [t, first];
    // Cards that share a variant (`groß` / `groß / hoch`) may be paired either way; the two
    // tiles left over then share it as well, so every round can still be finished.
    const match = g.card === d.card || cardsOverlap(g.card, d.card);
    if (!match) {
      misses.set(first.card.id, misses.get(first.card.id) + 1);
      for (const x of [g, d]) {
        x.node.classList.add('wrong');
        setTimeout(() => x.node.classList.remove('wrong'), MISMATCH_MS);
      }
      return;
    }
    for (const x of [g, d]) {
      x.done = true;
      x.node.disabled = true;
      x.node.classList.add('gone');
    }
    left -= 1;
    if (left === 0) {
      body.append(el('p', 'feedback-title good center', 'Βρήκες όλα τα ζευγάρια'));
      weiter(answers, cards.map((card) => ({ cardId: card.id, rating: ratingForMisses(misses.get(card.id)) })), onDone);
    }
  }
}

// Shows the corrected spelling: characters that differ from the input are highlighted.
function solutionWithMarks(input, solution) {
  const node = sideText('p', 'solution', undefined, true);
  for (const part of markDifferences(input, solution)) {
    node.append(part.diff ? el('mark', null, part.text) : document.createTextNode(part.text));
  }
  return withSpeaker(node, solution);
}

function renderType(container, card, onDone) {
  const { body, answers } = stepShell(container, card);
  body.append(promptCard(card.el));

  // No autofocus: the on-screen keyboard would push the Greek prompt out of view.
  const form = el('form', 'type-form');
  form.noValidate = true;
  const label = el('label', 'type-label', 'Στα γερμανικά:');
  const input = el('input', 'type-input');
  input.id = 'type-input';
  label.htmlFor = input.id;
  input.type = 'text';
  input.lang = 'de';
  for (const [name, value] of Object.entries({
    autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false',
    inputmode: 'text', enterkeyhint: 'done',
  })) input.setAttribute(name, value);
  const check = el('button', 'primary', 'Έλεγχος');
  check.type = 'submit';
  check.disabled = true;
  form.append(label, input, check);
  body.append(form);

  let checked = false;
  input.addEventListener('input', () => {
    check.disabled = checked || input.value.trim() === '';
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (checked || input.value.trim() === '') return;
    checked = true;
    evaluate(input.value);
  });

  answers.append(button('Παράλειψη', 'secondary', () => {
    container.replaceChildren();
    renderFlip(container, card, 'el-de', false, onDone);
  }));

  function evaluate(value) {
    input.readOnly = true;
    check.remove();
    input.blur();
    const result = checkAnswer(value, card.de);
    const box = el('div', `feedback ${result.ok ? 'good' : 'bad'}`);
    box.setAttribute('role', 'status');
    const title = !result.ok ? 'Λάθος' : result.exact ? 'Σωστό' : 'Μετράει ως σωστό';
    box.append(el('p', 'feedback-title', title));
    box.append(result.ok && !result.exact
      ? solutionWithMarks(value, result.loesung)
      : germanText('p', 'solution', result.loesung));
    if (result.artikelFehlt) {
      const hint = el('p', 'hint', 'Πρόσεξε το άρθρο: ');
      hint.append(sideText('span', 'german-inline', result.loesung, true));
      box.append(hint);
    }
    body.append(box, details(card));
    weiter(answers, [{ cardId: card.id, rating: result.ok ? 'gewusst' : 'nicht' }], onDone);
  }
}

function renderBuild(container, card, onDone) {
  const tokens = shuffleTokens(card.de, Math.random);
  if (tokens.length === 0) {
    renderFlip(container, card, 'el-de', false, onDone);
    return;
  }
  const { body, answers } = stepShell(container, card);
  body.append(promptCard(card.el));
  const hint = el('p', 'instruction', 'Πάτα τις λέξεις με τη σωστή σειρά.');
  const line = el('div', 'build-line');
  line.setAttribute('aria-label', 'Η απάντησή σου');
  const pool = el('div', 'build-pool');
  body.append(hint, line, pool);

  const placed = []; // indices into tokens, in answer order
  let checked = false;
  const wordTile = (text, onTap) => {
    const b = sideText('button', 'tile word', text, true);
    b.type = 'button';
    b.addEventListener('click', onTap);
    return b;
  };
  const poolTiles = tokens.map((text, i) => wordTile(text, () => place(i)));
  pool.append(...poolTiles);
  const check = button('Έλεγχος', 'primary', evaluate);
  check.disabled = true;
  answers.append(check);

  function redraw() {
    line.replaceChildren(...placed.map((i, pos) => wordTile(tokens[i], () => takeBack(pos))));
    poolTiles.forEach((b, i) => {
      const used = placed.includes(i);
      b.disabled = used;
      b.classList.toggle('used', used);
    });
    check.disabled = placed.length !== tokens.length;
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
    if (checked || placed.length !== tokens.length) return;
    checked = true;
    const right = checkSentence(placed.map((i) => tokens[i]), card.de);
    for (const b of line.children) b.disabled = true;
    line.classList.add(right ? 'good' : 'bad');
    hint.remove();
    pool.remove();
    const box = el('div', `feedback ${right ? 'good' : 'bad'}`);
    box.setAttribute('role', 'status');
    box.append(el('p', 'feedback-title', right ? 'Σωστό' : 'Λάθος'));
    box.append(germanText('p', 'solution', card.de));
    body.append(box, details(card));
    weiter(answers, [{ cardId: card.id, rating: right ? 'gewusst' : 'nicht' }], onDone);
  }
}

/**
 * Renders one step into `container`. ctx: { cards: Map id → card, allCards }. onDone gets
 * the ratings of the step; an empty list means the step was an introduction without
 * rating (flip with neu: true, "Συνέχεια").
 */
export function renderStep(container, step, ctx, onDone) {
  const cards = step.cardIds.map((id) => ctx.cards.get(id)).filter(Boolean);
  const card = cards[0];
  if (step.mode === 'pairs' && cards.length >= 2) renderPairs(container, cards, onDone);
  else if (step.mode === 'choice') renderChoice(container, card, step.richtung, ctx.allCards, onDone);
  else if (step.mode === 'type') renderType(container, card, onDone);
  else if (step.mode === 'build') renderBuild(container, card, onDone);
  else renderFlip(container, card, step.richtung, step.mode === 'flip' && step.neu === true, onDone);
}
