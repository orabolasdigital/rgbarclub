import * as admin from 'firebase-admin';
import { getFirestore } from 'firebase-admin/firestore';
console.log(typeof admin.firestore);
console.log(typeof admin.default?.firestore);
console.log(typeof getFirestore);
