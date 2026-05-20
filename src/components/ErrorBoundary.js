'use client';

import React from 'react';
import { LuTriangleAlert, LuRotateCcw } from 'react-icons/lu';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorCount: 0,
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    // Log error only in development
    if (process.env.NEXT_PUBLIC_APP_ENV === 'development') {
      console.error('[ErrorBoundary]', error, errorInfo);
    }

    this.setState(prevState => ({
      error,
      errorInfo,
      errorCount: prevState.errorCount + 1,
    }));

    // Optional: Send to error tracking service (e.g., Sentry)
    // this.reportErrorToService(error, errorInfo);
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      const isDevelopment = process.env.NEXT_PUBLIC_APP_ENV === 'development';

      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
          <div className="max-w-md w-full bg-white rounded-[2rem] shadow-xl border border-slate-100 p-8 text-center">
            <div className="flex justify-center mb-6">
              <div className="h-16 w-16 rounded-[1.5rem] bg-red-50 flex items-center justify-center text-3xl text-red-600">
                <LuTriangleAlert />
              </div>
            </div>

            <h1 className="text-2xl font-black text-slate-900 mb-2">
              Something went wrong
            </h1>

            <p className="text-slate-600 text-sm mb-6">
              An unexpected error occurred. Please try again or contact support if the problem persists.
            </p>

            {isDevelopment && this.state.error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-left">
                <p className="text-xs font-mono text-red-700 mb-2 font-black">
                  Error Details:
                </p>
                <pre className="text-xs text-red-600 overflow-auto max-h-40 whitespace-pre-wrap break-words">
                  {this.state.error.toString()}
                </pre>
                {this.state.errorInfo && (
                  <details className="mt-3 text-xs">
                    <summary className="cursor-pointer font-bold text-red-700 hover:text-red-800">
                      Stack Trace
                    </summary>
                    <pre className="mt-2 text-red-600 overflow-auto whitespace-pre-wrap break-words">
                      {this.state.errorInfo.componentStack}
                    </pre>
                  </details>
                )}
              </div>
            )}

            <button
              onClick={this.handleReset}
              className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition-colors duration-200"
            >
              <LuRotateCcw className="w-4 h-4" />
              Try Again
            </button>

            <button
              onClick={() => window.location.href = '/'}
              className="w-full mt-3 px-6 py-3 bg-slate-100 text-slate-700 rounded-lg font-bold hover:bg-slate-200 transition-colors duration-200"
            >
              Back to Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
