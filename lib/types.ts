export interface Item {
  cat: string;
  marca: string;
  modelo: string;
  cor: string;
  tam: string;
  qtd: number;
  preco: number;
}

export type Status = 'Pendente' | 'Pago' | 'Entregue';
export const STATUS: Status[] = ['Pendente', 'Pago', 'Entregue'];

export interface Pedido {
  id: string;
  n: number;
  clienteId: string;
  cliente: string;
  pag: string;
  status: Status;
  t: number;
  itens: Item[];
  por: string;
}

export interface Cliente {
  id: string;
  nome: string;
  cpf: string;
  rg: string;
  tel: string;
  t: number;
}

export interface Foto {
  chave: string;
  cat: string;
  marca: string;
  img: string; // imagem JPEG comprimida (data URL)
}

export type View = 'clientes' | 'novo' | 'pedidos' | 'resumo';
export type Notify = (msg: string, act?: string, fn?: () => void) => void;
