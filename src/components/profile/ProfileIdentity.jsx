import React, { useState, useEffect } from 'react';
import { User, Phone, AlignLeft, Camera, Save, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useProfile } from '../../context/ProfileContext';

const ProfileIdentity = () => {
    const { profile, updateProfile, user } = useProfile();
    const [formData, setFormData] = useState({
        displayName: '',
        phoneNumber: '',
        bio: ''
    });
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        if (profile) {
            setFormData({
                displayName: profile.identity?.displayName || user.displayName || '',
                phoneNumber: profile.identity?.phoneNumber || '',
                bio: profile.identity?.bio || ''
            });
        }
    }, [profile, user]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        setMessage('');

        try {
            await updateProfile({
                identity: {
                    ...profile.identity,
                    ...formData
                },
                displayName: formData.displayName
            });
            setMessage('Identity updated successfully!');
            setTimeout(() => setMessage(''), 3000);
        } catch (error) {
            setMessage('Failed to update identity.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.14 }}
            className="space-y-5 text-left"
        >
            <div className="flex items-center gap-4 pb-4 border-b border-[#E2E8F0]">
                <div className="w-16 h-16 rounded-full bg-[#0B4F6C] flex items-center justify-center text-white text-xl font-bold relative group cursor-pointer overflow-hidden shrink-0">
                    {formData.displayName ? formData.displayName[0].toUpperCase() : <User size={22} strokeWidth={1.75} />}
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Camera size={18} strokeWidth={1.75} />
                    </div>
                </div>
                <div className="min-w-0">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">Signed in as</p>
                    <p className="text-[#0F172A] text-sm font-medium truncate">{profile?.identity?.email || user.email}</p>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <label className="text-[11px] uppercase tracking-wider font-medium text-[#475569] flex items-center gap-1.5">
                        <User size={13} strokeWidth={1.75} /> Full Name
                    </label>
                    <input
                        type="text"
                        name="displayName"
                        value={formData.displayName}
                        onChange={handleChange}
                        className="w-full min-h-11 px-3.5 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg focus:border-[#0B4F6C] focus:bg-[#FFFFFF] transition-colors outline-none text-base font-medium text-[#0F172A]"
                        placeholder="Your Name"
                        maxLength={100}
                    />
                </div>
                <div className="space-y-1.5">
                    <label className="text-[11px] uppercase tracking-wider font-medium text-[#475569] flex items-center gap-1.5">
                        <Phone size={13} strokeWidth={1.75} /> Phone Number
                    </label>
                    <input
                        type="tel"
                        name="phoneNumber"
                        value={formData.phoneNumber}
                        onChange={handleChange}
                        className="w-full min-h-11 px-3.5 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg focus:border-[#0B4F6C] focus:bg-[#FFFFFF] transition-colors outline-none text-base font-medium text-[#0F172A] tabular-nums"
                        placeholder="+1 234 567 8900"
                    />
                </div>

                <div className="space-y-1.5">
                    <label className="text-[11px] uppercase tracking-wider font-medium text-[#475569] flex items-center gap-1.5">
                        <AlignLeft size={13} strokeWidth={1.75} /> Bio
                    </label>
                    <textarea
                        name="bio"
                        value={formData.bio}
                        onChange={handleChange}
                        rows={3}
                        className="w-full px-3.5 py-2.5 bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg focus:border-[#0B4F6C] focus:bg-[#FFFFFF] transition-colors outline-none resize-none text-base font-medium text-[#0F172A]"
                        placeholder="Tell us a bit about yourself..."
                        maxLength={1000}
                    />
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                    {message && (
                        <span className={`text-xs font-semibold ${message.includes('Failed') ? 'text-[#DC2626]' : 'text-[#0B4F6C]'}`}>
                            {message}
                        </span>
                    )}
                    <button
                        type="submit"
                        disabled={saving}
                        className="btn-primary ml-auto min-h-11 px-5 py-2.5 rounded-lg flex items-center gap-2 text-sm disabled:opacity-70"
                    >
                        {saving ? <Loader2 className="animate-spin" size={16} strokeWidth={1.75} /> : <><Save size={16} strokeWidth={1.75} /> Save Changes</>}
                    </button>
                </div>
            </form>
        </motion.div>
    );
};

export default ProfileIdentity;
