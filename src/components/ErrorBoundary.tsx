import React from 'react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected error occurred.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#141414] text-white flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#1E1E1E] border border-[#333333] p-8 rounded">
            <p className="text-xs tracking-wider uppercase text-[#F2B705] mb-2">Application Notice</p>
            <h1 className="font-display text-3xl font-semibold mb-3">Something interrupted this view</h1>
            <p className="text-sm text-[#D4D4D4] leading-relaxed mb-6 break-words">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.assign('/');
              }}
              className="px-5 py-2.5 bg-[#F2B705] text-[#141414] text-sm font-semibold rounded hover:bg-[#DDA600] transition-colors"
            >
              Return to Homepage
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
