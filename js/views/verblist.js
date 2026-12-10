// Printable list of all verb tables: per verb one compact table (tenses as rows, persons as
// columns), German meaning, hint and id. Print rules in style.css keep a verb on one page.
import { app, navigate } from '../main.js';
import { PERSONS, TENSES, personColumn } from '../verbs.js';
import { verbLoadError } from './verbs.js';
import { el, button, count, withGerman } from './dom.js';

function german(tag, className, text) {
  const node = el(tag, className, text);
  node.lang = 'de';
  return node;
}

function verbTable(verb) {
  const table = el('table', 'verb-table');
  const head = el('thead');
  const headRow = el('tr');
  headRow.append(el('th', null, 'Χρόνος'), ...PERSONS.map((p) => german('th', null, p)));
  head.append(headRow);
  const tbody = el('tbody');
  for (const tense of TENSES) {
    const forms = verb.formen[tense.key];
    if (!forms) continue;
    const row = el('tr');
    row.append(withGerman('th', 'verb-table-tense', tense.name));
    const cells = PERSONS.map(() => el('td'));
    // The imperative has only "du", "ihr" and "Sie": its forms go into those three columns.
    // A verb without some tense (a modal verb has no imperative) simply has no row for it.
    tense.persons.forEach((person, i) => {
      cells[personColumn(person)].append(german('span', 'verb-table-form', forms[i]));
    });
    row.append(...cells);
    tbody.append(row);
  }
  table.append(head, tbody);
  return table;
}

function verbSection(verb) {
  const section = el('section', 'verb-print');
  const title = el('h2', 'list-theme-head');
  const greek = el('span', 'verb-print-el', verb.el);
  greek.lang = 'el';
  title.append(german('span', 'verb-print-de', verb.de), document.createTextNode(' – '), greek);
  section.append(title);
  if (verb.hinweis) section.append(el('p', 'list-extra list-hint', verb.hinweis));
  const wrap = el('div', 'verb-table-wrap');
  wrap.append(verbTable(verb));
  section.append(wrap, el('p', 'list-id', verb.id));
  return section;
}

/** All verb tables, printable like the deck list. */
export function renderVerbList(container) {
  const bar = el('div', 'list-actions no-print');
  bar.append(button('Πίσω', 'secondary', () => navigate('verbs')));
  const error = verbLoadError();
  if (error) {
    container.append(error, bar);
    return;
  }
  bar.append(button('Εκτύπωση', 'primary', () => window.print()));
  const page = el('div', 'list-view');
  page.append(bar, el('h1', 'list-title', 'Ρήματα'), el('p', 'list-sub', count(app.verbs.length, 'ρήμα', 'ρήματα')));
  for (const verb of app.verbs) page.append(verbSection(verb));
  container.append(page);
}
