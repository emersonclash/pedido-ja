import { norm } from '@/lib/formato';
import type { Foto, Item } from '@/lib/types';

/** chave da foto: "tenis-nike", "camiseta-hering"... (sem marca = foto padrão da categoria) */
export const chaveFoto = (cat: string, marca = '') =>
  norm(`${cat} ${marca}`).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** foto da marca → foto padrão da categoria → nenhuma (mostra o desenho) */
export const fotoDoItem = (i: Pick<Item, 'cat' | 'marca'>, fotos: Record<string, Foto>) =>
  (i.marca && fotos[chaveFoto(i.cat, i.marca)]) || fotos[chaveFoto(i.cat)] || null;

/** reduz a foto para no máximo 480 px e JPEG ~80%, para caber no Firestore (limite 1 MB) */
export async function comprimirImagem(file: File, max = 480, qualidade = 0.8): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, erro) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = erro;
      i.src = url;
    });
    const e = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * e);
    c.height = Math.round(img.height * e);
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', qualidade);
  } finally {
    URL.revokeObjectURL(url);
  }
}
