import React, { useState, useMemo } from 'react';
import { ArrowRight, Check, Loader2, LogOut, ShieldCheck, Sparkles, User, Zap, Map, Wallet } from 'lucide-react';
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
        let score = 0.25;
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

            let score = 0.15;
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
        <div className="min-h-screen w-full overflow-x-hidden bg-app text-ink grid grid-cols-1 lg:grid-cols-12">
            {/* Desktop Brand Panel */}
            <aside className="hidden lg:flex lg:col-span-5 bg-primary text-white p-10 xl:p-12 flex-col justify-between sticky top-0 h-screen">
                <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#00355F] shrink-0">
                        <Wallet size={20} strokeWidth={2} />
                    </span>
                    <span className="font-sans font-bold text-lg tracking-tight text-white">TravelCFO</span>
                </div>

                <div className="space-y-5 my-8">
                    <div className="w-full h-56 rounded-xl overflow-hidden border border-white/20">
                        <img
                            src="/images/scenario_friends_goa.jpg"
                            alt="Friends walking along Goa road"
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                        />
                    </div>
                    <h2 className="font-sans font-bold text-2xl xl:text-3xl leading-tight text-white tracking-tight">
                        Your first trip ledger in 60 seconds.
                    </h2>
                    <p className="text-sm xl:text-base text-white/85 leading-relaxed">
                        Set your travel pace, transit defaults, and contact info so every itinerary and bill split starts ready.
                    </p>
                </div>

                <span className="text-xs text-white/75 font-mono">© {new Date().getFullYear()} TravelCFO · Maritime Ledger</span>
            </aside>

            <div className="lg:col-span-7 flex flex-col min-h-screen">
            <header className="h-16 bg-surface border-b border-line sticky top-0 z-30">
                <div className="max-w-xl mx-auto h-full px-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <span className="relative w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0 lg:hidden">
                            <Wallet size={18} strokeWidth={2} />
                            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent border-2 border-surface" />
                        </span>
                        <span className="font-sans font-bold text-base tracking-tight text-ink truncate">
                            Profile Setup
                        </span>
                    </div>

                    <button
                        type="button"
                        onClick={() => signOut(auth)}
                        className="min-h-10 px-3 text-xs font-semibold text-ink-muted hover:text-ink hover:bg-surface-soft inline-flex items-center gap-1.5 rounded-full transition-colors shrink-0"
                    >
                        <LogOut size={14} strokeWidth={1.75} />
                        <span>Sign Out</span>
                    </button>
                </div>
            </header>

            <motion.main
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="flex-1 w-full max-w-xl mx-auto px-4 py-6 pb-12 space-y-5 text-left"
            >
                {/* Live Account Preview Card */}
                <section className="bg-surface border border-line rounded-2xl p-4 sm:p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                            <div
                                aria-hidden="true"
                                className="w-12 h-12 rounded-full bg-primary text-white font-bold text-base tracking-tight flex items-center justify-center shrink-0 select-none"
                            >
                                {initials}
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h1 className="text-lg font-bold text-ink tracking-tight truncate">
                                        {previewName}
                                    </h1>
                                    {user?.emailVerified && (
                                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-secondary-soft text-secondary-ink">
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

                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-gold-soft text-gold-ink shrink-0">
                            <Sparkles size={11} />
                            New
                        </span>
                    </div>

                    <div className="pt-3 border-t border-line space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-ink-muted truncate">
                                Personalizes itineraries, settlements &amp; Pro Tips
                            </span>
                            <span className="font-mono font-bold text-ink tabular-nums shrink-0">
                                {readinessPercent}%
                            </span>
                        </div>
                        <div className="w-full h-2 bg-surface-muted rounded-full overflow-hidden">
                            <div
                                className="h-full bg-secondary transition-all duration-300 rounded-full"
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
                                    className="input-field min-h-[72px] resize-none"
                                    placeholder="Window seat, food preferences, or transit notes..."
                                    maxLength={1000}
                                />
                            </div>
                        </div>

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
                                                className={`min-h-11 px-2.5 py-2 rounded-full border text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 ${
                                                    selected
                                                        ? 'border-primary bg-primary text-white'
                                                        : 'border-line bg-surface-soft text-ink-muted hover:text-ink'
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
                                                className={`min-h-11 px-4 py-2 rounded-full border text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 ${
                                                    selected
                                                        ? 'border-primary bg-primary text-white'
                                                        : 'border-line bg-surface-soft text-ink-muted hover:text-ink'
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
                            <div className="p-3 bg-danger-soft/70 border border-danger/25 text-danger-ink text-xs rounded-xl font-medium">
                                {error}
                            </div>
                        )}

                        <div className="pt-1">
                            <button
                                type="submit"
                                disabled={loading}
                                className="btn-primary w-full min-h-12 text-sm"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="animate-spin" size={16} strokeWidth={1.75} />
                                        <span>Saving Profile...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Complete Setup</span>
                                        <ArrowRight size={16} strokeWidth={2} />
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
