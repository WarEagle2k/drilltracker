#!/usr/bin/env node
/* Runs every local check that CI runs, in one command.
     node scripts/check.js          syntax, validators, unit tests, changes & asset stamps
     node scripts/check.js --a11y   also run headless Chrome smoke & axe-core checks */
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const withA11y = process.argv.includes('--a11y');
const SCRIPTS = ['app.js', 'insights.js', 'rigs.js', 'changes.js', 'basemap.js', 'theme-init.js', 'tour.js', 'history-data.js', 'history.js'];

const steps = [
  ['Syntax check', () => { for (const f of SCRIPTS) execFileSync(process.execPath, ['--check', f], { cwd: ROOT, stdio: 'inherit' }); }],
  ['Asset versions', () => execFileSync(process.execPath, ['scripts/stamp-assets.js', '--check'], { cwd: ROOT, stdio: 'inherit' })],
  ['Change list', () => execFileSync(process.execPath, ['scripts/build-changes.js', '--check'], { cwd: ROOT, stdio: 'inherit' })],
  ['Rig data', () => execFileSync(process.execPath, ['scripts/validate.js'], { cwd: ROOT, stdio: 'inherit' })],
  ['History data', () => execFileSync(process.execPath, ['scripts/validate-history.js'], { cwd: ROOT, stdio: 'inherit' })],
  ['Date logic', () => execFileSync(process.execPath, ['scripts/test-dates.js'], { cwd: ROOT, stdio: 'inherit' })],
  ['Filters', () => execFileSync(process.execPath, ['scripts/test-filters.js'], { cwd: ROOT, stdio: 'inherit' })],
  ['Insights', () => execFileSync(process.execPath, ['scripts/test-insights.js'], { cwd: ROOT, stdio: 'inherit' })]
];
if (withA11y) {
  steps.push(['Browser smoke tests', () => execFileSync(process.execPath, ['scripts/test-smoke.js'], { cwd: ROOT, stdio: 'inherit' })]);
  steps.push(['Accessibility (axe-core)', () => execFileSync(process.execPath, ['scripts/test-a11y.js'], { cwd: ROOT, stdio: 'inherit' })]);
}

let failed = 0;
for (const [label, run] of steps) {
  console.log('\n── ' + label + ' ──');
  try { run(); }
  catch (e) { failed++; console.error('FAIL   ' + label); }
}
console.log('\n' + (steps.length - failed) + ' of ' + steps.length + ' checks passed.');
process.exit(failed ? 1 : 0);
