/**
 * Reconhecimento de voz pelo navegador (Chrome / app instalado no Android).
 * Onde não houver, o campo de texto continua funcionando com o microfone do teclado.
 */
type Callbacks = {
  parcial: (t: string) => void;
  final: (t: string) => void;
  estado: (ouvindo: boolean) => void;
  erro: (msg: string) => void;
};

const MSG: Record<string, string> = {
  'not-allowed': 'O navegador bloqueou o microfone. Toque no cadeado da barra de endereço → Permissões → Microfone → Permitir.',
  'service-not-allowed': 'O reconhecimento de voz não está disponível neste navegador. Use o Chrome ou o microfone do teclado.',
  'audio-capture': 'Nenhum microfone encontrado no aparelho.',
  'network': 'O reconhecimento de voz precisa de internet.',
  'no-speech': 'Não ouvi nada. Toque no microfone e fale perto do celular.',
  'language-not-supported': 'Português não disponível no reconhecimento de voz deste aparelho.',
};

export function criarVoz(cb: Callbacks) {
  let rec: { start: () => void; stop: () => void } | null = null;
  const w = window as unknown as Record<string, any>;

  // Só para a prévia dentro do Claude (no app publicado isso não existe e é ignorado)
  let ditado: any = null;
  if (w.claude && typeof w.claude.use === 'function') {
    w.claude.use('dictation').then((d: any) => {
      if (!d) return;
      ditado = d;
      d.onPartial(({ text }: any) => cb.parcial(text));
      d.onFinal(({ text }: any) => cb.final(text));
      d.onState(({ state }: any) => cb.estado(state === 'listening'));
    }).catch(() => undefined);
  }

  return {
    iniciar() {
      if (ditado) {
        cb.estado(true);
        ditado.start().catch((e: any) => {
          cb.estado(false);
          cb.erro(String(e?.reason || e?.message || e).includes('not_granted') ? MSG['not-allowed'] : 'Não consegui ouvir, tente de novo');
        });
        return;
      }
      const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
      if (!SR) {
        cb.erro('Voz indisponível aqui — use o microfone do teclado');
        return;
      }
      const r = new SR();
      r.lang = 'pt-BR';
      r.interimResults = true;
      r.continuous = false;
      r.onresult = (e: any) => {
        let f = '', p = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const x = e.results[i];
          if (x.isFinal) f += x[0].transcript; else p += x[0].transcript;
        }
        if (p) cb.parcial(p);
        if (f) cb.final(f);
      };
      r.onend = () => cb.estado(false);
      r.onerror = (e: any) => {
        cb.estado(false);
        if (e?.error === 'aborted') return;
        cb.erro(MSG[e?.error] || 'Não consegui ouvir, tente de novo');
      };
      rec = r;
      try { r.start(); cb.estado(true); } catch { cb.erro('Microfone indisponível — digite o pedido'); }
    },
    parar() {
      try { ditado?.stop(); } catch { /* ok */ }
      try { rec?.stop(); } catch { /* ok */ }
      cb.estado(false);
    },
  };
}
