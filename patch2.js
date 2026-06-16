import fs from 'fs';
let code = fs.readFileSync('server.ts', 'utf-8');
code = code.replace(/const { getFirestore } = await import\("firebase-admin\/firestore"\);\n\s*const db = getFirestore\(\);/g, 'const db = await getFirestoreDB(admin);');
fs.writeFileSync('server.ts', code);
console.log('patched');
