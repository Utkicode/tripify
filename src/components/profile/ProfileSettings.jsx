import React, { useState, useEffect } from'react';
import { AlertCircle, Save, Loader2, DollarSign, FileText, Bell, Download, UserMinus, ShieldAlert, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useProfile } from'../../context/ProfileContext';
import { generateExpenseReport } from'../../utils/pdfGenerator'; // Use new generator
import { logError } from '../../utils/logger.js';
import { db } from'../../firebase'; // Need db for fetching trips
import { collection, query, where, getDocs } from'firebase/firestore'; // Firestore imports
import { appId } from'../../constants';
import { useConfirm } from'../../context/ConfirmContext';

const CURRENCIES = [
    { value:'INR', label:'INR - Indian Rupee' },
];

const CONTENT_TYPES = [
    { value:'CREDIT', label:'Credit Card' },
    { value:'DEBIT', label:'Debit Card' },
    { value:'CASH', label:'Cash' },
];

const ProfileSettings = () => {
    const { profile, updateProfile, user } = useProfile();
    const confirm = useConfirm();
    const [formData, setFormData] = useState({
        defaultCurrency:'INR',
        defaultPaymentMode:'CREDIT',
        dailyBudgetSoftLimit: 0,
        receiptAutoLink: true,
        notifications: {
            email: true,
            push: true
        }
    });
    const [saving, setSaving] = useState(false);
    const [exportLoading, setExportLoading] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (profile?.behavior) {
            setFormData(prev => ({
                ...prev,
                defaultCurrency: profile.behavior.defaultCurrency ||'INR',
                defaultPaymentMode: profile.behavior.defaultPaymentMode ||'CREDIT',
                dailyBudgetSoftLimit: profile.behavior.dailyBudgetSoftLimit || 0,
                receiptAutoLink: profile.behavior.receiptAutoLink ?? true,
                notifications: profile.behavior.notifications || { email: true, push: true }
            }));
        }
    }, [profile]);

    const handleChange = (e) => {
        const value = e.target.type ==='checkbox' ? e.target.checked : e.target.value;
        const name = e.target.name;

        if (name.startsWith('notify_')) {
            const key = name.replace('notify_','');
            setFormData({
                ...formData,
                notifications: {
                    ...formData.notifications,
                    [key]: value
                }
            });
            return;
        }

        // Handle number input
        const finalVal = (name ==='dailyBudgetSoftLimit') ? parseFloat(value) || 0 : value;

        setFormData({ ...formData, [name]: finalVal });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage('');

        try {
            await updateProfile({
                behavior: {
                    ...profile.behavior,
                    ...formData
                }
            });
            setMessage('Settings saved!');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage('Failed to save settings.');
        } finally {
            setSaving(false);
        }
    };

    const handleExport = async () => {
        setExportLoading(true);
        try {
            // 1. Fetch User's Trips (Metadata Only)
            // We need this list to pass to the generator, which then fetches details.
            const tripsQuery = query(
                collection(db,'artifacts', appId,'trips'),
                where('collaborators','array-contains', user.uid)
            );
            const snapshot = await getDocs(tripsQuery);
            const tripsList = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));

            // 2. Generate Report
            await generateExpenseReport(user, profile, tripsList, profile?.behavior?.defaultCurrency);

            setMessage('Report generated successfully!');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage('Failed to generate report.');
            logError(error);
        } finally {
            setExportLoading(false);
        }
    };

    const handleDeleteAccount = () => {
        setMessage('For safety in this demo, account deletion is simulated. In production, this would wipe your data.');
        setTimeout(() => setMessage(''), 5000);
        // Actual delete logic:
        // await deleteUser(auth.currentUser);
    };

    const confirmDeleteAccount = () => {
        confirm({
            title: 'Delete Account?',
            message: 'Are you ABSOLUTELY sure? This will delete your account and all data. This action cannot be undone.',
            confirmLabel: 'Yes, Delete My Account',
            isDestructive: true,
            onConfirm: handleDeleteAccount
        });
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14 }}
            className="space-y-6 text-left"
        >
            <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                <div>
                    <h2 className="text-base font-bold text-[#0F172A] tracking-tight">App Settings</h2>
                    <p className="text-xs text-[#475569] mt-0.5">Manage notifications, currency, and data.</p>
                </div>
                <button
                    onClick={handleSubmit}
                    disabled={saving}
                    className="btn-primary min-h-11 px-4 py-2 rounded-lg text-xs flex items-center gap-1.5 shrink-0"
                >
                    {saving ? <Loader2 className="animate-spin" size={15} strokeWidth={1.75} /> : <><Save size={15} strokeWidth={1.75} /> Save</>}
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">

                {/* Section: Financial */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2">
                        <DollarSign size={16} strokeWidth={1.75} className="text-[#0B4F6C]" />
                        <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">Financial Preferences</h3>
                    </div>

                    <div className="space-y-3">
                        <div className="space-y-1.5">
                            <label className="block text-[11px] font-medium uppercase tracking-wider text-[#475569]">Default Currency</label>
                            <div className="relative">
                                <select
                                    name="defaultCurrency"
                                    value={formData.defaultCurrency}
                                    onChange={handleChange}
                                    className="w-full min-h-11 px-3.5 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg focus:border-[#0B4F6C] focus:bg-[#FFFFFF] transition-colors text-base font-medium text-[#0F172A] outline-none appearance-none"
                                >
                                    {CURRENCIES.map(c => (
                                        <option key={c.value} value={c.value}>{c.label}</option>
                                    ))}
                                </select>
                                <ChevronDown size={16} strokeWidth={1.75} className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#475569]" />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="block text-[11px] font-medium uppercase tracking-wider text-[#475569]">Daily Soft Limit</label>
                            <div className="relative">
                                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#475569] font-semibold">₹</span>
                                <input
                                    type="number"
                                    name="dailyBudgetSoftLimit"
                                    value={formData.dailyBudgetSoftLimit || ''}
                                    onChange={handleChange}
                                    placeholder="No limit"
                                    className="w-full min-h-11 pl-8 pr-4 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg focus:border-[#0B4F6C] focus:bg-[#FFFFFF] outline-none text-base font-medium text-[#0F172A] tabular-nums"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-[11px] font-medium uppercase tracking-wider text-[#475569]">Default Payment Method</label>
                        <div className="flex flex-wrap gap-2">
                            {CONTENT_TYPES.map(type => (
                                <button
                                    type="button"
                                    key={type.value}
                                    onClick={() => setFormData({ ...formData, defaultPaymentMode: type.value })}
                                    className={`flex-1 min-w-[100px] min-h-11 py-2 px-3 rounded-lg border font-semibold text-xs transition-colors ${formData.defaultPaymentMode === type.value
                                        ? 'border-[#0B4F6C] bg-[#0B4F6C] text-white'
                                        : 'border-[#E2E8F0] bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                                        }`}
                                >
                                    {type.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Section: Notifications */}
                <section className="space-y-3 pt-4 border-t border-[#E2E8F0]">
                    <div className="flex items-center gap-2">
                        <Bell size={16} strokeWidth={1.75} className="text-[#0B4F6C]" />
                        <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">Notifications</h3>
                    </div>

                    <div className="border-y border-[#E2E8F0] divide-y divide-[#E2E8F0]">
                        <label className="flex items-center justify-between py-3.5 cursor-pointer min-h-11">
                            <div className="flex items-center gap-3">
                                <Bell size={17} strokeWidth={1.75} className="text-[#0F172A]" />
                                <div>
                                    <span className="block font-semibold text-sm text-[#0F172A]">Push Notifications</span>
                                    <span className="block text-xs text-[#475569]">Real-time alerts for shared trips.</span>
                                </div>
                            </div>
                            <div className={`w-11 h-6 rounded-full p-0.5 transition-colors ${formData.notifications?.push ? 'bg-[#0B4F6C]' : 'bg-[#E2E8F0]'}`}>
                                <div className={`w-5 h-5 bg-white rounded-full transition-transform ${formData.notifications?.push ? 'translate-x-5' : 'translate-x-0'}`} />
                            </div>
                            <input type="checkbox" name="notify_push" checked={formData.notifications?.push ?? true} onChange={handleChange} className="hidden" />
                        </label>

                        <label className="flex items-center justify-between py-3.5 cursor-pointer min-h-11">
                            <div className="flex items-center gap-3">
                                <AlertCircle size={17} strokeWidth={1.75} className="text-[#0F172A]" />
                                <div>
                                    <span className="block font-semibold text-sm text-[#0F172A]">Email Alerts</span>
                                    <span className="block text-xs text-[#475569]">Weekly summaries and security notices.</span>
                                </div>
                            </div>
                            <div className={`w-11 h-6 rounded-full p-0.5 transition-colors ${formData.notifications?.email ? 'bg-[#0B4F6C]' : 'bg-[#E2E8F0]'}`}>
                                <div className={`w-5 h-5 bg-white rounded-full transition-transform ${formData.notifications?.email ? 'translate-x-5' : 'translate-x-0'}`} />
                            </div>
                            <input type="checkbox" name="notify_email" checked={formData.notifications?.email ?? true} onChange={handleChange} className="hidden" />
                        </label>

                        <label className="flex items-center justify-between py-3.5 cursor-pointer min-h-11">
                            <div className="flex items-center gap-3">
                                <FileText size={17} strokeWidth={1.75} className="text-[#0F172A]" />
                                <div>
                                    <span className="block font-semibold text-sm text-[#0F172A]">Auto-Link Receipts</span>
                                    <span className="block text-xs text-[#475569]">Match uploaded receipt files.</span>
                                </div>
                            </div>
                            <input type="checkbox" name="receiptAutoLink" checked={formData.receiptAutoLink} onChange={handleChange} className="w-5 h-5 accent-[#0B4F6C]" />
                        </label>
                    </div>
                </section>
            </form>

            {/* Section: Account Management */}
            <section className="space-y-3 pt-4 border-t border-[#E2E8F0]">
                <div className="flex items-center gap-2">
                    <ShieldAlert size={16} strokeWidth={1.75} className="text-[#0B4F6C]" />
                    <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">Account & Data</h3>
                </div>

                <div className="border-y border-[#E2E8F0] divide-y divide-[#E2E8F0]">
                    <button
                        onClick={handleExport}
                        disabled={exportLoading}
                        className="w-full min-h-11 flex items-center justify-between py-3.5 text-left hover:bg-[#F1F5F9]/50 transition-colors"
                    >
                        <div className="flex items-center gap-3">
                            <Download size={17} strokeWidth={1.75} className="text-[#0B4F6C]" />
                            <div>
                                <h4 className="font-semibold text-[#0F172A] text-sm">Export Data</h4>
                                <p className="text-xs text-[#475569]">Download a full PDF report of your trips.</p>
                            </div>
                        </div>
                        <span className="text-xs font-semibold text-[#0B4F6C] shrink-0">
                            {exportLoading ? 'Exporting...' : 'PDF'}
                        </span>
                    </button>

                    <button
                        onClick={confirmDeleteAccount}
                        className="w-full min-h-11 flex items-center justify-between py-3.5 text-left hover:bg-[#F1F5F9]/50 transition-colors"
                    >
                        <div className="flex items-center gap-3">
                            <UserMinus size={17} strokeWidth={1.75} className="text-[#DC2626]" />
                            <div>
                                <h4 className="font-semibold text-[#DC2626] text-sm">Delete Account</h4>
                                <p className="text-xs text-[#475569]">Permanently remove all your personal data.</p>
                            </div>
                        </div>
                    </button>
                </div>
            </section>

            <AnimatePresence>
                {message && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        className={`p-3 rounded-lg border border-[#E2E8F0] text-xs font-semibold ${message.includes('Failed') ? 'bg-[#F1F5F9] text-[#DC2626]' : 'bg-[#F1F5F9] text-[#0B4F6C]'}`}
                    >
                        {message}
                    </motion.div>
                )}
            </AnimatePresence>

        </motion.div>
    );
};
export default ProfileSettings;
