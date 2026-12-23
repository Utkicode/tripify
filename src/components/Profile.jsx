import React, { useState, useMemo } from 'react';
import { LogOut, ShieldCheck, Sparkles, Palette } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useProfile } from '../context/ProfileContext';
import { getQuotaStatus } from '../services/proTipsService';
import ThemeSelector from './ThemeSelector';

import ProfileIdentity from './profile/ProfileIdentity';
import ProfilePreferences from './profile/ProfilePreferences';
import ProfileSettings from './profile/ProfileSettings';

const TABS = [
    { id: 'identity', label: 'Traveler Info' },
    { id: 'preferences', label: 'Travel Style' },
    { id: 'settings', label: 'Budget & App' }
];

const getInitials = (name, email) => {
    const source = (name || email || 'T').trim();
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source[0].toUpperCase();
};

const Profile = ({ user, onLogout }) => {
    const { profile, loading } = useProfile();
    const [activeTab, setActiveTab] = useState('identity');

    const displayName = profile?.identity?.displayName || user?.displayName || 'Traveler';
    const email = profile?.identity?.email || user?.email || '';
    const homeCity = profile?.identity?.homeCity || '';
    const initials = getInitials(displayName, email);

    const score = profile?.metadata?.completenessScore
        ? Math.min(100, Math.round(profile.metadata.completenessScore * 100))
        : 0;

    const quota = useMemo(() => getQuotaStatus(profile, user?.uid), [profile, user?.uid]);

    const missingHint = useMemo(() => {
        if (!profile) return '';
        const missing = [];
        if (!profile.identity?.phoneNumber?.trim()) missing.push('phone');
        if (!profile.identity?.homeCity?.trim()) missing.push('home city');
        if (!profile.identity?.upiId?.trim()) missing.push('UPI ID');
        if (!Number(profile.behavior?.dailyBudgetSoftLimit)) missing.push('daily budget limit');
        if (missing.length === 0) return 'All travel defaults configured';
        return `Add ${missing.slice(0, 2).join(' & ')} for smarter trip defaults`;
    }, [profile]);

    if (loading) {
        return (
            <div className="py-12 text-left text-sm text-ink-muted">
                Loading account...
            </div>
        );
    }

    return (
        <div className="w-full pb-4 overflow-x-hidden text-left space-y-5">
            <header className="text-left">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-0.5">
                    Account &amp; Defaults
                </p>
                <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight leading-tight">
                    Profile &amp; Settings
                </h1>
            </header>

            {/* Responsive 5/7 Grid on Desktop */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Identity + Appearance + Sign Out */}
                <aside className="lg:col-span-5 space-y-4 min-w-0">
                    {/* Account Header Card */}
                    <section className="bg-surface border border-line rounded-2xl p-5 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3.5 min-w-0">
                                <div
                                    aria-hidden="true"
                                    className="w-14 h-14 rounded-full bg-primary text-white font-bold text-lg tracking-tight flex items-center justify-center shrink-0 select-none"
                                >
                                    {initials}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <h2 className="text-lg font-bold text-ink tracking-tight truncate">
                                            {displayName}
                                        </h2>
                                        {user?.emailVerified && (
                                            <span
                                                title="Verified email"
                                                className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary-soft text-secondary-ink"
                                            >
                                                <ShieldCheck size={11} strokeWidth={2} />
                                                Verified
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-ink-muted truncate mt-0.5">
                                        {email}
                                    </p>
                                    {homeCity && (
                                        <p className="text-xs text-ink-muted truncate">
                                            {homeCity}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-gold-soft text-gold-ink shrink-0">
                                <Sparkles size={11} />
                                {quota.isPro ? 'Pro' : 'Free'}
                            </span>
                        </div>

                        <div className="pt-3.5 border-t border-line space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="text-ink-muted truncate">{missingHint}</span>
                                <span className="font-mono font-bold text-ink tabular-nums shrink-0">
                                    {score}%
                                </span>
                            </div>
                            <div className="w-full h-2 bg-surface-muted rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-secondary transition-all duration-500 rounded-full"
                                    style={{ width: `${score}%` }}
                                />
                            </div>
                        </div>
                    </section>

                    {/* Appearance Card (Light / Dark / System + Maritime Ledger) */}
                    <section className="bg-surface border border-line rounded-2xl p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2 text-sm font-bold text-ink tracking-tight">
                                <Palette size={16} strokeWidth={1.85} className="text-primary-ink" />
                                <span>Appearance</span>
                            </span>
                            <span className="text-[11px] font-mono text-ink-muted">Maritime Ledger</span>
                        </div>
                        <ThemeSelector compact />
                    </section>

                    {/* Sign Out */}
                    <button
                        type="button"
                        onClick={onLogout}
                        className="w-full min-h-12 px-4 py-3 bg-surface border border-danger/40 hover:bg-danger-soft/50 rounded-full flex items-center justify-center gap-2 font-semibold text-sm text-danger-ink transition-colors"
                    >
                        <LogOut size={16} strokeWidth={1.85} />
                        <span>Sign Out</span>
                    </button>
                </aside>

                {/* Right Column: Segmented Tabs + Editable Forms */}
                <div className="lg:col-span-7 space-y-4 min-w-0">
                    <nav
                        aria-label="Profile sections"
                        className="grid grid-cols-3 gap-1 p-1 bg-surface-soft border border-line rounded-full"
                    >
                        {TABS.map((tab) => {
                            const isActive = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`min-h-10 px-2 py-2 rounded-full text-xs font-semibold transition-all text-center whitespace-nowrap ${
                                        isActive
                                            ? 'bg-primary text-white'
                                            : 'text-ink-muted hover:text-ink'
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            );
                        })}
                    </nav>

                    <section className="bg-surface border border-line rounded-2xl p-5">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activeTab}
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.14 }}
                            >
                                {activeTab === 'identity' && <ProfileIdentity />}
                                {activeTab === 'preferences' && <ProfilePreferences />}
                                {activeTab === 'settings' && <ProfileSettings />}
                            </motion.div>
                        </AnimatePresence>
                    </section>
                </div>
            </div>
        </div>
    );
};

export default Profile;
