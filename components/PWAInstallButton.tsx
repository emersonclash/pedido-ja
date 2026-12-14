'use client';

import { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, isOnline, install } = usePWAInstall();
  const [guia, setGuia] = useState(false);

  async function clicar() {
    if (isInstallable && (await install())) return;
    setGuia(true);
  }

  return (
    <>
      {!isInstalled && (
        <button type="button" className="instalar" onClick={clicar}>
          <Download size={18} />{isInstallable ? 'Instalar app no Android' : 'Como instalar no celular'}
        </button>
      )}

      {!isOnline && (
        <div className="offline"><WifiOff size={16} />Sem internet — pedidos novos não serão salvos</div>
      )}

      {guia && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="guia-titulo">
          <div className="sheet">
            <div className="sheet-hd">
              <div className="sheet-ic"><Smartphone size={20} /></div>
              <div style={{ flex: 1 }}>
                <h2 id="guia-titulo">Instalar o Pedido Já</h2>
                <p className="hint" style={{ margin: 0 }}>Abre em tela cheia, como um app</p>
              </div>
              <button type="button" className="x" onClick={() => setGuia(false)} aria-label="Fechar"><X size={18} /></button>
            </div>
            {isIOS ? (
              <ol>
                <li>Toque em <b>Compartilhar</b> na barra do Safari.</li>
                <li>Toque em <b>Adicionar à Tela de Início</b>.</li>
                <li>Confirme em <b>Adicionar</b>.</li>
              </ol>
            ) : (
              <>
                <h3>Pelo Chrome (recomendado)</h3>
                <ol>
                  <li>Abra o link do app no <b>Google Chrome</b> do Android.</li>
                  <li>Toque no menu <b>⋮</b> e escolha <b>Instalar aplicativo</b>.</li>
                  <li>Confirme em <b>Instalar</b>. O Android cria o app com ícone próprio.</li>
                </ol>
                <h3>Gerar arquivo .APK</h3>
                <p className="hint">No computador, com Node.js e JDK instalados:</p>
                <pre>{`npm i -g @bubblewrap/cli
bubblewrap init --manifest https://SEU-PROJETO.web.app/manifest.webmanifest
bubblewrap build`}</pre>
              </>
            )}
            <button type="button" className="pri mt" onClick={() => setGuia(false)}>Entendi</button>
          </div>
        </div>
      )}
    </>
  );
}
