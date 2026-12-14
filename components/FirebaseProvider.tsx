'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, signInWithEmailAndPassword, sendEmailVerification,
  sendPasswordResetEmail, signOut, type User, type AuthProvider,
} from 'firebase/auth';
import { collection, doc, getDoc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { auth, db, googleProvider, appleProvider, firebaseConfigurado } from '@/lib/firebase';
import { ADMIN_EMAILS } from '@/lib/config';
import type { Cliente, Foto, Pedido } from '@/lib/types';

interface Ctx {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  clientes: Cliente[];
  pedidos: Pedido[];
  carregando: boolean;
  fotos: Record<string, Foto>;
  entrarEmail: (email: string, senha: string) => Promise<void>;
  entrarGoogle: () => Promise<void>;
  entrarApple: () => Promise<void>;
  esqueciSenha: (email: string) => Promise<void>;
  reenviarVerificacao: () => Promise<void>;
  sair: () => Promise<void>;
  erroLogin: string;
}

const FirebaseContext = createContext<Ctx | null>(null);

const mensagemErro = (e: unknown) => {
  const c = (e as { code?: string })?.code || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) return 'E-mail ou senha incorretos.';
  if (/too-many-requests/.test(c)) return 'Muitas tentativas. Aguarde alguns minutos.';
  if (/popup-closed|cancelled-popup/.test(c)) return 'Login cancelado.';
  if (/popup-blocked/.test(c)) return 'O navegador bloqueou a janela de login. Libere pop-ups e tente de novo.';
  if (/operation-not-allowed/.test(c)) return 'Esse tipo de login ainda não foi ativado no Firebase.';
  if (/account-exists-with-different-credential/.test(c)) return 'Esse e-mail já entra por outro método (Google ou senha). Use o método original.';
  if (/network/.test(c)) return 'Sem conexão com a internet.';
  if (/unauthorized-domain/.test(c)) return 'Este endereço não está autorizado no Firebase (Authentication → Settings → Authorized domains).';
  return 'Não foi possível entrar. Tente de novo.';
};

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!firebaseConfigurado);
  const [adminDoc, setAdminDoc] = useState(false);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [fotos, setFotos] = useState<Record<string, Foto>>({});
  const [erroLogin, setErroLogin] = useState('');

  useEffect(() => {
    if (!firebaseConfigurado) return;
    // volta de um login feito por redirecionamento (quando a janela foi bloqueada)
    getRedirectResult(auth).catch((e) => setErroLogin(mensagemErro(e)));
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAdminDoc(false);
      if (u?.emailVerified && !ADMIN_EMAILS.includes(u.email || '')) {
        try { setAdminDoc((await getDoc(doc(db, 'admins', u.uid))).exists()); } catch { /* sem acesso */ }
      }
      setAuthReady(true);
    });
  }, []);

  const isAdmin = useMemo(
    () => !!user?.emailVerified && (ADMIN_EMAILS.includes(user.email || '') || adminDoc),
    [user, adminDoc]
  );

  // dados em tempo real (só para o administrador)
  useEffect(() => {
    if (!isAdmin) { setClientes([]); setPedidos([]); setFotos({}); return; }
    setCarregando(true);
    const u1 = onSnapshot(query(collection(db, 'clientes'), orderBy('nome')), (s) =>
      setClientes(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Cliente, 'id'>) }))));
    const u2 = onSnapshot(query(collection(db, 'pedidos'), orderBy('t', 'desc'), limit(1000)), (s) => {
      setPedidos(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Pedido, 'id'>) })));
      setCarregando(false);
    }, () => setCarregando(false));
    const u3 = onSnapshot(collection(db, 'fotos'), (s) => {
      const m: Record<string, Foto> = {};
      s.docs.forEach((d) => { m[d.id] = { chave: d.id, ...(d.data() as Omit<Foto, 'chave'>) }; });
      setFotos(m);
    });
    return () => { u1(); u2(); u3(); };
  }, [isAdmin]);

  // tenta abrir a janela do Google/Apple; se o navegador bloquear, faz o login na própria aba
  async function social(p: AuthProvider) {
    setErroLogin('');
    try {
      await signInWithPopup(auth, p);
    } catch (e) {
      const c = (e as { code?: string })?.code || '';
      if (/popup-blocked|operation-not-supported|web-storage-unsupported/.test(c)) {
        await signInWithRedirect(auth, p);
        return;
      }
      throw new Error(mensagemErro(e));
    }
  }

  const value: Ctx = {
    user, authReady, isAdmin, clientes, pedidos, carregando, fotos, erroLogin,
    async entrarEmail(email, senha) {
      try {
        const r = await signInWithEmailAndPassword(auth, email.trim(), senha);
        if (!r.user.emailVerified) await sendEmailVerification(r.user).catch(() => undefined);
      } catch (e) { throw new Error(mensagemErro(e)); }
    },
    entrarGoogle: () => social(googleProvider),
    entrarApple: () => social(appleProvider),
    async esqueciSenha(email) {
      try { await sendPasswordResetEmail(auth, email.trim()); } catch (e) { throw new Error(mensagemErro(e)); }
    },
    async reenviarVerificacao() {
      if (auth.currentUser) await sendEmailVerification(auth.currentUser);
    },
    sair: () => signOut(auth),
  };

  return <FirebaseContext.Provider value={value}>{children}</FirebaseContext.Provider>;
}

export function useFirebase() {
  const c = useContext(FirebaseContext);
  if (!c) throw new Error('useFirebase precisa estar dentro de FirebaseProvider');
  return c;
}
