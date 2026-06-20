const http = require('http');

console.log("Enviando requisição POST para consolidar CRM...");

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/admin/consolidate-crm',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  }
};

const req = http.request(options, (res) => {
  let data = '';

  res.on('data', (chunk) => {
    data += chunk;
  });

  res.on('end', () => {
    try {
      const parsed = JSON.parse(data);
      console.log("=== RESUMO RECEBIDO ===");
      console.log(JSON.stringify(parsed, null, 2));
    } catch (e) {
      console.log("Resposta bruta do servidor:", data);
    }
  });
});

req.on('error', (e) => {
  console.error(`Falha ao conectar com o servidor: ${e.message}`);
});

req.end();
