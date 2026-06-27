import * as http from 'http';

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/admin/gmail/audit',
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
}, (res) => {
  let data = '';
  res.on('data', (c) => data += c);
  res.on('end', () => {
    try {
      console.log(JSON.stringify(JSON.parse(data), null, 2));
    } catch(e) {
      console.log("Response:", data);
    }
  });
});
req.write(JSON.stringify({ adminUsername: "orabolasdigital", adminPassword: "2000&Trinta5", toEmail: "rgbarclub33@gmail.com" }));
req.end();
