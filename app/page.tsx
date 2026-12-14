'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ShoppingBag, UserRound, Plus, ListChecks, ChartColumn, LoaderCircle } from 'lucide-react';
import type { View } from '@/lib/types';
import { brl, tot, inicioPeriodo } from '@/lib/formato';
import { auth, firebaseConfigurado } from '@/lib/firebase';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { useFirebase } from '@/components/FirebaseProvider';
import { Login } from '@/components/Login';
import { Clientes } from '@/components/Clientes';
import { NovoPedido } from '@/components/NovoPedido';
import { Pedidos } from '@/components/Pedidos';
import { Resumo } from '@/components/Resumo';

const ABAS = [
  { v: 'clientes' as View, nome: 'Clientes', Ic: UserRound },
  { v: 'novo' as View, nome: 'Pedido', Ic: Plus },
  { v: 'pedidos' as View, nome: 'Pedidos', Ic: ListChecks },
  { v: 'resumo' as View, nome: 'Resumo', Ic: ChartColumn },
];

type Toast = { msg: string; act?: string; fn?: () => void } | null;

function Centro({ children }: { children: React.ReactNode }) {
  return (
    <div className="login">
      <div className="box">
        <div className="logo"><i><ShoppingBag size={24} color="#0b2545" strokeWidth={2.4} /></i>Pedido Já</div>
        <div className="panel center">{children}</div>
      </div>
    </div>
  );
}

export default function Home() {
  const { user, authReady, isAdmin, pedidos, sair, reenviarVerificacao } = useFirebase();
  usePWAInstall(); // registra o service worker
  const [view, setView] = useState<View>('novo');
  const [selId, setSelId] = useState('');
  const [toast, setToast] = useState<Toast>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const notify = useCallback((msg: string, act?: string, fn?: () => void) => {
    setToast({ msg, act, fn });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), act ? 6000 : 2600);
  }, []);
  const go = useCallback((v: View) => { setView(v); window.scrollTo({ top: 0 }); }, []);
  const selecionar = useCallback((id: string) => setSelId(id), []);

  if (!firebaseConfigurado) {
    return (
      <Centro>
        <h1>Falta configurar o Firebase</h1>
        <p className="sub">Preencha o arquivo <b>firebase-applet-config.json</b> com os dados do seu projeto (veja o README).</p>
      </Centro>
    );
  }
  if (!authReady) return <Centro><LoaderCircle className="spin" size={28} /><p className="sub">Carregando…</p></Centro>;
  if (!user) return <Login />;

  if (!user.emailVerified) {
    return (
      <Centro>
        <h1>Confirme seu e-mail</h1>
        <p className="sub">Enviamos um link de confirmação para <b>{user.email}</b>. Abra o e-mail, confirme e volte aqui.</p>
        <button className="pri" onClick={async () => { await auth.currentUser?.reload(); await auth.currentUser?.getIdToken(true); location.reload(); }}>Já confirmei</button>
        <button className="mt" style={{ width: '100%' }} onClick={() => reenviarVerificacao().then(() => notify('E-mail reenviado')).catch(() => notify('Aguarde um pouco para reenviar'))}>Reenviar e-mail</button>
        <button className="link" onClick={() => sair()}>Entrar com outra conta</button>
        {toast && <div className="toast" role="status"><span>{toast.msg}</span></div>}
      </Centro>
    );
  }

  if (!isAdmin) {
    return (
      <Centro>
        <h1>Acesso restrito</h1>
        <p className="sub">A conta <b>{user.email}</b> não é administradora deste app.</p>
        <button className="pri" onClick={() => sair()}>Sair e entrar com outra conta</button>
      </Centro>
    );
  }

  const hoje = pedidos.filter((o) => o.t >= inicioPeriodo('hoje')).reduce((s, o) => s + tot(o.itens), 0);

  return (
    <div className="app">
      <header className="top">
        <div className="wrap bar">
          <div className="logo"><i><ShoppingBag size={20} color="#0b2545" strokeWidth={2.4} /></i>Pedido Já</div>
          <div className="today">Vendido hoje<b>{brl(hoje)}</b></div>
        </div>
      </header>

      <main className="wrap">
        {view === 'clientes' && <Clientes notify={notify} go={go} selecionar={selecionar} />}
        {view === 'novo' && <NovoPedido notify={notify} go={go} selId={selId} selecionar={selecionar} />}
        {view === 'pedidos' && <Pedidos notify={notify} />}
        {view === 'resumo' && <Resumo notify={notify} />}
      </main>

      <nav>
        <div className="wrap">
          {ABAS.map(({ v, nome, Ic }) => (
            <button key={v} aria-current={view === v} onClick={() => go(v)}><Ic size={22} />{nome}</button>
          ))}
        </div>
      </nav>

      {toast && (
        <div className="toast" role="status">
          <span>{toast.msg}</span>
          {toast.act && <button onClick={() => { toast.fn?.(); setToast(null); }}>{toast.act}</button>}
        </div>
      )}
    </div>
  );
}
