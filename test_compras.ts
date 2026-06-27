import * as http from 'http';

const payload = JSON.stringify({
  collectionName: "mercadopago_pagamentos",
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
      console.log("Response:", parsed);
      console.log(`Successfully fetched ${parsed.data?.length} total compras`);
      parsed.data?.forEach((c: any) => console.log("COMPRA:", c.id, c.status, c.statusPagamento, c.dataHora, c.createdAt));
    } catch (e) {
      console.log("Error parsing:", e);
    }
  });
});
req.write(payload);
req.end();
