'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic } from 'lucide-react';
import type { Item, Notify, View } from '@/lib/types';
import { brl, desc, tot, norm } from '@/lib/formato';
import { interpretar, CATEGORIAS } from '@/lib/interpretador';
import { criarVoz } from '@/lib/voz';
import { criarPedido } from '@/lib/firestore-actions';
import { useFirebase } from './FirebaseProvider';
import { ProdutoImagem } from './ProdutoImagem';
import { PrecoInput } from './PrecoInput';

type Props = { notify: Notify; go: (v: View) => void; selId: string; selecionar: (id: string) => void };
const K_CARRINHO = 'pedidoja.carrinho';

export function NovoPedido({ notify, go, selId, selecionar }: Props) {
  const { clientes, pedidos, user } = useFirebase();
  const [fala, setFala] = useState('');
  const [itens, setItens] = useState<Item[]>([]);
  const [parcial, setParcial] = useState('');
  const [ouvindo, setOuvindo] = useState(false);
  const [pag, setPag] = useState('Pix');
  const [carrinho, setCarrinho] = useState<Item[]>([]);
  const [salvando, setSalvando] = useState(false);
  const ultimoCliente = useRef('');
  const clientesRef = useRef(clientes);
  clientesRef.current = clientes;

  // carrinho fica guardado no aparelho até finalizar
  useEffect(() => {
    try { setCarrinho(JSON.parse(localStorage.getItem(K_CARRINHO) || '[]')); } catch { /* vazio */ }
  }, []);
  const mudarCarrinho = (fn: (c: Item[]) => Item[]) => setCarrinho((c) => {
    const n = fn(c);
    try { localStorage.setItem(K_CARRINHO, JSON.stringify(n)); } catch { /* ok */ }
    return n;
  });

  const voz = useMemo(() => criarVoz({
    parcial: setParcial,
    final: (t) => { setParcial(''); setFala((s) => (s.trim() ? s.trim() + ' ' : '') + t.trim()); },
    estado: (on) => { setOuvindo(on); if (!on) setParcial(''); },
    erro: (m) => notify(m),
  }), [notify]);

  // interpreta o texto sempre que ele muda
  useEffect(() => {
    const id = setTimeout(() => {
      const r = interpretar(fala);
      setItens(r.itens);
      if (r.cliente && r.cliente !== ultimoCliente.current) {
        ultimoCliente.current = r.cliente;
        const n = norm(r.cliente), cs = clientesRef.current;
        const c = cs.find((x) => norm(x.nome).split(' ')[0] === n) || cs.find((x) => norm(x.nome).startsWith(n));
        if (c) { selecionar(c.id); notify('Pedido para ' + c.nome); }
        else notify(`${r.cliente} não está cadastrado`, 'Cadastrar', () => go('clientes'));
      }
      if (!r.cliente) ultimoCliente.current = '';
    }, 300);
    return () => clearTimeout(id);
  }, [fala, go, notify, selecionar]);

  const cliente = clientes.find((c) => c.id === selId);
  const mudar = (k: number, campo: keyof Item, v: string) =>
    setItens((a) => a.map((it, i) => (i === k ? { ...it, [campo]: campo === 'qtd' || campo === 'preco' ? +v || 0 : v } : it)));

  function adicionar() {
    mudarCarrinho((c) => [...c, ...itens.map((i) => ({ ...i, qtd: Math.max(1, +i.qtd || 1) }))]);
    setItens([]);
    setFala('');
    notify('Itens adicionados ao pedido');
  }

  async function finalizar() {
    setSalvando(true);
    try {
      const total = tot(carrinho);
      const n = await criarPedido({
        clienteId: cliente?.id || '', cliente: cliente?.nome || '', pag, itens: carrinho,
        por: user?.displayName || user?.email || '',
      });
      mudarCarrinho(() => []);
      notify(`Pedido #${n} salvo · ${brl(total)}`, 'Ver pedidos', () => go('pedidos'));
    } catch {
      notify('Não foi possível salvar o pedido. Verifique a internet.');
    } finally {
      setSalvando(false);
    }
  }

  const qtdCarrinho = (k: number, delta: number) => mudarCarrinho((c) =>
    c.map((i, j) => (j === k ? { ...i, qtd: i.qtd + delta } : i)).filter((i) => i.qtd >= 1));

  return (
    <section>
      <div className="panel who">
        <label className="lbl" htmlFor="cliSel">Pedido para</label>
        <div className="inrow">
          <select id="cliSel" value={selId} onChange={(e) => selecionar(e.target.value)}>
            <option value="">Sem cadastro (balcão)</option>
            {clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
          <button type="button" onClick={() => go('clientes')}>+ Cliente</button>
        </div>
        <div className="cinfo">
          {cliente
            ? <><b>{cliente.nome}</b> · {cliente.cpf ? 'CPF ' + cliente.cpf : 'sem CPF'}{cliente.tel ? ' · ' + cliente.tel : ''} · {pedidos.filter((o) => o.clienteId === cliente.id).length} pedido(s)</>
            : 'Escolha um cliente ou diga “cliente Gustavo” antes do produto.'}
        </div>
      </div>

      <div className="voice">
        <button className={'mic' + (ouvindo ? ' on' : '')} aria-label="Falar o pedido" onClick={() => (ouvindo ? voz.parar() : voz.iniciar())}>
          <Mic size={44} />
        </button>
        <h1>{ouvindo ? 'Ouvindo… toque para parar' : 'Toque e fale o pedido'}</h1>
        <p>Ex.: “tênis Nike branco número 43 por 199 reais e duas camisetas Hering pretas tamanho M a 59”</p>
        <div className="live" aria-live="polite">{parcial}</div>
      </div>

      <div className="panel">
        <h2>O que foi dito</h2>
        <textarea className="say" value={fala} onChange={(e) => setFala(e.target.value)} placeholder="Fale no microfone ou digite aqui…" />
        <p className="hint">No celular, o microfone do teclado também funciona aqui.</p>
        <div className="items">
          {itens.map((i, k) => (
            <div className="it" key={k}>
              <div className="hd">
                <ProdutoImagem item={i} tamanho={84} />
                <span className="it-t">
                  <b>{[i.cat, i.marca].filter(Boolean).join(' ') || `Item ${k + 1}`}</b>
                  <small>{[i.cor, i.tam && (i.cat === 'Tênis' ? 'nº ' : 'tam. ') + i.tam].filter(Boolean).join(' · ')}</small>
                  <small>{i.qtd}× {brl(i.preco)} = <b>{brl(i.qtd * i.preco)}</b></small>
                </span>
                <button onClick={() => setItens((a) => a.filter((_, j) => j !== k))}>Remover</button>
              </div>
              <div className="grid">
                <label className="lbl">Produto
                  <select value={i.cat} onChange={(e) => mudar(k, 'cat', e.target.value)}>
                    {!i.cat && <option value="">—</option>}
                    {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </label>
                <label className="lbl">Marca<input value={i.marca} onChange={(e) => mudar(k, 'marca', e.target.value)} /></label>
                <label className="lbl">Cor<input value={i.cor} onChange={(e) => mudar(k, 'cor', e.target.value)} /></label>
                <label className="lbl w2">Modelo / detalhe<input value={i.modelo} onChange={(e) => mudar(k, 'modelo', e.target.value)} /></label>
                <label className="lbl">Tamanho<input value={i.tam} onChange={(e) => mudar(k, 'tam', e.target.value)} /></label>
                <label className="lbl">Qtd<input type="number" min={1} inputMode="numeric" value={i.qtd} onChange={(e) => mudar(k, 'qtd', e.target.value)} /></label>
                <label className={'lbl w2' + (i.preco ? '' : ' miss')}>
                  {i.preco ? 'Preço unitário' : 'Preço unitário — não entendi, digite'}
                  <PrecoInput valor={i.preco} onChange={(v) => mudar(k, 'preco', String(v))} />
                </label>
              </div>
            </div>
          ))}
        </div>
        <button className="pri mt" disabled={!itens.length} onClick={adicionar}>
          {itens.length ? `Adicionar ${itens.length > 1 ? itens.length + ' itens' : 'ao pedido'} · ${brl(tot(itens))}` : 'Adicionar ao pedido'}
        </button>
      </div>

      <div className="panel cart">
        <h2>Pedido atual{cliente ? ' · ' + cliente.nome.split(' ')[0] : ''}</h2>
        <ul>
          {carrinho.length === 0 && <li className="empty" style={{ display: 'block' }}>Nenhum item ainda. Fale o primeiro produto.</li>}
          {carrinho.map((i, k) => (
            <li key={k}>
              <ProdutoImagem item={i} tamanho={48} />
              <div className="d">{desc(i)}<small>{brl(i.preco)} cada</small></div>
              <div className="qty">
                <button aria-label="Menos" onClick={() => qtdCarrinho(k, -1)}>−</button>
                <b>{i.qtd}</b>
                <button aria-label="Mais" onClick={() => qtdCarrinho(k, 1)}>+</button>
              </div>
            </li>
          ))}
        </ul>
        <div className="totl"><span>Total</span><b>{brl(tot(carrinho))}</b></div>
        <label className="lbl">Pagamento
          <select value={pag} onChange={(e) => setPag(e.target.value)}>
            <option>Pix</option><option>Dinheiro</option><option>Cartão de crédito</option><option>Cartão de débito</option>
          </select>
        </label>
        <button className="pri mt" disabled={!carrinho.length || salvando} onClick={finalizar}>{salvando ? 'Salvando…' : 'Finalizar pedido'}</button>
      </div>
    </section>
  );
}
