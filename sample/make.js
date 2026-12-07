// make.js - makes fake test CSVs (sample/<gid>.csv) so the page can be tried with ?sample. Run: node sample/make.js
var fs = require('fs'), dir = __dirname;
function d(n) { var t = new Date(Date.UTC(2026, 10, 17 + n)); return t.toISOString().slice(0, 10); }
var nut = ['Date,Source(s),Nutrition calories (kcal),Protein (g)'], act = ['Date,Source(s),Steps,Total Calories (kcal)'],
    body = ['Date/Time,Source(s),Weight (kg),Body Fat (%)'];
for (var i = 0; i < 20; i++) {
  nut.push(d(i) + ',cronometer,' + (i === 5 ? 900 : 1700 + (i * 53) % 500) + ',120');
  act.push(d(i) + ',hc,5000,' + (2000 + (i * 37) % 300));
  act.push(d(i) + ',fitbit,5000,' + (1900 + (i * 37) % 300));   // lower duplicate -> ignored
  body.push(d(i) + ' 07:00:00,com.renpho.health,' + (55.2 - i * 0.05 + (i % 3) * 0.2).toFixed(2) + (i % 4 ? ',24.' + (i % 10) : ','));
  body.push(d(i) + ' 20:00:00,com.fitbit.FitbitMobile,54.00,');
}
fs.writeFileSync(dir + '/856013986.csv', nut.join('\n')); fs.writeFileSync(dir + '/88276639.csv', act.join('\n'));
fs.writeFileSync(dir + '/416875089.csv', body.join('\n'));
var lifts = ['Date,Machine,Weight (kg),Reps'];
['Leg press', 'Chest press', 'Hip thrust'].forEach(function (m, k) { for (var i = 0; i < 6; i++) lifts.push(d(i * 3) + ',' + m + ',' + (40 + k * 10 + i * 2.5) + ',' + (8 + (i % 3))); });
fs.writeFileSync(dir + '/222712967.csv', lifts.join('\n'));
