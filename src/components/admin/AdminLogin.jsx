import React, { useState } from 'react';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { Shield, Lock, Mail, Eye, EyeOff, ArrowLeft, Loader2, LogOut } from 'lucide-react';
import { auth } from '../../firebase';
import { AUTH_ERROR_MESSAGES } from '../../utils/validation';

const AdminLogin = ({ currentUser, accessDeniedReason, onBackToApp }) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await signInWithEmailAndPassword(auth, email.trim(), password);
        } catch (err) {
            setError(AUTH_ERROR_MESSAGES[err.code] || err.message || 'Sign-in failed. Please verify your credentials.');
        } finally {
            setLoading(false);
        }
    };

    const handleSignOut = async () => {
        await signOut(auth);
        setError('');
    };

    // State: Signed in, but not authorized
    if (currentUser && accessDeniedReason) {
        return (
            <div className="min-h-screen bg-app text-ink flex items-center justify-center p-4">
                <div className="w-full max-w-md bg-surface border border-line rounded-2xl p-6 sm:p-8 text-center">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-surface-soft border border-line text-ink-muted flex items-center justify-center mb-4">
                        <Lock size={22} strokeWidth={1.75} />
                    </div>
                    <h1 className="text-xl font-bold text-ink tracking-tight">Access restricted</h1>
                    <p className="text-sm text-ink-muted leading-relaxed mt-2 mb-6">
                        You don&apos;t have permission to view this page with your current account. If you believe this is a mistake, please contact support.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-2.5">
                        <button
                            type="button"
                            onClick={onBackToApp}
                            className="btn-primary flex-1 text-sm py-2.5 rounded-lg inline-flex items-center justify-center gap-1.5"
                        >
                            <ArrowLeft size={16} />
                            Go to Home
                        </button>
                        <button
                            type="button"
                            onClick={handleSignOut}
                            className="btn-secondary flex-1 text-sm py-2.5 rounded-lg inline-flex items-center justify-center gap-1.5"
                        >
                            <LogOut size={16} />
                            Switch Account
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-app text-ink flex items-center justify-center p-4">
            <div className="w-full max-w-md">
                <button
                    type="button"
                    onClick={onBackToApp}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink mb-4 transition-colors"
                >
                    <ArrowLeft size={15} />
                    Back to TravelCFO
                </button>

                <div className="bg-surface border border-line rounded-2xl p-6 sm:p-8">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-11 h-11 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shrink-0 relative">
                            <Shield size={22} strokeWidth={1.75} />
                            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-gold-bright border-2 border-surface" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-ink tracking-tight">TravelCFO Admin</h1>
                            <p className="text-xs text-ink-muted mt-0.5">Product Operations &amp; Support Console</p>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-1.5">
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                Admin Email
                            </label>
                            <div className="relative">
                                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                                <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="admin@travelcfo.app"
                                    autoComplete="email"
                                    className="w-full min-h-11 pl-10 pr-3.5 py-2.5 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none transition-colors text-sm font-medium text-ink placeholder:text-ink-muted"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                Password
                            </label>
                            <div className="relative">
                                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter admin password"
                                    autoComplete="current-password"
                                    className="w-full min-h-11 pl-10 pr-11 py-2.5 rounded-lg bg-surface-soft border border-line focus:bg-surface focus:border-primary outline-none transition-colors text-sm font-medium text-ink placeholder:text-ink-muted"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    className="absolute right-1 top-1/2 -translate-y-1/2 min-w-10 min-h-10 flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="rounded-lg border border-[#FECACA] bg-[#FEE2E2] px-3 py-2.5 text-xs font-medium text-[#991B1B]">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-primary w-full min-h-11 py-3 rounded-lg text-sm flex items-center justify-center gap-2 disabled:opacity-70"
                        >
                            {loading ? (
                                <>
                                    <Loader2 size={16} className="animate-spin" />
                                    Signing in...
                                </>
                            ) : (
                                <>Sign in to Admin Portal</>
                            )}
                        </button>
                    </form>

                    <div className="mt-5 pt-4 border-t border-line text-[11px] text-ink-muted leading-relaxed text-center">
                        This area is restricted to authorized team members.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminLogin;
