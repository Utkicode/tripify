import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null, errorInfo: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error('Uncaught error:', error, errorInfo);
        this.setState({ errorInfo });
    }

    handleReload = () => {
        window.location.reload();
    };

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-app flex items-center justify-center p-4">
                    <div className="max-w-md w-full bg-surface rounded-2xl border border-line p-6 text-left">
                        <div className="w-12 h-12 bg-danger-soft text-danger-ink rounded-2xl flex items-center justify-center mb-4">
                            <AlertTriangle size={22} strokeWidth={1.85} />
                        </div>

                        <h1 className="text-xl font-bold text-ink mb-1.5 tracking-tight">Something went wrong</h1>
                        <p className="text-sm text-ink-muted mb-5 leading-relaxed">
                            An unexpected error occurred. Reloading the application usually fixes it.
                        </p>

                        {import.meta.env.DEV && this.state.error && (
                            <div className="rounded-xl bg-surface-soft border border-line p-3.5 mb-5 text-left overflow-auto max-h-32 text-xs font-mono text-danger-ink">
                                {this.state.error.toString()}
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={this.handleReload}
                            className="btn-primary w-full min-h-12 text-sm"
                        >
                            <RefreshCw size={16} />
                            <span>Reload Application</span>
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
