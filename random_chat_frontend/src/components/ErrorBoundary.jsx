import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="p-4 rounded-lg bg-red-50 border border-red-100 text-red-900">
                    <h2 className="text-lg font-bold mb-2">Something went wrong</h2>
                    <p className="text-sm">We couldn't load this section.</p>
                    <button
                        onClick={() => this.setState({ hasError: false })}
                        className="mt-3 px-3 py-1 text-xs bg-red-100 hover:bg-red-200 rounded transition-colors"
                    >
                        Try Again
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
