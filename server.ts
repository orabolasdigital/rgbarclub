import express from "express";
import path from "path";
import fs from "fs";
import { MercadoPagoConfig, Preference } from 'mercadopago';
import dotenv from 'dotenv';

dotenv.config();

const MP_CONFIG_PATH = path.join(process.cwd(), 'mp-keys.json');

const DEFAULT_MP_CONFIG = {
  publicKey: 'APP_USR-4cc3a26f-8a2f-4f99-b4f4-6d7c8120eda1',
  accessToken: 'APP_USR-4792573173504312-032408-d308254532b5ca96722ad2b55ba1d75b-62245601',
  clientId: '4792573173504312',
  clientSecret: 'K4dhAQmG17luYbWUWjpRJ98sKEx6HOLv',
  splitCollectorId: '',
  splitFeePercentage: '0',
  adminFeePercentage: '3',
  splitMode: 'percentage',
  splitGoalAmount: '',
  splitAccumulatedAmount: '0'
};

// Get Mercado Pago Config securely
const getMPConfig = () => {
  try {
    if (fs.existsSync(MP_CONFIG_PATH)) {
      const data = fs.readFileSync(MP_CONFIG_PATH, 'utf-8');
      const parsed = JSON.parse(data);
      return { ...DEFAULT_MP_CONFIG, ...parsed };
    }
  } catch(e) {
    console.error("Error reading MP config file", e);
  }
  return DEFAULT_MP_CONFIG;
};

const app = express();

export default app;

const PORT = process.env.PORT || 3000;

app.use(express.json());

  // API routes FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Public endpoint for XML product feed catalog
  app.get("/api/feed/products.xml", (req, res) => {
    res.set('Content-Type', 'text/xml');
    res.send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Catálogo da Loja</title>
    <link>${process.env.APP_URL || 'https://' + req.get('host')}</link>
    <description>Catálogo de produtos autogerado pelo sistema</description>
    <!-- EM BREVE: Os produtos da loja serão convertidos e listados aqui automaticamente para integração com Meta, Google, e TikTok Shopping. -->
  </channel>
</rss>`);
  });

  // Salvar Configuração do Mercado Pago (Painel Admin)
  app.post("/api/admin/config/mercadopago", (req, res) => {
    try {
      const { publicKey, accessToken, clientId, clientSecret, splitCollectorId, splitFeePercentage, adminFeePercentage, splitMode, splitGoalAmount } = req.body;
      if (!accessToken || !publicKey) {
         return res.status(400).json({ error: "Access Token and Public Key are required" });
      }
      
      const config = getMPConfig(); // keep existing accumulated
      
      fs.writeFileSync(MP_CONFIG_PATH, JSON.stringify({ 
        publicKey, accessToken, clientId, clientSecret, splitCollectorId, splitFeePercentage, adminFeePercentage,
        splitMode: splitMode || 'percentage',
        splitGoalAmount: splitGoalAmount || '',
        splitAccumulatedAmount: config.splitAccumulatedAmount || '0'
      }), 'utf-8');
      res.json({ success: true });
    } catch(e) {
      console.error(e);
      res.status(500).json({ error: "Failed to save config" });
    }
  });

  // Recuperar Configuração (Apenas para exibir status no painel, omitindo a chave)
  app.get("/api/admin/config/mercadopago", (req, res) => {
    try {
      const config = getMPConfig();
      res.json({ 
        configured: !!config.accessToken, 
        config: {
          publicKey: config.publicKey,
          accessToken: config.accessToken,
          clientId: config.clientId,
          clientSecret: config.clientSecret,
          splitCollectorId: config.splitCollectorId,
          splitFeePercentage: config.splitFeePercentage,
          adminFeePercentage: config.adminFeePercentage || '3',
          splitMode: config.splitMode,
          splitGoalAmount: config.splitGoalAmount,
          splitAccumulatedAmount: config.splitAccumulatedAmount
        }
      });
    } catch(e) {
      res.status(500).json({ error: "Failed to load config" });
    }
  });

  // Public endpoint for shipping calculation
  app.post("/api/public/shipping-calc", async (req, res) => {
    try {
      const { cepDestino } = req.body;
      if (!cepDestino) {
        return res.status(400).json({ error: "CEP destino is required" });
      }

      const cleanCep = cepDestino.replace(/\D/g, '');
      const cacheRef = MP_CONFIG_PATH + '_' + cleanCep + '_cache.json';
      let cachedData: any = null;
      try {
        if (fs.existsSync(cacheRef)) {
          cachedData = JSON.parse(fs.readFileSync(cacheRef, 'utf-8'));
        }
      } catch (e) {}

      if (cachedData && cachedData.rates) {
        return res.json(cachedData.rates);
      }

      const { calcularPrecoPrazo } = await import('correios-brasil');

      // Códigos de serviço:
      // '04510' = PAC
      // '04014' = SEDEX
      // '04790' = SEDEX 10
      const args = {
        sCepOrigem: '04018000',
        sCepDestino: cleanCep,
        nVlPeso: '0.3', // 300 gramas
        nCdFormato: '2', // 2 = Rolo/Cilindro
        nVlComprimento: '20',
        nVlAltura: '0', 
        nVlLargura: '0',
        nVlDiametro: '10',
        nCdServico: ['04510', '04014', '04790']
      };

      // Adicionando um timeout manual de 5 segundos para a chamada dos Correios
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Correios timeout')), 5000)
      );

      const result = await Promise.race([
        calcularPrecoPrazo(args),
        timeoutPromise
      ]);
      
      // Armazena no cache
      try {
        fs.writeFileSync(cacheRef, JSON.stringify({
          cep: cleanCep,
          rates: result,
          updatedAt: Date.now()
        }));
      } catch (e) {}

      res.json(result);
    } catch (e: any) {
      console.error("Shipping calc error:", e);
      res.status(500).json({ error: "Failed to calculate shipping", details: e?.message });
    }
  });

  // Public endpoint for checkout configurations
  app.get("/api/public/checkout-config", (req, res) => {
    try {
      const config = getMPConfig();
      res.json({ 
        adminFeePercentage: config.adminFeePercentage || '3',
        publicKey: config.publicKey
      });
    } catch(e) {
      res.status(500).json({ error: "Failed to load public config" });
    }
  });

  // Processamento de Pagamento (Mercado Pago Brick)
  app.post("/api/process_payment", async (req, res) => {
    try {
      const config = getMPConfig();
      if (!config.accessToken) {
        return res.status(500).json({ error: "Mercado Pago Access Token não configurado." });
      }

      const client = new MercadoPagoConfig({ accessToken: config.accessToken, options: { timeout: 10000 } });
      const { Payment } = await import('mercadopago');
      const payment = new Payment(client);

      // Handle Split Option for Process Payment
      let applicationFee = 0;
      if (config.splitCollectorId && config.splitFeePercentage && parseFloat(config.splitFeePercentage) > 0) {
         let applySplit = true;
         if (config.splitMode === 'percentage_with_goal') {
            const goal = parseFloat(config.splitGoalAmount || '0');
            const acc = parseFloat(config.splitAccumulatedAmount || '0');
            if (goal > 0 && acc >= goal) {
               applySplit = false;
            }
         }
         if (applySplit) {
            const txAmount = parseFloat(req.body.transaction_amount || '0');
            applicationFee = parseFloat(((txAmount * parseFloat(config.splitFeePercentage)) / 100).toFixed(2));
            if (applicationFee > 0) {
               if (req.body.transaction_amount) {
                  req.body.application_fee = applicationFee;
               }
            }
         }
      }

      if (req.body.additional_info?.payer) {
         req.body.payer = {
            ...req.body.payer,
            email: req.body.additional_info.payer.email || req.body.payer?.email || '',
            first_name: req.body.additional_info.payer.first_name,
            last_name: req.body.additional_info.payer.last_name,
            identification: req.body.additional_info.payer.identification,
            address: req.body.additional_info.payer.address
         };
      }

      const requestOptions = {
        idempotencyKey: req.headers['x-idempotency-key'] as string || Date.now().toString(),
      };

      const paymentResponse = await payment.create({
        body: req.body,
        requestOptions
      });
      
      // Update accumulated amount upon successful generation of split
      if (paymentResponse.status === 'approved' && applicationFee > 0 && config.splitMode === 'percentage_with_goal') {
         const currentAcc = parseFloat(config.splitAccumulatedAmount || '0');
         const newAcc = currentAcc + applicationFee;
         const updatedConfig = { ...config, splitAccumulatedAmount: newAcc.toString() };
         fs.writeFileSync(MP_CONFIG_PATH, JSON.stringify(updatedConfig), 'utf-8');
      }

      res.status(200).json(paymentResponse);
    } catch (error: any) {
      console.error("Payment error:", error);
      res.status(500).json({ 
        error: "Falha ao processar pagamento", 
        details: error?.message || error 
      });
    }
  });

  // Webhook do Mercado Pago (Notificações)
  app.post("/api/mercadopago/webhook", async (req, res) => {
    try {
      console.log("Recebida notificação Mercado Pago:", req.body);
      const { action, type, data } = req.body;
      
      const isPaymentAction = action === 'payment.created' || action === 'payment.updated' || type === 'payment';
      if (isPaymentAction && data && data.id) {
         console.log(`Processando notificação do pagamento ID: ${data.id}`);
         const config = getMPConfig();
         if (!config.accessToken) {
             console.error("AccessToken MP ausente");
             return res.status(200).send("No Config");
         }

         // Buscar detalhes do pagamento no Mercado Pago
         const response = await fetch(`https://api.mercadopago.com/v1/payments/${data.id}`, {
             headers: {
                 'Authorization': `Bearer ${config.accessToken}`
             }
         });
         
         if (response.ok) {
             const paymentData = await response.json();
             const status = paymentData.status;
             const external_reference = paymentData.external_reference;
             
             console.log(`Pagamento ${data.id} está com status: ${status}, Voucher/Ref: ${external_reference}`);
             
             if (status === 'approved') {
                 // Try initialize firebase admin
                 let admin;
                 try {
                     admin = await import('firebase-admin');
                     if (!admin.apps.length) {
                         admin.initializeApp({ projectId: "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6" });
                     }
                 } catch (e) {
                     console.error("Falha ao inicializar o firebase-admin. Processo manual pendente.", e);
                     return res.status(200).send("Adm Error");
                 }

                 const db = admin.firestore();
                 
                 // Buscar a compra pelo ID do MP (.paymentId)
                 const ordersRef = db.collection('orders');
                 const purchasesRef = db.collection('compras');
                 const storeOrdersRef = db.collection('orders_store');
                 
                 const oSnapshot = await ordersRef.where('paymentId', '==', data.id).get();
                 oSnapshot.forEach(async (doc) => {
                     await doc.ref.update({ status: 'approved' });
                     console.log(`Order ${doc.id} atualizada para approved!`);
                 });
                 
                 const pSnapshot = await purchasesRef.where('paymentId', '==', data.id).get();
                 pSnapshot.forEach(async (doc) => {
                     await doc.ref.update({ statusPagamento: 'aprovado' });
                     console.log(`Compra ${doc.id} atualizada para aprovado!`);
                 });

                 const soSnapshot = await storeOrdersRef.where('paymentId', '==', data.id).get();
                 soSnapshot.forEach(async (doc) => {
                     await doc.ref.update({ status: 'approved' });
                     console.log(`Store Order ${doc.id} atualizada para approved!`);
                 });
             }
         } else {
             console.error("Erro ao buscar detalhes da transação no MP.", await response.text());
         }
      }

      res.status(200).send("OK");
    } catch(e) {
      console.error("Webhook error:", e);
      res.status(500).send("Error");
    }
  });

  // Criação de Pagamento Simples Checkout Pro
  app.post("/api/checkout", async (req, res) => {
    try {
      const config = getMPConfig();
      if (!config.accessToken) {
        return res.status(500).json({ error: "Mercado Pago Access Token não configurado no painel." });
      }

      const client = new MercadoPagoConfig({ accessToken: config.accessToken, options: { timeout: 5000 } });
      const preference = new Preference(client);

      const { title, price, quantity } = req.body;
      
      const parsedPrice = parseFloat(price);
      if (isNaN(parsedPrice)) {
         return res.status(400).json({ error: "Invalid price" });
      }

      const body: any = {
        items: [
          {
            id: 'ingress-1',
            title: title || 'Ingresso RG Bar Club',
            quantity: quantity || 1,
            unit_price: parsedPrice,
            currency_id: 'BRL',
          }
        ],
        back_urls: {
          success: `${process.env.APP_URL || 'http://localhost:3000'}/agenda`,
          failure: `${process.env.APP_URL || 'http://localhost:3000'}/agenda`,
          pending: `${process.env.APP_URL || 'http://localhost:3000'}/agenda`
        },
        auto_return: 'approved'
      };

      // Handle Split Payment if configured
      if (config.splitCollectorId && config.splitFeePercentage && parseFloat(config.splitFeePercentage) > 0) {
         let applySplit = true;
         if (config.splitMode === 'percentage_with_goal') {
            const goal = parseFloat(config.splitGoalAmount || '0');
            const acc = parseFloat(config.splitAccumulatedAmount || '0');
            if (goal > 0 && acc >= goal) {
               applySplit = false;
            }
         }
         if (applySplit) {
            const feePercent = parseFloat(config.splitFeePercentage);
            const totalAmount = parsedPrice * (quantity || 1);
            const feeAmount = parseFloat(((totalAmount * feePercent) / 100).toFixed(2));
            
            // Split configuration requires total amount minus the fee to go to the secondary account
            // or specific configuration depending on the setup. Usually:
            body.marketplace_fee = feeAmount;
         }
      }

      const response = await preference.create({ body });
      res.json({ init_point: response.init_point });

    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create preference" });
    }
  });


// Vite middleware for development (async setup)
async function startViteServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  }
}

if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  startViteServer();
} else {
  // On Vercel we start Vite/static server, but Vercel doesn't need app.listen()
  startViteServer();
}
