import React, { useState, useEffect } from'react';
import { EnvelopeSimple, ArrowsClockwise, SignOut, ArrowRight } from'@phosphor-icons/react';
import { sendEmailVerification, signOut, reload } from"firebase/auth";
import { auth } from'../firebase';
import { motion } from'framer-motion';
import { logError } from '../utils/logger.js';
import { AUTH_ERROR_MESSAGES } from '../utils/validation.js';

const VerifyEmail = ({ user }) => {
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [cooldown, setCooldown] = useState(0);

    useEffect(() => {
        if (cooldown > 0) {
            const timer = setInterval(() => setCooldown(c => c - 1), 1000);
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
            logError("Error sending email:", error);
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
                // App.jsx will automatically detect the change in user.emailVerified
                window.location.reload(); // Force hard reload to ensure state sync if needed
            }
        } catch (error) {
            logError("Error checking status:", error);
            setMessage('Error: ' + (AUTH_ERROR_MESSAGES[error.code] || 'Something went wrong. Please try again.'));
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-4 relative overflow-hidden">
            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-md bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-6 relative z-10 text-left"
            >
                <div className="w-12 h-12 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg flex items-center justify-center mb-4 text-[#0B4F6C]">
                    <EnvelopeSimple size={24} />
                </div>

                <h1 className="text-xl font-bold text-[#0F172A] mb-1.5 tracking-tight">Verify your Email</h1>
                <p className="text-sm text-[#475569] mb-5 leading-relaxed">
                    We&apos;ve sent a verification email to <span className="font-semibold text-[#0F172A]">{user.email}</span>.
                    Please verify your email to continue.
                </p>

                {message && (
                    <div className={`p-3 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] mb-5 text-xs font-medium ${message.includes('Error') ? 'text-[#DC2626]' : 'text-[#0B4F6C]'}`}>
                        {message}
                    </div>
                )}

                <div className="space-y-2.5">
                    <button
                        onClick={handleReload}
                        disabled={loading}
                        className="btn-primary w-full min-h-11 py-3 px-4 rounded-lg font-semibold flex items-center justify-center gap-2 text-sm"
                    >
                        {loading ? <ArrowsClockwise className="animate-spin" size={18} /> : 'I have verified my email'}
                    </button>

                    <button
                        onClick={handleResend}
                        disabled={cooldown > 0 || loading}
                        className="btn-secondary w-full min-h-11 py-3 px-4 rounded-lg font-semibold flex items-center justify-center gap-2 text-sm"
                    >
                        {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Verification Email'}
                    </button>

                    <button
                        onClick={() => signOut(auth)}
                        className="min-h-11 px-2 text-[#475569] hover:text-[#0F172A] font-medium text-xs flex items-center gap-1.5 mt-2 transition-colors"
                    >
                        <SignOut size={14} /> Sign Out
                    </button>
                </div>
            </motion.div>
        </div>
    );
};

export default VerifyEmail;
