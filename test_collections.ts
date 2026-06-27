import * as http from 'http';

const payload = JSON.stringify({
  adminUsername: "orabolasdigital",
  adminPassword: "2000&Trinta5"
});

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/admin/list-collections',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': payload.length
  }
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    try {
      const parsed = JSON.parse(data);
      console.log("Response:", parsed);
    } catch (e) {
      console.log("Error parsing:", e);
    }
  });
});
req.write(payload);
req.end();
