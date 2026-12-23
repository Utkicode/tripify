import React, { useState, useEffect } from 'react';
import { Mail, Lock, User, ArrowRight, Eye, EyeOff, X, Wallet, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    updateProfile,
    sendEmailVerification
} from 'firebase/auth';
import { auth } from '../firebase.js';
import { logError } from '../utils/logger.js';
import { AUTH_ERROR_MESSAGES } from '../utils/validation.js';

const Auth = ({ isModal = false, onClose, initialIsSignUp = false }) => {
    const [isSignUp, setIsSignUp] = useState(initialIsSignUp);

    useEffect(() => {
        setIsSignUp(initialIsSignUp);
    }, [initialIsSignUp]);

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [passStrength, setPassStrength] = useState(0);
    const [showPassword, setShowPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const checkStrength = (pass) => {
        let score = 0;
        if (pass.length >= 8) score++;
        if (/[A-Z]/.test(pass)) score++;
        if (/[0-9]/.test(pass)) score++;
        setPassStrength(score);
    };

    const handlePasswordChange = (e) => {
        const val = e.target.value;
        setPassword(val);
        if (isSignUp) checkStrength(val);
    };

    const handleEmailAuth = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            if (isSignUp) {
                if (password.length < 8) {
                    setError('Password must be at least 8 characters.');
                    setLoading(false);
                    return;
                }
                if (!/[A-Z]/.test(password)) {
                    setError('Password must contain at least one uppercase letter.');
                    setLoading(false);
                    return;
                }
                if (!/[0-9]/.test(password)) {
                    setError('Password must contain at least one number.');
                    setLoading(false);
                    return;
                }
                const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                await updateProfile(userCredential.user, { displayName: name });
                await sendEmailVerification(userCredential.user);
            } else {
                await signInWithEmailAndPassword(auth, email, password);
            }
        } catch (err) {
            logError(err);
            setError(AUTH_ERROR_MESSAGES[err.code] || 'Something went wrong. Please try again.');
            setLoading(false);
        }
    };

    const brandImage = isSignUp
        ? '/images/scenario_friends_goa.jpg'
        : '/images/hero_travelcfo_editorial.jpg';
    const brandImageAlt = isSignUp
        ? 'Friends walking along a scenic Goa road'
        : 'Scenic coastal train travel view';
    const brandHeadline = isSignUp
        ? 'Your first trip ledger in 60 seconds.'
        : 'Plan smarter. Spend in control.';
    const brandCopy = isSignUp
        ? 'Invite friends, set an INR budget cap, and let TravelCFO simplify every shared bill.'
        : 'Keep your group itinerary, ₹ expense ledger, and UPI settlements synced across every device.';

    const wrapperClasses = isModal
        ? 'relative w-full'
        : 'min-h-screen w-full bg-app flex items-stretch justify-center overflow-x-hidden';

    const cardClasses = isModal
        ? 'w-full bg-surface rounded-t-2xl sm:rounded-2xl overflow-hidden relative z-10 border border-line text-left grid grid-cols-1 lg:grid-cols-12'
        : 'w-full min-h-screen bg-surface text-left grid grid-cols-1 lg:grid-cols-12';

    return (
        <div className={wrapperClasses}>
            <motion.div
                initial={{ opacity: 0, y: 16, scale: isModal ? 0.985 : 1 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className={cardClasses}
            >
                {/* Left Brand Panel (Desktop lg+ — matches Stitch TravelCFOWebLogin & TravelCFOWebSignup) */}
                <aside className={`hidden lg:flex lg:col-span-5 bg-primary text-white flex-col justify-between ${isModal ? 'p-8' : 'p-10 xl:p-12'}`}>
                    <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#00355F] shrink-0">
                            <Wallet size={20} strokeWidth={2} />
                        </span>
                        <span className="font-sans font-bold text-lg tracking-tight text-white">
                            TravelCFO
                        </span>
                    </div>

                    <div className="space-y-5 my-8">
                        <div className="w-full h-52 xl:h-60 rounded-xl overflow-hidden border border-white/20 bg-white/10">
                            <img
                                key={brandImage}
                                src={brandImage}
                                alt={brandImageAlt}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover"
                            />
                        </div>
                        <h2 className="font-sans font-bold text-2xl xl:text-3xl leading-tight text-white tracking-tight text-balance">
                            {brandHeadline}
                        </h2>
                        <p className="text-sm xl:text-base text-white/85 leading-relaxed">
                            {brandCopy}
                        </p>
                    </div>

                    <span className="text-xs text-white/75 font-mono">
                        © {new Date().getFullYear()} TravelCFO · Maritime Ledger
                    </span>
                </aside>

                {/* Right Auth Form Panel */}
                <div className={`relative lg:col-span-7 flex flex-col justify-center items-center bg-surface ${isModal ? 'p-5 sm:p-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:pb-8' : 'p-5 sm:p-10 xl:p-12'}`}>
                    {isModal && onClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            className="absolute top-3.5 right-3.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-soft transition-colors z-20"
                            aria-label="Close modal"
                        >
                            <X size={18} strokeWidth={1.75} />
                        </button>
                    )}

                    <div className="w-full max-w-md space-y-5">
                        {/* Mobile / Tablet Brand Header */}
                        <div className="flex lg:hidden items-center justify-between gap-2 pr-10">
                            <div className="flex items-center gap-2.5">
                                <span className="relative w-9 h-9 bg-primary rounded-xl flex items-center justify-center text-white shrink-0">
                                    <Wallet size={18} strokeWidth={2} />
                                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent border-2 border-surface" />
                                </span>
                                <div>
                                    <span className="font-sans font-bold text-base tracking-tight text-ink block leading-tight">
                                        Travel<span className="text-primary-ink">CFO</span>
                                    </span>
                                    <p className="text-ink-muted font-medium text-[10px] tracking-wide">
                                        Plan smarter. Spend in control.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Heading Row */}
                        <div className="flex items-end justify-between gap-3">
                            <div>
                                <h1 className="text-2xl font-bold text-ink tracking-tight">
                                    {isSignUp ? 'Create account' : 'Welcome back'}
                                </h1>
                                <p className="text-ink-muted text-sm mt-1">
                                    {isSignUp
                                        ? 'Start planning trips and tracking group spend.'
                                        : 'Sign in to open your trip workspaces.'}
                                </p>
                            </div>
                            {!isModal && (
                                <a
                                    href="/"
                                    className="text-xs font-semibold text-primary-ink hover:underline shrink-0"
                                >
                                    Back to Home
                                </a>
                            )}
                        </div>

                        {/* Segmented Mode Toggle */}
                        <div className="grid grid-cols-2 gap-1 p-1 bg-surface-soft border border-line rounded-full">
                            <button
                                type="button"
                                onClick={() => { setIsSignUp(false); setError(''); }}
                                className={`min-h-10 rounded-full text-xs font-semibold transition-colors ${
                                    !isSignUp ? 'bg-primary text-white' : 'text-ink-muted hover:text-ink'
                                }`}
                            >
                                Sign In
                            </button>
                            <button
                                type="button"
                                onClick={() => { setIsSignUp(true); setError(''); checkStrength(password); }}
                                className={`min-h-10 rounded-full text-xs font-semibold transition-colors ${
                                    isSignUp ? 'bg-primary text-white' : 'text-ink-muted hover:text-ink'
                                }`}
                            >
                                Create Account
                            </button>
                        </div>

                        {/* Form Card */}
                        <form
                            onSubmit={handleEmailAuth}
                            className="rounded-2xl bg-surface border border-line p-5 sm:p-6 space-y-4"
                        >
                            <AnimatePresence mode="popLayout">
                                <motion.div
                                    key={isSignUp ? 'signup' : 'signin'}
                                    initial={{ opacity: 0, x: -6 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ duration: 0.14 }}
                                    className="space-y-4"
                                >
                                    {isSignUp && (
                                        <div className="space-y-1.5">
                                            <label className="block text-xs font-semibold text-ink">Full Name</label>
                                            <div className="relative group">
                                                <User size={16} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted group-focus-within:text-primary-ink transition-colors" />
                                                <input
                                                    type="text"
                                                    value={name}
                                                    onChange={(e) => setName(e.target.value)}
                                                    className="input-field pl-10 pr-4"
                                                    placeholder="Your full name"
                                                    required={isSignUp}
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="space-y-1.5">
                                        <label className="block text-xs font-semibold text-ink">Email</label>
                                        <div className="relative group">
                                            <Mail size={16} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted group-focus-within:text-primary-ink transition-colors" />
                                            <input
                                                type="email"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                className="input-field pl-10 pr-4"
                                                placeholder="name@example.com"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="block text-xs font-semibold text-ink">Password</label>
                                        <div className="relative group">
                                            <Lock size={16} strokeWidth={1.75} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted group-focus-within:text-primary-ink transition-colors" />
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                value={password}
                                                onChange={handlePasswordChange}
                                                className="input-field pl-10 pr-12"
                                                placeholder="••••••••"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute right-1 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full transition-colors"
                                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                            >
                                                {showPassword ? <EyeOff size={16} strokeWidth={1.75} /> : <Eye size={16} strokeWidth={1.75} />}
                                            </button>
                                        </div>
                                        {isSignUp && (
                                            <div className="space-y-1.5 pt-1">
                                                <div className="grid grid-cols-3 gap-1.5">
                                                    {[1, 2, 3].map((i) => (
                                                        <div
                                                            key={i}
                                                            className={`h-1.5 rounded-full transition-all duration-300 ${
                                                                passStrength >= i
                                                                    ? (passStrength === 3 ? 'bg-success' : 'bg-gold')
                                                                    : 'bg-surface-muted'
                                                            }`}
                                                        />
                                                    ))}
                                                </div>
                                                <p className="text-[11px] text-ink-muted">
                                                    8+ characters, 1 uppercase letter, 1 digit
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </motion.div>
                            </AnimatePresence>

                            {error && (
                                <motion.div
                                    role="alert"
                                    initial={{ opacity: 0, y: -6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="p-3 rounded-xl bg-danger-soft/70 border border-danger/25 text-danger-ink text-xs font-medium flex items-center gap-2"
                                >
                                    <span className="w-1.5 h-1.5 rounded-full bg-danger shrink-0" />
                                    <span>{error}</span>
                                </motion.div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="btn-primary w-full min-h-12 text-sm mt-2"
                            >
                                {loading ? (
                                    <Loader2 size={18} className="animate-spin" />
                                ) : (
                                    <>
                                        <span>{isSignUp ? 'Create Account' : 'Sign In'}</span>
                                        <ArrowRight size={16} strokeWidth={2} />
                                    </>
                                )}
                            </button>
                        </form>

                        <p className="text-center text-ink-muted text-xs">
                            {isSignUp ? 'Already have an account?' : "Don't have an account?"}
                            <button
                                type="button"
                                onClick={() => { setIsSignUp(!isSignUp); setError(''); }}
                                className="ml-1.5 font-semibold text-primary-ink hover:underline"
                            >
                                {isSignUp ? 'Log in' : 'Sign up'}
                            </button>
                        </p>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};

export default Auth;
