import React, { useState } from 'react';
import { User, Settings, Map, LogOut, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useProfile } from '../context/ProfileContext';

import ProfileIdentity from './profile/ProfileIdentity';
import ProfilePreferences from './profile/ProfilePreferences';
import ProfileSettings from './profile/ProfileSettings';

const TABS = [
    { id: 'identity', label: 'Identity', icon: User, desc: 'Personal details' },
    { id: 'preferences', label: 'Travel Defaults', icon: Map, desc: 'Pace & Transport' },
    { id: 'settings', label: 'Settings', icon: Settings, desc: 'App preferences' },
];

const Profile = ({ user, onLogout }) => {
    const { profile, loading } = useProfile();
    const [activeTab, setActiveTab] = useState('identity');

    const score = profile?.metadata?.completenessScore
        ? Math.round(profile.metadata.completenessScore * 100)
        : 0;

    if (loading) return (
        <div className="flex items-center justify-start py-12 text-sm text-[#475569]">
            Loading profile...
        </div>
    );

    return (
        <div className="w-full pb-8 overflow-x-hidden text-left space-y-6">
            {/* Header */}
            <div className="text-left">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-0.5">Account</p>
                <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">Your Profile</h1>
                <p className="text-xs text-[#475569] mt-0.5">Manage your account settings and travel style.</p>
            </div>

            {/* Profile Strength Row */}
            <div className="border-y border-[#E2E8F0] py-4 flex items-center gap-4">
                <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                    <svg className="absolute w-full h-full -rotate-90" viewBox="0 0 36 36">
                        <path className="text-[#F1F5F9]" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3.5" />
                        <path className="text-[#0B4F6C] transition-all duration-700" strokeDasharray={`${score}, 100`} d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
                    </svg>
                    <span className="text-xs font-bold text-[#0F172A] tabular-nums">{score}%</span>
                </div>
                <div className="text-left">
                    <h3 className="font-bold text-[#0F172A] text-sm tracking-tight">Profile Strength</h3>
                    <p className="text-xs text-[#475569] mt-0.5">
                        {score < 100 ? 'Complete details for better recommendations.' : 'Your profile is complete.'}
                    </p>
                </div>
            </div>

            {/* Swipeable Tab Pills */}
            <div className="flex gap-2 overflow-x-auto flex-nowrap pb-1 scrollbar-hide">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`min-h-11 px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap border transition-colors flex items-center gap-1.5 shrink-0 ${
                            activeTab === tab.id
                                ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                                : 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
                        }`}
                    >
                        <tab.icon size={14} strokeWidth={1.75} />
                        <span>{tab.label}</span>
                    </button>
                ))}
            </div>

            {/* Active Tab Panel */}
            <div className="border-t border-[#E2E8F0] pt-4">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.14 }}
                    >
                        {activeTab === 'identity' && <ProfileIdentity />}
                        {activeTab === 'preferences' && <ProfilePreferences />}
                        {activeTab === 'settings' && <ProfileSettings />}
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Sign Out Row */}
            <div className="border-y border-[#E2E8F0]">
                <button
                    onClick={onLogout}
                    className="w-full min-h-11 py-3.5 flex items-center justify-between font-semibold text-sm text-[#DC2626] hover:bg-[#F1F5F9]/50 transition-colors"
                >
                    <span className="flex items-center gap-2.5">
                        <LogOut size={17} strokeWidth={1.75} />
                        Sign Out
                    </span>
                    <ChevronRight size={16} strokeWidth={1.75} />
                </button>
            </div>
        </div>
    );
};

export default Profile;
