import React, { useState, useEffect, useMemo } from 'react';
import { Bell, Download, Trash2, Loader2, Check, Wallet } from 'lucide-react';
import { deleteUser } from 'firebase/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useProfile } from '../../context/ProfileContext';
import { generateExpenseReport } from '../../utils/pdfGenerator';
import { logError } from '../../utils/logger.js';
import { auth, db } from '../../firebase';
import { appId } from '../../constants';
import { useConfirm } from '../../context/ConfirmContext';

const PAYMENT_MODES = [
    { value: 'UPI', label: 'UPI' },
    { value: 'CREDIT', label: 'Credit Card' },
    { value: 'DEBIT', label: 'Debit Card' },
    { value: 'CASH', label: 'Cash' }
];

const BUDGET_PRESETS = [2000, 5000, 10000];

const ProfileSettings = () => {
    const { profile, updateProfile, user } = useProfile();
    const confirm = useConfirm();

    const initialValues = useMemo(() => ({
        defaultCurrency: profile?.behavior?.defaultCurrency || 'INR',
        defaultPaymentMode: profile?.behavior?.defaultPaymentMode || 'CREDIT',
        dailyBudgetSoftLimit: Number(profile?.behavior?.dailyBudgetSoftLimit) || 0,
        notifications: {
            email: profile?.behavior?.notifications?.email ?? true,
            push: profile?.behavior?.notifications?.push ?? true
        }
    }), [profile]);

    const [formData, setFormData] = useState(initialValues);
    const [saving, setSaving] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', text: '' });
    const [accountMessage, setAccountMessage] = useState('');

    useEffect(() => {
        setFormData(initialValues);
    }, [initialValues]);

    const isDirty = useMemo(() => {
        return (
            formData.defaultPaymentMode !== initialValues.defaultPaymentMode ||
            Number(formData.dailyBudgetSoftLimit) !== Number(initialValues.dailyBudgetSoftLimit) ||
            formData.notifications.push !== initialValues.notifications.push ||
            formData.notifications.email !== initialValues.notifications.email
        );
    }, [formData, initialValues]);

    const handleLimitChange = (val) => {
        const parsed = Math.max(0, parseFloat(val) || 0);
        setFormData((prev) => ({ ...prev, dailyBudgetSoftLimit: parsed }));
        if (feedback.text) setFeedback({ type: '', text: '' });
    };

    const handleToggleNotification = (key) => {
        setFormData((prev) => ({
            ...prev,
            notifications: {
                ...prev.notifications,
                [key]: !prev.notifications[key]
            }
        }));
        if (feedback.text) setFeedback({ type: '', text: '' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFeedback({ type: '', text: '' });

        try {
            await updateProfile({
                behavior: {
                    ...(profile?.behavior || {}),
                    ...formData
                }
            });
            setFeedback({ type: 'success', text: 'Settings saved' });
            setTimeout(() => setFeedback({ type: '', text: '' }), 3000);
        } catch (error) {
            setFeedback({ type: 'error', text: error?.message || 'Could not save settings.' });
        } finally {
            setSaving(false);
        }
    };

    const handleExport = async () => {
        if (!user?.uid) return;
        setExportLoading(true);
        setAccountMessage('');
        try {
            const tripsQuery = query(
                collection(db, 'artifacts', appId, 'trips'),
                where('collaborators', 'array-contains', user.uid)
            );
            const snapshot = await getDocs(tripsQuery);
            const tripsList = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));

            await generateExpenseReport(user, profile, tripsList, profile?.behavior?.defaultCurrency || 'INR');
            setAccountMessage('PDF expense report downloaded.');
            setTimeout(() => setAccountMessage(''), 4000);
        } catch (error) {
            setAccountMessage('Could not generate PDF report right now.');
            logError(error);
        } finally {
            setExportLoading(false);
        }
    };

    const handleDeleteAccount = async () => {
        if (!auth.currentUser) return;
        setAccountMessage('');
        try {
            await deleteUser(auth.currentUser);
        } catch (error) {
            if (error?.code === 'auth/requires-recent-login') {
                setAccountMessage('For security, sign out and sign back in before deleting your account.');
            } else {
                setAccountMessage('Could not delete account right now. Contact support@travelcfo.app.');
            }
            logError(error);
        }
    };

    const confirmDeleteAccount = () => {
        confirm({
            title: 'Delete Account?',
            message: 'This permanently deletes your TravelCFO account and cannot be undone.',
            confirmLabel: 'Delete Account',
            isDestructive: true,
            onConfirm: handleDeleteAccount
        });
    };

    return (
        <div className="space-y-6 text-left">
            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="border-b border-line pb-3">
                    <h2 className="text-base font-bold text-ink tracking-tight">Budget &amp; App</h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                        Configure spending guardrails, payment defaults, and alerts.
                    </p>
                </div>

                {/* Spending & Currency */}
                <section className="space-y-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                        <Wallet size={14} strokeWidth={1.75} className="text-primary-ink" />
                        <span>Spending Defaults</span>
                    </div>

                    <div className="flex items-center justify-between gap-3 p-3 bg-app border border-line rounded-xl">
                        <div>
                            <p className="text-xs font-semibold text-ink">Base Currency</p>
                            <p className="text-[11px] text-ink-muted">Applied across budgets and reports</p>
                        </div>
                        <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-surface border border-line text-ink tabular-nums">
                            INR (₹)
                        </span>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                            <label htmlFor="daily-soft-limit" className="text-xs font-semibold text-ink">
                                Daily Budget Soft Limit
                            </label>
                            <span className="text-[11px] text-ink-muted">Optional</span>
                        </div>
                        <div className="relative">
                            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted font-semibold">₹</span>
                            <input
                                id="daily-soft-limit"
                                type="number"
                                min="0"
                                step="100"
                                name="dailyBudgetSoftLimit"
                                value={formData.dailyBudgetSoftLimit || ''}
                                onChange={(e) => handleLimitChange(e.target.value)}
                                placeholder="No daily limit"
                                className="w-full min-h-11 pl-8 pr-4 py-2.5 bg-surface-soft border border-line rounded-lg focus:border-primary focus:bg-surface outline-none text-base font-medium text-ink tabular-nums"
                            />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {BUDGET_PRESETS.map((amt) => (
                                <button
                                    key={amt}
                                    type="button"
                                    onClick={() => handleLimitChange(amt)}
                                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors tabular-nums ${
                                        Number(formData.dailyBudgetSoftLimit) === amt
                                            ? 'bg-primary text-white border-primary'
                                            : 'bg-app text-ink-muted border-line hover:text-ink'
                                    }`}
                                >
                                    ₹{amt.toLocaleString()}
                                </button>
                            ))}
                            {Number(formData.dailyBudgetSoftLimit) > 0 && (
                                <button
                                    type="button"
                                    onClick={() => handleLimitChange(0)}
                                    className="px-2.5 py-1 rounded-full text-[11px] font-medium text-ink-muted hover:text-danger-ink"
                                >
                                    Clear
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <span className="block text-xs font-semibold text-ink">
                            Preferred Payment Method
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                            {PAYMENT_MODES.map((mode) => {
                                const selected = formData.defaultPaymentMode === mode.value;
                                return (
                                    <button
                                        type="button"
                                        key={mode.value}
                                        onClick={() => {
                                            setFormData((prev) => ({ ...prev, defaultPaymentMode: mode.value }));
                                            if (feedback.text) setFeedback({ type: '', text: '' });
                                        }}
                                        className={`min-h-11 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors flex items-center justify-between gap-2 ${
                                            selected
                                                ? 'border-primary bg-primary/5 text-primary-ink'
                                                : 'border-line bg-surface text-ink-muted hover:text-ink'
                                        }`}
                                    >
                                        <span>{mode.label}</span>
                                        {selected && <Check size={13} strokeWidth={2.5} />}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Notifications */}
                <section className="space-y-3 pt-4 border-t border-line">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                        <Bell size={14} strokeWidth={1.75} className="text-primary-ink" />
                        <span>Notifications</span>
                    </div>

                    <div className="divide-y divide-line border border-line rounded-xl px-3.5 bg-surface">
                        <label className="flex items-center justify-between gap-3 py-3 cursor-pointer min-h-11">
                            <div>
                                <span className="block font-semibold text-xs text-ink">Trip Activity Alerts</span>
                                <span className="block text-[11px] text-ink-muted">Updates when collaborators log expenses</span>
                            </div>
                            <input
                                type="checkbox"
                                checked={formData.notifications.push}
                                onChange={() => handleToggleNotification('push')}
                                className="sr-only"
                            />
                            <span
                                className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                                    formData.notifications.push ? 'bg-primary' : 'bg-line-strong'
                                }`}
                            >
                                <span
                                    className={`block w-5 h-5 bg-white rounded-full transition-transform ${
                                        formData.notifications.push ? 'translate-x-4' : 'translate-x-0'
                                    }`}
                                />
                            </span>
                        </label>

                        <label className="flex items-center justify-between gap-3 py-3 cursor-pointer min-h-11">
                            <div>
                                <span className="block font-semibold text-xs text-ink">Email Summaries</span>
                                <span className="block text-[11px] text-ink-muted">Weekly digests &amp; security notices</span>
                            </div>
                            <input
                                type="checkbox"
                                checked={formData.notifications.email}
                                onChange={() => handleToggleNotification('email')}
                                className="sr-only"
                            />
                            <span
                                className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                                    formData.notifications.email ? 'bg-primary' : 'bg-line-strong'
                                }`}
                            >
                                <span
                                    className={`block w-5 h-5 bg-white rounded-full transition-transform ${
                                        formData.notifications.email ? 'translate-x-4' : 'translate-x-0'
                                    }`}
                                />
                            </span>
                        </label>
                    </div>
                </section>

                {/* Form Footer — only shown while editing (dirty/saving) or showing feedback */}
                {(isDirty || saving) ? (
                    <div className="pt-4 border-t border-line flex items-center justify-between gap-3">
                        <span className="text-xs text-gold-ink font-medium">Unsaved changes</span>
                        <div className="flex items-center gap-2 shrink-0">
                            <button
                                type="button"
                                onClick={() => {
                                    setFormData(initialValues);
                                    setFeedback({ type: '', text: '' });
                                }}
                                disabled={saving}
                                className="btn-secondary min-h-11 px-4 py-2.5 rounded-lg text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="btn-primary min-h-11 px-5 py-2.5 rounded-lg text-sm disabled:opacity-50"
                            >
                                {saving ? (
                                    <>
                                        <Loader2 className="animate-spin" size={15} strokeWidth={1.75} />
                                        <span>Saving...</span>
                                    </>
                                ) : (
                                    'Save Changes'
                                )}
                            </button>
                        </div>
                    </div>
                ) : feedback.text ? (
                    <div className="pt-3 border-t border-line">
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${feedback.type === 'error' ? 'text-danger-ink' : 'text-primary-ink'}`}>
                            {feedback.type === 'success' && <Check size={14} strokeWidth={2} />}
                            {feedback.text}
                        </span>
                    </div>
                ) : null}
            </form>

            {/* Data & Account Actions */}
            <section className="space-y-3 pt-5 border-t border-line">
                <h3 className="text-xs font-semibold text-ink">Data &amp; Account</h3>

                <div className="border border-line rounded-xl divide-y divide-line overflow-hidden bg-surface">
                    <button
                        type="button"
                        onClick={handleExport}
                        disabled={exportLoading}
                        className="w-full min-h-11 px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:bg-app transition-colors disabled:opacity-60"
                    >
                        <div className="flex items-center gap-3 min-w-0">
                            <Download size={16} strokeWidth={1.75} className="text-primary-ink shrink-0" />
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-ink">Export Expense Report</p>
                                <p className="text-[11px] text-ink-muted">Download a PDF summary across your trips</p>
                            </div>
                        </div>
                        <span className="text-xs font-semibold text-primary-ink shrink-0">
                            {exportLoading ? 'Exporting...' : 'PDF'}
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={confirmDeleteAccount}
                        className="w-full min-h-11 px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:bg-danger/10/60 transition-colors"
                    >
                        <div className="flex items-center gap-3 min-w-0">
                            <Trash2 size={16} strokeWidth={1.75} className="text-danger-ink shrink-0" />
                            <div className="min-w-0">
                                <p className="text-xs font-semibold text-danger-ink">Delete Account</p>
                                <p className="text-[11px] text-ink-muted">Permanently remove your TravelCFO account</p>
                            </div>
                        </div>
                    </button>
                </div>

                {accountMessage && (
                    <p className="text-xs font-medium text-ink-muted">{accountMessage}</p>
                )}
            </section>
        </div>
    );
};

export default ProfileSettings;
