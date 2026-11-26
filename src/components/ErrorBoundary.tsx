import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Erro inesperado na aplicação.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('App ErrorBoundary caught:', error, info);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="h-[100dvh] w-full bg-[#0E191B] text-slate-100 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-[#132226] border border-white/12 rounded-2xl p-6 text-center">
            <h1 className="font-display text-xl font-bold text-amber-300">
              Algo interrompeu a expedição
            </h1>
            <p className="text-xs text-slate-300 mt-2 leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-[44px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#0B1416] font-semibold text-sm transition-colors"
            >
              Recarregar Jogo
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
