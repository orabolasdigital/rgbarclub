import fs from 'fs';
let code = fs.readFileSync('server.ts', 'utf-8');
code = code.replace(/const db = admin\.firestore\(\);/g, 'const { getFirestore } = await import("firebase-admin/firestore");\n          const db = getFirestore();');
fs.writeFileSync('server.ts', code);
console.log('patched');
