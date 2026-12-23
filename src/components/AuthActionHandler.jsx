import React, { useState, useEffect } from 'react';
import { applyActionCode, verifyPasswordResetCode, confirmPasswordReset } from 'firebase/auth';
import { auth } from '../firebase';
import { CheckCircle2, XCircle, Loader2, Lock, ArrowRight } from 'lucide-react';
import { logError } from '../utils/logger.js';
import { AUTH_ERROR_MESSAGES } from '../utils/validation.js';

export default function AuthActionHandler({ onComplete }) {
    const [mode, setMode] = useState(null);
    const [actionCode, setActionCode] = useState(null);
    const [status, setStatus] = useState('loading');
    const [message, setMessage] = useState('Processing your request...');
    const [newPassword, setNewPassword] = useState('');
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const modeParam = params.get('mode');
        const oobCodeParam = params.get('oobCode');

        if (!modeParam || !oobCodeParam) {
            setStatus('error');
            setMessage('Invalid link. Missing parameters.');
            return;
        }

        setMode(modeParam);
        setActionCode(oobCodeParam);

        if (modeParam === 'verifyEmail') {
            handleVerifyEmail(oobCodeParam);
        } else if (modeParam === 'resetPassword') {
            handleVerifyResetCode(oobCodeParam);
        } else {
            setStatus('error');
            setMessage('Unknown action mode.');
        }
    }, []);

    const getErrorMessage = (err) => {
        if (err.code === 'auth/expired-action-code') {
            return 'The link has expired. Please request a new one.';
        }
        if (err.code === 'auth/invalid-action-code') {
            return 'This link is invalid or has already been used.';
        }
        return AUTH_ERROR_MESSAGES[err.code] || err.message || 'An error occurred.';
    };

    const handleVerifyEmail = async (code) => {
        try {
            await applyActionCode(auth, code);
            setStatus('success');
            setMessage('Your email has been verified successfully! You can now access all features.');
        } catch (err) {
            console.error('Email verification error:', err);
            setStatus('error');
            setMessage(getErrorMessage(err));
        }
    };

    const handleVerifyResetCode = async (code) => {
        try {
            const verifiedEmail = await verifyPasswordResetCode(auth, code);
            setEmail(verifiedEmail);
            setStatus('input-password');
            setMessage('');
        } catch (err) {
            console.error('Reset code error:', err);
            setStatus('error');
            setMessage(getErrorMessage(err));
        }
    };

    const handlePasswordResetSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!newPassword) return;

        if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
            setError('Password must be at least 8 characters with an uppercase letter and a number.');
            return;
        }

        setStatus('loading');
        try {
            await confirmPasswordReset(auth, actionCode, newPassword);
            setStatus('success');
            setMessage('Your password has been reset successfully. You can now sign in with your new password.');
        } catch (err) {
            logError('Password reset error:', err);
            setStatus('error');
            setMessage(getErrorMessage(err));
        }
    };

    const handleContinue = () => {
        window.history.replaceState({}, document.title, window.location.pathname);
        if (onComplete) {
            onComplete();
        } else {
            window.location.reload();
        }
    };

    if (status === 'loading') {
        return (
            <div className="min-h-screen bg-app flex flex-col items-center justify-center p-4">
                <Loader2 className="animate-spin text-primary-ink mb-4" size={40} />
                <h2 className="text-base font-semibold text-ink-muted">{message}</h2>
            </div>
        );
    }

    if (status === 'input-password') {
        return (
            <div className="min-h-screen bg-app flex items-center justify-center p-4">
                <div className="bg-surface max-w-md w-full p-6 rounded-2xl border border-line text-left">
                    <div className="mb-5">
                        <div className="w-12 h-12 bg-primary-soft text-primary-ink rounded-xl flex items-center justify-center mb-4">
                            <Lock size={22} strokeWidth={1.85} />
                        </div>
                        <h2 className="text-xl font-bold text-ink tracking-tight">Reset Password</h2>
                        <p className="text-sm text-ink-muted mt-1">Enter a new password for {email}</p>
                    </div>

                    <form onSubmit={handlePasswordResetSubmit} className="space-y-4">
                        {error && (
                            <div className="p-3 rounded-xl border border-danger/25 text-danger-ink bg-danger-soft/70 text-xs font-medium">
                                {error}
                            </div>
                        )}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-ink">New Password</label>
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="input-field"
                                placeholder="8+ chars, uppercase & number"
                                required
                                minLength={8}
                            />
                        </div>
                        <button type="submit" className="btn-primary w-full min-h-12 text-sm">
                            Reset Password
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-app flex items-center justify-center p-4">
            <div className="bg-surface max-w-md w-full p-6 rounded-2xl border border-line text-center">
                {status === 'success' ? (
                    <div className="w-14 h-14 bg-secondary-soft text-secondary-ink rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <CheckCircle2 size={26} strokeWidth={1.85} />
                    </div>
                ) : (
                    <div className="w-14 h-14 bg-danger-soft text-danger-ink rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <XCircle size={26} strokeWidth={1.85} />
                    </div>
                )}

                <h2 className="text-xl font-bold text-ink mb-2 tracking-tight">
                    {status === 'success' ? 'Success!' : 'Something went wrong'}
                </h2>

                <p className="text-sm text-ink-muted mb-6 leading-relaxed">
                    {message}
                </p>

                <button type="button" onClick={handleContinue} className="btn-primary w-full min-h-12 text-sm">
                    <span>{status === 'success' ? (mode === 'resetPassword' ? 'Go to Login' : 'Continue to TravelCFO') : 'Back to Home'}</span>
                    <ArrowRight size={16} />
                </button>
            </div>
        </div>
    );
}
