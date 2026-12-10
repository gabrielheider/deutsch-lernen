// Small DOM helpers shared by the views. Text is always set with textContent.

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function button(label, className, onClick) {
  const b = el('button', className, label);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}

/** "1 κάρτα", "2 κάρτες": the number with the Greek singular or plural form. */
export function count(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * A Greek error line. `detail` (technical, e.g. a validation text in German) sits folded
 * away under "Τεχνικές λεπτομέρειες", for whoever looks after the data files. The detail is
 * marked lang="de"; style.css keeps it at the small error-line size.
 */
export function errorLine(text, detail) {
  const box = el('div', 'error-line');
  box.append(el('p', null, text));
  if (detail) {
    const more = el('details');
    const technical = el('p', null, detail);
    technical.lang = 'de';
    more.append(el('summary', null, 'Τεχνικές λεπτομέρειες'), technical);
    box.append(more);
  }
  return box;
}

/** Greek text for a deck file that failed to load; index.json failing means all cards are missing. */
export function loadErrorText(datei) {
  return datei === 'index.json'
    ? 'Οι κάρτες δεν φορτώθηκαν.'
    : `Το αρχείο ${datei} δεν φορτώθηκε σωστά. Οι κάρτες του λείπουν.`;
}

/**
 * Splits a label like "Ενεστώτας (Präsens)" into its parts: the German name in brackets is
 * set as <span lang="de" class="label-de">. A label without brackets stays plain text.
 */
export function splitGermanLabel(text) {
  const match = /^(.*?)\s*\(([^()]+)\)$/.exec(text);
  return match ? { greek: match[1], german: match[2] } : { greek: text, german: '' };
}

export function withGerman(tag, className, text) {
  const { greek, german } = splitGermanLabel(text);
  const node = el(tag, className, greek);
  if (german) {
    const span = el('span', 'label-de', german);
    span.lang = 'de';
    node.append(' (', span, ')');
  }
  return node;
}

const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * Wraps a click handler so that taps in the first `ms` milliseconds are ignored: a double
 * tap on a button must not also hit the button that takes its place.
 */
export function ignoreEarlyTaps(onClick, ms, now = clock) {
  const shownAt = now();
  return (...args) => {
    if (now() - shownAt < ms) return;
    onClick(...args);
  };
}

/**
 * Fills `box` with a hint and a read-only text field holding `text`, selected for copying.
 * Used where copying or saving directly is not possible.
 */
export function showCopyField(box, text, { hint, label }) {
  const area = el('textarea', 'copy-field');
  area.readOnly = true;
  area.value = text;
  area.rows = Math.min(12, text.split('\n').length + 1);
  area.setAttribute('aria-label', label);
  area.addEventListener('focus', () => area.select());
  box.replaceChildren(el('p', 'muted', hint), area);
  area.focus();
  area.select();
}
