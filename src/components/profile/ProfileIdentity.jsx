import React, { useState, useEffect, useMemo } from 'react';
import { Loader2, Check, Pencil } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';

const InfoRow = ({ label, value, placeholder = 'Not added', mono = false }) => (
    <div className="py-2.5 flex items-start justify-between gap-4 border-b border-line last:border-b-0">
        <span className="text-xs font-medium text-ink-muted shrink-0">{label}</span>
        <span
            className={`text-xs font-semibold text-right break-words min-w-0 ${
                value ? 'text-ink' : 'text-ink-muted font-normal'
            } ${mono ? 'tabular-nums' : ''}`}
        >
            {value || placeholder}
        </span>
    </div>
);

const ProfileIdentity = () => {
    const { profile, updateProfile, user } = useProfile();

    const initialValues = useMemo(() => ({
        displayName: profile?.identity?.displayName || user?.displayName || '',
        phoneNumber: profile?.identity?.phoneNumber || '',
        homeCity: profile?.identity?.homeCity || '',
        upiId: profile?.identity?.upiId || '',
        emergencyContact: profile?.identity?.emergencyContact || '',
        bio: profile?.identity?.bio || ''
    }), [profile, user]);

    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState(initialValues);
    const [saving, setSaving] = useState(false);
    const [feedback, setFeedback] = useState({ type: '', text: '' });

    useEffect(() => {
        if (!isEditing) {
            setFormData(initialValues);
        }
    }, [initialValues, isEditing]);

    const isDirty = useMemo(() => {
        return Object.keys(initialValues).some(
            (key) => (formData[key] || '') !== (initialValues[key] || '')
        );
    }, [formData, initialValues]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (feedback.text) setFeedback({ type: '', text: '' });
    };

    const handleCancel = () => {
        setFormData(initialValues);
        setFeedback({ type: '', text: '' });
        setIsEditing(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const trimmedName = formData.displayName.trim();
        if (!trimmedName) {
            setFeedback({ type: 'error', text: 'Full name is required.' });
            return;
        }

        setSaving(true);
        setFeedback({ type: '', text: '' });

        try {
            const cleaned = {
                displayName: trimmedName,
                phoneNumber: formData.phoneNumber.trim(),
                homeCity: formData.homeCity.trim(),
                upiId: formData.upiId.trim(),
                emergencyContact: formData.emergencyContact.trim(),
                bio: formData.bio.trim()
            };

            await updateProfile({
                identity: {
                    ...(profile?.identity || {}),
                    ...cleaned
                },
                displayName: trimmedName
            });

            setIsEditing(false);
            setFeedback({ type: 'success', text: 'Changes saved' });
            setTimeout(() => setFeedback({ type: '', text: '' }), 3000);
        } catch (error) {
            setFeedback({
                type: 'error',
                text: error?.message || 'Could not save changes.'
            });
        } finally {
            setSaving(false);
        }
    };

    const email = profile?.identity?.email || user?.email || '';

    return (
        <div className="space-y-4 text-left">
            <div className="border-b border-line pb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <h2 className="text-base font-bold text-ink tracking-tight">Traveler Info</h2>
                    <p className="text-xs text-ink-muted mt-0.5">
                        Details shared on group trip rosters and expense settlements.
                    </p>
                </div>

                {!isEditing && (
                    <button
                        type="button"
                        onClick={() => {
                            setFeedback({ type: '', text: '' });
                            setIsEditing(true);
                        }}
                        className="min-h-9 px-3 py-1.5 rounded-lg border border-line bg-app hover:border-primary text-xs font-semibold text-ink inline-flex items-center gap-1.5 shrink-0 transition-colors"
                    >
                        <Pencil size={12} strokeWidth={2} />
                        <span>Edit</span>
                    </button>
                )}
            </div>

            {!isEditing ? (
                <div className="space-y-2">
                    <div className="divide-y divide-line">
                        <InfoRow label="Full Name" value={initialValues.displayName} />
                        <InfoRow label="Account Email" value={email} />
                        <InfoRow label="Phone / WhatsApp" value={initialValues.phoneNumber} mono />
                        <InfoRow label="Home City" value={initialValues.homeCity} />
                        <InfoRow label="UPI ID" value={initialValues.upiId} />
                        <InfoRow label="Emergency Contact" value={initialValues.emergencyContact} />
                        <InfoRow label="Travel Notes" value={initialValues.bio} />
                    </div>

                    {feedback.type === 'success' && feedback.text && (
                        <p className="pt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary-ink">
                            <Check size={14} strokeWidth={2} />
                            <span>{feedback.text}</span>
                        </p>
                    )}
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <label htmlFor="profile-displayName" className="block text-xs font-semibold text-ink">
                            Full Name <span className="text-danger-ink">*</span>
                        </label>
                        <input
                            id="profile-displayName"
                            type="text"
                            name="displayName"
                            value={formData.displayName}
                            onChange={handleChange}
                            className="input-field"
                            placeholder="e.g. Aarav Sharma"
                            maxLength={100}
                            required
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="profile-email" className="block text-xs font-semibold text-ink">
                            Account Email
                        </label>
                        <input
                            id="profile-email"
                            type="email"
                            value={email}
                            readOnly
                            disabled
                            className="w-full min-h-11 px-3.5 py-2.5 bg-app border border-line rounded-lg text-sm font-medium text-ink-muted cursor-not-allowed"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="space-y-1.5">
                            <label htmlFor="profile-phone" className="block text-xs font-semibold text-ink">
                                Phone / WhatsApp
                            </label>
                            <input
                                id="profile-phone"
                                type="tel"
                                name="phoneNumber"
                                value={formData.phoneNumber}
                                onChange={handleChange}
                                className="input-field tabular-nums"
                                placeholder="+91 98765 43210"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="profile-homeCity" className="block text-xs font-semibold text-ink">
                                Home City
                            </label>
                            <input
                                id="profile-homeCity"
                                type="text"
                                name="homeCity"
                                value={formData.homeCity}
                                onChange={handleChange}
                                className="input-field"
                                placeholder="e.g. Bengaluru"
                                maxLength={100}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div className="space-y-1.5">
                            <label htmlFor="profile-upiId" className="block text-xs font-semibold text-ink">
                                UPI ID <span className="font-normal text-ink-muted">(for settlements)</span>
                            </label>
                            <input
                                id="profile-upiId"
                                type="text"
                                name="upiId"
                                value={formData.upiId}
                                onChange={handleChange}
                                className="input-field"
                                placeholder="name@okaxis"
                                maxLength={100}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label htmlFor="profile-emergency" className="block text-xs font-semibold text-ink">
                                Emergency Contact
                            </label>
                            <input
                                id="profile-emergency"
                                type="text"
                                name="emergencyContact"
                                value={formData.emergencyContact}
                                onChange={handleChange}
                                className="input-field"
                                placeholder="Name · +91 98..."
                                maxLength={120}
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label htmlFor="profile-notes" className="block text-xs font-semibold text-ink">
                            Travel Notes <span className="font-normal text-ink-muted">(optional)</span>
                        </label>
                        <textarea
                            id="profile-notes"
                            name="bio"
                            value={formData.bio}
                            onChange={handleChange}
                            rows={2}
                            className="w-full px-3.5 py-2.5 bg-surface-soft border border-line rounded-lg focus:border-primary focus:bg-surface transition-colors outline-none resize-none text-sm font-medium text-ink placeholder:text-ink-muted"
                            placeholder="Window seat, allergies, accessibility or transit notes..."
                            maxLength={1000}
                        />
                    </div>

                    {feedback.type === 'error' && feedback.text && (
                        <p className="text-xs font-semibold text-danger-ink">{feedback.text}</p>
                    )}

                    {/* Edit Mode Action Bar */}
                    <div className="pt-4 border-t border-line flex items-center justify-end gap-2.5">
                        <button
                            type="button"
                            onClick={handleCancel}
                            disabled={saving}
                            className="btn-secondary min-h-11 px-4 py-2.5 rounded-lg text-sm"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={saving || !isDirty}
                            className="btn-primary min-h-11 px-5 py-2.5 rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed"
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
                </form>
            )}
        </div>
    );
};

export default ProfileIdentity;
