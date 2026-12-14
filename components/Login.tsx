'use client';

import { useState, type FormEvent } from 'react';
import { ShoppingBag } from 'lucide-react';
import { useFirebase } from './FirebaseProvider';

export function Login() {
  const { entrarEmail, entrarGoogle, entrarApple, esqueciSenha, erroLogin } = useFirebase();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState('');
  const [info, setInfo] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function tentar(fn: () => Promise<void>) {
    setErro(''); setInfo(''); setOcupado(true);
    try { await fn(); } catch (e) { setErro((e as Error).message); } finally { setOcupado(false); }
  }

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !senha) return setErro('Preencha e-mail e senha.');
    tentar(() => entrarEmail(email, senha));
  }

  function esqueci() {
    if (!email.trim()) return setErro('Digite seu e-mail acima e toque de novo em “Esqueci a senha”.');
    tentar(async () => { await esqueciSenha(email); setInfo('Enviamos um link para redefinir a senha no seu e-mail.'); });
  }

  return (
    <div className="login">
      <div className="box">
        <div className="logo"><i><ShoppingBag size={24} color="#0b2545" strokeWidth={2.4} /></i>Pedido Já</div>
        <div className="panel">
          <h1>Entrar</h1>
          <p className="sub">Acesso do administrador da loja</p>
          <div className="sociais">
            <button type="button" className="google" onClick={() => tentar(entrarGoogle)} disabled={ocupado}>
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
              Entrar com Google
            </button>
            <button type="button" className="apple" onClick={() => tentar(entrarApple)} disabled={ocupado}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.37 12.6c-.02-2.3 1.88-3.41 1.97-3.46-1.07-1.57-2.74-1.78-3.33-1.8-1.42-.14-2.77.83-3.49.83-.72 0-1.83-.81-3.01-.79-1.55.02-2.98.9-3.77 2.28-1.61 2.79-.41 6.92 1.16 9.18.77 1.11 1.68 2.35 2.87 2.31 1.15-.05 1.59-.74 2.98-.74 1.39 0 1.78.74 3 .72 1.24-.02 2.02-1.13 2.78-2.24.87-1.28 1.23-2.53 1.25-2.6-.03-.01-2.39-.92-2.41-3.69zM14.07 5.83c.63-.77 1.06-1.83.94-2.9-.91.04-2.02.61-2.67 1.37-.58.67-1.1 1.76-.96 2.8 1.01.08 2.05-.52 2.69-1.27z"/></svg>
              Entrar com Apple
            </button>
          </div>
          {(erro || erroLogin) && <p className="err" role="alert">{erro || erroLogin}</p>}
          {info && <p className="ok" role="status">{info}</p>}
          <div className="ou"><span>ou entre com e-mail</span></div>
          <form onSubmit={enviar} noValidate>
            <label className="lbl">E-mail
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" autoCapitalize="none" inputMode="email" />
            </label>
            <label className="lbl">Senha
              <div className="pass">
                <input type={ver ? 'text' : 'password'} value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" />
                <button type="button" onClick={() => setVer(!ver)}>{ver ? 'Ocultar' : 'Mostrar'}</button>
              </div>
            </label>
            <button className="pri" type="submit" disabled={ocupado}>{ocupado ? 'Aguarde…' : 'Entrar'}</button>
            <button type="button" className="link" onClick={esqueci} disabled={ocupado}>Esqueci a senha</button>
          </form>
        </div>
        <p className="nota">Só e-mails autorizados como administrador conseguem entrar.</p>
      </div>
    </div>
  );
}
