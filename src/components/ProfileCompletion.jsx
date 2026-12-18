import React, { useState } from 'react';
import { User, AlignLeft, Phone, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { doc, setDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { db } from '../firebase';
import { appId } from '../constants';

const ProfileCompletion = ({ user, onComplete }) => {
    const [name, setName] = useState(user.displayName || '');
    const [bio, setBio] = useState('');
    const [phoneNumber, setPhoneNumber] = useState(user.phoneNumber || '');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const trimmedName = name.trim();
            if (trimmedName && trimmedName !== user.displayName) {
                await updateProfile(user, { displayName: trimmedName });
            }

            const userRef = doc(db, 'artifacts', appId, 'users', user.uid);

            await setDoc(userRef, {
                displayName: trimmedName,
                bio: bio.trim(),
                phoneNumber: phoneNumber.trim(),
                email: user.email || '',
                photoURL: user.photoURL || null,
                isProfileComplete: true,
                identity: {
                    displayName: trimmedName,
                    bio: bio.trim(),
                    phoneNumber: phoneNumber.trim(),
                    email: user.email || '',
                    photoURL: user.photoURL || null
                },
                metadata: {
                    completenessScore: bio.trim().length > 10 ? 0.6 : 0.5
                },
                updatedAt: Date.now()
            }, { merge: true });

            await onComplete();
        } catch (err) {
            console.error("Profile Error:", err);
            setError('Failed to save profile. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-4 overflow-x-hidden">
            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-2xl p-6 text-left"
            >
                <div className="text-left mb-6">
                    <div className="inline-flex p-2.5 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] mb-3">
                        <User size={20} strokeWidth={1.75} className="text-[#0B4F6C]" />
                    </div>
                    <h1 className="text-xl font-bold text-[#0F172A] mb-1 tracking-tight">Complete Your Profile</h1>
                    <p className="text-sm text-[#475569]">Tell us a bit more about yourself to get started.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label className="text-[11px] uppercase tracking-wider font-medium text-[#475569] flex items-center gap-1.5">
                            <User size={13} strokeWidth={1.75} /> Full Name <span className="text-[#DC2626]">*</span>
                        </label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full min-h-11 px-3.5 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg focus:border-[#0B4F6C] focus:bg-white transition-colors outline-none text-base font-medium text-[#0F172A]"
                            placeholder="John Doe"
                            required
                            maxLength={100}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[11px] uppercase tracking-wider font-medium text-[#475569] flex items-center gap-1.5">
                            <Phone size={13} strokeWidth={1.75} /> Phone Number
                        </label>
                        <input
                            type="tel"
                            value={phoneNumber}
                            onChange={(e) => setPhoneNumber(e.target.value)}
                            className="w-full min-h-11 px-3.5 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg focus:border-[#0B4F6C] focus:bg-white transition-colors outline-none text-base font-medium text-[#0F172A] tabular-nums"
                            placeholder="+1 234 567 8900"
                        />
                        <p className="text-xs text-[#475569]">Optional, used for trip coordination.</p>
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-[11px] uppercase tracking-wider font-medium text-[#475569] flex items-center gap-1.5">
                            <AlignLeft size={13} strokeWidth={1.75} /> Bio
                        </label>
                        <textarea
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            className="w-full px-3.5 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg focus:border-[#0B4F6C] focus:bg-white transition-colors outline-none min-h-[100px] resize-none text-base font-medium text-[#0F172A]"
                            placeholder="I love hiking and exploring new cities..."
                            maxLength={1000}
                        />
                    </div>

                    {error && (
                        <div className="p-3 bg-[#F1F5F9] border border-[#E2E8F0] text-[#DC2626] text-xs rounded-lg font-medium">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full min-h-12 py-3 px-6 bg-[#0B4F6C] hover:bg-[#083D54] text-white rounded-xl font-semibold flex items-center justify-center gap-2 text-base transition-colors disabled:opacity-70"
                    >
                        {loading ? (
                            <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                            <>
                                <span>Complete Setup</span>
                                <ArrowRight size={18} strokeWidth={1.75} />
                            </>
                        )}
                    </button>
                </form>
            </motion.div>
        </div>
    );
};

export default ProfileCompletion;
