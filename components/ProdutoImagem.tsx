'use client';

import type { Item } from '@/lib/types';
import { norm } from '@/lib/formato';
import { fotoDoItem } from '@/lib/fotos';
import { useFirebase } from './FirebaseProvider';

// cor falada → cor do desenho
const CORES: Record<string, string> = {
  branco: '#f8fafc', 'off white': '#f4f1ea', creme: '#f5ecd7', bege: '#d9c6a5', caqui: '#a39770',
  preto: '#1f2937', grafite: '#4b5563', cinza: '#9ca3af', prata: '#c7ccd1',
  azul: '#2563eb', 'azul claro': '#93c5fd', 'azul bebe': '#bfdbfe', 'azul escuro': '#1e3a8a', 'azul marinho': '#1e3a5f',
  vermelho: '#dc2626', vinho: '#7f1d1d', rosa: '#f472b6', laranja: '#f97316', amarelo: '#facc15', dourado: '#d4a017',
  verde: '#16a34a', 'verde escuro': '#14532d', 'verde militar': '#4b5320', 'verde agua': '#5eead4',
  marrom: '#7c4a2d', roxo: '#7c3aed', colorido: '#8ecae6',
};

export function corHex(cor: string) {
  const c = norm(cor).replace(/-/g, ' ').trim()
    .replace(/\b(branc|pret|vermelh|amarel|rox|dourad|colorid)a\b/, '$1o');
  return CORES[c] || '#cbd5e1';
}

const escura = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 110;
};

function Desenho({ cat, cor }: { cat: string; cor: string }) {
  const f = corHex(cor);
  const t = '#0b2545';
  const detalhe = escura(f) ? 'rgba(255,255,255,.55)' : 'rgba(11,37,69,.35)';
  const base = { fill: f, stroke: t, strokeWidth: 2.5, strokeLinejoin: 'round' as const };

  if (cat === 'Tênis') {
    return (
      <svg viewBox="0 0 120 90" aria-hidden="true">
        <path {...base} d="M14 60c0-12 10-18 22-20l18-13c5-4 12-3 15 2l6 12c13 2 27 6 33 15l2 6H14z" />
        <path d="M50 34l8 10M57 29l8 10M44 39l7 9" stroke={detalhe} strokeWidth="3" strokeLinecap="round" />
        <path d="M30 52c12-2 30-1 46 3" stroke={detalhe} strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="10" y="61" width="100" height="11" rx="5.5" fill="#fff" stroke={t} strokeWidth="2.5" />
      </svg>
    );
  }
  if (cat === 'Calça') {
    return (
      <svg viewBox="0 0 120 90" aria-hidden="true">
        <path {...base} d="M40 6h40l5 80H67L60 32l-7 54H35z" />
        <path d="M40 14h40M60 14v18" stroke={detalhe} strokeWidth="2.5" />
      </svg>
    );
  }
  if (cat === 'Bermuda') {
    return (
      <svg viewBox="0 0 120 90" aria-hidden="true">
        <path {...base} d="M33 16h54l7 54H67l-7-28-7 28H26z" />
        <path d="M33 25h54M60 25v17" stroke={detalhe} strokeWidth="2.5" />
      </svg>
    );
  }
  // Camiseta (padrão)
  return (
    <svg viewBox="0 0 120 90" aria-hidden="true">
      <path {...base} d="M42 8l10-4c3 7 13 7 16 0l10 4 22 14-8 15-10-5v52H38V32l-10 5-8-15z" />
      <path d="M52 4c2 8 14 8 16 0" stroke={detalhe} strokeWidth="2.5" fill="none" />
    </svg>
  );
}

/** Mostra a foto cadastrada do produto; se não houver, um desenho na cor falada. */
export function ProdutoImagem({ item, tamanho = 64 }: { item: Pick<Item, 'cat' | 'marca' | 'cor'>; tamanho?: number }) {
  const { fotos } = useFirebase();
  const foto = fotoDoItem(item, fotos);
  return (
    <div className="pimg" style={{ width: tamanho, height: tamanho }} title={[item.cat, item.marca, item.cor].filter(Boolean).join(' ')}>
      {foto ? <img src={foto.img} alt={`${item.cat} ${item.marca}`.trim()} /> : <Desenho cat={item.cat} cor={item.cor} />}
      {item.marca && tamanho >= 56 && <span>{item.marca}</span>}
    </div>
  );
}
