'use client';

import { useState } from 'react';
import type { Notify, Pedido, Status } from '@/lib/types';
import { STATUS } from '@/lib/types';
import { brl, desc, dt, tot, norm, textoPedido, linkWhats, clienteDoPedido } from '@/lib/formato';
import { mudarStatus, excluirPedido, restaurarPedido } from '@/lib/firestore-actions';
import { useFirebase } from './FirebaseProvider';
import { ProdutoImagem } from './ProdutoImagem';

export function Pedidos({ notify }: { notify: Notify }) {
  const { pedidos, clientes, carregando } = useFirebase();
  const [filtro, setFiltro] = useState<'Todos' | Status>('Todos');
  const [q, setQ] = useState('');

  const qn = norm(q.trim());
  const lista = pedidos.filter((o) =>
    (filtro === 'Todos' || o.status === filtro) &&
    (!qn || norm(`#${o.n} ${o.cliente} ${o.itens.map(desc).join(' ')}`).includes(qn)));

  const copiar = (t: string) =>
    navigator.clipboard?.writeText(t).then(() => notify('Pedido copiado')).catch(() => notify('Não foi possível copiar'));

  async function excluir(o: Pedido) {
    try {
      await excluirPedido(o.id);
      notify(`Pedido #${o.n} excluído`, 'Desfazer', () => { restaurarPedido(o).catch(() => notify('Não foi possível desfazer')); });
    } catch { notify('Não foi possível excluir'); }
  }

  const proximo = (o: Pedido) =>
    mudarStatus(o.id, STATUS[(STATUS.indexOf(o.status) + 1) % STATUS.length]).catch(() => notify('Não foi possível mudar o status'));

  return (
    <section className="panel">
      <h2>Pedidos</h2>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar cliente, produto ou nº" />
      <div className="chips">
        {(['Todos', ...STATUS] as const).map((s) => (
          <button key={s} aria-pressed={s === filtro} onClick={() => setFiltro(s)}>
            {s} ({s === 'Todos' ? pedidos.length : pedidos.filter((o) => o.status === s).length})
          </button>
        ))}
      </div>
      {carregando && <p className="empty">Carregando…</p>}
      {!carregando && lista.length === 0 && <p className="empty">Nenhum pedido aqui.</p>}
      {lista.map((o) => (
        <article className="ord" key={o.id}>
          <header>
            <b>#{o.n}</b>
            <span>{o.cliente || 'Sem cadastro'}</span>
            <button className={'st st-' + o.status} title="Mudar status" onClick={() => proximo(o)}>{o.status}</button>
          </header>
          <ul>{o.itens.map((i, k) => <li key={k}><ProdutoImagem item={i} tamanho={40} /><span>{i.qtd}× {desc(i)}</span><b>{brl(i.qtd * i.preco)}</b></li>)}</ul>
          <footer><small>{dt(o.t)} · {o.pag}{o.por ? ' · por ' + o.por : ''}</small><b>{brl(tot(o.itens))}</b></footer>
          <div className="acts">
            <button onClick={() => copiar(textoPedido(o))}>Copiar</button>
            <a href={linkWhats(clienteDoPedido(o, clientes)?.tel, textoPedido(o))} target="_blank" rel="noopener noreferrer">WhatsApp</a>
            <button onClick={() => excluir(o)}>Excluir</button>
          </div>
        </article>
      ))}
    </section>
  );
}
