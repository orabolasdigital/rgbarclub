import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Configuração Firebase (usando as chaves nativas do AI Studio que são válidas)
const firebaseConfig = {
  projectId: "gen-lang-client-0089905952",
  appId: "1:458369863669:web:08a366eab59b2cc7dcdabc",
  apiKey: "AIzaSyDHgiGXN8VyQEvGzleTgK6KDhxT8Gd6Z7A",
  authDomain: "gen-lang-client-0089905952.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6",
  storageBucket: "gen-lang-client-0089905952.firebasestorage.app",
  messagingSenderId: "458369863669",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, "ai-studio-2ef709c0-b960-4288-948f-13cd703217a6");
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
