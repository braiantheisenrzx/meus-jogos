import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  MoreVertical,
  PlusSquare,
  RefreshCw,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { usePWAUpdate } from '../hooks/usePWAUpdate';

const DISMISS_SESSION_KEY = 'masmorra_pwa_banner_dismissed_v1';

interface PWAInstallHeaderButtonProps {
  onOpenGuide: () => void;
}

export function PWAInstallHeaderButton({ onOpenGuide }: PWAInstallHeaderButtonProps) {
  const { isInstallable, isInstalled, installing, install } = usePWAInstall();
  const { updateAvailable, updating, applyAppUpdate } = usePWAUpdate();

  if (isInstalled || updateAvailable) {
    return (
      <button
        type="button"
        disabled={updating}
        onClick={() => {
          void applyAppUpdate();
        }}
        title="Buscar e aplicar a versão mais recente do aplicativo"
        className={`min-h-[36px] px-2.5 rounded-lg border font-sans text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-400 ${
          updateAvailable
            ? 'bg-amber-400 hover:bg-amber-300 border-amber-300 text-[#0B1416] shadow-sm'
            : 'bg-[#16272B] hover:bg-[#1E353A] border-emerald-400/35 text-emerald-200'
        }`}
      >
        <RefreshCw
          className={`w-3.5 h-3.5 shrink-0 ${updating ? 'animate-spin' : ''}`}
          aria-hidden="true"
        />
        <span>{updating ? 'Atualizando...' : 'Atualizar'}</span>
      </button>
    );
  }

  const handleClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        onOpenGuide();
      }
      return;
    }
    onOpenGuide();
  };

  return (
    <button
      type="button"
      disabled={installing}
      onClick={() => {
        void handleClick();
      }}
      title="Instalar Masmorra de Ondas como aplicativo na tela inicial"
      className="min-h-[36px] px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-sans text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-amber-400"
    >
      <Download className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
      <span>{installing ? 'Instalando...' : 'Baixar App'}</span>
    </button>
  );
}

interface PWAInstallEntryCardProps {
  onOpenGuide: () => void;
}

export function PWAInstallEntryCard({ onOpenGuide }: PWAInstallEntryCardProps) {
  const { isInstallable, isInstalled, installing, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(DISMISS_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  if (isInstalled || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleInstallClick = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        onOpenGuide();
      }
      return;
    }
    onOpenGuide();
  };

  return (
    <div className="w-full mt-3.5 bg-gradient-to-r from-[#13292C]/95 via-[#142D2E]/95 to-[#1A2A24]/95 backdrop-blur-md border border-emerald-400/30 rounded-2xl p-2.5 sm:p-3 flex items-center justify-between gap-2.5 text-left shadow-lg">
      <div className="flex items-center gap-2.5 min-w-0">
        <img
          src="/pwa-192x192.png"
          alt="Ícone do app Masmorra de Ondas"
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl border border-amber-300/35 shadow-sm shrink-0 object-cover"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-display font-bold text-xs sm:text-sm text-slate-50 leading-tight">
              Instalar na Tela Inicial
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
              App Mobile
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-300 leading-snug mt-0.5 line-clamp-2">
            Crie um atalho tipo APK no celular para jogar em tela cheia direto da tela inicial.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          disabled={installing}
          onClick={() => {
            void handleInstallClick();
          }}
          className="min-h-[38px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-[#0D181A] font-display font-extrabold text-xs inline-flex items-center gap-1.5 whitespace-nowrap shadow-sm transition-all focus-visible:outline-2 focus-visible:outline-white"
        >
          <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{installing ? 'Abrindo...' : isInstallable ? 'Instalar' : 'Como Baixar'}</span>
        </button>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Ocultar aviso de instalação"
          className="min-h-[36px] min-w-[32px] rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-white/8 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

interface PWAInstallGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function PWAInstallGuideModal({ open, onClose }: PWAInstallGuideModalProps) {
  const { isInstallable, isIOS, isAndroid, isInIframe, installing, install } = usePWAInstall();
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!open) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2400);
    } catch {
      // clipboard blocked
    }
  };

  const handleNativeInstall = async () => {
    const outcome = await install();
    if (outcome === 'accepted') {
      onClose();
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#060C0E]/82 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-full overflow-y-auto panel-scroll rounded-2xl bg-[#101E22] border border-emerald-400/30 shadow-2xl p-4 sm:p-5 text-left"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Ícone Masmorra de Ondas"
              className="w-12 h-12 rounded-2xl border border-amber-300/40 shadow-md shrink-0"
            />
            <div>
              <h2
                id="pwa-install-title"
                className="font-display text-base sm:text-lg font-extrabold text-slate-50 leading-tight"
              >
                Baixar Masmorra de Ondas
              </h2>
              <p className="text-xs text-emerald-300 font-medium mt-0.5">
                Atalho nativo na tela inicial (sem precisar de APK)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar guia de instalação"
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/8 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Native 1-tap prompt if available */}
        {isInstallable ? (
          <div className="mt-4 rounded-xl bg-emerald-500/12 border border-emerald-400/30 p-3.5">
            <p className="text-xs text-slate-200 leading-relaxed">
              Seu navegador suporta instalação direta! Clique abaixo para baixar o aplicativo e
              criar o ícone na tela inicial do aparelho.
            </p>
            <button
              type="button"
              disabled={installing}
              onClick={() => {
                void handleNativeInstall();
              }}
              className="mt-3 w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0D181A] font-display font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-md transition-all"
            >
              <Download className="w-4 h-4" />
              <span>{installing ? 'Instalando...' : 'Instalar Aplicativo Agora'}</span>
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {isIOS ? (
              <div className="rounded-xl bg-[#16272B] border border-white/10 p-3.5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <Smartphone className="w-4 h-4" />
                  <span>Como instalar no iPhone / iPad (Safari)</span>
                </div>
                <ol className="space-y-2 text-xs text-slate-200 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-md bg-amber-400/20 text-amber-300 font-mono-tabular font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      Toque no botão{' '}
                      <strong className="text-white inline-flex items-center gap-1">
                        Compartilhar <Share className="w-3 h-3 inline text-sky-300" />
                      </strong>{' '}
                      na barra inferior do Safari.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-md bg-amber-400/20 text-amber-300 font-mono-tabular font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      Role o menu para baixo e toque em{' '}
                      <strong className="text-white inline-flex items-center gap-1">
                        Adicionar à Tela de Início{' '}
                        <PlusSquare className="w-3 h-3 inline text-emerald-300" />
                      </strong>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-md bg-amber-400/20 text-amber-300 font-mono-tabular font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      Confirme em <strong className="text-white">Adicionar</strong> — o ícone{' '}
                      <strong className="text-amber-300">Masmorra</strong> aparecerá como um app!
                    </span>
                  </li>
                </ol>
              </div>
            ) : isAndroid ? (
              <div className="rounded-xl bg-[#16272B] border border-white/10 p-3.5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <Smartphone className="w-4 h-4" />
                  <span>Como instalar no Android (Chrome / Edge)</span>
                </div>
                <ol className="space-y-2 text-xs text-slate-200 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-md bg-amber-400/20 text-amber-300 font-mono-tabular font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      Toque no menu{' '}
                      <strong className="text-white inline-flex items-center gap-0.5">
                        <MoreVertical className="w-3.5 h-3.5 inline text-emerald-300" /> (3 pontos)
                      </strong>{' '}
                      no canto superior direito do Chrome.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-md bg-amber-400/20 text-amber-300 font-mono-tabular font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      Toque em <strong className="text-white">Instalar aplicativo</strong> ou{' '}
                      <strong className="text-white">Adicionar à tela inicial</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-5 h-5 rounded-md bg-amber-400/20 text-amber-300 font-mono-tabular font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      Confirme em <strong className="text-white">Instalar</strong> — o jogo será
                      instalado como um app com ícone próprio na tela inicial!
                    </span>
                  </li>
                </ol>
              </div>
            ) : (
              <div className="rounded-xl bg-[#16272B] border border-white/10 p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <Smartphone className="w-4 h-4" />
                  <span>Como criar o atalho tipo App</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">
                  • <strong>No Android (Chrome):</strong> toque no menu{' '}
                  <strong>⋮ → Instalar aplicativo</strong> (ou{' '}
                  <strong>Adicionar à tela inicial</strong>).
                </p>
                <p className="text-xs text-slate-200 leading-relaxed">
                  • <strong>No iPhone (Safari):</strong> toque em{' '}
                  <strong>Compartilhar → Adicionar à Tela de Início</strong>.
                </p>
                <p className="text-xs text-slate-200 leading-relaxed">
                  • <strong>No PC (Chrome/Edge):</strong> clique no ícone de{' '}
                  <strong>Instalar</strong> na barra de endereço.
                </p>
              </div>
            )}

            {isInIframe && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3 space-y-2">
                <p className="text-[11px] text-amber-200 leading-relaxed">
                  <strong>Dica:</strong> você está vendo o jogo em uma janela incorporada. Para
                  habilitar a instalação automática com 1 toque no celular, abra o link direto no
                  Chrome (Android) ou Safari (iPhone).
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void handleCopyLink();
                  }}
                  className="w-full min-h-[36px] px-3 rounded-lg bg-[#16272B] hover:bg-[#1E353A] border border-amber-400/35 text-amber-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Link copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar link para abrir no navegador</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full min-h-[40px] rounded-xl bg-white/8 hover:bg-white/14 text-slate-100 text-xs font-semibold transition-colors"
        >
          Entendi
        </button>
      </div>
    </div>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-xl bg-amber-500/95 border border-amber-300/60 px-3 py-1.5 text-xs font-semibold text-[#0D181A] shadow-lg backdrop-blur-sm">
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Modo Offline — Dados salvos em cache</span>
    </div>
  );
}

export function PWAUpdateBanner() {
  const { updateAvailable, updating, applyAppUpdate } = usePWAUpdate();

  if (!updateAvailable) return null;

  return (
    <div className="fixed bottom-3 right-3 z-50 flex items-center gap-2.5 rounded-xl bg-[#102427]/95 border border-emerald-400/50 px-3.5 py-2 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
      <span className="font-semibold text-emerald-200">Nova atualização pronta!</span>
      <button
        type="button"
        disabled={updating}
        onClick={() => {
          void applyAppUpdate();
        }}
        className="min-h-[30px] px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0B1416] font-display font-bold text-xs inline-flex items-center gap-1 transition-colors"
      >
        <RefreshCw className={`w-3 h-3 ${updating ? 'animate-spin' : ''}`} aria-hidden="true" />
        <span>{updating ? 'Atualizando...' : 'Atualizar agora'}</span>
      </button>
    </div>
  );
}
