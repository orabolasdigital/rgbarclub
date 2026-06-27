import * as http from 'http';

const payload = JSON.stringify({
  collectionName: "orders",
  adminUsername: "orabolasdigital",
  adminPassword: "2000&Trinta5"
});

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/admin/list',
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
      console.log("Success?", parsed.success);
      if (parsed.data && parsed.data.length > 0) {
        console.log("All orders:");
        parsed.data.forEach((d: any) => {
            console.log(d.id, "| status:", d.status, "| createdAt:", d.createdAt, "| dataHora:", d.dataHora, "| type:", d.type, "| items:", d.items);
        });
      } else {
        console.log("No data or error:", parsed.error);
      }
    } catch (e) {
      console.log("Error parsing:", e);
    }
  });
});
req.write(payload);
req.end();
