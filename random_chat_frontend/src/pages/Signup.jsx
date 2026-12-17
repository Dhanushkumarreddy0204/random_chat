import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../api/auth';

const Signup = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        terms: false
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [formValid, setFormValid] = useState(false);

    useEffect(() => {
        const { name, email, password, terms } = formData;
        setFormValid(
            name.trim() !== '' &&
            email.trim() !== '' &&
            password.length >= 8 &&
            terms
        );
    }, [formData]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!formValid) return;

        setLoading(true);
        try {
            await registerUser(formData.name, formData.email, formData.password);
            navigate('/login');
        } catch (err) {
            setError(typeof err === 'string' ? err : 'Registration failed. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full flex items-center justify-center p-4 bg-subtle-gradient">
            <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-white/50 overflow-hidden relative">
                {/* Decorative Top Border */}
                <div className="h-2 bg-brand w-full absolute top-0 left-0"></div>

                <div className="p-8 sm:p-10">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-brand/5 text-brand mb-4">
                            <span className="material-symbols-outlined text-2xl">shield</span>
                        </div>
                        <h1 className="text-2xl font-serif font-bold text-text-main mb-2">Create Account</h1>
                        <p className="text-text-secondary text-sm">Meet new people in live text chats.</p>
                    </div>

                    {error && (
                        <div className="mb-6 p-4 rounded-lg bg-red-50 border border-red-100 flex items-start">
                            <span className="material-symbols-outlined text-red-600 text-[20px] mr-2 mt-0.5">error</span>
                            <p className="text-sm text-red-600 font-medium">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Name Input */}
                        <div className="space-y-1.5">
                            <label className="block text-sm font-semibold text-text-main" htmlFor="name">
                                Full Name
                            </label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <span className="material-symbols-outlined text-text-muted group-focus-within:text-brand transition-colors text-[20px]">person</span>
                                </div>
                                <input
                                    type="text"
                                    id="name"
                                    name="name"
                                    autoComplete="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    className="block w-full rounded-lg border border-border-light bg-surface py-3 pl-10 pr-4 text-text-main shadow-sm placeholder:text-text-muted focus:border-brand focus:ring-1 focus:ring-brand sm:text-sm transition-all outline-none"
                                    placeholder="John Doe"
                                    required
                                />
                            </div>
                        </div>

                        {/* Email Input */}
                        <div className="space-y-1.5">
                            <label className="block text-sm font-semibold text-text-main" htmlFor="email">
                                Email Address
                            </label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <span className="material-symbols-outlined text-text-muted group-focus-within:text-brand transition-colors text-[20px]">mail</span>
                                </div>
                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    autoComplete="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    className="block w-full rounded-lg border border-border-light bg-surface py-3 pl-10 pr-4 text-text-main shadow-sm placeholder:text-text-muted focus:border-brand focus:ring-1 focus:ring-brand sm:text-sm transition-all outline-none"
                                    placeholder="you@example.com"
                                    required
                                />
                            </div>
                        </div>

                        {/* Password Input */}
                        <div className="space-y-1.5">
                            <label className="block text-sm font-semibold text-text-main" htmlFor="password">
                                Password
                            </label>
                            <div className="relative group">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <span className="material-symbols-outlined text-text-muted group-focus-within:text-brand transition-colors text-[20px]">lock</span>
                                </div>
                                <input
                                    type="password"
                                    id="password"
                                    name="password"
                                    autoComplete="new-password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    className="block w-full rounded-lg border border-border-light bg-surface py-3 pl-10 pr-4 text-text-main shadow-sm placeholder:text-text-muted focus:border-brand focus:ring-1 focus:ring-brand sm:text-sm transition-all outline-none"
                                    placeholder="Min 8 chars"
                                    required
                                />
                            </div>
                            <p className="text-xs text-text-secondary pl-1">
                                Must be at least 8 characters
                            </p>
                        </div>

                        {/* Terms Checkbox */}
                        <div className="flex items-start pt-1">
                            <div className="flex items-center h-5">
                                <input
                                    id="terms"
                                    name="terms"
                                    type="checkbox"
                                    checked={formData.terms}
                                    onChange={handleChange}
                                    className="h-4 w-4 rounded border-border-light text-brand focus:ring-brand cursor-pointer"
                                />
                            </div>
                            <div className="ml-2 text-sm">
                                <label htmlFor="terms" className="font-medium text-text-secondary select-none">
                                    I agree to the <a href="/terms" target="_blank" rel="noopener" className="text-brand hover:text-brand-dark font-semibold">Terms</a> and <a href="/privacy" target="_blank" rel="noopener" className="text-brand hover:text-brand-dark font-semibold">Privacy Policy</a>
                                </label>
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
                            {loading ? 'Creating Account...' : 'Create Account'}
                        </button>
                    </form>

                    {/* Footer */}
                    <div className="mt-8 text-center">
                        <p className="text-sm text-text-secondary">
                            Already have an account?{' '}
                            <Link to="/login" className="font-semibold text-brand hover:text-brand-dark transition-colors">
                                Log in
                            </Link>
                        </p>
                    </div>

                    {/* Trust Indicator */}
                    <div className="mt-8 pt-6 border-t border-border-light flex justify-center gap-6 text-text-muted opacity-75">
                        <div className="flex items-center gap-1.5 text-xs font-medium">
                            <span className="material-symbols-outlined text-[14px] text-accent">shield</span>
                            AES-256
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-medium">
                            <span className="material-symbols-outlined text-[14px] text-accent">visibility_off</span>
                            No Logs
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Signup;
