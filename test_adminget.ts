import * as http from 'http';

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/admin/get',
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
}, (res) => {
  let data = '';
  res.on('data', (c) => data += c);
  res.on('end', () => console.log(data));
});
req.write(JSON.stringify({ collectionName: "crm_config", docId: "settings", adminUsername: "orabolasdigital", adminPassword: "2000&Trinta5" }));
req.end();
