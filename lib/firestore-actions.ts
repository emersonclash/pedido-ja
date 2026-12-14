import {
  collection, doc, setDoc, updateDoc, deleteDoc, runTransaction, writeBatch, query, where, getDocs,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Cliente, Foto, Item, Pedido, Status } from '@/lib/types';

const novoId = (col: string) => doc(collection(db, col)).id;

/* ---------- clientes ---------- */
export async function salvarCliente(dados: Omit<Cliente, 'id' | 't'>, id?: string) {
  if (id) {
    await updateDoc(doc(db, 'clientes', id), { ...dados });
    // mantém o nome atualizado nos pedidos desse cliente
    const ps = await getDocs(query(collection(db, 'pedidos'), where('clienteId', '==', id)));
    if (!ps.empty) {
      const b = writeBatch(db);
      ps.forEach((p) => b.update(p.ref, { cliente: dados.nome }));
      await b.commit();
    }
    return id;
  }
  const nid = novoId('clientes');
  await setDoc(doc(db, 'clientes', nid), { ...dados, t: Date.now() });
  return nid;
}

export const excluirCliente = (id: string) => deleteDoc(doc(db, 'clientes', id));
export const restaurarCliente = ({ id, ...c }: Cliente) => setDoc(doc(db, 'clientes', id), c);

/* ---------- pedidos ---------- */
export async function criarPedido(p: { clienteId: string; cliente: string; pag: string; itens: Item[]; por: string }) {
  const ref = doc(collection(db, 'pedidos'));
  const cont = doc(db, 'config', 'contador');
  return runTransaction(db, async (tx) => {
    const c = await tx.get(cont);
    const n = ((c.exists() ? (c.data().seq as number) : 0) || 0) + 1;
    tx.set(cont, { seq: n });
    tx.set(ref, { ...p, n, status: 'Pendente', t: Date.now() });
    return n;
  });
}

export const mudarStatus = (id: string, status: Status) => updateDoc(doc(db, 'pedidos', id), { status });
export const excluirPedido = (id: string) => deleteDoc(doc(db, 'pedidos', id));
export const restaurarPedido = ({ id, ...p }: Pedido) => setDoc(doc(db, 'pedidos', id), p);

/* ---------- fotos dos produtos ---------- */
export const salvarFoto = ({ chave, ...f }: Foto) => setDoc(doc(db, 'fotos', chave), f);
export const excluirFoto = (chave: string) => deleteDoc(doc(db, 'fotos', chave));
