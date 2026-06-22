const { MercadoPagoConfig, Payment } = require("mercadopago");
const fs = require("fs");
const path = require("path");

const MP_CONFIG_PATH = path.join(process.cwd(), "mp-keys.json");
const DEFAULT_MP_CONFIG = {
  accessToken: "APP_USR-3298653871920480-043014-da413b262bc75ea3d0fe162065765e79-62245601",
};

const getMPConfig = () => {
  let config = { ...DEFAULT_MP_CONFIG };
  try {
    if (fs.existsSync(MP_CONFIG_PATH)) {
      const data = fs.readFileSync(MP_CONFIG_PATH, "utf-8");
      const parsed = JSON.parse(data);
      config = { ...config, ...parsed };
    }
  } catch (e) {
    console.error("Error reading MP config file", e);
  }
  if (process.env.MERCADOPAGO_ACCESS_TOKEN) {
    config.accessToken = process.env.MERCADOPAGO_ACCESS_TOKEN;
  }
  return config;
};

async function checkPayment() {
  const config = getMPConfig();
  console.log("Access Token used (first 15 chars):", config.accessToken.substring(0, 15));
  const client = new MercadoPagoConfig({ accessToken: config.accessToken });
  const paymentClient = new Payment(client);

  const paymentId = "165299941440";
  console.log(`Buscando pagamento ${paymentId} no Mercado Pago...`);
  try {
    const response = await paymentClient.get({ id: paymentId });
    console.log("=== PAGAMENTO ENCONTRADO ===");
    console.log("ID:", response.id);
    console.log("Status:", response.status);
    console.log("Status Detail:", response.status_detail);
    console.log("External Reference:", response.external_reference);
    console.log("Transaction Amount:", response.transaction_amount);
    console.log("Metadata:", response.metadata);
    console.log("Description:", response.description);
    console.log("Payload total keys:", Object.keys(response));
  } catch (err) {
    console.error("Erro ao buscar no MP:", err);
  }
}

checkPayment();
