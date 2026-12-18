import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// @ts-ignore
import appletConfig from "../../firebase-applet-config.json";

// Configuração do Firebase dinâmica com fallbacks seguros
const metaEnv = (import.meta as any).env || {};
const isTemplateMode = metaEnv.VITE_APP_MODE === 'template';

// Se for modo de produção/site oficial do RG Bar Club, priorizamos as credenciais reais do RG Bar Club sobre o arquivo de configuração local do AI Studio
const isProductionRG = !isTemplateMode;

const rawProjectId = metaEnv.VITE_FIREBASE_PROJECT_ID || (isProductionRG ? "rgbarclub" : (appletConfig as any)?.projectId || "rgbarclub");
const cleanProjectId = (rawProjectId && (rawProjectId.includes(':') || rawProjectId.startsWith('1:'))) ? "rgbarclub" : (isProductionRG ? "rgbarclub" : rawProjectId);

const firebaseConfig = {
  apiKey: metaEnv.VITE_FIREBASE_API_KEY || (isProductionRG ? "AIzaSyCrzfRygY84DSdz9uGM2OSpgxJYRsDGyrI" : (appletConfig as any)?.apiKey || "AIzaSyCrzfRygY84DSdz9uGM2OSpgxJYRsDGyrI"),
  authDomain: metaEnv.VITE_FIREBASE_AUTH_DOMAIN || (isProductionRG ? "rgbarclub.firebaseapp.com" : (appletConfig as any)?.authDomain || "rgbarclub.firebaseapp.com"),
  projectId: cleanProjectId,
  storageBucket: metaEnv.VITE_FIREBASE_STORAGE_BUCKET || (isProductionRG ? "rgbarclub.firebasestorage.app" : (appletConfig as any)?.storageBucket || "rgbarclub.firebasestorage.app"),
  messagingSenderId: metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || (isProductionRG ? "714023951034" : (appletConfig as any)?.messagingSenderId || "714023951034"),
  appId: metaEnv.VITE_FIREBASE_APP_ID || (isProductionRG ? "1:94580691752:web:7ccd6621ec048f0bdeb61d" : (appletConfig as any)?.appId || "1:94580691752:web:7ccd6621ec048f0bdeb61d"),
  measurementId: metaEnv.VITE_FIREBASE_MEASUREMENT_ID || (isProductionRG ? "G-5MN6Q706MV" : (appletConfig as any)?.measurementId || "G-5MN6Q706MV")
};

// No site oficial do RG Bar Club, o banco de dados oficial é "rgbarclub".
// Se o APP_MODE for 'template', conectamos ao banco customizado do cliente, caso contrário forçamos "rgbarclub" como default.
const dbId = metaEnv.VITE_FIREBASE_DATABASE_ID || (isProductionRG ? "rgbarclub" : (appletConfig as any)?.databaseId || "");

const app = initializeApp(firebaseConfig);
export const db = (dbId && dbId !== "(default)") 
  ? initializeFirestore(app, { experimentalAutoDetectLongPolling: true }, dbId)
  : initializeFirestore(app, { experimentalAutoDetectLongPolling: true });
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
