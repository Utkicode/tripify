import React, { useState, useEffect } from'react';
import { applyActionCode, verifyPasswordResetCode, confirmPasswordReset } from"firebase/auth";
import { auth } from'../firebase';
import { CheckCircle, XCircle, SpinnerGap, LockKey, ArrowRight } from'@phosphor-icons/react';
import { logError } from '../utils/logger.js';
import { AUTH_ERROR_MESSAGES } from '../utils/validation.js';

export default function AuthActionHandler({ onComplete }) {
    // We can't use react-router hooks if this component is rendered conditionally OUTSIDE the router in App.jsx. 
    // App.jsx structure shows Conditional Rendering based on state, no top-level Router provider visible in App.jsx itself (likely wrapped in main.jsx).
    // However, since we are planning to render this conditionally in App.jsx *before* other views, we should just parse window.location.

    const [mode, setMode] = useState(null);
    const [actionCode, setActionCode] = useState(null);
    const [status, setStatus] = useState('loading'); // loading, success, error, input-password (for reset)
    const [message, setMessage] = useState('Processing your request...');
    const [newPassword, setNewPassword] = useState('');

    // For password reset
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        // Parse query params manually since we might be outside Router context or just simplifying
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

        if (modeParam ==='verifyEmail') {
            handleVerifyEmail(oobCodeParam);
        } else if (modeParam ==='resetPassword') {
            handleVerifyResetCode(oobCodeParam);
        } else {
            setStatus('error');
            setMessage('Unknown action mode.');
        }
    }, []);

    const handleVerifyEmail = async (code) => {
        try {
            await applyActionCode(auth, code);
            setStatus('success');
            setMessage('Your email has been verified successfully! You can now access all features.');
        } catch (error) {
            console.error("Email verification error:", error);
            setStatus('error');
            setMessage(getErrorMessage(error));
        }
    };

    const handleVerifyResetCode = async (code) => {
        try {
            const email = await verifyPasswordResetCode(auth, code);
            setEmail(email);
            setStatus('input-password');
            setMessage('');
        } catch (error) {
            console.error("Reset code error:", error);
            setStatus('error');
            setMessage(getErrorMessage(error));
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
            setMessage('Your password has been reset successfully. You can now login with your new password.');
        } catch (error) {
            logError("Password reset error:", error);
            setStatus('error');
            setMessage(getErrorMessage(error));
        }
    };

    const getErrorMessage = (error) => {
        if (error.code ==='auth/expired-action-code') {
            return'The link has expired. Please request a new one.';
        }
        if (error.code ==='auth/invalid-action-code') {
            return'The link is invalid. It may have specifically been used already.';
        }
        return AUTH_ERROR_MESSAGES[error.code] || error.message || 'An error occurred.';
    };

    const handleContinue = () => {
        // Clear query params and reload/render app
        window.history.replaceState({}, document.title, window.location.pathname);
        if (onComplete) {
            onComplete();
        } else {
            window.location.reload();
        }
    };

    if (status ==='loading') {
        return (
            <div className="min-h-screen  flex flex-col items-center justify-center p-4">
                <SpinnerGap className="animate-spin text-[#1A1A1A] mb-4" size={48} />
                <h2 className="text-xl font-semibold text-slate-700">{message}</h2>
            </div>
        );
    }

    if (status === 'input-password') {
        return (
            <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-4">
                <div className="bg-[#FFFFFF] max-w-md w-full p-6 rounded-xl border border-[#E2E8F0] text-left">
                    <div className="mb-5">
                        <div className="w-11 h-11 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg flex items-center justify-center mb-3 text-[#0B4F6C]">
                            <LockKey size={22} />
                        </div>
                        <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">Reset Password</h2>
                        <p className="text-sm text-[#475569] mt-1">Enter a new password for {email}</p>
                    </div>

                    <form onSubmit={handlePasswordResetSubmit} className="space-y-4">
                        {error && (
                            <div className="p-3 rounded-lg border border-[#E2E8F0] text-[#DC2626] bg-[#F1F5F9] text-xs font-semibold text-left">
                                {error}
                            </div>
                        )}
                        <div>
                            <label className="block text-[11px] uppercase tracking-wider font-medium text-[#475569] mb-1.5">New Password</label>
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                className="w-full min-h-11 px-3.5 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg focus:border-[#0B4F6C] focus:bg-[#FFFFFF] outline-none text-base font-medium text-[#0F172A]"
                                placeholder="Enter new password"
                                required
                                minLength={6}
                            />
                        </div>
                        <button
                            type="submit"
                            className="btn-primary w-full min-h-11 py-3 rounded-lg font-semibold text-sm"
                        >
                            Reset Password
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-4">
            <div className="bg-[#FFFFFF] max-w-md w-full p-6 rounded-xl border border-[#E2E8F0] text-left">
                {status === 'success' ? (
                    <div className="w-11 h-11 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg flex items-center justify-center mb-4 text-[#0B4F6C]">
                        <CheckCircle size={22} />
                    </div>
                ) : (
                    <div className="w-11 h-11 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg flex items-center justify-center mb-4 text-[#DC2626]">
                        <XCircle size={22} />
                    </div>
                )}

                <h2 className="text-xl font-bold text-[#0F172A] mb-1.5 tracking-tight">
                    {status === 'success' ? 'Success!' : 'Something went wrong'}
                </h2>

                <p className="text-sm text-[#475569] mb-6 leading-relaxed">
                    {message}
                </p>

                <button
                    onClick={handleContinue}
                    className="btn-primary w-full min-h-11 py-3 px-6 rounded-lg font-semibold flex items-center justify-center gap-2 text-sm"
                >
                    {status === 'success' ? (mode === 'resetPassword' ? 'Go to Login' : 'Continue to TravelCFO') : 'Back to Home'}
                    <ArrowRight size={16} />
                </button>
            </div>
        </div>
    );
}
