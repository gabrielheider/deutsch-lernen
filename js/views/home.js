// Home screen: day streak, due and new counts, start button, progress bar per deck.
import { app, navigate } from '../main.js';
import { localDate, addDays } from '../scheduler.js';
import { pickDue, pickNew } from '../session.js';
import { verbRoundCounts } from './verbs.js';
import { EXERCISES, grammarDue } from '../grammatik.js';
import { stat } from './roundparts.js';
import { el, button, count, errorLine, loadErrorText } from './dom.js';

const KNOWN_FACH = 3;

// The stored streak only counts while the last practice day is today or yesterday.
function currentStreak(tage, today) {
  if (tage.letzter === today || addDays(tage.letzter || today, 1) === today) return tage.serie;
  return 0;
}

/** Progress of a deck: cards with fach ≥ 3 count as known, cards answered at least once as seen. */
export function deckProgress(deck, state) {
  const total = deck.karten.length;
  const known = deck.karten.filter((card) => (state.cards[card.id]?.fach ?? 0) >= KNOWN_FACH).length;
  const seen = deck.karten.filter((card) => (state.cards[card.id]?.gesehen ?? 0) > 0).length;
  return { known, seen, total, share: total === 0 ? 0 : known / total, seenShare: total === 0 ? 0 : seen / total };
}

/** "known · seen of total" for a deck or a grammar exercise. */
export function progressText({ known, seen, total }) {
  return `${known} σίγουρες · ${seen} ξεκινημένες από ${total}`;
}

/** The progress bar alone (light: seen, full colour: known). */
export function progressBar(label, { known, total, share, seenShare }) {
  const bar = el('div', 'bar');
  bar.setAttribute('role', 'progressbar');
  bar.setAttribute('aria-label', label);
  bar.setAttribute('aria-valuemin', '0');
  bar.setAttribute('aria-valuemax', String(total));
  bar.setAttribute('aria-valuenow', String(known));
  const fill = el('div', 'bar-fill');
  fill.style.width = `${Math.round(share * 100)}%`;
  const seenFill = el('div', 'bar-seen');
  seenFill.style.width = `${Math.round(seenShare * 100)}%`;
  bar.append(seenFill, fill);
  return bar;
}

/** Deck name, known and seen counts, and a progress bar. */
export function deckBar(deck, state) {
  const progress = deckProgress(deck, state);
  const row = el('div', 'deck');
  const head = el('div', 'deck-head');
  head.append(el('span', 'deck-name', deck.name), el('span', 'deck-count', progressText(progress)));
  row.append(head, progressBar(deck.name, progress));
  return row;
}

export function renderHome(container) {
  const today = localDate(new Date());
  const { state, cards, decks, fehler } = app;
  const due = pickDue(cards, state, today).length;
  const fresh = pickNew(cards, state, today).length;
  const streak = currentStreak(state.tage, today);

  container.append(el('h1', null, 'Γερμανικά'));

  for (const { datei, grund } of fehler) {
    container.append(errorLine(loadErrorText(datei), grund));
  }

  const stats = el('div', 'stats');
  stats.append(
    stat(streak, streak === 1 ? 'μέρα στη σειρά' : 'μέρες στη σειρά'),
    stat(due, 'για επανάληψη'),
    stat(fresh, fresh === 1 ? 'νέα' : 'νέες'),
  );
  container.append(stats);

  if (app.verbs.length > 0) {
    const { next, due, moreDue } = verbRoundCounts(today);
    const verbLink = button(`Ρήματα – Επόμενος γύρος: ${count(next, 'άσκηση', 'ασκήσεις')}`, 'verb-link', () => navigate('verbs'));
    if (moreDue) verbLink.append(el('span', 'verb-link-sub', `${due} συνολικά για επανάληψη`));
    container.append(verbLink);
  }

  if (EXERCISES.some((ex) => app.uebungen[ex.key]?.saetze.length > 0)) {
    const grammarDueCount = grammarDue(app.uebungen, state, today);
    container.append(button(`Γραμματική – Για επανάληψη: ${grammarDueCount}`, 'verb-link faelle-link', () => navigate('grammatik')));
  }

  const decksBox = el('section', 'decks');
  decksBox.append(el('h2', null, 'Πρόοδος ανά ομάδα καρτών'));
  for (const deck of decks) decksBox.append(deckBar(deck, state));
  if (decks.length === 0) decksBox.append(el('p', 'muted', 'Δεν φορτώθηκαν κάρτες.'));
  container.append(decksBox);

  const actions = el('div', 'actions');
  const startButton = button('Ξεκίνα τον γύρο', 'primary big', () => navigate('round'));
  if (due + fresh === 0) {
    startButton.disabled = true;
    actions.append(el('p', 'muted center', 'Για σήμερα τελείωσες.'));
  }
  actions.append(startButton);
  container.append(actions);
}
