import React from'react';
import { Warning, ArrowsClockwise } from'@phosphor-icons/react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        // Update state so the next render will show the fallback UI.
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        // You can also log the error to an error reporting service
        console.error("Uncaught error:", error, errorInfo);
        this.setState({ errorInfo });
    }

    handleReload = () => {
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            // Fallback UI
            return (
                <div className="min-h-screen bg-app flex items-center justify-center p-4">
                    <div className="max-w-md w-full bg-surface rounded-xl border border-line p-6 text-left">
                        <div className="w-12 h-12 bg-surface-soft border border-line text-danger-ink rounded-lg flex items-center justify-center mb-4">
                            <Warning size={24} />
                        </div>

                        <h1 className="text-xl font-bold text-ink mb-1.5 tracking-tight">Something went wrong</h1>
                        <p className="text-sm text-ink-muted mb-6">
                            We&apos;re sorry, but an unexpected error occurred. We&apos;ve logged this issue and are working to fix it.
                        </p>

                        {import.meta.env.DEV && (
                            <div className="rounded-lg p-4 mb-8 text-left overflow-auto max-h-32 text-xs font-mono text-ink-muted">
                                {this.state.error && this.state.error.toString()}
                            </div>
                        )}
                        {!import.meta.env.DEV && (
                            <p className="text-sm text-ink-muted mb-8">An unexpected error occurred. Please try refreshing the page.</p>
                        )}

                        <button
                            onClick={this.handleReload}
                            className="btn-primary w-full min-h-11 py-3 px-6 rounded-lg font-semibold flex items-center justify-center gap-2"
                        >
                            <ArrowsClockwise size={16} /> Reload Application
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
