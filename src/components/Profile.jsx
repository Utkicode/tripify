import React, { useState, useMemo } from 'react';
import { LogOut, ShieldCheck, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useProfile } from '../context/ProfileContext';
import { getQuotaStatus } from '../services/proTipsService';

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
        <div className="w-full pb-8 overflow-x-hidden text-left space-y-5">
            {/* Account Header Card */}
            <section className="bg-surface border border-line rounded-2xl p-4 space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5 min-w-0">
                        <div
                            aria-hidden="true"
                            className="w-12 h-12 rounded-xl bg-primary text-white font-bold text-base tracking-tight flex items-center justify-center shrink-0 select-none"
                        >
                            {initials}
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <h1 className="text-lg font-bold text-ink tracking-tight truncate">
                                    {displayName}
                                </h1>
                                {user?.emailVerified && (
                                    <span
                                        title="Verified email"
                                        className="inline-flex items-center gap-0.5 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/10 text-primary-ink"
                                    >
                                        <ShieldCheck size={11} strokeWidth={2} />
                                        Verified
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-ink-muted truncate mt-0.5">
                                {email}
                                {homeCity ? ` · ${homeCity}` : ''}
                            </p>
                        </div>
                    </div>

                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-app border border-line text-ink shrink-0">
                        <Sparkles size={11} className="text-gold-ink" />
                        {quota.isPro ? 'Pro' : 'Free'}
                    </span>
                </div>

                {/* Subtle Traveler Readiness Bar */}
                <div className="pt-3 border-t border-line space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-ink-muted truncate">{missingHint}</span>
                        <span className="font-mono font-semibold text-ink tabular-nums shrink-0">
                            {score}%
                        </span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-soft rounded-full overflow-hidden">
                        <div
                            className="h-full bg-primary transition-all duration-500 rounded-full"
                            style={{ width: `${score}%` }}
                        />
                    </div>
                </div>
            </section>

            {/* Segmented Tab Control */}
            <nav
                aria-label="Profile sections"
                className="grid grid-cols-3 gap-1 p-1 bg-surface-soft border border-line rounded-xl"
            >
                {TABS.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`min-h-10 px-2 py-2 rounded-lg text-xs font-semibold transition-all text-center whitespace-nowrap ${
                                isActive
                                    ? 'bg-surface text-ink border border-line'
                                    : 'text-ink-muted hover:text-ink border border-transparent'
                            }`}
                        >
                            {tab.label}
                        </button>
                    );
                })}
            </nav>

            {/* Active Tab Panel */}
            <section className="bg-surface border border-line rounded-2xl p-4 sm:p-5">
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

            {/* Sign Out */}
            <div className="pt-1">
                <button
                    type="button"
                    onClick={onLogout}
                    className="w-full min-h-11 px-4 py-3 bg-surface border border-line hover:border-danger/40 rounded-xl flex items-center justify-center gap-2 font-semibold text-sm text-danger-ink transition-colors"
                >
                    <LogOut size={16} strokeWidth={1.75} />
                    <span>Sign Out</span>
                </button>
            </div>
        </div>
    );
};

export default Profile;
