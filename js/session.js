// Builds the daily practice round. Pure module: no DOM, no Node APIs, no Math.random.
// All randomness goes through the injected `rng` (a function returning [0, 1)).

import { isDue } from './scheduler.js';
import { newCountToday } from './store.js';
import { normalizeGerman } from './normalize.js';
import { LEVELS } from './decks.js';

const MAX_DUE = 40;
const FREE_ROUND_SIZE = 20;
const PAIR_SIZE = 6;
const MAX_PAIR_STEPS = 2;
const MAX_BUILD_WORDS = 8;
// A new card's second step comes at least this many places after its introduction.
export const MIN_GAP = 3;
const MIX = { wort: 4, hain: 2, satz: 2 };
const MIX_TOTAL = 8;

const isSentence = (card) => card.typ === 'satz' || card.art === 'satz';
const words = (text) => text.split(/\s+/).filter(Boolean);
const EDGE_PUNCTUATION = /^[.,;!?:«»„“”‚‘’"()]+|[.,;!?:«»„“”‚‘’"()]+$/gu;

// Word tiles without edge punctuation. German capitalization is kept: nouns stay capitalized.
function tiles(sentence) {
  return words(sentence).map((word) => word.replace(EDGE_PUNCTUATION, '')).filter(Boolean);
}

function levelIndex(level) {
  const i = LEVELS.indexOf(level);
  return i === -1 ? Infinity : i;
}

function shuffled(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(rng() * (i + 1)));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function isNewCandidate(card, state) {
  const maxLevel = levelIndex(state.settings?.stufe ?? 'A1');
  return !state.cards[card.id] && levelIndex(card.stufe) <= maxLevel;
}

export function pickDue(cards, state, today) {
  const faellig = (card) => state.cards[card.id].faellig;
  return cards
    .filter((card) => state.cards[card.id] && isDue(state.cards[card.id], today))
    .sort((a, b) => (faellig(a) < faellig(b) ? -1 : faellig(a) > faellig(b) ? 1 : 0))
    .slice(0, MAX_DUE);
}

export function pickNew(cards, state, today) {
  const total = Math.max(0, (state.settings?.neuProTag ?? 0) - newCountToday(state, today));
  if (total === 0) return [];
  const pools = { wort: [], hain: [], satz: [] };
  for (const card of cards) {
    if (isNewCandidate(card, state) && pools[card.typ]) pools[card.typ].push(card);
  }
  pools.wort = alternateLevels(pools.wort, state);
  const types = Object.keys(MIX);
  const quota = { hain: Math.round((total * MIX.hain) / MIX_TOTAL), satz: Math.round((total * MIX.satz) / MIX_TOTAL) };
  quota.wort = total - quota.hain - quota.satz;
  const taken = {};
  let missing = 0;
  for (const type of types) {
    taken[type] = Math.min(quota[type], pools[type].length);
    missing += quota[type] - taken[type];
  }
  // An empty or short type is topped up by the others, in the order wort, hain, satz.
  for (const type of types) {
    if (missing === 0) break;
    const extra = Math.min(missing, pools[type].length - taken[type]);
    taken[type] += extra;
    missing -= extra;
  }
  const picked = Object.fromEntries(types.map((type) => [type, pools[type].slice(0, taken[type])]));
  const chosen = new Set(types.flatMap((type) => picked[type]));
  let w = 0;
  // File order across types; the word slots are filled in alternating level order.
  return cards.filter((card) => chosen.has(card)).map((card) => (card.typ === 'wort' ? picked.wort[w++] : card));
}

// Current-level words and lower-level words alternate, starting with the current level.
function alternateLevels(list, state) {
  const current = levelIndex(state.settings?.stufe ?? 'A1');
  const now = list.filter((card) => levelIndex(card.stufe) === current);
  const lower = list.filter((card) => levelIndex(card.stufe) < current);
  const out = [];
  for (let i = 0; i < Math.max(now.length, lower.length); i++) {
    if (i < now.length) out.push(now[i]);
    if (i < lower.length) out.push(lower[i]);
  }
  return out;
}

export function nextNew(cards, state, exclude) {
  const open = cards.filter((card) => isNewCandidate(card, state) && !exclude.has(card.id));
  const current = levelIndex(state.settings?.stufe ?? 'A1');
  const first = open[0];
  if (first?.typ === 'wort' && levelIndex(first.stufe) < current) {
    return open.find((card) => card.typ === 'wort' && levelIndex(card.stufe) === current) ?? first;
  }
  return first;
}

// The variants of a side (" / "), compared without case, edge punctuation and extra spaces.
function variantSet(text) {
  return new Set(String(text ?? '').split(' / ')
    .map((v) => v.trim().toLowerCase().replace(/\s+/g, ' ').replace(EDGE_PUNCTUATION, ''))
    .filter(Boolean));
}

const sharesAny = (a, b) => {
  const set = variantSet(a);
  return [...variantSet(b)].some((v) => set.has(v));
};

/**
 * True when two cards share a German or a Greek variant (`groß` and `groß / hoch`): both
 * answers are then right, so they never stand side by side as right and wrong.
 */
export function cardsOverlap(a, b) {
  return sharesAny(a.de, b.de) || sharesAny(a.el, b.el);
}

function distractorTiers(card, cards) {
  const others = cards.filter((c) => c.id !== card.id && !cardsOverlap(c, card));
  const sameBoth = others.filter((c) => c.thema === card.thema && c.art === card.art);
  const sameArt = others.filter((c) => c.art === card.art && !sameBoth.includes(c));
  const rest = others.filter((c) => !sameBoth.includes(c) && !sameArt.includes(c));
  return [sameBoth, sameArt, rest];
}

export function pickDistractors(card, cards, rng) {
  const picked = [];
  for (const tier of distractorTiers(card, cards)) {
    for (const candidate of shuffled(tier, rng)) {
      if (picked.length === 3) return picked;
      const clash = picked.some((p) => cardsOverlap(p, candidate));
      if (!clash) picked.push(candidate);
    }
  }
  return picked;
}

export function shuffleTokens(sentence, rng) {
  const tokens = tiles(sentence);
  const out = shuffled(tokens, rng);
  const same = out.every((token, i) => token === tokens[i]);
  if (same && new Set(tokens).size >= 2) return [...out.slice(1), out[0]];
  return out;
}

export function checkSentence(tokens, solution) {
  return normalizeGerman(tokens.join(' ')) === normalizeGerman(solution);
}

function step(mode, cards, richtung, neu = false) {
  return { mode, cardIds: cards.map((c) => c.id), richtung, neu };
}

function randomDirection(rng) {
  return rng() < 0.5 ? 'el-de' : 'de-el';
}

// Richtung: 'de-el' shows the German side first (recognition), 'el-de' shows the Greek prompt
// and asks for German (production: type, build).
// Steps for cards that are being reviewed (given in the order they should appear).
function reviewSteps(cards, state, allCards, rng) {
  const plain = cards.filter((card) => !isSentence(card));
  const pairCount = Math.min(MAX_PAIR_STEPS, Math.floor(plain.length / PAIR_SIZE));
  const pairGroups = Array.from({ length: pairCount }, (_, g) => plain.slice(g * PAIR_SIZE, (g + 1) * PAIR_SIZE));
  const inPairs = new Set(pairGroups.flat());
  const typeCap = Math.floor(cards.length / 10);
  const allowType = state.settings?.tippen === true;
  let typeCount = 0;
  let alternate = 0;
  const steps = [];
  for (const card of cards) {
    if (isSentence(card)) {
      steps.push(tiles(card.de).length <= MAX_BUILD_WORDS ? step('build', [card], 'el-de') : step('flip', [card], randomDirection(rng)));
    } else if (inPairs.has(card)) {
      const group = pairGroups.find((g) => g[0] === card);
      if (group) steps.push(step('pairs', group, 'de-el'));
    } else if (allowType && typeCount < typeCap && (state.cards[card.id]?.fach ?? 0) >= 2) {
      typeCount++;
      steps.push(step('type', [card], 'el-de'));
    } else {
      const canChoose = distractorTiers(card, allCards).some((tier) => tier.length > 0);
      const mode = alternate++ % 2 === 0 || !canChoose ? 'flip' : 'choice';
      steps.push(step(mode, [card], randomDirection(rng)));
    }
  }
  return steps;
}

// The later practice step of a card that has just been introduced.
export function secondStep(card, allCards, rng) {
  if (isSentence(card)) return step('build', [card], 'el-de');
  const canChoose = distractorTiers(card, allCards).some((tier) => tier.length > 0);
  return step(canChoose ? 'choice' : 'flip', [card], randomDirection(rng));
}

export function buildRound(cards, state, today, rng) {
  const due = pickDue(cards, state, today);
  const fresh = pickNew(cards, state, today);
  const flips = fresh.map((card) => step('flip', [card], 'de-el', true));
  const out = [...flips, ...reviewSteps(due, state, cards, rng)];
  fresh.forEach((card, i) => {
    const second = secondStep(card, cards, rng);
    const at = out.indexOf(flips[i]) + MIN_GAP;
    out.splice(Math.min(at, out.length), 0, second);
  });
  return out;
}

export function buildFreeRound(cards, state, filter, rng) {
  const matching = cards.filter((card) =>
    (!filter?.stapel || card.stapel === filter.stapel) && (!filter?.thema || card.thema === filter.thema));
  const chosen = shuffled(matching, rng).slice(0, FREE_ROUND_SIZE);
  return reviewSteps(chosen, state, cards, rng);
}
