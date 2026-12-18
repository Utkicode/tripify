import React, { useState, useEffect, useMemo } from 'react';
import { Clock, Map, Zap, Loader2, Check, Utensils } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';

const PACE_OPTIONS = [
    { value: 'RELAXED', label: 'Relaxed', desc: '1–2 stops per day, unhurried' },
    { value: 'MODERATE', label: 'Moderate', desc: '3–4 stops, balanced pace' },
    { value: 'PACKED', label: 'Packed', desc: 'Full schedule, early to late' }
];

const TRANSPORT_OPTIONS = [
    { value: 'PUBLIC', label: 'Public Transit', desc: 'Metro, trains & buses' },
    { value: 'PRIVATE', label: 'Private / Cab', desc: 'Taxis, rideshares & rentals' },
    { value: 'WALKING', label: 'Walking Heavy', desc: 'Explore neighborhoods on foot' }
];

const DIETARY_OPTIONS = ['Veg', 'Vegan', 'Jain', 'Eggitarian', 'Halal', 'Gluten-Free'];

const OptionCard = ({ option, selected, onClick }) => (
    <button
        type="button"
        onClick={() => onClick(option.value)}
        className={`w-full min-h-11 p-3 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 ${
            selected
                ? 'border-primary bg-primary/5'
                : 'border-line bg-surface hover:border-line-strong'
        }`}
    >
        <div className="min-w-0">
            <p className={`text-sm font-semibold leading-tight ${selected ? 'text-primary-ink' : 'text-ink'}`}>
                {option.label}
            </p>
            <p className="text-xs text-ink-muted mt-0.5">{option.desc}</p>
        </div>
        <span
            className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                selected
                    ? 'bg-primary border-primary text-white'
                    : 'border-line-strong bg-transparent'
            }`}
        >
            {selected && <Check size={12} strokeWidth={2.5} />}
        </span>
    </button>
);

const ProfilePreferences = () => {
    const { profile, updateProfile } = useProfile();

    const initialValues = useMemo(() => ({
        travelPace: profile?.preferences?.travelPace || 'MODERATE',
        dayStartTime: profile?.preferences?.dayStartTime || '09:00',
        transportPreference: profile?.preferences?.transportPreference || 'PUBLIC',
        dietaryRestrictions: Array.isArray(profile?.preferences?.dietaryRestrictions)
            ? profile.preferences.dietaryRestrictions
            : []
    }), [profile]);

    const [formData, setFormData] = useState(initialValues);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', text: '' });

    useEffect(() => {
        setFormData(initialValues);
    }, [initialValues]);

    const isDirty = useMemo(() => {
        return (
            formData.travelPace !== initialValues.travelPace ||
            formData.dayStartTime !== initialValues.dayStartTime ||
            formData.transportPreference !== initialValues.transportPreference ||
            JSON.stringify([...formData.dietaryRestrictions].sort()) !==
                JSON.stringify([...initialValues.dietaryRestrictions].sort())
        );
    }, [formData, initialValues]);

    const handleSelect = (key, value) => {
        setFormData((prev) => ({ ...prev, [key]: value }));
        if (feedback.text) setFeedback({ type: '', text: '' });
    };

    const toggleDietary = (item) => {
        setFormData((prev) => {
            const exists = prev.dietaryRestrictions.includes(item);
            const next = exists
                ? prev.dietaryRestrictions.filter((d) => d !== item)
                : [...prev.dietaryRestrictions, item];
            return { ...prev, dietaryRestrictions: next };
        });
        if (feedback.text) setFeedback({ type: '', text: '' });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setFeedback({ type: '', text: '' });

        try {
            await updateProfile({
                preferences: {
                    ...(profile?.preferences || {}),
                    ...formData
                }
            });
            setFeedback({ type: 'success', text: 'Preferences saved' });
            setTimeout(() => setFeedback({ type: '', text: '' }), 3000);
        } catch (error) {
            setFeedback({ type: 'error', text: error?.message || 'Could not save preferences.' });
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6 text-left">
            <div className="border-b border-line pb-3">
                <h2 className="text-base font-bold text-ink tracking-tight">Travel Style</h2>
                <p className="text-xs text-ink-muted mt-0.5">
                    Guides your itinerary pacing, daily start times, and AI Pro Tips.
                </p>
            </div>

            {/* Travel Pace */}
            <section className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Zap size={14} strokeWidth={1.75} className="text-primary-ink" />
                    <span>Daily Pace</span>
                </div>
                <div className="space-y-2">
                    {PACE_OPTIONS.map((opt) => (
                        <OptionCard
                            key={opt.value}
                            option={opt}
                            selected={formData.travelPace === opt.value}
                            onClick={(val) => handleSelect('travelPace', val)}
                        />
                    ))}
                </div>
            </section>

            {/* Transport */}
            <section className="space-y-2.5 pt-4 border-t border-line">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Map size={14} strokeWidth={1.75} className="text-primary-ink" />
                    <span>Getting Around</span>
                </div>
                <div className="space-y-2">
                    {TRANSPORT_OPTIONS.map((opt) => (
                        <OptionCard
                            key={opt.value}
                            option={opt}
                            selected={formData.transportPreference === opt.value}
                            onClick={(val) => handleSelect('transportPreference', val)}
                        />
                    ))}
                </div>
            </section>

            {/* Start Time */}
            <section className="space-y-2 pt-4 border-t border-line">
                <label htmlFor="pref-start-time" className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Clock size={14} strokeWidth={1.75} className="text-primary-ink" />
                    <span>Typical Day Start Time</span>
                </label>
                <div className="flex items-center justify-between gap-3 p-3 bg-app rounded-xl border border-line">
                    <span className="text-xs text-ink-muted">Default first activity time</span>
                    <input
                        id="pref-start-time"
                        type="time"
                        name="dayStartTime"
                        value={formData.dayStartTime}
                        onChange={(e) => handleSelect('dayStartTime', e.target.value)}
                        className="bg-surface border border-line focus:border-primary rounded-lg px-2.5 py-1.5 text-sm font-semibold text-ink outline-none tabular-nums"
                    />
                </div>
            </section>

            {/* Dietary Preferences */}
            <section className="space-y-2.5 pt-4 border-t border-line">
                <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                        <Utensils size={14} strokeWidth={1.75} className="text-primary-ink" />
                        <span>Dietary Preferences</span>
                    </span>
                    <span className="text-[11px] text-ink-muted">Optional</span>
                </div>
                <div className="flex flex-wrap gap-2">
                    {DIETARY_OPTIONS.map((item) => {
                        const active = formData.dietaryRestrictions.includes(item);
                        return (
                            <button
                                key={item}
                                type="button"
                                onClick={() => toggleDietary(item)}
                                className={`min-h-9 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                                    active
                                        ? 'bg-primary text-white border-primary'
                                        : 'bg-app text-ink-muted border-line hover:text-ink'
                                }`}
                            >
                                {item}
                            </button>
                        );
                    })}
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
    );
};

export default ProfilePreferences;
