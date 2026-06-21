import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
// @ts-ignore
import appletConfig from '../../firebase-applet-config.json';

// @ts-ignore
const isProduction = import.meta.env.PROD || import.meta.env.VITE_VERCEL_ENV === "production" || window.location.hostname.includes("rgbarclub") || window.location.hostname.includes("vercel.app");

// Configuração ORIGINAL de Produção do Cliente (rgbarclub)
let firebaseConfig = {
  // @ts-ignore
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyCrzfRygY84DSdz9uGM2OSpgxJYRsDGyrI",
  // @ts-ignore
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "rgbarclub.firebaseapp.com",
  // @ts-ignore
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "rgbarclub",
  // @ts-ignore
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "rgbarclub.firebasestorage.app",
  // @ts-ignore
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "714023951034",
  // @ts-ignore
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:714023951034:web:90fd7f32d3fc148f0dc083",
  // @ts-ignore
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-5MN6Q706MV"
};

let dbId = "";

// if (!isProduction && appletConfig && appletConfig.projectId && appletConfig.projectId !== "rgbarclub") {
//   firebaseConfig = {
//     apiKey: appletConfig.apiKey,
//     authDomain: appletConfig.authDomain,
//     projectId: appletConfig.projectId,
//     storageBucket: appletConfig.storageBucket,
//     messagingSenderId: appletConfig.messagingSenderId,
//     appId: appletConfig.appId,
//     // @ts-ignore
//     measurementId: appletConfig.measurementId || ""
//   };
//   // @ts-ignore
//   dbId = appletConfig.firestoreDatabaseId || "";
// }

console.log("🔥 [Firebase Client] Project:", firebaseConfig.projectId, "| DB_ID:", dbId);

const app = initializeApp(firebaseConfig);
export const db = dbId ? initializeFirestore(app, {}, dbId) : getFirestore(app);
export const auth = getAuth(app);
export const storage = getStorage(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo, null, 2));
  throw new Error(JSON.stringify(errInfo));
}
