import React, { useState, useMemo } from 'react';
import { ArrowRight, Check, Loader2, LogOut, ShieldCheck, Sparkles, User, Zap, Map } from 'lucide-react';
import { motion } from 'motion/react';
import { doc, setDoc } from 'firebase/firestore';
import { signOut, updateProfile } from 'firebase/auth';
import { auth, db } from '../firebase';
import { appId } from '../constants';
import { useProfile } from '../context/ProfileContext';

const PACE_OPTIONS = [
    { value: 'RELAXED', label: 'Relaxed' },
    { value: 'MODERATE', label: 'Moderate' },
    { value: 'PACKED', label: 'Packed' }
];

const TRANSPORT_OPTIONS = [
    { value: 'PUBLIC', label: 'Public Transit' },
    { value: 'PRIVATE', label: 'Private / Cab' },
    { value: 'WALKING', label: 'Walking Heavy' }
];

const getInitials = (name, email) => {
    const source = (name || email || 'T').trim();
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return source[0].toUpperCase();
};

const ProfileCompletion = ({ user, onComplete }) => {
    const { profile } = useProfile();

    const [name, setName] = useState(
        profile?.identity?.displayName || user?.displayName || ''
    );
    const [phoneNumber, setPhoneNumber] = useState(
        profile?.identity?.phoneNumber || user?.phoneNumber || ''
    );
    const [homeCity, setHomeCity] = useState(profile?.identity?.homeCity || '');
    const [bio, setBio] = useState(profile?.identity?.bio || '');
    const [travelPace, setTravelPace] = useState(
        profile?.preferences?.travelPace || 'MODERATE'
    );
    const [transportPreference, setTransportPreference] = useState(
        profile?.preferences?.transportPreference || 'PUBLIC'
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const initials = getInitials(name, user?.email);
    const previewName = name.trim() || 'New Traveler';

    const readinessPercent = useMemo(() => {
        let score = 0.25; // Account email + default currency/style
        if (name.trim()) score += 0.2;
        if (user?.email) score += 0.1;
        if (phoneNumber.trim()) score += 0.1;
        if (homeCity.trim()) score += 0.1;
        if (travelPace) score += 0.12;
        if (transportPreference) score += 0.13;
        return Math.min(100, Math.round(score * 100));
    }, [name, user?.email, phoneNumber, homeCity, travelPace, transportPreference]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const trimmedName = name.trim();
        const trimmedPhone = phoneNumber.trim();
        const trimmedCity = homeCity.trim();
        const trimmedBio = bio.trim();

        if (!trimmedName) {
            setError('Please enter your full name to continue.');
            return;
        }

        if (trimmedPhone && !/^[\d\s\-\+\(\)]{5,20}$/.test(trimmedPhone)) {
            setError('Please enter a valid phone number (5–20 digits).');
            return;
        }

        setLoading(true);
        setError('');

        try {
            if (trimmedName !== user.displayName) {
                await updateProfile(user, { displayName: trimmedName });
            }

            const nextPreferences = {
                ...(profile?.preferences || {}),
                travelPace,
                dayStartTime: profile?.preferences?.dayStartTime || '09:00',
                transportPreference,
                dietaryRestrictions: Array.isArray(profile?.preferences?.dietaryRestrictions)
                    ? profile.preferences.dietaryRestrictions
                    : []
            };

            const nextBehavior = {
                ...(profile?.behavior || {}),
                defaultCurrency: profile?.behavior?.defaultCurrency || 'INR',
                defaultPaymentMode: profile?.behavior?.defaultPaymentMode || 'CREDIT',
                dailyBudgetSoftLimit: Number(profile?.behavior?.dailyBudgetSoftLimit) || 0
            };

            // Match ProfileContext completeness scoring
            let score = 0.15; // displayName
            if (user.email) score += 0.1;
            if (trimmedPhone) score += 0.05;
            if (trimmedCity) score += 0.05;
            if (nextPreferences.travelPace) score += 0.1;
            if (nextPreferences.dayStartTime) score += 0.1;
            if (nextPreferences.transportPreference) score += 0.1;
            if (nextBehavior.defaultCurrency) score += 0.1;
            if (nextBehavior.defaultPaymentMode) score += 0.05;
            const completenessScore = Math.min(1.0, parseFloat(score.toFixed(2)));

            const userRef = doc(db, 'artifacts', appId, 'users', user.uid);
            await setDoc(userRef, {
                displayName: trimmedName,
                bio: trimmedBio,
                phoneNumber: trimmedPhone,
                email: user.email || '',
                photoURL: user.photoURL || null,
                isProfileComplete: true,
                identity: {
                    ...(profile?.identity || {}),
                    displayName: trimmedName,
                    bio: trimmedBio,
                    phoneNumber: trimmedPhone,
                    homeCity: trimmedCity,
                    email: user.email || '',
                    photoURL: user.photoURL || null
                },
                preferences: nextPreferences,
                behavior: nextBehavior,
                metadata: {
                    ...(profile?.metadata || {}),
                    completenessScore
                },
                updatedAt: Date.now()
            }, { merge: true });

            await onComplete();
        } catch (err) {
            console.error('Profile Error:', err);
            setError('Failed to save profile. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-full overflow-x-hidden bg-app text-ink">
            <div className="max-w-md mx-auto min-h-screen flex flex-col bg-app md:border-x md:border-line">
                {/* Top Header matching app Layout/Header */}
                <header className="h-14 bg-surface border-b border-line flex items-center justify-between px-4 sticky top-0 z-30">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="relative w-8 h-8 rounded-lg bg-primary text-white font-bold text-sm tracking-tight flex items-center justify-center shrink-0">
                            T
                            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-gold-bright border border-surface" />
                        </span>
                        <span className="font-bold text-base tracking-tight text-ink truncate">
                            Profile Setup
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={() => signOut(auth)}
                        className="min-h-11 px-2 text-xs font-medium text-ink-muted hover:text-ink inline-flex items-center gap-1.5 rounded-lg transition-colors shrink-0"
                    >
                        <LogOut size={14} strokeWidth={1.75} />
                        <span>Sign Out</span>
                    </button>
                </header>

                <motion.main
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: 'easeOut' }}
                    className="flex-1 px-4 py-5 pb-10 space-y-5 text-left"
                >
                    {/* Live Account Preview Card (matches Profile.jsx) */}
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
                                            {previewName}
                                        </h1>
                                        {user?.emailVerified && (
                                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-primary/10 text-primary-ink">
                                                <ShieldCheck size={11} strokeWidth={2} />
                                                Verified
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-ink-muted truncate mt-0.5">
                                        {user?.email || user?.phoneNumber || 'Traveler account'}
                                        {homeCity.trim() ? ` · ${homeCity.trim()}` : ''}
                                    </p>
                                </div>
                            </div>

                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-app border border-line text-ink shrink-0">
                                <Sparkles size={11} className="text-gold-ink" />
                                New
                            </span>
                        </div>

                        <div className="pt-3 border-t border-line space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="text-ink-muted truncate">
                                    Personalizes itineraries, settlements &amp; Pro Tips
                                </span>
                                <span className="font-mono font-semibold text-ink tabular-nums shrink-0">
                                    {readinessPercent}%
                                </span>
                            </div>
                            <div className="w-full h-1.5 bg-surface-soft rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-primary transition-all duration-300 rounded-full"
                                    style={{ width: `${readinessPercent}%` }}
                                />
                            </div>
                        </div>
                    </section>

                    {/* Setup Form Card */}
                    <section className="bg-surface border border-line rounded-2xl p-4 sm:p-5">
                        <form onSubmit={handleSubmit} className="space-y-5">
                            <div className="border-b border-line pb-3">
                                <h2 className="text-base font-bold text-ink tracking-tight">
                                    Welcome to TravelCFO
                                </h2>
                                <p className="text-xs text-ink-muted mt-0.5">
                                    Confirm your traveler details and default style to get started.
                                </p>
                            </div>

                            {/* Traveler Info */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                                    <User size={14} strokeWidth={1.75} className="text-primary-ink" />
                                    <span>Traveler Info</span>
                                </div>

                                <div className="space-y-1.5">
                                    <label htmlFor="setup-displayName" className="block text-xs font-semibold text-ink">
                                        Full Name <span className="text-danger-ink">*</span>
                                    </label>
                                    <input
                                        id="setup-displayName"
                                        type="text"
                                        value={name}
                                        onChange={(e) => {
                                            setName(e.target.value);
                                            if (error) setError('');
                                        }}
                                        className="input-field"
                                        placeholder="e.g. Aarav Sharma"
                                        required
                                        maxLength={100}
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                    <div className="space-y-1.5">
                                        <label htmlFor="setup-phone" className="block text-xs font-semibold text-ink">
                                            Phone / WhatsApp <span className="font-normal text-ink-muted">(optional)</span>
                                        </label>
                                        <input
                                            id="setup-phone"
                                            type="tel"
                                            value={phoneNumber}
                                            onChange={(e) => {
                                                setPhoneNumber(e.target.value);
                                                if (error) setError('');
                                            }}
                                            className="input-field tabular-nums"
                                            placeholder="+91 98765 43210"
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label htmlFor="setup-homeCity" className="block text-xs font-semibold text-ink">
                                            Home City <span className="font-normal text-ink-muted">(optional)</span>
                                        </label>
                                        <input
                                            id="setup-homeCity"
                                            type="text"
                                            value={homeCity}
                                            onChange={(e) => setHomeCity(e.target.value)}
                                            className="input-field"
                                            placeholder="e.g. Bengaluru"
                                            maxLength={100}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label htmlFor="setup-notes" className="block text-xs font-semibold text-ink">
                                        Travel Notes <span className="font-normal text-ink-muted">(optional)</span>
                                    </label>
                                    <textarea
                                        id="setup-notes"
                                        value={bio}
                                        onChange={(e) => setBio(e.target.value)}
                                        rows={2}
                                        className="w-full px-3.5 py-2.5 bg-surface-soft border border-line rounded-lg hover:bg-[#E2E8F0] focus:border-primary focus:bg-surface transition-colors outline-none resize-none text-sm font-medium text-ink placeholder:text-ink-muted placeholder:font-normal"
                                        placeholder="Window seat, food preferences, or transit notes..."
                                        maxLength={1000}
                                    />
                                </div>
                            </div>

                            {/* Default Travel Style */}
                            <div className="space-y-3.5 pt-4 border-t border-line">
                                <div className="space-y-2">
                                    <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                                        <Zap size={14} strokeWidth={1.75} className="text-primary-ink" />
                                        <span>Daily Pace</span>
                                    </span>
                                    <div className="grid grid-cols-3 gap-2">
                                        {PACE_OPTIONS.map((opt) => {
                                            const selected = travelPace === opt.value;
                                            return (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    onClick={() => setTravelPace(opt.value)}
                                                    className={`min-h-11 px-2.5 py-2 rounded-xl border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                                                        selected
                                                            ? 'border-primary bg-primary/5 text-primary-ink'
                                                            : 'border-line bg-surface text-ink-muted hover:text-ink'
                                                    }`}
                                                >
                                                    {selected && <Check size={12} strokeWidth={2.5} className="shrink-0" />}
                                                    <span>{opt.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                                        <Map size={14} strokeWidth={1.75} className="text-primary-ink" />
                                        <span>Getting Around</span>
                                    </span>
                                    <div className="flex flex-wrap gap-2">
                                        {TRANSPORT_OPTIONS.map((opt) => {
                                            const selected = transportPreference === opt.value;
                                            return (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    onClick={() => setTransportPreference(opt.value)}
                                                    className={`min-h-11 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                                                        selected
                                                            ? 'border-primary bg-primary/5 text-primary-ink'
                                                            : 'border-line bg-surface text-ink-muted hover:text-ink'
                                                    }`}
                                                >
                                                    {selected && <Check size={12} strokeWidth={2.5} className="shrink-0" />}
                                                    <span>{opt.label}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {error && (
                                <div className="p-3 bg-surface-soft border border-line text-danger-ink text-xs rounded-lg font-medium">
                                    {error}
                                </div>
                            )}

                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="btn-primary w-full min-h-11 py-3 px-5 rounded-lg text-sm disabled:opacity-60"
                                >
                                    {loading ? (
                                        <>
                                            <Loader2 className="animate-spin" size={16} strokeWidth={1.75} />
                                            <span>Saving Profile...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span>Complete Setup</span>
                                            <ArrowRight size={16} strokeWidth={1.75} />
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </section>
                </motion.main>
            </div>
        </div>
    );
};

export default ProfileCompletion;
