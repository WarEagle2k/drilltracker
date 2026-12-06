#!/usr/bin/env node
/* Refresh triage: lists rigs that most need attention before the next data refresh,
   grouped by contractor so each fleet status report can be worked through in one pass.

     node scripts/stale-report.js                       check against DATA_AS_OF
     node scripts/stale-report.js --today               check against today's clock
     node scripts/stale-report.js --days 90             source-age threshold (default 90)
     node scripts/stale-report.js --contractor Noble    filter to one contractor (substring)
     node scripts/stale-report.js --markdown            format as a GitHub task list */
const { loadApp } = require('./load-app');

const args = process.argv.slice(2);
const useToday = args.includes('--today');
const markdown = args.includes('--markdown');
const daysIdx = args.indexOf('--days');
const staleDays = daysIdx >= 0 && +args[daysIdx + 1] > 0 ? +args[daysIdx + 1] : 90;
const conIdx = args.indexOf('--contractor');
const conFilter = conIdx >= 0 ? (args[conIdx + 1] || '').toLowerCase() : '';

const DAY_MS = 86400000;
const ENDING_DAYS = 90;
const todayIso = new Date().toISOString().slice(0, 10);
const baseApp = loadApp();
const origAsOf = baseApp.AS_OF;
const app = useToday ? loadApp({ asOf: todayIso }) : baseApp;
const ref = app.AS_OF;

const items = [];
for (const rig of app.RIG_DATA) {
  if (conFilter && !rig.contractor.toLowerCase().includes(conFilter)) continue;
  const d = rig.derived;
  const flags = [];
  let priority = 0;

  if (rig.statusOverride === 'Unconfirmed') {
    flags.push('Unconfirmed status');
    priority += 4;
  }
  if (!d.available && d.bookedTo) {
    const left = Math.round((d.bookedTo - ref) / DAY_MS);
    if (left <= ENDING_DAYS) {
      flags.push('booked work ends ' + d.bookedToLabel + ' (' + (left <= 0 ? 'ended' : left + 'd left') + ')');
      priority += 3;
    }
  } else if (d.bookedOpen) {
    flags.push('booked work has no published end');
    priority += 2;
  } else if (d.available && rig.statusOverride !== 'Unconfirmed') {
    const lastAwarded = d.contracts.filter(x => x.k.firmness !== 'option' && x.e && x.e <= ref).pop();
    if (lastAwarded && (lastAwarded.e > origAsOf || !d.sourceDate || lastAwarded.e > d.sourceDate)) {
      const ago = Math.max(0, Math.round((ref - lastAwarded.e) / DAY_MS));
      flags.push('booked work ended ' + lastAwarded.k.end + ' (' + ago + 'd ago, unverified)');
      priority += 4;
    }
  }
  if (!d.sourceDate) {
    flags.push('no source date');
    priority += 3;
  } else {
    const age = Math.round((ref - d.sourceDate) / DAY_MS);
    if (age >= staleDays) {
      flags.push('source ' + age + 'd old (' + rig.asOf + (age > 120 ? ', past 120d threshold' : '') + ')');
      priority += age > 120 ? 3 : 1;
    }
  }
  if (flags.length) items.push({ rig, flags, priority });
}

const summary = 'Refresh triage as of ' + app.DATA_AS_OF_LABEL + (useToday ? ' (today)' : ' (DATA_AS_OF)') +
  ' · source threshold ' + staleDays + 'd · ending threshold ' + ENDING_DAYS + 'd';
if (!items.length) {
  console.log(summary + '\n\nNo rigs flagged.');
  process.exit(0);
}

const byCon = new Map();
for (const it of items) {
  const list = byCon.get(it.rig.contractor) || [];
  list.push(it);
  byCon.set(it.rig.contractor, list);
}
const contractors = [...byCon.keys()].sort((a, b) => byCon.get(b).length - byCon.get(a).length || a.localeCompare(b));
if (markdown) {
  console.log(summary + '\n');
  console.log('**' + items.length + ' of ' + app.RIG_DATA.length + ' rigs** flagged across ' + contractors.length + ' contractors:\n');
  for (const c of contractors) {
    const list = byCon.get(c).sort((a, b) => b.priority - a.priority || a.rig.name.localeCompare(b.rig.name));
    console.log('### ' + c + ' (' + list.length + ')');
    for (const it of list) {
      console.log('- [ ] `' + it.rig.id + '` **' + it.rig.name + '** — ' + it.flags.join(' · '));
    }
    console.log('');
  }
} else {
  console.log(summary);
  for (const c of contractors) {
    const list = byCon.get(c).sort((a, b) => b.priority - a.priority || a.rig.name.localeCompare(b.rig.name));
    console.log('\n' + c + ' (' + list.length + ')');
    for (const it of list) {
      console.log('  ' + it.rig.id + '  ' + it.rig.name.padEnd(26) + '  ' + it.flags.join(' · '));
    }
  }
  console.log('\nTotal: ' + items.length + ' of ' + app.RIG_DATA.length + ' rigs flagged across ' + contractors.length + ' contractors.');
}
