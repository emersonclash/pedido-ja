'use client';

import { useState } from 'react';
import { brl, tot, inicioPeriodo } from '@/lib/formato';
import { useFirebase } from './FirebaseProvider';
import { PWAInstallButton } from './PWAInstallButton';
import { Fotos } from './Fotos';
import type { Notify } from '@/lib/types';

function Barras({ dados }: { dados: Record<string, number> }) {
  const e = Object.entries(dados).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const mx = e[0]?.[1] || 1;
  if (!e.length) return <p className="empty">Sem vendas no período.</p>;
  return (
    <div className="bars">
      {e.map(([k, v]) => (
        <div className="br" key={k}><span>{k}</span><div className="tr"><i style={{ width: Math.max(3, (v / mx) * 100) + '%' }} /></div><b>{brl(v)}</b></div>
      ))}
    </div>
  );
}

export function Resumo({ notify }: { notify: Notify }) {
  const { pedidos, user, sair } = useFirebase();
  const [per, setPer] = useState('hoje');

  const os = pedidos.filter((o) => o.t >= inicioPeriodo(per));
  const v = os.reduce((a, o) => a + tot(o.itens), 0);
  const pecas = os.reduce((a, o) => a + o.itens.reduce((b, i) => b + i.qtd, 0), 0);
  const receber = os.filter((o) => o.status === 'Pendente').reduce((a, o) => a + tot(o.itens), 0);
  const cat: Record<string, number> = {}, mar: Record<string, number> = {};
  os.forEach((o) => o.itens.forEach((i) => {
    const x = i.qtd * i.preco;
    cat[i.cat || 'Outros'] = (cat[i.cat || 'Outros'] || 0) + x;
    if (i.marca) mar[i.marca] = (mar[i.marca] || 0) + x;
  }));

  return (
    <section>
      <div className="panel">
        <h2>Resumo de vendas</h2>
        <div className="chips">
          {[['hoje', 'Hoje'], ['7d', '7 dias'], ['tudo', 'Tudo']].map(([k, l]) => (
            <button key={k} aria-pressed={k === per} onClick={() => setPer(k)}>{l}</button>
          ))}
        </div>
        <div className="kpis">
          <div className="kpi big"><small>Total vendido</small><b>{brl(v)}</b></div>
          <div className="kpi"><small>Pedidos</small><b>{os.length}</b></div>
          <div className="kpi"><small>Peças</small><b>{pecas}</b></div>
          <div className="kpi"><small>Ticket médio</small><b>{brl(os.length ? v / os.length : 0)}</b></div>
          <div className="kpi"><small>A receber</small><b>{brl(receber)}</b></div>
        </div>
        <h3>Por produto</h3><Barras dados={cat} />
        <h3>Marcas que mais vendem</h3><Barras dados={mar} />
      </div>

      <Fotos notify={notify} />

      <div className="panel conta">
        <h2>Conta</h2>
        <p className="hint" style={{ marginTop: 0 }}>Conectado como <b>{user?.email}</b></p>
        <PWAInstallButton />
        <button style={{ width: '100%', color: 'var(--red)' }} onClick={() => sair()}>Sair</button>
      </div>
    </section>
  );
}
