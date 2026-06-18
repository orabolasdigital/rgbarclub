import * as dotenv from 'dotenv';
dotenv.config();

console.log("=== AMBIENTE FIREBASE ===");
console.log("FIREBASE_PROJECT_ID:", process.env.FIREBASE_PROJECT_ID);
console.log("FIREBASE_CLIENT_EMAIL:", process.env.FIREBASE_CLIENT_EMAIL ? "Configurado (comprimento: " + process.env.FIREBASE_CLIENT_EMAIL.length + ")" : "Não configurado");
console.log("FIREBASE_PRIVATE_KEY:", process.env.FIREBASE_PRIVATE_KEY ? "Configurado" : "Não configurado");
console.log("FIRESTORE_DATABASE_ID:", process.env.FIRESTORE_DATABASE_ID || "Não especificado");
console.log("FIREBASE_DATABASE_ID:", process.env.FIREBASE_DATABASE_ID || "Não especificado");
