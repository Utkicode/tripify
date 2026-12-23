import React, { useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import {
    X, Calendar, Check, IndianRupee, DollarSign, Euro, PoundSterling, JapaneseYen,
    Car, Home, Utensils, SlidersHorizontal, Store, AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CATEGORIES } from '../constants';
import { ExpenseService } from '../services/ExpenseService';
import { getCurrencySymbol } from '../utils/currency.js';
import { mapCategoryAndFallback } from '../utils/intelligence';
import { useProfile } from '../context/ProfileContext';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../firebase';
import { appId } from '../constants';

const CATEGORY_ICONS = {
    Transport: Car,
    Stay: Home,
    Food: Utensils,
    Activity: SlidersHorizontal,
    Misc: Store,
};

const QUICK_TAGS = ['Cab / Auto', 'Meals', 'Coffee / Snacks', 'Tickets', 'Shopping'];

const CurrencyIcon = ({ currency }) => {
    switch (currency) {
        case 'EUR': return <Euro size={22} strokeWidth={1.75} className="text-ink-muted" />;
        case 'GBP': return <PoundSterling size={22} strokeWidth={1.75} className="text-ink-muted" />;
        case 'JPY': return <JapaneseYen size={22} strokeWidth={1.75} className="text-ink-muted" />;
        case 'USD': return <DollarSign size={22} strokeWidth={1.75} className="text-ink-muted" />;
        case 'INR':
        default: return <IndianRupee size={22} strokeWidth={1.75} className="text-ink-muted" />;
    }
};

const getLocalTodayStr = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const formatShortDate = (iso) => {
    if (!iso) return '';
    const d = new Date(`${iso}T00:00:00`);
    return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const AddExpenseModal = ({ isOpen, onClose, user, tripId, travelers = [], days = [] }) => {
    const { profile } = useProfile();
    const defaultCurrency = profile?.behavior?.defaultCurrency || 'INR';
    const currencySymbol = getCurrencySymbol(defaultCurrency);
    const hasTripDays = Array.isArray(days) && days.length > 0;

    const allStartParticipants = useMemo(() => [
        { id: user.uid, name: 'Me' },
        ...travelers.filter(t => t.id !== user.uid)
    ], [user.uid, travelers]);
    const isGroupTrip = allStartParticipants.length > 1;

    const defaultDaySelection = useMemo(() => {
        if (!hasTripDays) return { dayId: '', date: getLocalTodayStr() };
        const todayStr = getLocalTodayStr();
        const todayMatch = days.find(d => d.date === todayStr);
        const picked = todayMatch || days[0];
        return {
            dayId: String(picked.id),
            date: picked.date || days.find(d => d.date)?.date || todayStr
        };
    }, [hasTripDays, days]);

    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('Food');
    const [manualCategory, setManualCategory] = useState(false);
    const [description, setDescription] = useState('');
    const [selectedDayId, setSelectedDayId] = useState(defaultDaySelection.dayId);
    const [date, setDate] = useState(defaultDaySelection.date);
    const [paidBy, setPaidBy] = useState(user.uid);
    const [splitParticipants, setSplitParticipants] = useState(allStartParticipants.map(p => p.id));
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    // Reset clean defaults whenever modal opens
    useEffect(() => {
        if (isOpen) {
            setAmount('');
            setCategory('Food');
            setManualCategory(false);
            setDescription('');
            setSelectedDayId(defaultDaySelection.dayId);
            setDate(defaultDaySelection.date);
            setPaidBy(user.uid);
            setSplitParticipants(allStartParticipants.map(p => p.id));
            setErrorMsg('');
        }
    }, [isOpen, defaultDaySelection, user.uid, allStartParticipants]);

    const handleDescriptionChange = (val) => {
        setDescription(val);
        if (errorMsg) setErrorMsg('');
        if (!manualCategory && val.trim().length >= 2) {
            const inferred = mapCategoryAndFallback(val, null);
            if (inferred) setCategory(inferred);
        }
    };

    const handleQuickPick = (label, forcedCategory = null) => {
        setDescription(label);
        if (forcedCategory) {
            setCategory(forcedCategory);
            setManualCategory(true);
        } else {
            const inferred = mapCategoryAndFallback(label, null);
            setCategory(inferred || 'Misc');
            setManualCategory(false);
        }
    };

    const handleDaySelectChange = (val) => {
        setSelectedDayId(val);
        if (val === 'pre-trip') {
            const firstTripDate = days.find(d => d.date)?.date;
            if (firstTripDate) {
                const d = new Date(`${firstTripDate}T00:00:00`);
                d.setDate(d.getDate() - 1);
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                setDate(`${y}-${m}-${day}`);
            } else {
                setDate(getLocalTodayStr());
            }
            return;
        }
        const matched = days.find(d => String(d.id) === String(val));
        if (matched?.date) {
            setDate(matched.date);
        }
    };

    const toggleParticipant = (id) => {
        if (splitParticipants.includes(id)) {
            if (splitParticipants.length > 1) {
                setSplitParticipants(splitParticipants.filter(p => p !== id));
            }
        } else {
            setSplitParticipants([...splitParticipants, id]);
        }
    };

    // Quick suggestions: day's itinerary items (if any) + quick generic tags
    const quickSuggestions = useMemo(() => {
        const selectedDay = days.find(d => String(d.id) === String(selectedDayId));
        const daySuggestions = (selectedDay?.items || [])
            .filter(i => i.name?.trim())
            .slice(0, 3)
            .map(i => ({ label: i.name.trim(), category: i.category || null }));

        const existingLabels = new Set(daySuggestions.map(s => s.label.toLowerCase()));
        const fallbackTags = QUICK_TAGS
            .filter(t => !existingLabels.has(t.toLowerCase()))
            .slice(0, Math.max(2, 5 - daySuggestions.length))
            .map(t => ({ label: t, category: null }));

        return [...daySuggestions, ...fallbackTags];
    }, [days, selectedDayId]);

    const numericAmount = Number(amount) || 0;
    const isPersonal = splitParticipants.length === 1 && splitParticipants[0] === paidBy;
    const perPersonAmount = splitParticipants.length > 0 && numericAmount > 0
        ? Math.round((numericAmount / splitParticipants.length) * 100) / 100
        : 0;
    const payerLabel = paidBy === user.uid
        ? 'You'
        : (allStartParticipants.find(p => p.id === paidBy)?.name || 'Someone');

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!user || !tripId) return;
        if (!numericAmount || numericAmount <= 0) {
            setErrorMsg('Enter an amount greater than 0.');
            return;
        }

        setLoading(true);
        setErrorMsg('');
        try {
            const participantsToSplit = isGroupTrip ? splitParticipants : [user.uid];
            const splitAmount = numericAmount / participantsToSplit.length;
            const splitDetails = {};
            participantsToSplit.forEach(uid => {
                splitDetails[uid] = Number(splitAmount.toFixed(2));
            });

            const calculatedTotal = Object.values(splitDetails).reduce((a, b) => a + b, 0);
            const diff = numericAmount - calculatedTotal;
            if (diff !== 0 && participantsToSplit.length > 0) {
                splitDetails[participantsToSplit[0]] += diff;
            }

            const finalDescription = description.trim() || category;
            const payload = {
                amount: numericAmount,
                category,
                description: finalDescription,
                date,
                currency: defaultCurrency,
                userName: user.displayName || user.email,
                userId: user.uid,
                paidBy: isGroupTrip ? paidBy : user.uid,
                splitType: 'EQUAL',
                splitDetails
            };
            if (hasTripDays && selectedDayId) {
                payload.dayId = selectedDayId;
            }

            await ExpenseService.addExpense(user.uid, tripId, payload);

            try {
                const collaboratorIds = allStartParticipants.map(p => p.id);
                await addDoc(collection(db, 'artifacts', appId, 'trips', tripId, 'activities'), {
                    text: `logged an expense: ${finalDescription} (${currencySymbol}${numericAmount.toLocaleString()})`,
                    type: 'money',
                    timestamp: Date.now(),
                    performedBy: user.uid,
                    userName: user.displayName || 'Traveler',
                    collaborators: collaboratorIds
                });
            } catch (err) {
                console.error("Failed to log expense activity", err);
            }

            onClose();
        } catch (error) {
            console.error("Failed to add expense", error);
            setErrorMsg(error?.message || 'Could not save expense. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (typeof document === 'undefined') return null;

    const firstDate = days.find(d => d.date)?.date;
    const lastDate = [...days].reverse().find(d => d.date)?.date;

    return ReactDOM.createPortal(
        <AnimatePresence>
            {isOpen && (
                        <div className="fixed inset-0 z-[9999] flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-auto">
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                                onClick={onClose}
                            />

                            {/* Bottom Sheet / Modal */}
                            <motion.div
                                initial={{ y: '100%' }}
                                animate={{ y: 0 }}
                                exit={{ y: '100%' }}
                                transition={{ duration: 0.2, ease: 'easeOut' }}
                                className="bg-surface w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5 relative z-10 border border-line max-h-[92vh] overflow-y-auto text-left"
                                onClick={(e) => e.stopPropagation()}
                            >
                        <div className="flex items-center justify-between mb-4 pb-3 border-b border-line">
                            <div>
                                <h2 className="text-lg font-bold text-ink tracking-tight">Log Expense</h2>
                                <p className="text-xs text-ink-muted">Quickly record what you spent</p>
                            </div>
                            <button
                                onClick={onClose}
                                className="min-w-11 min-h-11 -mr-2 flex items-center justify-center text-ink-muted hover:text-ink rounded-lg transition-colors"
                                aria-label="Close modal"
                            >
                                <X size={20} strokeWidth={1.75} />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* 1. Hero Amount */}
                            <div>
                                <label className="block text-[11px] font-medium text-ink-muted uppercase tracking-wider mb-1.5">
                                    How much? ({defaultCurrency})
                                </label>
                                <div className="relative">
                                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2">
                                        <CurrencyIcon currency={defaultCurrency} />
                                    </div>
                                    <input
                                        type="number"
                                        inputMode="decimal"
                                        step="any"
                                        min="0"
                                        value={amount}
                                        onChange={(e) => { setAmount(e.target.value); if (errorMsg) setErrorMsg(''); }}
                                        placeholder="0"
                                        autoFocus
                                        className="w-full min-h-14 pl-11 pr-4 py-3 text-3xl font-bold text-ink bg-surface-soft rounded-xl border border-line focus:bg-surface focus:border-primary transition-colors outline-none placeholder:text-ink-muted tabular-nums tracking-tight"
                                        required
                                    />
                                </div>
                            </div>

                            {/* 2. What was it for + Quick Suggestions */}
                            <div className="space-y-2">
                                <label className="block text-[11px] font-medium text-ink-muted uppercase tracking-wider">
                                    What was it for?
                                </label>
                                <input
                                    type="text"
                                    value={description}
                                    onChange={(e) => handleDescriptionChange(e.target.value)}
                                    placeholder="e.g. Lunch, Uber, Museum tickets..."
                                    className="w-full min-h-11 px-3.5 py-2.5 bg-surface-soft border border-line rounded-lg text-base sm:text-sm font-medium text-ink focus:bg-surface focus:border-primary outline-none placeholder:text-ink-muted"
                                />
                                {!description.trim() && quickSuggestions.length > 0 && (
                                    <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap pb-0.5 scrollbar-hide">
                                        {quickSuggestions.map((item) => (
                                            <button
                                                key={item.label}
                                                type="button"
                                                onClick={() => handleQuickPick(item.label, item.category)}
                                                className="px-2.5 py-1 rounded-full bg-surface-soft border border-line hover:border-primary text-[11px] font-medium text-ink whitespace-nowrap shrink-0 transition-colors"
                                            >
                                                {item.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* 3. Single-Row Category Pills */}
                            <div className="space-y-1.5">
                                <label className="block text-[11px] font-medium text-ink-muted uppercase tracking-wider">Category</label>
                                <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap pb-0.5 scrollbar-hide">
                                    {CATEGORIES.map(cat => {
                                        const Icon = CATEGORY_ICONS[cat.name] || Store;
                                        const active = category === cat.name;
                                        return (
                                            <button
                                                key={cat.name}
                                                type="button"
                                                onClick={() => { setCategory(cat.name); setManualCategory(true); }}
                                                className={`min-h-10 px-3 py-1.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${active
                                                    ? 'border-primary bg-primary text-white'
                                                    : 'border-line bg-surface-soft text-ink-muted hover:text-ink'
                                                    }`}
                                            >
                                                <Icon size={13} strokeWidth={1.75} />
                                                <span>{cat.name}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* 4. 1-Tap Trip Day Pills */}
                            <div className="space-y-1.5">
                                <label className="block text-[11px] font-medium text-ink-muted uppercase tracking-wider">
                                    {hasTripDays ? 'When?' : 'Date'}
                                </label>
                                {hasTripDays ? (
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-1.5 overflow-x-auto flex-nowrap pb-0.5 scrollbar-hide">
                                            {days.map((d, idx) => {
                                                const active = String(selectedDayId) === String(d.id);
                                                return (
                                                    <button
                                                        key={d.id}
                                                        type="button"
                                                        onClick={() => handleDaySelectChange(String(d.id))}
                                                        className={`min-h-10 px-3 py-1.5 rounded-full border text-xs font-medium whitespace-nowrap shrink-0 transition-colors tabular-nums ${active
                                                            ? 'border-primary bg-primary text-white'
                                                            : 'border-line bg-surface-soft text-ink-muted hover:text-ink'
                                                            }`}
                                                    >
                                                        Day {idx + 1}{d.date ? ` · ${formatShortDate(d.date)}` : ''}
                                                    </button>
                                                );
                                            })}
                                            <button
                                                type="button"
                                                onClick={() => handleDaySelectChange('pre-trip')}
                                                className={`min-h-10 px-3 py-1.5 rounded-full border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${selectedDayId === 'pre-trip'
                                                    ? 'border-primary bg-primary text-white'
                                                    : 'border-line bg-surface-soft text-ink-muted hover:text-ink'
                                                    }`}
                                            >
                                                Pre-Trip
                                            </button>
                                        </div>
                                        {selectedDayId === 'pre-trip' && (
                                            <div className="relative">
                                                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none">
                                                    <Calendar size={15} strokeWidth={1.75} />
                                                </div>
                                                <input
                                                    type="date"
                                                    value={date}
                                                    max={firstDate || undefined}
                                                    onChange={(e) => setDate(e.target.value)}
                                                    className="w-full min-h-10 pl-9 pr-3 py-2 bg-surface-soft border border-line rounded-lg text-sm font-medium text-ink focus:bg-surface focus:border-primary outline-none cursor-pointer tabular-nums"
                                                />
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div className="relative">
                                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted pointer-events-none">
                                            <Calendar size={16} strokeWidth={1.75} />
                                        </div>
                                        <input
                                            type="date"
                                            value={date}
                                            min={firstDate || undefined}
                                            max={lastDate || undefined}
                                            onChange={(e) => setDate(e.target.value)}
                                            className="w-full min-h-11 pl-9 pr-3 py-2.5 bg-surface-soft border border-line rounded-lg text-base font-medium text-ink focus:bg-surface focus:border-primary outline-none cursor-pointer tabular-nums"
                                        />
                                    </div>
                                )}
                            </div>

                            {/* 5. Paid By & Split (Only shown for group trips) */}
                            {isGroupTrip && (
                                <div className="border-t border-line pt-4 space-y-3.5">
                                    <div className="flex flex-col gap-1.5">
                                        <label className="block text-[11px] font-medium text-ink-muted uppercase tracking-wider">Paid By</label>
                                        <div className="flex flex-wrap gap-1.5">
                                            {allStartParticipants.map(p => (
                                                <button
                                                    key={p.id}
                                                    type="button"
                                                    onClick={() => setPaidBy(p.id)}
                                                    className={`min-h-10 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${paidBy === p.id
                                                        ? 'bg-primary text-white border-primary'
                                                        : 'bg-surface-soft text-ink border-line'
                                                        }`}
                                                >
                                                    {p.name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-1.5">
                                        <div className="flex items-center justify-between gap-2">
                                            <label className="block text-[11px] font-medium text-ink-muted uppercase tracking-wider">Split Between</label>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setSplitParticipants(allStartParticipants.map(p => p.id))}
                                                    className={`text-[11px] font-semibold ${splitParticipants.length === allStartParticipants.length ? 'text-primary-ink underline' : 'text-ink-muted hover:text-ink'}`}
                                                >
                                                    All ({allStartParticipants.length})
                                                </button>
                                                <span className="text-[#E2E8F0]">|</span>
                                                <button
                                                    type="button"
                                                    onClick={() => setSplitParticipants([paidBy])}
                                                    className={`text-[11px] font-semibold ${isPersonal ? 'text-primary-ink underline' : 'text-ink-muted hover:text-ink'}`}
                                                >
                                                    Just {paidBy === user.uid ? 'Me' : payerLabel}
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex flex-wrap gap-1.5">
                                            {allStartParticipants.map(participant => {
                                                const isSelected = splitParticipants.includes(participant.id);
                                                return (
                                                    <button
                                                        key={participant.id}
                                                        type="button"
                                                        onClick={() => toggleParticipant(participant.id)}
                                                        className={`min-h-10 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border flex items-center gap-1.5 ${isSelected
                                                            ? 'bg-primary text-white border-primary'
                                                            : 'bg-surface-soft text-ink-muted border-line'
                                                            }`}
                                                    >
                                                        {isSelected && <Check size={13} strokeWidth={1.75} />}
                                                        {participant.name}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {errorMsg && (
                                <div className="flex items-center gap-2 text-xs font-medium text-danger-ink bg-surface-soft border border-line rounded-lg px-3 py-2">
                                    <AlertCircle size={15} className="shrink-0" />
                                    <span>{errorMsg}</span>
                                </div>
                            )}

                            {/* Clear Pre-Save Confirmation Summary + Submit */}
                            <div className="pt-1 space-y-2">
                                {numericAmount > 0 && isGroupTrip && (
                                    <p className="text-xs text-ink-muted text-center tabular-nums">
                                        {isPersonal
                                            ? `${payerLabel} paid · Personal expense (not split)`
                                            : `${payerLabel} paid · Split ${splitParticipants.length} ways (${currencySymbol}${perPersonAmount.toLocaleString()} each)`
                                        }
                                    </p>
                                )}
                                <button
                                    type="submit"
                                    disabled={loading || numericAmount <= 0}
                                    className="btn-primary w-full min-h-12 py-3 rounded-xl flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                >
                                    {loading ? (
                                        'Saving...'
                                    ) : (
                                        <>
                                            <span>
                                                {numericAmount > 0
                                                    ? `Save ${currencySymbol}${numericAmount.toLocaleString()}`
                                                    : 'Save Expense'}
                                            </span>
                                            <Check size={17} strokeWidth={1.75} />
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>,
        document.body
    );
};

export default AddExpenseModal;
