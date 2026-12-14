'use client';

import { useState, type FormEvent } from 'react';
import type { Cliente, Notify, View } from '@/lib/types';
import { brl, dt, tot, norm, dig, mascaraCpf, mascaraTel, cpfValido, linkWhats } from '@/lib/formato';
import { salvarCliente, excluirCliente, restaurarCliente } from '@/lib/firestore-actions';
import { useFirebase } from './FirebaseProvider';

type Props = { notify: Notify; go: (v: View) => void; selecionar: (id: string) => void };
const vazio = { nome: '', cpf: '', rg: '', tel: '' };

export function Clientes({ notify, go, selecionar }: Props) {
  const { clientes, pedidos } = useFirebase();
  const [f, setF] = useState(vazio);
  const [editId, setEditId] = useState<string | null>(null);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [q, setQ] = useState('');

  const limpar = () => { setF(vazio); setEditId(null); setErro(''); };
  const fazerPedido = (id: string) => { selecionar(id); go('novo'); };

  async function salvar(e: FormEvent) {
    e.preventDefault();
    const c = { nome: f.nome.trim().replace(/\s+/g, ' '), cpf: f.cpf.trim(), rg: f.rg.trim(), tel: f.tel.trim() };
    if (c.nome.length < 2) return setErro('Informe o nome do cliente.');
    if (c.cpf && !cpfValido(c.cpf)) return setErro('CPF inválido — confira os números.');
    if (c.cpf && clientes.some((x) => x.id !== editId && dig(x.cpf) === dig(c.cpf))) return setErro('Já existe um cliente com esse CPF.');
    if (c.tel && dig(c.tel).length < 10) return setErro('Celular incompleto — use DDD + número.');
    setSalvando(true);
    try {
      const id = await salvarCliente(c, editId || undefined);
      limpar();
      notify(`${c.nome} salvo`, 'Fazer pedido', () => fazerPedido(id));
    } catch {
      setErro('Não foi possível salvar. Verifique a internet e tente de novo.');
    } finally {
      setSalvando(false);
    }
  }

  function editar(c: Cliente) {
    setEditId(c.id);
    setF({ nome: c.nome, cpf: c.cpf, rg: c.rg, tel: c.tel });
    setErro('');
    window.scrollTo({ top: 0 });
  }

  async function excluir(c: Cliente) {
    try {
      await excluirCliente(c.id);
      notify(`${c.nome} excluído`, 'Desfazer', () => { restaurarCliente(c).catch(() => notify('Não foi possível desfazer')); });
    } catch { notify('Não foi possível excluir'); }
  }

  const qn = norm(q.trim()), qd = dig(q);
  const lista = clientes
    .filter((c) => !qn || norm(c.nome).includes(qn) || (qd.length >= 3 && (dig(c.cpf).includes(qd) || dig(c.tel).includes(qd))))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  return (
    <section>
      <div className="panel">
        <h2>{editId ? 'Editar cliente' : 'Cadastrar cliente'}</h2>
        <form className="cform" onSubmit={salvar} noValidate>
          <label className="lbl full">Nome completo *
            <input value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} placeholder="Ex.: Gustavo Silva" autoComplete="off" />
          </label>
          <label className="lbl">CPF
            <input value={f.cpf} onChange={(e) => setF({ ...f, cpf: mascaraCpf(e.target.value) })} inputMode="numeric" placeholder="000.000.000-00" />
          </label>
          <label className="lbl">RG
            <input value={f.rg} onChange={(e) => setF({ ...f, rg: e.target.value.toUpperCase() })} maxLength={16} placeholder="00.000.000-0" />
          </label>
          <label className="lbl full">Celular
            <input value={f.tel} onChange={(e) => setF({ ...f, tel: mascaraTel(e.target.value) })} inputMode="tel" placeholder="(11) 90000-0000" />
          </label>
          {erro && <p className="err full" role="alert">{erro}</p>}
          <button className="pri full" type="submit" disabled={salvando}>{salvando ? 'Salvando…' : editId ? 'Salvar alterações' : 'Salvar cliente'}</button>
          {editId && <button className="full" type="button" onClick={limpar}>Cancelar edição</button>}
        </form>
      </div>

      <div className="panel">
        <h2>Clientes ({clientes.length})</h2>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome, CPF ou celular" />
        <div className="mt">
          {lista.length === 0 && (
            <p className="empty">{clientes.length ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado ainda. Cadastre o primeiro acima.'}</p>
          )}
          {lista.map((c) => {
            const os = pedidos.filter((o) => o.clienteId === c.id);
            return (
              <article className="cli" key={c.id}>
                <div className="ch">
                  <div className="av">{c.nome[0]?.toUpperCase()}</div>
                  <div className="cn">
                    <b>{c.nome}</b>
                    <small>{c.cpf ? 'CPF ' + c.cpf : 'Sem CPF'}{c.rg ? ' · RG ' + c.rg : ''}</small>
                    <small>{c.tel || 'Sem celular'}</small>
                  </div>
                  <div className="cs">{os.length} pedido(s)<b>{brl(os.reduce((s, o) => s + tot(o.itens), 0))}</b></div>
                </div>
                <div className="acts">
                  <button className="go" onClick={() => fazerPedido(c.id)}>Fazer pedido</button>
                  <button onClick={() => editar(c)}>Editar</button>
                  {dig(c.tel).length >= 10 && <a href={linkWhats(c.tel)} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                  <button onClick={() => excluir(c)}>Excluir</button>
                </div>
                {os.length > 0 && (
                  <details>
                    <summary>Histórico de compras</summary>
                    <ul>
                      {os.map((o) => (
                        <li key={o.id}><span>#{o.n} · {dt(o.t)} · {o.status}</span><b>{brl(tot(o.itens))}</b></li>
                      ))}
                    </ul>
                  </details>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
