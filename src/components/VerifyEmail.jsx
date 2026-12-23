import React, { useState, useEffect } from 'react';
import { MailCheck, RefreshCw, LogOut, Wallet } from 'lucide-react';
import { sendEmailVerification, signOut } from 'firebase/auth';
import { auth } from '../firebase';
import { motion } from 'motion/react';
import { logError } from '../utils/logger.js';
import { AUTH_ERROR_MESSAGES } from '../utils/validation.js';

const VerifyEmail = ({ user }) => {
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [cooldown, setCooldown] = useState(0);

    useEffect(() => {
        if (cooldown > 0) {
            const timer = setInterval(() => setCooldown((c) => c - 1), 1000);
            return () => clearInterval(timer);
        }
    }, [cooldown]);

    const handleResend = async () => {
        if (cooldown > 0) return;
        setLoading(true);
        try {
            const currentUser = auth.currentUser;
            if (currentUser) {
                await sendEmailVerification(currentUser);
                setMessage('Verification email sent! Please check your inbox.');
                setCooldown(60);
            } else {
                setMessage('Error: No authenticated user found.');
            }
        } catch (error) {
            logError('Error sending email:', error);
            setMessage('Error: ' + (AUTH_ERROR_MESSAGES[error.code] || 'Something went wrong. Please try again.'));
        }
        setLoading(false);
    };

    const handleReload = async () => {
        setLoading(true);
        try {
            const currentUser = auth.currentUser;
            if (currentUser) {
                await currentUser.reload();
                window.location.reload();
            }
        } catch (error) {
            logError('Error checking status:', error);
            setMessage('Error: ' + (AUTH_ERROR_MESSAGES[error.code] || 'Something went wrong. Please try again.'));
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen bg-app grid grid-cols-1 lg:grid-cols-12">
            {/* Desktop Brand Panel */}
            <aside className="hidden lg:flex lg:col-span-5 bg-primary text-white p-10 xl:p-12 flex-col justify-between">
                <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#00355F] shrink-0">
                        <Wallet size={20} strokeWidth={2} />
                    </span>
                    <span className="font-sans font-bold text-lg tracking-tight text-white">TravelCFO</span>
                </div>

                <div className="space-y-5 my-8">
                    <div className="w-full h-56 rounded-xl overflow-hidden border border-white/20">
                        <img
                            src="/images/scenario_friends_goa.jpg"
                            alt="Friends traveling together"
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                        />
                    </div>
                    <h2 className="font-sans font-bold text-2xl xl:text-3xl leading-tight text-white tracking-tight">
                        Almost inside your trip ledger.
                    </h2>
                    <p className="text-sm xl:text-base text-white/85 leading-relaxed">
                        Confirm your email so trip invites, shared balance alerts, and PDF reports always reach you.
                    </p>
                </div>

                <span className="text-xs text-white/75 font-mono">© {new Date().getFullYear()} TravelCFO · Maritime Ledger</span>
            </aside>

            {/* Right Verification Panel */}
            <main className="lg:col-span-7 flex items-center justify-center p-5 sm:p-10">
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="w-full max-w-md bg-surface border border-line rounded-2xl p-6 sm:p-7 text-center"
                >
                    <div className="w-14 h-14 bg-primary-soft text-primary-ink rounded-2xl flex items-center justify-center mx-auto mb-5">
                        <MailCheck size={26} strokeWidth={1.85} />
                    </div>

                    <h1 className="text-xl font-bold text-ink tracking-tight mb-2">Verify your email</h1>
                    <p className="text-sm text-ink-muted mb-5 leading-relaxed">
                        We&apos;ve sent a verification link to{' '}
                        <span className="font-semibold text-ink">{user.email}</span>.
                        Confirm it to unlock your trip ledger.
                    </p>

                    {message && (
                        <div
                            className={`p-3 rounded-xl border mb-5 text-xs font-medium text-left ${
                                message.includes('Error')
                                    ? 'bg-danger-soft/70 border-danger/25 text-danger-ink'
                                    : 'bg-secondary-soft/70 border-secondary/25 text-secondary-ink'
                            }`}
                        >
                            {message}
                        </div>
                    )}

                    <div className="space-y-2.5">
                        <button
                            type="button"
                            onClick={handleReload}
                            disabled={loading}
                            className="btn-primary w-full min-h-12 text-sm"
                        >
                            {loading ? <RefreshCw className="animate-spin" size={16} /> : 'I have verified my email'}
                        </button>

                        <button
                            type="button"
                            onClick={handleResend}
                            disabled={cooldown > 0 || loading}
                            className="btn-secondary w-full min-h-12 text-sm tabular-nums"
                        >
                            {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Verification Email'}
                        </button>

                        <div className="pt-2">
                            <button
                                type="button"
                                onClick={() => signOut(auth)}
                                className="min-h-11 px-3 text-ink-muted hover:text-ink font-medium text-xs inline-flex items-center gap-1.5 rounded-full transition-colors"
                            >
                                <LogOut size={14} /> Sign Out
                            </button>
                        </div>
                    </div>
                </motion.div>
            </main>
        </div>
    );
};

export default VerifyEmail;
