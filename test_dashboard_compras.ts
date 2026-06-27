import * as http from 'http';

const payload = JSON.stringify({
  collectionName: "compras",
  adminUsername: "orabolasdigital",
  adminPassword: "2000&Trinta5"
});

const req = http.request({
  hostname: 'localhost',
  port: 3000,
  path: '/api/admin/list',
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Content-Length': payload.length }
}, (res) => {
  let data = '';
  res.on('data', (c) => data += c);
  res.on('end', () => {
    const orders = JSON.parse(data).data || [];
    console.log("Total Compras:", orders.length);
    let count = 0;
    for (const c of orders) {
      const dataHora = c.dataHora || c.dataCompra || c.createdAt;
      if (!dataHora) {
          console.log("SKIP (no date):", c.id, c);
          continue;
      }

      const st1 = (c.status || '').toLowerCase();
      const st2 = (c.statusPagamento || '').toLowerCase();
      if (st1 !== 'approved' && st1 !== 'pago' && st1 !== 'usado' && st2 !== 'approved' && st2 !== 'pago') {
          console.log("SKIP (status):", c.id, st1, st2);
          continue;
      }

      // if (c.type !== 'evento' && !c.items?.title?.toLowerCase()?.includes('ingresso') && !c.ingresso) {
      //    console.log("SKIP (not event):", c.id, c.type, c.items?.title);
      //    continue;
      // }

      console.log("MATCH:", c.id, "| status:", st1, "| date:", dataHora, "| title:", c.items?.title || c.nomeEvento || c.title);
      count++;
    }
    console.log("Found matched compras:", count);
  });
});
req.write(payload);
req.end();
