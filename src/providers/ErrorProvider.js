"use client";

import React from "react";
import Notiflix from "notiflix";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Uncaught System Error:", error, errorInfo);
    Notiflix.Notify.failure("A critical UI error occurred. Our engineers have been notified.");
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-screen bg-slate-50 p-10 text-center">
          <h1 className="text-4xl font-black text-slate-900 mb-4">Something went wrong</h1>
          <p className="text-slate-500 mb-8 max-w-md">The application encountered an unexpected state. Please try refreshing the page.</p>
          <button 
            onClick={() => window.location.reload()}
            className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold uppercase tracking-widest text-xs hover:bg-blue-700 transition-all"
          >
            Reload Application
          </button>
        </div>
      );
    }
 
    return this.props.children;
  }
}

/*
 * Global Error Handler for API responses
 */


export const handleGlobalError = (error, customMessage = "An unexpected error occurred") => {
    console.error("Global Error Handler:", error);
    const message = error.message || customMessage;
    Notiflix.Notify.failure(message);
    return { error: message };
};