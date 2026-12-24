import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let message = 'Something went wrong while loading this view.';
    if (error?.message) {
      try {
        const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
        if (parsed?.error) {
          message = parsed.error.toLowerCase().includes('permission')
            ? 'You do not have permission to access this data. Please sign in with the right account.'
            : parsed.error;
        }
      } catch {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error) {
    console.error('Application error boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F8F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#DCE4D9] rounded-2xl p-7 text-center space-y-4 shadow-xs">
            <div className="mx-auto w-11 h-11 rounded-xl bg-red-50 flex items-center justify-center text-[#B91C1C]">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#132217]">Unable to display this page</h1>
            <p className="text-sm text-[#4B5D50] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1B6B46] rounded-lg hover:bg-[#145336] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload app
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
