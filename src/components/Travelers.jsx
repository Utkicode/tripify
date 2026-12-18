import React, { useMemo, useState } from 'react';
import {
    Trash2, User as UserIcon, UserPlus, Utensils, Heart, Mail, Pencil,
    Check, ShieldCheck, Phone, MessageCircle, Copy, Wallet, ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Input from './ui/Input';
import Select from './ui/Select';
import { useConfirm } from '../context/ConfirmContext';
import { useProfile } from '../context/ProfileContext';
import { calculateTripBalances } from '../utils/expenseUtils';
import { getCurrencySymbol } from '../utils/currency';

const DIETARY_PRESETS = ['Veg', 'Vegan', 'Jain', 'Eggitarian', 'Halal', 'Gluten-Free'];

const sanitizePhoneForWa = (phone = '') => {
    const digits = phone.replace(/[^\d]/g, '');
    if (!digits) return '';
    return digits.length === 10 ? `91${digits}` : digits;
};

const Travelers = ({
    travelers = [],
    setTravelers,
    isCompleted = false,
    user = null,
    ownerId = null,
    collaborators = [],
    expenses = [],
    currencyCode = 'INR',
    onOpenInvite = null,
}) => {
    const confirm = useConfirm();
    const { profile } = useProfile();
    const [editingId, setEditingId] = useState(null);
    const [copiedUpiId, setCopiedUpiId] = useState(null);
    const symbol = getCurrencySymbol(currencyCode);

    const { balances, spending } = useMemo(
        () => calculateTripBalances(expenses, travelers, user?.uid),
        [expenses, travelers, user?.uid]
    );

    const collaboratorCount = travelers.filter(t => t.id === ownerId || collaborators.includes(t.id)).length;
    const hasExpenses = expenses.some(e => e.category !== 'Settlement' && e.splitType !== 'SETTLEMENT');
    const isCurrentUserOwner = !ownerId || user?.uid === ownerId;

    // Group-level user-centric rollup (dietary counts, medical notes, age breakdown, contact readiness)
    const groupSummary = useMemo(() => {
        const dietaryCounts = {};
        const careAlerts = [];
        let phonesCount = 0;
        let adults = 0;
        let kids = 0;

        travelers.forEach(t => {
            const label = t.name || 'Traveler';
            if (t.phone?.trim()) phonesCount += 1;

            const ageNum = Number(t.age);
            if (t.age && Number.isFinite(ageNum) && ageNum > 0) {
                if (ageNum < 12) kids += 1;
                else adults += 1;
            }

            if (t.dietaryPreferences?.trim()) {
                const raw = t.dietaryPreferences.trim();
                dietaryCounts[raw] = (dietaryCounts[raw] || 0) + 1;
            }

            if (t.specialNeeds?.trim() || t.emergencyContact?.trim()) {
                careAlerts.push({
                    id: t.id,
                    name: label,
                    note: t.specialNeeds?.trim() || '',
                    ice: t.emergencyContact?.trim() || ''
                });
            }
        });

        return {
            dietaryEntries: Object.entries(dietaryCounts),
            careAlerts,
            phonesCount,
            adults,
            kids
        };
    }, [travelers]);

    const handleTravelerChange = (idx, field, val) => {
        const newTravelers = travelers.map((t, i) => (i === idx ? { ...t, [field]: val } : t));
        setTravelers(newTravelers);
    };

    const handleToggleDietaryPreset = (idx, currentValue, preset) => {
        const parts = (currentValue || '')
            .split(',')
            .map(s => s.trim())
            .filter(Boolean);
        const exists = parts.some(p => p.toLowerCase() === preset.toLowerCase());
        const next = exists
            ? parts.filter(p => p.toLowerCase() !== preset.toLowerCase())
            : [...parts, preset];
        handleTravelerChange(idx, 'dietaryPreferences', next.join(', '));
    };

    const handleCopyUpi = async (travelerId, upi) => {
        if (!upi) return;
        try {
            await navigator.clipboard.writeText(upi);
            setCopiedUpiId(travelerId);
            setTimeout(() => setCopiedUpiId(prev => (prev === travelerId ? null : prev)), 1800);
        } catch {
            // Clipboard unavailable
        }
    };

    const addTraveler = () => {
        const newId = crypto.randomUUID();
        setTravelers([
            ...travelers,
            {
                id: newId,
                name: '',
                email: '',
                phone: '',
                upiId: '',
                age: '',
                gender: '',
                dietaryPreferences: '',
                specialNeeds: '',
                emergencyContact: ''
            }
        ]);
        setEditingId(newId);
    };

    const confirmDelete = (idx, traveler) => {
        confirm({
            title: 'Remove Traveler?',
            message: `Remove ${traveler.name || 'this traveler'} from the trip list? Existing expense splits referencing them will remain unchanged.`,
            confirmLabel: 'Remove',
            isDestructive: true,
            onConfirm: () => {
                const newTravelers = [...travelers];
                newTravelers.splice(idx, 1);
                setTravelers(newTravelers);
                if (editingId === traveler.id) setEditingId(null);
            }
        });
    };

    const showGroupCard =
        travelers.length > 0 &&
        (groupSummary.dietaryEntries.length > 0 ||
            groupSummary.careAlerts.length > 0 ||
            groupSummary.adults > 0 ||
            groupSummary.kids > 0 ||
            groupSummary.phonesCount > 0);

    return (
        <div className="space-y-5 text-left">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-bold text-[#0F172A] tracking-tight">Travelers</h2>
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mt-0.5 tabular-nums">
                        {travelers.length} traveler{travelers.length !== 1 ? 's' : ''}
                        {collaboratorCount > 0 && ` · ${collaboratorCount} with trip access`}
                    </p>
                </div>
                {!isCompleted && (
                    <div className="flex items-center gap-2">
                        {onOpenInvite && isCurrentUserOwner && (
                            <button
                                onClick={onOpenInvite}
                                className="min-h-11 flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] text-[#0F172A] text-xs font-semibold hover:border-[#0B4F6C] transition-colors"
                            >
                                <Mail size={15} strokeWidth={1.75} className="text-[#0B4F6C]" />
                                <span>Invite</span>
                            </button>
                        )}

                        <button
                            onClick={addTraveler}
                            className="btn-primary min-h-11 px-3.5 py-2 rounded-lg text-xs flex items-center gap-1.5"
                        >
                            <UserPlus size={15} strokeWidth={1.75} />
                            <span>Add</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Group Readiness & Preferences Rollup */}
            {showGroupCard && (
                <div className="bg-white border border-[#E2E8F0] rounded-xl p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">
                            Group Snapshot
                        </span>
                        <span className="text-[11px] font-medium text-[#475569] tabular-nums">
                            {groupSummary.phonesCount}/{travelers.length} phone{travelers.length !== 1 ? 's' : ''} saved
                            {(groupSummary.adults > 0 || groupSummary.kids > 0) && (
                                <> · {[
                                    groupSummary.adults > 0 ? `${groupSummary.adults} adult${groupSummary.adults !== 1 ? 's' : ''}` : '',
                                    groupSummary.kids > 0 ? `${groupSummary.kids} child${groupSummary.kids !== 1 ? 'ren' : ''}` : ''
                                ].filter(Boolean).join(', ')}</>
                            )}
                        </span>
                    </div>

                    {groupSummary.dietaryEntries.length > 0 && (
                        <div className="flex items-start gap-2 pt-0.5">
                            <Utensils size={14} strokeWidth={1.75} className="text-[#0B4F6C] shrink-0 mt-0.5" />
                            <p className="text-[#0F172A] leading-snug">
                                <span className="font-semibold">Dietary:</span>{' '}
                                {groupSummary.dietaryEntries.map(([pref, count]) => `${pref} (${count})`).join(' · ')}
                            </p>
                        </div>
                    )}

                    {groupSummary.careAlerts.length > 0 && (
                        <div className="flex items-start gap-2 pt-0.5">
                            <ShieldAlert size={14} strokeWidth={1.75} className="text-[#DC2626] shrink-0 mt-0.5" />
                            <p className="text-[#0F172A] leading-snug">
                                <span className="font-semibold">Care &amp; ICE:</span>{' '}
                                {groupSummary.careAlerts.map(a => `${a.name}${a.note ? ` (${a.note})` : ''}`).join(' · ')}
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* Full-bleed Traveler Rows */}
            <div className="border-y border-[#E2E8F0]">
                <AnimatePresence>
                    {travelers.map((t, idx) => {
                        const isEditing = !isCompleted && editingId === t.id;
                        const isOwner = ownerId && t.id === ownerId;
                        const isCollaborator = isOwner || collaborators.includes(t.id);
                        const isMe = user?.uid && t.id === user.uid;
                        const roleLabel = isOwner ? 'Owner' : isCollaborator ? 'Collaborator' : 'Companion';

                        const paid = Math.round((spending[t.id] || 0) * 100) / 100;
                        const bal = Math.round((balances[t.id] || 0) * 100) / 100;

                        const metaParts = [];
                        if (t.age) metaParts.push(`${t.age} yrs`);
                        if (t.gender) metaParts.push(t.gender);

                        const waNumber = sanitizePhoneForWa(t.phone);
                        const profilePhone = profile?.identity?.phoneNumber || '';
                        const canSyncOwnPhone = isMe && profilePhone && !t.phone?.trim();

                        return (
                            <motion.div
                                key={t.id}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, transition: { duration: 0.14 } }}
                                layout
                                className="py-4 border-b border-[#E2E8F0] last:border-b-0 relative"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-start gap-3 min-w-0 flex-1">
                                        <div className="w-10 h-10 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] flex items-center justify-center font-bold text-sm text-[#0B4F6C] shrink-0">
                                            {t.name ? t.name[0].toUpperCase() : <UserIcon size={18} strokeWidth={1.75} />}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h3 className="font-bold text-[#0F172A] text-sm tracking-tight truncate">
                                                    {t.name || `Traveler ${idx + 1}`}
                                                    {isMe && <span className="text-[#475569] font-medium ml-1">(You)</span>}
                                                </h3>
                                                <span className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                                                    isCollaborator
                                                        ? 'bg-[#F1F5F9] border-[#E2E8F0] text-[#0B4F6C]'
                                                        : 'bg-[#FFFFFF] border-[#E2E8F0] text-[#475569]'
                                                }`}>
                                                    {isCollaborator && <ShieldCheck size={10} strokeWidth={2} />}
                                                    {roleLabel}
                                                </span>
                                            </div>

                                            {!isEditing && (
                                                <div className="mt-1 space-y-2">
                                                    {(metaParts.length > 0 || t.email) && (
                                                        <p className="text-xs text-[#475569] truncate">
                                                            {[...metaParts, t.email].filter(Boolean).join(' · ')}
                                                        </p>
                                                    )}

                                                    {hasExpenses && (
                                                        <p className="text-xs font-medium text-[#475569] tabular-nums">
                                                            Paid <span className="text-[#0F172A] font-semibold">{symbol}{paid.toLocaleString()}</span>
                                                            {travelers.length > 1 && (
                                                                <>
                                                                    {' · '}
                                                                    {bal === 0 ? (
                                                                        <span>Settled</span>
                                                                    ) : bal > 0 ? (
                                                                        <span className="text-[#0B4F6C] font-semibold">Owed +{symbol}{bal.toLocaleString()}</span>
                                                                    ) : (
                                                                        <span className="text-[#DC2626] font-semibold">Owes -{symbol}{Math.abs(bal).toLocaleString()}</span>
                                                                    )}
                                                                </>
                                                            )}
                                                        </p>
                                                    )}

                                                    {(t.phone?.trim() || t.upiId?.trim()) && (
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            {t.phone?.trim() && (
                                                                <>
                                                                    <a
                                                                        href={`tel:${t.phone.trim()}`}
                                                                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A] bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#0B4F6C] px-2.5 py-1 rounded-lg transition-colors"
                                                                    >
                                                                        <Phone size={12} strokeWidth={1.75} className="text-[#0B4F6C]" />
                                                                        <span>Call</span>
                                                                    </a>
                                                                    {waNumber && (
                                                                        <a
                                                                            href={`https://wa.me/${waNumber}`}
                                                                            target="_blank"
                                                                            rel="noopener noreferrer"
                                                                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A] bg-[#FFFFFF] border border-[#E2E8F0] hover:border-[#0B4F6C] px-2.5 py-1 rounded-lg transition-colors"
                                                                        >
                                                                            <MessageCircle size={12} strokeWidth={1.75} className="text-[#0B4F6C]" />
                                                                            <span>WhatsApp</span>
                                                                        </a>
                                                                    )}
                                                                </>
                                                            )}
                                                            {t.upiId?.trim() && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleCopyUpi(t.id, t.upiId.trim())}
                                                                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0F172A] bg-[#F1F5F9] border border-[#E2E8F0] hover:border-[#0B4F6C] px-2.5 py-1 rounded-lg transition-colors"
                                                                    title={`Copy UPI ID: ${t.upiId}`}
                                                                >
                                                                    {copiedUpiId === t.id ? (
                                                                        <><Check size={12} strokeWidth={2} className="text-[#0B4F6C]" /> <span className="text-[#0B4F6C]">Copied UPI</span></>
                                                                    ) : (
                                                                        <><Copy size={12} strokeWidth={1.75} className="text-[#0B4F6C]" /> <span className="truncate max-w-[140px]">{t.upiId.trim()}</span></>
                                                                    )}
                                                                </button>
                                                            )}
                                                        </div>
                                                    )}

                                                    {(t.dietaryPreferences?.trim() || t.specialNeeds?.trim() || t.emergencyContact?.trim()) && (
                                                        <div className="flex flex-wrap gap-1.5">
                                                            {t.dietaryPreferences?.trim() && (
                                                                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[#0F172A]">
                                                                    <Utensils size={11} strokeWidth={1.75} className="text-[#0B4F6C]" />
                                                                    {t.dietaryPreferences}
                                                                </span>
                                                            )}
                                                            {t.specialNeeds?.trim() && (
                                                                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[#DC2626]">
                                                                    <Heart size={11} strokeWidth={1.75} />
                                                                    {t.specialNeeds}
                                                                </span>
                                                            )}
                                                            {t.emergencyContact?.trim() && (
                                                                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded bg-[#F1F5F9] border border-[#E2E8F0] text-[#0F172A]">
                                                                    <ShieldAlert size={11} strokeWidth={1.75} className="text-[#DC2626]" />
                                                                    ICE: {t.emergencyContact}
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {!isCompleted && (
                                        <div className="flex items-center gap-0.5 shrink-0 -mr-2">
                                            {isEditing ? (
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingId(null)}
                                                    className="btn-primary min-h-10 px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1 mr-2"
                                                >
                                                    <Check size={14} strokeWidth={2} /> Done
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => setEditingId(t.id)}
                                                    className="min-w-10 min-h-11 flex items-center justify-center text-[#475569] hover:text-[#0F172A] rounded-lg transition-colors"
                                                    title="Edit traveler details"
                                                    aria-label="Edit traveler details"
                                                >
                                                    <Pencil size={15} strokeWidth={1.75} />
                                                </button>
                                            )}
                                            {!isOwner && (
                                                <button
                                                    type="button"
                                                    onClick={() => confirmDelete(idx, t)}
                                                    className="min-w-10 min-h-11 flex items-center justify-center text-[#475569] hover:text-[#DC2626] rounded-lg transition-colors"
                                                    title="Remove traveler"
                                                    aria-label="Remove traveler"
                                                >
                                                    <Trash2 size={16} strokeWidth={1.75} />
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>

                                {isEditing && (
                                    <div className="mt-4 space-y-4 bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-3.5">
                                        {canSyncOwnPhone && (
                                            <button
                                                type="button"
                                                onClick={() => handleTravelerChange(idx, 'phone', profilePhone)}
                                                className="w-full min-h-10 px-3 py-2 rounded-lg bg-[#F1F5F9] border border-[#E2E8F0] hover:border-[#0B4F6C] text-xs font-semibold text-[#0B4F6C] flex items-center justify-center gap-1.5"
                                            >
                                                <Phone size={13} strokeWidth={1.75} />
                                                <span>Fill phone ({profilePhone}) from my profile</span>
                                            </button>
                                        )}

                                        {/* Basics */}
                                        <div className="space-y-3">
                                            <Input
                                                label="Full Name"
                                                icon={UserIcon}
                                                value={t.name || ''}
                                                onChange={(e) => handleTravelerChange(idx, 'name', e.target.value)}
                                                placeholder="Enter full name"
                                            />

                                            <div className="grid grid-cols-2 gap-3">
                                                <Input
                                                    label="Age (for bookings)"
                                                    type="number"
                                                    value={t.age || ''}
                                                    onChange={(e) => handleTravelerChange(idx, 'age', e.target.value)}
                                                    placeholder="Age"
                                                />
                                                <Select
                                                    label="Gender"
                                                    value={t.gender || ''}
                                                    onChange={(e) => handleTravelerChange(idx, 'gender', e.target.value)}
                                                    options={[
                                                        { value: "", label: "Select..." },
                                                        { value: "Male", label: "Male" },
                                                        { value: "Female", label: "Female" },
                                                        { value: "Other", label: "Other" }
                                                    ]}
                                                />
                                            </div>
                                        </div>

                                        {/* Contact & Settling */}
                                        <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
                                            <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">
                                                Contact &amp; Quick Settle
                                            </p>
                                            <div className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg px-3 py-2 flex items-center gap-2.5 min-h-11">
                                                <Phone size={16} strokeWidth={1.75} className="text-[#0B4F6C] shrink-0" />
                                                <input
                                                    type="tel"
                                                    value={t.phone || ''}
                                                    onChange={(e) => handleTravelerChange(idx, 'phone', e.target.value)}
                                                    placeholder="Phone number (for on-trip calls & WhatsApp)"
                                                    className="w-full bg-transparent border-none focus:ring-0 text-base sm:text-sm font-medium text-[#0F172A] placeholder:text-[#475569] outline-none tabular-nums"
                                                />
                                            </div>
                                            <div className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg px-3 py-2 flex items-center gap-2.5 min-h-11">
                                                <Wallet size={16} strokeWidth={1.75} className="text-[#0B4F6C] shrink-0" />
                                                <input
                                                    type="text"
                                                    value={t.upiId || ''}
                                                    onChange={(e) => handleTravelerChange(idx, 'upiId', e.target.value)}
                                                    placeholder="UPI ID / payment handle (for settling bills)"
                                                    className="w-full bg-transparent border-none focus:ring-0 text-base sm:text-sm font-medium text-[#0F172A] placeholder:text-[#475569] outline-none"
                                                />
                                            </div>
                                        </div>

                                        {/* Food & Care */}
                                        <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
                                            <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">
                                                Food &amp; Care
                                            </p>
                                            <div className="flex flex-wrap gap-1.5">
                                                {DIETARY_PRESETS.map(preset => {
                                                    const selected = (t.dietaryPreferences || '')
                                                        .toLowerCase()
                                                        .split(',')
                                                        .map(s => s.trim())
                                                        .includes(preset.toLowerCase());
                                                    return (
                                                        <button
                                                            key={preset}
                                                            type="button"
                                                            onClick={() => handleToggleDietaryPreset(idx, t.dietaryPreferences, preset)}
                                                            className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
                                                                selected
                                                                    ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                                                                    : 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
                                                            }`}
                                                        >
                                                            {preset}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            <div className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg px-3 py-2 flex items-center gap-2.5 min-h-11">
                                                <Utensils size={16} strokeWidth={1.75} className="text-[#0B4F6C] shrink-0" />
                                                <input
                                                    type="text"
                                                    value={t.dietaryPreferences || ''}
                                                    onChange={(e) => handleTravelerChange(idx, 'dietaryPreferences', e.target.value)}
                                                    placeholder="Other dietary notes (e.g. No peanuts)"
                                                    className="w-full bg-transparent border-none focus:ring-0 text-base sm:text-sm font-medium text-[#0F172A] placeholder:text-[#475569] outline-none"
                                                />
                                            </div>

                                            <div className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg px-3 py-2 flex items-center gap-2.5 min-h-11">
                                                <Heart size={16} strokeWidth={1.75} className="text-[#DC2626] shrink-0" />
                                                <input
                                                    type="text"
                                                    value={t.specialNeeds || ''}
                                                    onChange={(e) => handleTravelerChange(idx, 'specialNeeds', e.target.value)}
                                                    placeholder="Medical / accessibility notes"
                                                    className="w-full bg-transparent border-none focus:ring-0 text-base sm:text-sm font-medium text-[#0F172A] placeholder:text-[#475569] outline-none"
                                                />
                                            </div>

                                            <div className="bg-[#F1F5F9] border border-[#E2E8F0] rounded-lg px-3 py-2 flex items-center gap-2.5 min-h-11">
                                                <ShieldAlert size={16} strokeWidth={1.75} className="text-[#475569] shrink-0" />
                                                <input
                                                    type="text"
                                                    value={t.emergencyContact || ''}
                                                    onChange={(e) => handleTravelerChange(idx, 'emergencyContact', e.target.value)}
                                                    placeholder="Emergency contact (Name & phone)"
                                                    className="w-full bg-transparent border-none focus:ring-0 text-base sm:text-sm font-medium text-[#0F172A] placeholder:text-[#475569] outline-none"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        );
                    })}
                </AnimatePresence>

                {!isCompleted && (
                    <button
                        onClick={addTraveler}
                        className="w-full min-h-11 py-4 flex items-center justify-between text-left text-[#0B4F6C] hover:bg-[#F1F5F9]/50 transition-colors"
                    >
                        <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
                            <span className="w-9 h-9 rounded-lg border border-dashed border-[#0B4F6C] flex items-center justify-center">
                                <UserPlus size={16} strokeWidth={1.75} />
                            </span>
                            Add Companion (for headcount &amp; splits)
                        </span>
                    </button>
                )}
            </div>

            {!isCompleted && onOpenInvite && isCurrentUserOwner && (
                <p className="text-xs text-[#475569]">
                    Use <strong>Invite</strong> to give a TravelCFO user editing access, or <strong>Add Companion</strong> to track splits, contacts &amp; dietary notes without an account.
                </p>
            )}
        </div>
    );
};

export default Travelers;
