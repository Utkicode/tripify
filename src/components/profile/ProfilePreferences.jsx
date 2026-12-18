import React, { useState, useEffect } from 'react';
import { Clock, Map, Zap, Save, Loader2, Coffee } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useProfile } from '../../context/ProfileContext';

const PACE_OPTIONS = [
    { value: 'RELAXED', label: 'Relaxed', desc: '1–2 activities per day' },
    { value: 'MODERATE', label: 'Moderate', desc: '3–4 activities per day' },
    { value: 'PACKED', label: 'Packed', desc: 'See everything possible' }
];

const TRANSPORT_OPTIONS = [
    { value: 'PUBLIC', label: 'Public Transport', desc: 'Trains, buses, subway' },
    { value: 'PRIVATE', label: 'Private / Taxi', desc: 'Uber, Taxi, Rental Car' },
    { value: 'WALKING', label: 'Walking Heavy', desc: 'Prefer to walk everywhere' }
];

const ProfilePreferences = () => {
    const { profile, updateProfile } = useProfile();
    const [formData, setFormData] = useState({
        travelPace: 'MODERATE',
        dayStartTime: '09:00',
        transportPreference: 'PUBLIC'
    });
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (profile?.preferences) {
            setFormData({
                travelPace: profile.preferences.travelPace || 'MODERATE',
                dayStartTime: profile.preferences.dayStartTime || '09:00',
                transportPreference: profile.preferences.transportPreference || 'PUBLIC'
            });
        }
    }, [profile]);

    const handleSelect = (key, value) => {
        setFormData(prev => ({ ...prev, [key]: value }));
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage('');

        try {
            await updateProfile({
                preferences: {
                    ...profile.preferences,
                    ...formData
                }
            });
            setMessage('Preferences saved!');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage('Failed to save preferences.');
        } finally {
            setSaving(false);
        }
    };

    const OptionRow = ({ option, selected, onClick, icon: Icon }) => (
        <button
            type="button"
            onClick={() => onClick(option.value)}
            className={`w-full min-h-11 py-3 px-3 rounded-lg border text-left transition-colors flex items-center gap-3 ${selected
                ? 'border-[#0B4F6C] bg-[#0B4F6C] text-white'
                : 'border-[#E2E8F0] bg-[#F1F5F9] text-[#0F172A] hover:border-[#0B4F6C]'
                }`}
        >
            <Icon size={17} strokeWidth={1.75} className="shrink-0" />
            <div className="min-w-0">
                <p className="font-semibold text-sm leading-tight">{option.label}</p>
                <p className={`text-xs mt-0.5 ${selected ? 'text-white/80' : 'text-[#475569]'}`}>{option.desc}</p>
            </div>
        </button>
    );

    return (
        <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14 }}
            className="space-y-6 text-left"
        >
            <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
                <div>
                    <h2 className="text-base font-bold text-[#0F172A] tracking-tight">Travel Preferences</h2>
                    <p className="text-xs text-[#475569] mt-0.5">Customize how TravelCFO plans your days.</p>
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
                <section className="space-y-2.5">
                    <div className="flex items-center gap-2 text-[#0F172A]">
                        <Zap size={16} strokeWidth={1.75} className="text-[#0B4F6C]" />
                        <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">Travel Pace</h3>
                    </div>
                    <div className="space-y-2">
                        {PACE_OPTIONS.map(opt => (
                            <OptionRow
                                key={opt.value}
                                option={opt}
                                selected={formData.travelPace === opt.value}
                                onClick={(val) => handleSelect('travelPace', val)}
                                icon={Zap}
                            />
                        ))}
                    </div>
                </section>

                <section className="space-y-2.5 pt-4 border-t border-[#E2E8F0]">
                    <div className="flex items-center gap-2">
                        <Map size={16} strokeWidth={1.75} className="text-[#0B4F6C]" />
                        <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">Transport Preference</h3>
                    </div>
                    <div className="space-y-2">
                        {TRANSPORT_OPTIONS.map(opt => (
                            <OptionRow
                                key={opt.value}
                                option={opt}
                                selected={formData.transportPreference === opt.value}
                                onClick={(val) => handleSelect('transportPreference', val)}
                                icon={Map}
                            />
                        ))}
                    </div>
                </section>

                <section className="space-y-2.5 pt-4 border-t border-[#E2E8F0]">
                    <div className="flex items-center gap-2">
                        <Clock size={16} strokeWidth={1.75} className="text-[#0B4F6C]" />
                        <h3 className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">Daily Schedule</h3>
                    </div>
                    <div className="flex items-center gap-3 p-3.5 bg-[#F1F5F9] rounded-lg border border-[#E2E8F0]">
                        <Coffee size={20} strokeWidth={1.75} className="text-[#0B4F6C] shrink-0" />
                        <div className="flex-1 min-w-0">
                            <label className="block text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1">Typical Start Time</label>
                            <input
                                type="time"
                                name="dayStartTime"
                                value={formData.dayStartTime}
                                onChange={handleChange}
                                className="bg-transparent font-bold text-[#0F172A] text-base outline-none w-full tabular-nums"
                            />
                        </div>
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
            </form>
        </motion.div>
    );
};

export default ProfilePreferences;
