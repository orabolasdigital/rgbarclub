import * as http from 'http';

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/admin/gmail/audit',
  method: 'GET'
}, (res) => {
  let data = '';
  res.on('data', (c) => data += c);
  res.on('end', () => {
    console.log(data);
  });
});
req.end();
