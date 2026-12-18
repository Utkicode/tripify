import React, { useState, useEffect } from'react';
import { EnvelopeSimple, LockKey, User, ArrowRight, Check, Eye, EyeSlash } from'@phosphor-icons/react';
import { motion, AnimatePresence } from'framer-motion';
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    updateProfile,
    sendEmailVerification
} from"firebase/auth";
import { auth } from'../firebase.js';
import { logError } from '../utils/logger.js';
import { AUTH_ERROR_MESSAGES } from '../utils/validation.js';

const Auth = ({ isModal = false, onClose, initialIsSignUp = false }) => {
    // Mode State
    const [isSignUp, setIsSignUp] = useState(initialIsSignUp);

    useEffect(() => {
        setIsSignUp(initialIsSignUp);
    }, [initialIsSignUp]);

    // Email State
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [passStrength, setPassStrength] = useState(0);
    const [showPassword, setShowPassword] = useState(false);

    // General State
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const checkStrength = (pass) => {
        let score = 0;
        if (pass.length > 8) score++;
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
                // Enforce minimum password strength before allowing signup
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
                // App.jsx will pick up the user state and handle redirect
            } else {
                await signInWithEmailAndPassword(auth, email, password);
            }
        } catch (err) {
            logError(err);
            setError(AUTH_ERROR_MESSAGES[err.code] || 'Something went wrong. Please try again.');
            setLoading(false);
        }
    };

    // If NOT modal, we use full screen. If modal, we fit content.
    const containerClasses = isModal
        ?"w-full bg-[#FFFFFF] rounded-t-2xl sm:rounded-xl p-6 relative z-10 border border-[#E2E8F0] text-left"
        :"w-full max-w-[420px] bg-[#FFFFFF] rounded-xl p-6 relative z-10 border border-[#E2E8F0] text-left";

    const wrapperClasses = isModal
        ?"relative w-full"
        :"min-h-screen bg-[#F8F9FA] flex items-center justify-center p-4 overflow-x-hidden";

    return (
        <div className={wrapperClasses}>
            {/* SEO is now handled by LandingPage or App, so removed from here to avoid duplication if used as modal */}
            {/* {!isModal && <SEO ... />} - Removed as per plan to keep LandingPage as primary SEO entry */}

            {/* No decorative blobs — flat background only */}

            <motion.div
                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, ease:"easeOut" }}
                className={containerClasses}
            >
                {/* Close Button for Modal */}
                {isModal && onClose && (
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 sm:top-6 sm:right-6 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-[#475569] transition-colors"
                        aria-label="Close modal"
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                )}

                {/* Brand Logo Area */}
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 bg-[#0B4F6C] rounded-lg flex items-center justify-center text-white shrink-0">
                        <span className="text-lg font-bold tracking-tight">T</span>
                    </div>
                    <div className="text-left">
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-xl tracking-tight text-[#0F172A]">
                                TravelCFO
                            </span>
                        </div>
                        <p className="text-[#475569] font-medium text-[11px] uppercase tracking-wider">
                            Plan smarter. Spend in control.
                        </p>
                    </div>
                </div>

                {/* Form Header */}
                <div className="text-left mb-6">
                    <h1 className="text-xl font-bold text-[#0F172A] tracking-tight mb-1">
                        {isSignUp ?'Create Account' :'Welcome Back'}
                    </h1>
                    <p className="text-[#475569] text-sm">
                        {isSignUp ?'Start your journey with us today' :'Enter your details to access your account'}
                    </p>
                </div>

                {/* Forms */}
                <form onSubmit={handleEmailAuth} className="space-y-6">

                    <AnimatePresence mode="popLayout">
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            className="space-y-6"
                            key="auth-fields"
                        >
                            {isSignUp && (
                                <div>
                                    <label className="block text-[11px] font-bold text-[#9CA3AF] uppercase tracking-widest mb-2 pl-1">FULL NAME</label>
                                    <div className="relative group">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] group-focus-within:text-[#374151] transition-colors">
                                            <User size={18} strokeWidth={2} />
                                        </div>
                                        <input
                                            type="text"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            className="w-full pl-11 pr-4 py-3.5 bg-[#F9FAFB] border border-[#E5E7EB] focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-[#E8A317]/20 focus:border-[#E8A317] text-[#1A1A1A] font-semibold transition-all outline-none placeholder:text-slate-300 placeholder:font-normal"
                                            placeholder="Your full name"
                                            required={isSignUp}
                                        />
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-[11px] font-bold text-[#9CA3AF] uppercase tracking-widest mb-2 pl-1">EMAIL</label>
                                <div className="relative group">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] group-focus-within:text-[#374151] transition-colors">
                                        <EnvelopeSimple size={18} strokeWidth={2} />
                                    </div>
                                    <input
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full pl-11 pr-4 py-3.5 bg-[#F9FAFB] border border-[#E5E7EB] focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-[#E8A317]/20 focus:border-[#E8A317] text-[#1A1A1A] font-semibold transition-all outline-none placeholder:text-slate-300 placeholder:font-normal"
                                        placeholder="name@example.com"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold text-[#9CA3AF] uppercase tracking-widest mb-2 pl-1">PASSWORD</label>
                                <div className="relative group">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#9CA3AF] group-focus-within:text-[#374151] transition-colors">
                                        <LockKey size={18} strokeWidth={2} />
                                    </div>
                                    <input
                                        type={showPassword ?"text" :"password"}
                                        value={password}
                                        onChange={handlePasswordChange}
                                        className="w-full pl-11 pr-11 py-3.5 bg-[#F9FAFB] border border-[#E5E7EB] focus:bg-white focus:border-slate-400 focus:ring-2 focus:ring-[#E8A317]/20 focus:border-[#E8A317] text-[#1A1A1A] font-semibold transition-all outline-none placeholder:text-slate-300 placeholder:font-normal"
                                        placeholder="••••••••"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-1 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#374151] min-w-[44px] min-h-[44px] flex items-center justify-center transition-all"
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                    >
                                        {showPassword ? <EyeSlash size={16} strokeWidth={2} /> : <Eye size={16} strokeWidth={2} />}
                                    </button>
                                </div>
                                {isSignUp && password.length > 0 && (
                                    <div className="flex gap-1.5 mt-2.5">
                                        {[1, 2, 3, 4].map((i) => (
                                            <div
                                                key={i}
                                                className={`h-1 flex-1 rounded-full transition-all duration-300 ${passStrength >= i
                                                    ? (passStrength < 3 ?'bg-[#E8A317]' :'bg-[#0B4F6C]')
                                                    :''
                                                    }`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </AnimatePresence>

                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-4 rounded-2xl  text-[#1A1A1A] text-sm font-bold flex items-center gap-3"
                        >
                            <span className="w-2 h-2 rounded-full bg-red-600 shrink-0" /> {error}
                        </motion.div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary w-full min-h-11 py-3 px-6 rounded-lg text-sm flex items-center justify-center gap-2 group disabled:opacity-70 disabled:cursor-not-allowed mt-4"
                    >
                        {loading ? (
                            <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <>
                                {isSignUp ?'Create Account' :'Sign In'}
                                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform stroke-[3px]" />
                            </>
                        )}
                    </button>
                </form>

                {/* Footer Toggle */}
                <div className="mt-6 text-left">
                    <p className="text-[#475569] font-medium text-sm">
                        {isSignUp ?'Already have an account?' :"Don't have an account?"}
                        <button
                            onClick={() => { setIsSignUp(!isSignUp); setError(''); }}
                            className="ml-1 min-h-11 px-2 inline-flex items-center font-semibold text-[#0B4F6C] hover:underline transition-colors"
                        >
                            {isSignUp ?'Log in' :'Sign up'}
                        </button>
                    </p>
                </div>
            </motion.div>
        </div>
    );
};

export default Auth;
