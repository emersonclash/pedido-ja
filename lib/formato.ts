import type { Item, Pedido, Cliente } from '@/lib/types';

export const brl = (v: number) =>
  (+v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

/** minúsculas e sem acento, para comparar textos */
export const norm = (s: string) =>
  String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export const cap = (s: string) => s.replace(/(^|\s)\S/g, (c) => c.toUpperCase());

export const dig = (v: string | undefined) => String(v || '').replace(/\D/g, '');

export const dt = (t: number) =>
  new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export const desc = (i: Item) =>
  [i.cat, i.marca, i.modelo, i.cor].filter(Boolean).join(' ') +
  (i.tam ? (i.cat === 'Tênis' || /^\d+$/.test(i.tam) ? ' nº ' : ' tam. ') + i.tam : '');

export const tot = (a: Item[]) => a.reduce((s, i) => s + (+i.qtd || 0) * (+i.preco || 0), 0);

export const mascaraCpf = (v: string) => {
  const d = dig(v).slice(0, 11);
  return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
};

export const mascaraTel = (v: string) => {
  const d = dig(v).slice(0, 11);
  if (d.length < 3) return d;
  return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4,5})(\d{4})$/, '$1-$2');
};

export function cpfValido(v: string) {
  const c = dig(v);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  for (let t = 9; t < 11; t++) {
    let s = 0;
    for (let i = 0; i < t; i++) s += +c[i] * (t + 1 - i);
    if (((s * 10) % 11) % 10 !== +c[t]) return false;
  }
  return true;
}

export const textoPedido = (o: Pedido) =>
  `*Pedido #${o.n}*${o.cliente ? ' — ' + o.cliente : ''}\n${dt(o.t)}\n` +
  o.itens.map((i) => `• ${i.qtd}x ${desc(i)} — ${brl(i.qtd * i.preco)}`).join('\n') +
  `\nTotal: ${brl(tot(o.itens))}\nPagamento: ${o.pag}\nStatus: ${o.status}`;

export const linkWhats = (tel: string | undefined, texto = '') => {
  const d = dig(tel);
  return `https://wa.me/${d.length >= 10 ? '55' + d : ''}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
};

export const inicioPeriodo = (p: string) => {
  const d = new Date();
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return p === 'hoje' ? s : p === '7d' ? s - 6 * 864e5 : 0;
};

export const clienteDoPedido = (o: Pedido, cs: Cliente[]) => cs.find((c) => c.id === o.clienteId);
