/**
 * Lê a frase falada e transforma em itens de pedido.
 * Ex.: "tênis Nike branco n43 vendido por 199 reais e duas camisetas Hering pretas tamanho M a 59"
 * Roda 100% no aparelho (sem internet e sem custo de IA).
 */
import type { Item } from '@/lib/types';
import { norm, cap } from '@/lib/formato';

export const CATEGORIAS = ['Tênis', 'Camiseta', 'Calça', 'Bermuda'];

const CATS: Record<string, string> = {
  tenis: 'Tênis', sapatenis: 'Tênis',
  camiseta: 'Camiseta', camisa: 'Camiseta', regata: 'Camiseta', blusa: 'Camiseta',
  calca: 'Calça',
  bermuda: 'Bermuda', short: 'Bermuda',
};
const catDe = (t: string) => {
  const x = norm(t).replace(/[^a-z]/g, '');
  return CATS[x] || CATS[x.replace(/s$/, '')] || null;
};

// Para incluir marcas novas, adicione aqui: ['como é falado sem acento', 'Como aparece']
const MARCAS: [string, string][] = [
  ['new balance', 'New Balance'], ['under armour', 'Under Armour'], ['calvin klein', 'Calvin Klein'],
  ['all star', 'All Star'], ['ralph lauren', 'Ralph Lauren'], ['tommy', 'Tommy Hilfiger'],
  ['nike', 'Nike'], ['adidas', 'Adidas'], ['puma', 'Puma'], ['mizuno', 'Mizuno'], ['olympikus', 'Olympikus'],
  ['asics', 'Asics'], ['vans', 'Vans'], ['converse', 'Converse'], ['fila', 'Fila'], ['reebok', 'Reebok'],
  ['lacoste', 'Lacoste'], ['hering', 'Hering'], ['oakley', 'Oakley'], ['reserva', 'Reserva'], ['levis', "Levi's"],
  ['jordan', 'Jordan'], ['umbro', 'Umbro'], ['kappa', 'Kappa'], ['quiksilver', 'Quiksilver'], ['hurley', 'Hurley'],
  ['cyclone', 'Cyclone'], ['diadora', 'Diadora'], ['penalty', 'Penalty'], ['topper', 'Topper'],
];

const CORES = ['azul marinho', 'azul claro', 'azul escuro', 'azul bebe', 'off white', 'verde militar', 'verde agua',
  'verde escuro', 'branco', 'branca', 'preto', 'preta', 'azul', 'vermelho', 'vermelha', 'verde', 'cinza', 'bege',
  'rosa', 'amarelo', 'amarela', 'marrom', 'laranja', 'roxo', 'roxa', 'vinho', 'creme', 'caqui', 'grafite',
  'dourado', 'dourada', 'prata', 'colorido', 'colorida'];
const COR_EXIBIR: Record<string, string> = { 'azul bebe': 'Azul bebê', 'verde agua': 'Verde-água', 'off white': 'Off-white' };

const QTD: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10 };
const IGNORAR = new Set('de do da dos das o a os as um uma e com cor vendido vendida vendidos por numero num n no nr tamanho tam reais real preco valor modelo marca r$ cada centavos unidade unidades par pares'.split(' '));

const num = (s: string) => parseFloat(String(s).replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')) || 0;
const P = '(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)';

/* ---------- números falados por extenso → algarismos ---------- */
const NUM: Record<string, number> = {
  zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10,
  onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18,
  dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80,
  noventa: 90, cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, quatrocentos: 400,
  quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900,
};
const casa = (v: number) => (v >= 100 ? 3 : v >= 20 ? 2 : 1);
const limpa = (t: string) => norm(t).replace(/[^a-z]/g, '');
const ehEspaco = (t: string) => /^\s+$/.test(t);

export function extensoParaNumero(texto: string) {
  const tk = texto.split(/(\s+)/);
  const out: string[] = [];
  let i = 0;
  while (i < tk.length) {
    const w = limpa(tk[i]);
    if (!(w in NUM) && w !== 'mil') { out.push(tk[i]); i++; continue; }
    let total = 0, atual = 0, ultima = 9, j = i, fim = i;
    while (j < tk.length) {
      if (ehEspaco(tk[j])) { j++; continue; }
      const x = limpa(tk[j]);
      if (x === 'mil') { total += (atual || 1) * 1000; atual = 0; ultima = 4; fim = j; j++; continue; }
      if (x in NUM) {
        const v = NUM[x];
        if (ultima !== 4 && casa(v) >= ultima) break;
        atual += v; ultima = casa(v); fim = j; j++; continue;
      }
      if (x === 'e') {
        let k = j + 1;
        while (k < tk.length && ehEspaco(tk[k])) k++;
        const y = limpa(tk[k] || '');
        if (y in NUM && casa(NUM[y]) < ultima) { j = k; continue; }
      }
      break;
    }
    out.push(String(total + atual));
    i = fim + 1;
  }
  return juntarNumeros(out.join(''));
}

/**
 * O reconhecimento de voz às vezes mistura palavra e algarismo: "cento e 99", "duzentos e 99",
 * "mil e 200". Depois da conversão isso vira "100 e 99" — aqui junta em 199.
 * Não junta quando o segundo número é quantidade de outro produto ("100 e 2 camisetas").
 */
function juntarNumeros(texto: string) {
  const re = /\b(\d+)\s+e\s+(\d+)\b(?!\s*(?:x\b|tenis|tênis|sapat|camis|regat|blus|cal[cç]|bermud|short|pares?\b|unidades?\b))/gi;
  let antes = '';
  while (antes !== texto) {
    antes = texto;
    texto = texto.replace(re, (m, x: string, y: string) => {
      const a = +x, b = +y;
      const encaixa =
        (a >= 1000 && a % 1000 === 0 && b < 1000) ||
        (a >= 100 && a % 100 === 0 && b < 100) ||
        (a >= 20 && a % 10 === 0 && b < 10);
      return encaixa ? String(a + b) : m;
    });
  }
  return texto;
}

/* ---------- um item ---------- */
function lerItem(trecho: string): Item {
  let w = ' ' + norm(trecho).replace(/n[º°]/g, 'n ').replace(/[^a-z0-9$,.\s]/g, ' ').replace(/[,.](?!\d)/g, ' ').replace(/\s+/g, ' ') + ' ';
  const it: Item = { cat: '', marca: '', modelo: '', cor: '', tam: '', qtd: 1, preco: 0 };
  const pega = (re: RegExp, fn: (m: RegExpMatchArray) => void) => {
    const m = w.match(re);
    if (!m) return false;
    fn(m);
    w = w.replace(m[0], ' ');
    return true;
  };

  pega(/^\s(\d{1,2}|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez)\s(?=(tenis|sapat|camis|regat|blus|calc|bermud|short))/,
    (m) => (it.qtd = QTD[m[1]] || +m[1] || 1));

  for (const t of w.trim().split(' ')) {
    const c = catDe(t);
    if (c) { it.cat = c; w = w.replace(' ' + t + ' ', ' '); break; }
  }

  pega(/\s(?:n|no|num|numero|nr|tamanho|tam)\.?\s*(\d{2})(?![\d,.]|\s*(?:reais|real))/, (m) => (it.tam = m[1])) ||
    pega(/\s(?:tamanho|tam)\s+(pp|p|m|g|gg|xg|xgg|eg|egg)\s/, (m) => (it.tam = m[1].toUpperCase())) ||
    pega(/\s(pp|gg|xg|xgg|eg|egg)\s/, (m) => (it.tam = m[1].toUpperCase()));

  pega(new RegExp('r\\$\\s*' + P), (m) => (it.preco = num(m[1]))) ||
    pega(new RegExp(P + '\\s*(?:reais|real|conto|pila)(?:\\s+e\\s+(\\d{1,2})(?:\\s*centavos)?)?'),
      (m) => (it.preco = num(m[1]) + (m[2] ? +m[2] / 100 : 0))) ||
    pega(new RegExp('\\s(?:por|valor|preco|a|de)\\s+(?:de\\s+)?' + P + '(?=\\s)'), (m) => (it.preco = num(m[1])));

  if (!it.tam && it.cat === 'Tênis') pega(/\s(3[3-9]|4[0-8])\s/, (m) => (it.tam = m[1]));
  if (!it.tam && (it.cat === 'Calça' || it.cat === 'Bermuda')) pega(/\s(3[4-9]|4\d|5[0-6])\s/, (m) => (it.tam = m[1]));
  if (!it.tam && it.cat && it.cat !== 'Tênis') pega(/\s(p|m|g)\s/, (m) => (it.tam = m[1].toUpperCase()));
  if (!it.preco) pega(new RegExp('\\s' + P + '(?=\\s)'), (m) => { const v = num(m[1]); if (v >= 10) it.preco = v; });

  for (const [b, d] of MARCAS) if (w.includes(' ' + b + ' ')) { it.marca = d; w = w.replace(' ' + b + ' ', ' '); break; }
  for (const c of CORES) {
    const f = [c, c + 's'].find((x) => w.includes(' ' + x + ' '));
    if (f) { it.cor = COR_EXIBIR[c] || c[0].toUpperCase() + c.slice(1); w = w.replace(' ' + f + ' ', ' '); break; }
  }
  it.modelo = cap(w.trim().split(/\s+/).filter((t) => t && !IGNORAR.has(t) && !/^[\d$,.]+$/.test(t)).join(' '));
  return it;
}

/* ---------- frase inteira (pode ter vários itens e o nome do cliente) ---------- */
export function interpretar(frase: string): { cliente: string; itens: Item[] } {
  let texto = extensoParaNumero(frase);
  let cliente = '';
  const cm = texto.toLowerCase().match(/(?:^|\s)(?:cliente|pedido d[oa]|para o|para a|pro|pra)\s+([a-zà-úç]{2,})/);
  if (cm) {
    cliente = cap(cm[1]);
    texto = texto.replace(new RegExp(cm[0].trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
  }
  const tk = texto.trim().split(/\s+/).filter(Boolean);
  const idx: number[] = [];
  tk.forEach((t, i) => { if (catDe(t)) idx.push(i); });
  if (!idx.length) return { cliente, itens: tk.length ? [lerItem(texto)] : [] };
  const ini = idx.map((i, k) => (k === 0 ? 0 : i > 0 && (QTD[norm(tk[i - 1])] || /^\d{1,2}$/.test(tk[i - 1])) ? i - 1 : i));
  return { cliente, itens: ini.map((s, k) => lerItem(tk.slice(s, ini[k + 1] ?? tk.length).join(' '))) };
}
