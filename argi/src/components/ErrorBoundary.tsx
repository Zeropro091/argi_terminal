import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Error caught by boundary:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="min-h-screen flex items-center justify-center bg-black">
          <div className="text-center p-8 border border-red-500 rounded">
            <h2 className="text-red-500 text-xl font-bold mb-4">⚠️ TERJADI KESALAHAN</h2>
            <p className="text-gray-400 mb-4">Mohon muat ulang halaman ini.</p>
            <button
              onClick={() => window.location.reload()}
              className="bg-red-500 text-black px-4 py-2 rounded hover:bg-red-400"
            >
              MUAT ULANG
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
