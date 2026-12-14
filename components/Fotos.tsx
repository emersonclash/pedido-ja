'use client';

import { useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import type { Notify } from '@/lib/types';
import { CATEGORIAS } from '@/lib/interpretador';
import { chaveFoto, comprimirImagem } from '@/lib/fotos';
import { salvarFoto, excluirFoto } from '@/lib/firestore-actions';
import { useFirebase } from './FirebaseProvider';
import { ProdutoImagem } from './ProdutoImagem';

// produtos que já aparecem na tela de fotos
const PADRAO: [string, string][] = [
  ['Tênis', 'Nike'], ['Camiseta', 'Nike'], ['Tênis', 'Adidas'], ['Camiseta', 'Adidas'], ['Camiseta', 'Hering'],
];

export function Fotos({ notify }: { notify: Notify }) {
  const { fotos } = useFirebase();
  const input = useRef<HTMLInputElement>(null);
  const alvo = useRef<{ cat: string; marca: string } | null>(null);
  const [enviando, setEnviando] = useState('');
  const [nova, setNova] = useState({ cat: 'Tênis', marca: '' });

  const extras = Object.values(fotos)
    .filter((f) => !PADRAO.some(([c, m]) => chaveFoto(c, m) === f.chave))
    .map((f) => [f.cat, f.marca] as [string, string]);
  const lista = [...PADRAO, ...extras];

  function escolher(cat: string, marca: string) {
    alvo.current = { cat, marca: marca.trim() };
    input.current?.click();
  }

  async function arquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f || !alvo.current) return;
    const { cat, marca } = alvo.current;
    const chave = chaveFoto(cat, marca);
    setEnviando(chave);
    try {
      const img = await comprimirImagem(f);
      await salvarFoto({ chave, cat, marca, img });
      notify(`Foto de ${cat} ${marca} salva`.trim());
      setNova({ cat: 'Tênis', marca: '' });
    } catch {
      notify('Não foi possível salvar a foto');
    } finally {
      setEnviando('');
    }
  }

  return (
    <div className="panel">
      <h2>Fotos dos produtos</h2>
      <p className="hint" style={{ marginTop: 0 }}>
        Quando o app reconhecer o produto falado, mostra a foto cadastrada aqui. Sem foto, aparece um desenho na cor falada.
      </p>
      <input ref={input} type="file" accept="image/*" hidden onChange={arquivo} />
      <div className="fotos">
        {lista.map(([cat, marca]) => {
          const chave = chaveFoto(cat, marca);
          const tem = !!fotos[chave];
          return (
            <div className="foto" key={chave}>
              <ProdutoImagem item={{ cat, marca, cor: '' }} tamanho={96} />
              <b>{cat} {marca}</b>
              <div className="foto-acts">
                <button onClick={() => escolher(cat, marca)} disabled={enviando === chave}>
                  <Camera size={16} />{enviando === chave ? 'Enviando…' : tem ? 'Trocar' : 'Adicionar foto'}
                </button>
                {tem && (
                  <button aria-label={`Remover foto de ${cat} ${marca}`} onClick={() => excluirFoto(chave).catch(() => notify('Não foi possível remover'))}>
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <h3>Outro produto</h3>
      <div className="inrow">
        <select value={nova.cat} onChange={(e) => setNova({ ...nova, cat: e.target.value })} style={{ maxWidth: 130 }}>
          {CATEGORIAS.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input value={nova.marca} onChange={(e) => setNova({ ...nova, marca: e.target.value })} placeholder="Marca (ex.: Puma)" />
        <button onClick={() => escolher(nova.cat, nova.marca)}><Camera size={16} /></button>
      </div>
    </div>
  );
}
