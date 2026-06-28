import http from 'http';
http.get('http://127.0.0.1:3000/api/diagnose-tickets', (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    const json = JSON.parse(data);
    const compras = json.compras.map(c => ({ nome: c.clienteNome, eventDate: c.eventDate, dataEvento: c.dataEvento, dataCompra: c.dataCompra, title: c.eventoId || c.eventoNome, ingresso: c.ingresso }));
    const orders = json.orders.map(o => ({ nome: o.customerDetails?.firstName + ' ' + o.customerDetails?.lastName, eventDate: o.eventDate, dataEvento: o.dataEvento, createdAt: o.createdAt, items: o.items }));
    console.log("COMPRAS:", JSON.stringify(compras.slice(0, 10), null, 2));
    console.log("ORDERS:", JSON.stringify(orders.slice(0, 10), null, 2));
  });
}).on("error", (err) => {
  console.log("Error: " + err.message);
});
