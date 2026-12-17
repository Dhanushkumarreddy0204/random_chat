import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [formValid, setFormValid] = useState(false);

    // AuthContext hook
    const { login } = useAuth();

    const { email, password } = formData;

    useEffect(() => {
        setFormValid(email.trim() !== '' && password.trim() !== '');
    }, [email, password]);

    const onChange = (e) => {
        setFormData((prevState) => ({
            ...prevState,
            [e.target.name]: e.target.value,
        }));
        setError('');
    };

    const onSubmit = async (e) => {
        e.preventDefault();
        if (!formValid) return;

        setLoading(true);
        const result = await login(email, password);
        setLoading(false);

        if (!result.success) {
            setError(typeof result.error === 'string' ? result.error : 'Invalid credentials');
        }
        // Navigation is handled by PublicRoute/AuthContext state change automatically
    };

    return (
        <div className="min-h-screen w-full flex items-center justify-center p-4 bg-subtle-gradient">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-white/50 overflow-hidden relative">
                {/* Decorative Top Border */}
                <div className="h-2 bg-brand w-full absolute top-0 left-0"></div>

                <div className="p-8 sm:p-10">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center mb-4">
                            <img src="/logo.png" alt="Random Chat" className="h-16 w-auto" />
                        </div>
                        <h1 className="text-2xl font-serif font-bold text-text-main mb-2">Welcome Back</h1>
                        <p className="text-text-secondary text-sm">Please sign in to your Random Chat account</p>
                    </div>

                    {error && (
                        <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-100 flex items-start">
                            <span className="material-symbols-outlined text-red-600 text-[20px] mr-2 mt-0.5">error</span>
                            <p className="text-sm text-red-600 font-medium">{error}</p>
                        </div>
                    )}

                    <form onSubmit={onSubmit} className="space-y-6">
                        {/* Username/Email Input */}
                        <div className="space-y-1.5">
                            <label className="block text-sm font-semibold text-text-main" htmlFor="username">
                                Email
                            </label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <span className="material-symbols-outlined text-text-muted group-focus-within:text-brand transition-colors text-[20px]"></span>
                                </div>
                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    autoComplete="username" // Valid autocomplete for login identifier
                                    value={email}
                                    onChange={onChange}
                                    className="block w-full rounded-lg border border-border-light bg-surface py-3 pl-10 pr-4 text-text-main shadow-sm placeholder:text-text-muted focus:border-brand focus:ring-1 focus:ring-brand sm:text-sm transition-all outline-none"
                                    placeholder="Enter your email"
                                    required
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <label className="block text-sm font-semibold text-text-main" htmlFor="password">
                                    Password
                                </label>
                                <Link to="#" className="text-xs font-medium text-brand hover:text-brand-dark transition-colors">
                                    Forgot Password?
                                </Link>
                            </div>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <span className="material-symbols-outlined text-text-muted group-focus-within:text-brand transition-colors text-[20px]"></span>
                                </div>
                                <input
                                    type="password"
                                    id="password"
                                    name="password"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={onChange}
                                    className="block w-full rounded-lg border border-border-light bg-surface py-3 pl-10 pr-4 text-text-main shadow-sm placeholder:text-text-muted focus:border-brand focus:ring-1 focus:ring-brand sm:text-sm transition-all outline-none"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                        </div>

                        {/* Submit Button */}
                        <button
                            type="submit"
                            disabled={!formValid || loading}
                            className={`w-full flex justify-center py-3.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-semibold text-white transition-all duration-200 
                                ${!formValid || loading
                                    ? 'bg-gray-300 cursor-not-allowed'
                                    : 'bg-brand hover:bg-brand-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand active:scale-[0.98]'
                                }`}
                        >
                            {loading ? (
                                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : null}
                            {loading ? 'Signing in...' : 'Sign In'}
                        </button>
                    </form>

                    {/* Footer */}
                    <div className="mt-8 text-center">
                        <p className="text-sm text-text-secondary">
                            Don't have an account?{' '}
                            <Link to="/signup" className="font-semibold text-brand hover:text-brand-dark transition-colors">
                                Create account
                            </Link>
                        </p>
                    </div>

                    {/* Trust Indicator */}
                    <div className="mt-8 pt-6 border-t border-border-light flex items-center justify-center gap-2 text-text-muted opacity-75">
                        <span className="material-symbols-outlined text-[16px] text-accent">verified_user</span>
                        <span className="text-xs font-medium tracking-wide text-accent">SECURE ENCRYPTED LOGIN</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
