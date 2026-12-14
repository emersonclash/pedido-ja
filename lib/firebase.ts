import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, OAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '@/firebase-applet-config.json';

type Config = typeof firebaseConfig & { firestoreDatabaseId?: string };
const cfg = firebaseConfig as Config;

/** false enquanto firebase-applet-config.json estiver vazio */
export const firebaseConfigurado = !!cfg.apiKey && !!cfg.projectId;

const app = firebaseConfigurado ? (getApps().length ? getApp() : initializeApp(cfg)) : null;

export const auth = app ? getAuth(app) : (null as never);
export const db = app ? (cfg.firestoreDatabaseId ? getFirestore(app, cfg.firestoreDatabaseId) : getFirestore(app)) : (null as never);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const appleProvider = new OAuthProvider('apple.com');
appleProvider.addScope('email');
appleProvider.addScope('name');
appleProvider.setCustomParameters({ locale: 'pt_BR' });
