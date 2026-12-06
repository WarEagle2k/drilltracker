#!/usr/bin/env node
/* Tests for the faceted filter logic in app.js, run against the real data.
     node scripts/test-filters.js */
const assert = require('assert');
const { loadApp } = require('./load-app');

const app = loadApp({ asOf: '2026-10-04' });
const R = app.RIG_DATA;
const match = (sel, search) => R.filter(r => app.rigMatches(r, sel, search || ''));
const count = (key, value) => R.filter(r => app.FILTER_GROUPS.find(g => g.key === key).get(r) === value).length;

let passed = 0, failed = 0;
function check(label, actual, expected) {
  try { assert.deepStrictEqual(actual, expected); passed++; }
  catch (e) { failed++; console.log('FAIL  ' + label + '\n      expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual)); }
}

check('no selections shows every rig', match({}).length, R.length);
check('an empty list is no filter', match({ type: [] }).length, R.length);
check('one value narrows to it', match({ type: ['Jackup'] }).length, count('type', 'Jackup'));
check('values in a group combine with OR', match({ type: ['Jackup', 'Drillship'] }).length, count('type', 'Jackup') + count('type', 'Drillship'));
check('groups combine with AND', match({ type: ['Drillship'], country: ['Brazil'] }).every(r => r.type === 'Drillship' && r.country === 'Brazil'), true);
check('search applies with filters', match({ country: ['Brazil'] }, 'petrobras').every(r => r.country === 'Brazil'), true);
check('search matches contract customers', match({}, 'talos').map(r => r.name).join(), 'West Vela');
check('multi-word search matches tokens in any order',
  match({}, 'drillship brazil').length >= match({ country: ['Brazil'], type: ['Drillship'] }).length &&
  match({}, 'drillship brazil').length > 0, true);
check('search ignores diacritics (Vår Energi)', match({}, 'var energi').length > 0 &&
  match({}, 'var energi').every(r => r.contracts.some(k => k.customer === 'Vår Energi')), true);

// environment, class and customer facets
check('environment covers every rig', ['Benign', 'Harsh', 'Ultra-Harsh'].reduce((n, v) => n + count('environment', v), 0), R.length);
check('class covers every rig', ['8th Gen', '7th Gen', '6th Gen', 'Modern Premium', 'Modern', 'Other'].reduce((n, v) => n + count('class', v), 0), R.length);
check('class separates 7th/8th gen floaters', match({ class: ['7th Gen', '8th Gen'] }).every(r => r.generation === '7th Gen' || r.generation === '8th Gen'), true);
check('customer filter matches exact customer without substring false positives',
  match({ customer: ['bp'] }).length > 0 &&
  match({ customer: ['bp'] }).every(r => app.rigCustomers(r).includes('bp')), true);

// availability: the map's colours as a filter
const avail = app.FILTER_GROUPS.find(g => g.key === 'availability');
check('availability puts every rig in exactly one of open, near or booked',
  ['open', 'near', 'booked'].reduce((n, v) => n + count('availability', v), 0), R.length);
check('availability names its values as the map key does', ['open', 'near', 'booked'].map(avail.label), ['Open now', 'Free within 9 months', 'Booked 9+ months']);
check('open now is the rigs with nothing booked', match({ availability: ['open'] }).every(r => r.derived.available), true);
check('free within 9 months is booked work ending soon, not open',
  match({ availability: ['near'] }).every(r => !r.derived.available && r.derived.nearTerm), true);
check('open now and free within 9 months together are the rigs coming free',
  match({ availability: ['open', 'near'] }).length, R.filter(r => r.derived.nearTerm).length);

// facet counts: each option counts rigs under the OTHER groups' selections
const sel = { type: ['Jackup'] };
const f = app.facetCounts(R, sel, '');
check('a group ignores its own selection, so other options stay available', f.type.Drillship, count('type', 'Drillship'));
check('other groups count within the selection', f.country.Brazil || 0, match({ type: ['Jackup'], country: ['Brazil'] }).length);
check('every option count equals what ticking it would show',
  Object.keys(f.region).every(v => f.region[v] === match({ type: ['Jackup'], region: [v] }).length), true);
check('no reachable option leads to zero rigs', app.FILTER_GROUPS.every(g =>
  Object.keys(f[g.key]).every(v => match(Object.assign({}, sel, { [g.key]: (sel[g.key] || []).concat(v) })).length > 0)), true);

console.log(passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
