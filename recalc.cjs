const fs = require('fs');

let file = fs.readFileSync('src/components/admin/AdminShippingConfig.tsx', 'utf8');

const regex = /\{ id: '(.+?)', name: '(.+?)', pacValue: ([\d.]+), pacTime: '(.+?)', sedexValue: ([\d.]+), sedexTime: '(.+?)', sedex10Value: ([\d.]+), sedex10Time: '(.+?)' \}/g;

let updated = file.replace(regex, (match, id, name, pacValue, pacTime, sedexValue, sedexTime, sedex10Value, sedex10Time) => {
  const p = (parseFloat(pacValue) * 0.6).toFixed(2);
  const s = (parseFloat(sedexValue) * 0.6).toFixed(2);
  const s10 = (parseFloat(sedex10Value) * 0.6).toFixed(2);

  return `{ id: '${id}', name: '${name}', pacValue: ${p}, pacTime: '${pacTime}', sedexValue: ${s}, sedexTime: '${sedexTime}', sedex10Value: ${s10}, sedex10Time: '${sedex10Time}' }`;
});

fs.writeFileSync('src/components/admin/AdminShippingConfig.tsx', updated);
console.log('Done!');
