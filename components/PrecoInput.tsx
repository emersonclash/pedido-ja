'use client';

import { useEffect, useState } from 'react';

/** 99 → "99,00" */
export const formatarPreco = (v: number) =>
  v ? v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';

/** "1.299,90" / "99,9" / "99.90" → número */
export const lerPreco = (t: string) => {
  const s = t.replace(/[^\d,.]/g, '');
  if (!s) return 0;
  const norm = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : /\.\d{3}$/.test(s) ? s.replace(/\./g, '') : s;
  return Math.round((parseFloat(norm) || 0) * 100) / 100;
};

/** Campo de preço em reais: mostra sempre "99,00" e aceita digitar "99", "99,9" ou "1.299,90". */
export function PrecoInput({ valor, onChange }: { valor: number; onChange: (v: number) => void }) {
  const [texto, setTexto] = useState(formatarPreco(valor));
  const [editando, setEditando] = useState(false);

  // quando o valor muda por voz (fora do campo), atualiza o texto
  useEffect(() => {
    if (!editando) setTexto(formatarPreco(valor));
  }, [valor, editando]);

  return (
    <div className="preco">
      <span>R$</span>
      <input
        inputMode="decimal"
        value={texto}
        placeholder="0,00"
        onFocus={() => setEditando(true)}
        onChange={(e) => {
          const t = e.target.value.replace(/[^\d,.]/g, '');
          setTexto(t);
          onChange(lerPreco(t));
        }}
        onBlur={() => {
          setEditando(false);
          setTexto(formatarPreco(lerPreco(texto)));
        }}
      />
    </div>
  );
}
