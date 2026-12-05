import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Error inesperado en el módulo',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('CODEDSTRONG ErrorBoundary:', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mx-auto my-8 max-w-xl rounded-lg border border-[#E11D2E]/60 bg-[#0D1119] p-6 text-slate-200 space-y-4"
        >
          <div className="flex items-center gap-3 text-[#E11D2E]">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h2 className="font-display text-base font-bold text-white">
              {this.props.fallbackTitle || 'No se pudo cargar este módulo / Module failed to load'}
            </h2>
          </div>
          <p className="text-xs text-slate-400 font-mono break-words">{this.state.errorMessage}</p>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-2 rounded bg-[#38BDF8] px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-300 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reintentar / Retry</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
