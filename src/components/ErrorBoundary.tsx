import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('Application error:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#090D18] text-slate-900 dark:text-[#F5F6FA] px-6">
          <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 p-8 text-center">
            <h1 className="font-display text-xl font-semibold mb-2">Something went wrong</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              Please reload the page to restore your Zunora session.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="zunora-btn-primary px-5 py-2.5 rounded-lg text-white text-sm font-medium cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
