import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
    ArrowLeft,
    ArrowRight,
    Calendar,
    Check,
    CheckCircle2,
    Compass,
    FileDown,
    MapPin,
    Navigation,
    Play,
    Plus,
    Receipt,
    RotateCcw,
    Route,
    Share2,
    Sparkles,
    Users,
    X,
} from 'lucide-react';
import { CATEGORIES } from '../constants';
import { calculateTripBalances, calculateSettlements } from '../utils/expenseUtils';

const CATEGORY_COLOR_MAP = CATEGORIES.reduce((acc, c) => {
    acc[c.name] = c.color;
    return acc;
}, { Settlement: '#0D9488' });

const createInitialScenarios = () => ({
    goa: {
        id: 'goa',
        label: 'Goa · 4 days',
        name: 'North Goa Coastline',
        destination: 'Goa, India',
        dateRange: 'Oct 15 – Oct 18, 2026',
        currency: '₹',
        budget: 24000,
        travelers: [
            { id: 'u1', name: 'Utkarsh', initials: 'UT', role: 'Owner' },
            { id: 'u2', name: 'Priya', initials: 'PR', role: 'Member' },
            { id: 'u3', name: 'Rahul', initials: 'RA', role: 'Member' },
            { id: 'u4', name: 'Ananya', initials: 'AN', role: 'Member' },
        ],
        days: [
            {
                id: 'd1',
                label: 'Day 1',
                date: 'Oct 15',
                title: 'Arrival & Anjuna',
                items: [
                    {
                        id: 'i1',
                        time: '13:30',
                        title: 'Check-in at Villa Anjuna',
                        location: 'Anjuna Beach Rd',
                        category: 'Stay',
                        estCost: 8400,
                        pinned: true,
                        x: 24,
                        y: 34,
                    },
                    {
                        id: 'i2',
                        time: '16:00',
                        title: 'Pick up scooters',
                        location: 'Vagator Junction',
                        category: 'Transport',
                        estCost: 2400,
                        pinned: true,
                        x: 42,
                        y: 22,
                    },
                    {
                        id: 'i3',
                        time: '19:30',
                        title: 'Sunset dinner at Thalassa',
                        location: 'Siolim Waterfront',
                        category: 'Food',
                        estCost: 3600,
                        pinned: true,
                        x: 64,
                        y: 28,
                    },
                ],
            },
            {
                id: 'd2',
                label: 'Day 2',
                date: 'Oct 16',
                title: 'Forts & Cafes',
                items: [
                    {
                        id: 'i4',
                        time: '09:30',
                        title: 'Coffee & brunch at Artjuna',
                        location: 'Anjuna',
                        category: 'Food',
                        estCost: 1400,
                        pinned: true,
                        x: 34,
                        y: 52,
                    },
                    {
                        id: 'i5',
                        time: '15:00',
                        title: 'Chapora Fort viewpoint',
                        location: 'Chapora',
                        category: 'Activity',
                        estCost: 0,
                        pinned: true,
                        x: 56,
                        y: 66,
                    },
                ],
            },
            {
                id: 'd3',
                label: 'Day 3',
                date: 'Oct 17',
                title: 'Island Hop',
                items: [
                    {
                        id: 'i6',
                        time: '08:00',
                        title: 'Divar Island ferry & cycle',
                        location: 'Old Goa Ferry',
                        category: 'Activity',
                        estCost: 1800,
                        pinned: true,
                        x: 78,
                        y: 58,
                    },
                ],
            },
        ],
        expenses: [
            {
                id: 'e1',
                title: 'Villa Anjuna deposit',
                amount: 8400,
                category: 'Stay',
                paidBy: 'u1',
                dayLabel: 'Day 1',
                splitDetails: { u1: 2100, u2: 2100, u3: 2100, u4: 2100 },
            },
            {
                id: 'e2',
                title: 'Scooter rental (4x)',
                amount: 2400,
                category: 'Transport',
                paidBy: 'u2',
                dayLabel: 'Day 1',
                splitDetails: { u1: 600, u2: 600, u3: 600, u4: 600 },
            },
            {
                id: 'e3',
                title: 'Thalassa dinner',
                amount: 3600,
                category: 'Food',
                paidBy: 'u3',
                dayLabel: 'Day 1',
                splitDetails: { u1: 900, u2: 900, u3: 900, u4: 900 },
            },
        ],
    },
    tokyo: {
        id: 'tokyo',
        label: 'Tokyo · 5 days',
        name: 'Tokyo Rail & Dining',
        destination: 'Tokyo, Japan',
        dateRange: 'Nov 03 – Nov 07, 2026',
        currency: '¥',
        budget: 120000,
        travelers: [
            { id: 't1', name: 'Utkarsh', initials: 'UT', role: 'Owner' },
            { id: 't2', name: 'Priya', initials: 'PR', role: 'Member' },
            { id: 't3', name: 'Meera', initials: 'ME', role: 'Member' },
        ],
        days: [
            {
                id: 'td1',
                label: 'Day 1',
                date: 'Nov 03',
                title: 'Shinjuku & Shibuya',
                items: [
                    {
                        id: 'ti1',
                        time: '14:00',
                        title: 'Check-in Shinjuku Prince',
                        location: 'Kabukicho',
                        category: 'Stay',
                        estCost: 42000,
                        pinned: true,
                        x: 26,
                        y: 38,
                    },
                    {
                        id: 'ti2',
                        time: '18:30',
                        title: 'Shibuya Sky sunset slot',
                        location: 'Shibuya Scramble Sq',
                        category: 'Activity',
                        estCost: 7500,
                        pinned: true,
                        x: 48,
                        y: 62,
                    },
                ],
            },
            {
                id: 'td2',
                label: 'Day 2',
                date: 'Nov 04',
                title: 'Asakusa & Ginza',
                items: [
                    {
                        id: 'ti3',
                        time: '09:00',
                        title: 'Senso-ji Temple walk',
                        location: 'Asakusa',
                        category: 'Activity',
                        estCost: 0,
                        pinned: true,
                        x: 74,
                        y: 28,
                    },
                    {
                        id: 'ti4',
                        time: '13:00',
                        title: 'Ramen lunch & Suica',
                        location: 'Ginza',
                        category: 'Food',
                        estCost: 6600,
                        pinned: true,
                        x: 68,
                        y: 54,
                    },
                ],
            },
        ],
        expenses: [
            {
                id: 'te1',
                title: 'Hotel booking (deposit)',
                amount: 42000,
                category: 'Stay',
                paidBy: 't1',
                dayLabel: 'Day 1',
                splitDetails: { t1: 14000, t2: 14000, t3: 14000 },
            },
            {
                id: 'te2',
                title: 'Narita Express passes',
                amount: 9600,
                category: 'Transport',
                paidBy: 't2',
                dayLabel: 'Day 1',
                splitDetails: { t1: 3200, t2: 3200, t3: 3200 },
            },
            {
                id: 'te3',
                title: 'Shibuya izakaya',
                amount: 11400,
                category: 'Food',
                paidBy: 't3',
                dayLabel: 'Day 1',
                splitDetails: { t1: 3800, t2: 3800, t3: 3800 },
            },
        ],
    },
});

const TOUR_STEPS = [
    {
        id: 'workspace',
        shortLabel: 'Trip Cap',
        tab: 'itinerary',
        title: 'Start with one shared workspace',
        description: 'Every trip groups your dates, currency, travelers, and spending cap in one ledger. Switch between sample trips to see how TravelCFO adapts.',
        hint: 'Try switching Goa / Tokyo in the top-right pill, then click Next.',
    },
    {
        id: 'itinerary',
        shortLabel: 'Itinerary',
        tab: 'itinerary',
        title: 'Build your day-by-day itinerary',
        description: 'Plan stops by day and time with estimated costs. Everything you plan is tracked separately from actual spending until you pay.',
        hint: 'Add a sample stop below to see Day totals and the Map update live.',
    },
    {
        id: 'map',
        shortLabel: 'Route Map',
        tab: 'map',
        title: 'Visualize pinned stops as a route',
        description: 'Activities with location pins automatically plot in order with numbered markers and leg distances, ready for one-tap directions.',
        hint: 'Click any numbered pin or stop row to inspect details.',
    },
    {
        id: 'expenses',
        shortLabel: 'Expenses',
        tab: 'expenses',
        title: 'Log real expenses in seconds',
        description: 'Record who paid, pick a category, and split equally among travelers. The trip budget meter and remaining balance recalculate instantly.',
        hint: 'Log an expense below and watch the budget bar respond immediately.',
    },
    {
        id: 'group',
        shortLabel: 'Balances',
        tab: 'group',
        title: 'Auto-simplify group settlements',
        description: 'Instead of manual spreadsheet math, TravelCFO computes the fewest transfers needed to settle everyone fairly.',
        hint: 'Click "Mark settled" on a transfer to watch net balances clear.',
    },
    {
        id: 'share',
        shortLabel: 'Share & Finish',
        tab: 'itinerary',
        title: 'Invite, export PDF, or archive',
        description: 'Share a collaborator link so everyone logs their own bills, export a clean PDF summary, or lock the trip as completed when you land.',
        hint: 'Click Finish to create your free workspace or sign in.',
    },
];

const getEqualSplits = (amount, travelers) => {
    const cents = Math.round(amount * 100);
    const base = Math.floor(cents / travelers.length);
    const remainder = cents - base * travelers.length;
    const splits = {};
    travelers.forEach((t, idx) => {
        splits[t.id] = (base + (idx < remainder ? 1 : 0)) / 100;
    });
    return splits;
};

const formatMoney = (currency, value) => {
    const abs = Math.abs(Math.round(value));
    return `${currency}${abs.toLocaleString()}`;
};

const calcLegKm = (a, b) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return Math.max(0.8, Math.round(Math.sqrt(dx * dx + dy * dy) * 0.22 * 10) / 10);
};

const InteractiveProductTour = ({ onOpenAuth, startTourKey = 0 }) => {
    const [scenarios, setScenarios] = useState(createInitialScenarios);
    const [scenarioId, setScenarioId] = useState('goa');
    const [activeTab, setActiveTab] = useState('itinerary');
    const [selectedDayId, setSelectedDayId] = useState('d1');
    const [focusedPinId, setFocusedPinId] = useState('i1');

    // Guided tour state (starts on demand so the landing page isn't blurred on load)
    const [tourActive, setTourActive] = useState(false);
    const [stepIndex, setStepIndex] = useState(0);
    const [showFinishCard, setShowFinishCard] = useState(false);

    // Launch guided tour when triggered from hero CTAs
    useEffect(() => {
        if (startTourKey > 0) {
            setStepIndex(0);
            setActiveTab(TOUR_STEPS[0].tab);
            setShowFinishCard(false);
            setTourActive(true);
        }
    }, [startTourKey]);

    // Global Escape handler to dismiss blur/tour cleanly
    useEffect(() => {
        if (!tourActive && !showFinishCard) return;
        const onKey = (e) => {
            const tag = e.target?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            if (e.key === 'Escape') {
                setTourActive(false);
                setShowFinishCard(false);
            } else if (tourActive && e.key === 'ArrowRight') {
                e.preventDefault();
                if (stepIndex === TOUR_STEPS.length - 1) {
                    setShowFinishCard(true);
                    setTourActive(false);
                } else {
                    const nextIdx = stepIndex + 1;
                    setStepIndex(nextIdx);
                    setActiveTab(TOUR_STEPS[nextIdx].tab);
                }
            } else if (tourActive && e.key === 'ArrowLeft' && stepIndex > 0) {
                e.preventDefault();
                const prevIdx = stepIndex - 1;
                setStepIndex(prevIdx);
                setActiveTab(TOUR_STEPS[prevIdx].tab);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [tourActive, showFinishCard, stepIndex]);

    // Inline add-activity form
    const [showAddActivity, setShowAddActivity] = useState(false);
    const [activityForm, setActivityForm] = useState({
        title: '',
        time: '11:00',
        category: 'Activity',
        estCost: '',
        pinned: true,
    });

    // Inline add-expense form
    const [showAddExpense, setShowAddExpense] = useState(false);
    const [expenseForm, setExpenseForm] = useState({
        title: '',
        amount: '',
        category: 'Food',
        paidBy: 'u1',
    });

    const [feedbackToast, setFeedbackToast] = useState('');

    const trip = scenarios[scenarioId];
    const currentStep = TOUR_STEPS[stepIndex];
    const isFirstStep = stepIndex === 0;
    const isLastStep = stepIndex === TOUR_STEPS.length - 1;

    const notify = (msg) => {
        setFeedbackToast(msg);
        setTimeout(() => setFeedbackToast((prev) => (prev === msg ? '' : prev)), 2400);
    };

    const handleSwitchScenario = (nextId) => {
        const nextTrip = scenarios[nextId];
        setScenarioId(nextId);
        setSelectedDayId(nextTrip.days[0].id);
        setFocusedPinId(nextTrip.days[0].items[0]?.id || null);
        setExpenseForm((prev) => ({ ...prev, paidBy: nextTrip.travelers[0].id }));
        setShowAddActivity(false);
        setShowAddExpense(false);
    };

    const goToStep = (idx) => {
        const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, idx));
        const step = TOUR_STEPS[clamped];
        setStepIndex(clamped);
        setActiveTab(step.tab);
        setTourActive(true);
        setShowFinishCard(false);
        if (step.id === 'itinerary') {
            setShowAddActivity(false);
        }
        if (step.id === 'expenses') {
            setShowAddExpense(false);
        }
    };

    const handleNext = () => {
        if (isLastStep) {
            setShowFinishCard(true);
            setTourActive(false);
        } else {
            goToStep(stepIndex + 1);
        }
    };

    const handleBack = () => {
        if (!isFirstStep) goToStep(stepIndex - 1);
    };

    const handleReplay = () => {
        setShowFinishCard(false);
        goToStep(0);
    };

    const handleResetDemo = () => {
        const fresh = createInitialScenarios();
        setScenarios(fresh);
        setSelectedDayId(fresh[scenarioId].days[0].id);
        setFocusedPinId(fresh[scenarioId].days[0].items[0]?.id || null);
        setExpenseForm({ title: '', amount: '', category: 'Food', paidBy: fresh[scenarioId].travelers[0].id });
        setActivityForm({ title: '', time: '11:00', category: 'Activity', estCost: '', pinned: true });
        setShowAddActivity(false);
        setShowAddExpense(false);
        setShowFinishCard(false);
        notify('Sample trip reset to defaults.');
    };

    const handleAddActivity = (e) => {
        e.preventDefault();
        const title = activityForm.title.trim();
        if (!title) return;
        const estCost = Math.max(0, Number(activityForm.estCost) || 0);
        const newId = `sim-act-${Date.now()}`;
        const existingPins = trip.days.flatMap((d) => d.items).length;
        const newX = 20 + ((existingPins * 17) % 62);
        const newY = 24 + ((existingPins * 23) % 52);

        setScenarios((prev) => ({
            ...prev,
            [scenarioId]: {
                ...prev[scenarioId],
                days: prev[scenarioId].days.map((d) =>
                    d.id === selectedDayId
                        ? {
                              ...d,
                              items: [
                                  ...d.items,
                                  {
                                      id: newId,
                                      time: activityForm.time || '11:00',
                                      title,
                                      location: `${trip.destination.split(',')[0]} Stop`,
                                      category: activityForm.category,
                                      estCost,
                                      pinned: activityForm.pinned,
                                      x: newX,
                                      y: newY,
                                  },
                              ].sort((a, b) => a.time.localeCompare(b.time)),
                          }
                        : d
                ),
            },
        }));

        if (activityForm.pinned) setFocusedPinId(newId);
        setActivityForm({ title: '', time: '14:00', category: 'Activity', estCost: '', pinned: true });
        setShowAddActivity(false);
        notify(`Added "${title}" to itinerary${activityForm.pinned ? ' & map' : ''}.`);
    };

    const handleAddExpense = (e) => {
        e.preventDefault();
        const title = expenseForm.title.trim();
        const amount = Number(expenseForm.amount);
        if (!title || !Number.isFinite(amount) || amount <= 0) return;

        const splits = getEqualSplits(amount, trip.travelers);
        const newExpense = {
            id: `sim-exp-${Date.now()}`,
            title,
            amount,
            category: expenseForm.category,
            paidBy: expenseForm.paidBy,
            dayLabel: trip.days.find((d) => d.id === selectedDayId)?.label || 'Day 1',
            splitDetails: splits,
        };

        setScenarios((prev) => ({
            ...prev,
            [scenarioId]: {
                ...prev[scenarioId],
                expenses: [newExpense, ...prev[scenarioId].expenses],
            },
        }));

        setExpenseForm((prev) => ({ ...prev, title: '', amount: '' }));
        setShowAddExpense(false);
        notify(`Logged ${formatMoney(trip.currency, amount)} — balances updated.`);
    };

    const handleMarkSettled = (settlement) => {
        const fromName = trip.travelers.find((t) => t.id === settlement.from)?.name || 'Member';
        const toName = trip.travelers.find((t) => t.id === settlement.to)?.name || 'Member';
        const settlementEntry = {
            id: `sim-set-${Date.now()}`,
            title: `${fromName} settled with ${toName}`,
            amount: settlement.amount,
            category: 'Settlement',
            paidBy: settlement.from,
            dayLabel: 'Settlement',
            splitType: 'SETTLEMENT',
            splitDetails: { [settlement.to]: settlement.amount },
        };
        setScenarios((prev) => ({
            ...prev,
            [scenarioId]: {
                ...prev[scenarioId],
                expenses: [settlementEntry, ...prev[scenarioId].expenses],
            },
        }));
        notify(`Recorded settlement: ${fromName} → ${toName}.`);
    };

    const selectedDay = trip.days.find((d) => d.id === selectedDayId) || trip.days[0];
    const allItems = useMemo(() => trip.days.flatMap((d) => d.items.map((item) => ({ ...item, dayLabel: d.label }))), [trip.days]);
    const pinnedStops = useMemo(() => allItems.filter((item) => item.pinned), [allItems]);
    const plannedTotal = useMemo(() => allItems.reduce((sum, i) => sum + (Number(i.estCost) || 0), 0), [allItems]);

    const spendingOnly = useMemo(
        () => trip.expenses.filter((e) => e.category !== 'Settlement' && e.splitType !== 'SETTLEMENT'),
        [trip.expenses]
    );
    const totalSpent = useMemo(() => spendingOnly.reduce((sum, e) => sum + Number(e.amount || 0), 0), [spendingOnly]);
    const remaining = trip.budget - totalSpent;
    const isOver = remaining < 0;
    const budgetPct = Math.min(100, Math.round((totalSpent / trip.budget) * 100));

    const categoryBreakdown = useMemo(() => {
        const totals = {};
        spendingOnly.forEach((exp) => {
            totals[exp.category] = (totals[exp.category] || 0) + Number(exp.amount || 0);
        });
        return Object.entries(totals).sort((a, b) => b[1] - a[1]);
    }, [spendingOnly]);

    const { balances, spending } = useMemo(
        () => calculateTripBalances(trip.expenses, trip.travelers, trip.travelers[0].id),
        [trip.expenses, trip.travelers]
    );
    const settlements = useMemo(() => calculateSettlements(balances), [balances]);

    const focusedStop = pinnedStops.find((s) => s.id === focusedPinId) || pinnedStops[0] || null;
    const totalRouteKm = useMemo(() => {
        let total = 0;
        for (let i = 1; i < pinnedStops.length; i++) {
            total += calcLegKm(pinnedStops[i - 1], pinnedStops[i]);
        }
        return Math.round(total * 10) / 10;
    }, [pinnedStops]);

    const isHighlighted = (targetId) => tourActive && currentStep?.id === targetId;
    const isSpotlightOpen = tourActive || showFinishCard;
    const isBudgetSharp = tourActive && (currentStep?.id === 'workspace' || currentStep?.id === 'expenses');
    const spotlightClass = (targetId) =>
        isHighlighted(targetId)
            ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface shadow-lg relative z-30 transition-all duration-200'
            : 'transition-all duration-200';

    const travelerById = (id) => trip.travelers.find((t) => t.id === id) || trip.travelers[0];

    const workspaceTabs = [
        { id: 'itinerary', label: 'Itinerary', icon: Calendar, meta: `${allItems.length}` },
        { id: 'map', label: 'Map', icon: MapPin, meta: `${pinnedStops.length}` },
        { id: 'expenses', label: 'Expenses', icon: Receipt, meta: `${spendingOnly.length}` },
        { id: 'group', label: 'Group', icon: Users, meta: `${trip.travelers.length}` },
    ];

    return (
        <section
            id="product-tour"
            aria-label="Interactive TravelCFO workspace simulator"
            className="scroll-mt-6 space-y-4 outline-none"
        >
            {/* Full-Page Backdrop Blur while the guided tour or finish modal is active */}
            <AnimatePresence>
                {isSpotlightOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        onClick={() => {
                            setTourActive(false);
                            setShowFinishCard(false);
                        }}
                        aria-hidden="true"
                        className="fixed inset-0 z-[60] bg-black/35 dark:bg-black/60 backdrop-blur-[4px]"
                    />
                )}
            </AnimatePresence>

            {/* Section Heading */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-ink">
                        Interactive Walkthrough
                    </p>
                    <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight mt-1">
                        Try the real trip workspace before you sign up.
                    </h2>
                    <p className="text-sm text-ink-muted mt-1 max-w-2xl">
                        Step through itinerary planning, route pins, live expense splits, and settlements inside a working sandbox.
                    </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={handleResetDemo}
                        className="btn-secondary min-h-9 px-3.5 py-1.5 text-xs"
                    >
                        <RotateCcw size={13} strokeWidth={2} />
                        <span>Reset</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleReplay}
                        className="btn-primary min-h-9 px-4 py-1.5 text-xs"
                    >
                        <Play size={13} strokeWidth={2} />
                        <span>{tourActive ? 'Restart guide' : 'Start guided tour'}</span>
                    </button>
                </div>
            </div>

            {/* Step Navigation Strip */}
            <div className={`bg-surface border border-line rounded-2xl p-3 space-y-2.5 transition-shadow ${isSpotlightOpen ? 'relative z-[70] shadow-xl' : ''}`}>
                <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-ink inline-flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-accent" />
                        {tourActive ? (
                            <span>Step {stepIndex + 1} of {TOUR_STEPS.length}: {currentStep.title}</span>
                        ) : showFinishCard ? (
                            <span>Walkthrough complete — ready to start your own trip</span>
                        ) : (
                            <span>Free exploration mode — click any tab or resume guide</span>
                        )}
                    </span>
                    <span className="font-mono text-[11px] text-ink-muted tabular-nums shrink-0">
                        {Math.round(((tourActive ? stepIndex + 1 : showFinishCard ? TOUR_STEPS.length : stepIndex + 1) / TOUR_STEPS.length) * 100)}%
                    </span>
                </div>
                <div className="h-1.5 w-full bg-surface-muted rounded-full overflow-hidden">
                    <div
                        className="h-full bg-primary rounded-full transition-all duration-300"
                        style={{
                            width: `${((showFinishCard ? TOUR_STEPS.length : stepIndex + 1) / TOUR_STEPS.length) * 100}%`,
                        }}
                    />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5">
                    {TOUR_STEPS.map((step, idx) => {
                        const isActive = tourActive && idx === stepIndex;
                        const isDone = showFinishCard || idx < stepIndex;
                        return (
                            <button
                                key={step.id}
                                type="button"
                                onClick={() => goToStep(idx)}
                                className={`min-h-8 px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors inline-flex items-center gap-1.5 shrink-0 ${
                                    isActive
                                        ? 'bg-primary text-white border-primary'
                                        : isDone
                                          ? 'bg-secondary-soft text-secondary-ink border-transparent'
                                          : 'bg-surface-soft text-ink-muted border-line hover:text-ink'
                                }`}
                            >
                                <span className="font-mono text-[10px] tabular-nums">
                                    {isDone && !isActive ? <Check size={11} strokeWidth={2.5} /> : idx + 1}
                                </span>
                                <span>{step.shortLabel}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Simulator Application Shell */}
            <div className={`relative bg-app border border-line rounded-2xl overflow-hidden transition-shadow ${isSpotlightOpen ? 'z-[70] shadow-2xl' : 'shadow-sm'}`}>
                {/* Inner Workspace Blur Overlay — dims & blurs non-highlighted simulator areas */}
                <AnimatePresence>
                    {tourActive && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            aria-hidden="true"
                            className="absolute inset-0 z-10 bg-app/50 dark:bg-black/45 backdrop-blur-[3px]"
                        />
                    )}
                </AnimatePresence>

                {/* Browser-style Simulator Top Bar */}
                <div
                    className={`bg-surface border-b border-line px-4 sm:px-5 py-3 flex items-center justify-between gap-3 flex-wrap ${spotlightClass('workspace')}`}
                >
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="hidden sm:flex items-center gap-1.5 shrink-0" aria-hidden="true">
                            <span className="w-2.5 h-2.5 rounded-full bg-surface-muted border border-line" />
                            <span className="w-2.5 h-2.5 rounded-full bg-surface-muted border border-line" />
                            <span className="w-2.5 h-2.5 rounded-full bg-surface-muted border border-line" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-sm sm:text-base font-bold text-ink tracking-tight truncate">
                                    {trip.name}
                                </h3>
                                <span className="px-2 py-0.5 rounded-full bg-primary-soft text-primary-ink text-[10px] font-semibold uppercase tracking-wider shrink-0">
                                    Sandbox
                                </span>
                            </div>
                            <p className="text-[11px] font-mono text-ink-muted tabular-nums truncate">
                                {trip.dateRange} · {trip.travelers.length} travelers · {trip.currency} ledger
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        {/* Sample Trip Switcher */}
                        <div className="flex items-center bg-surface-soft border border-line rounded-full p-0.5">
                            {Object.values(scenarios).map((item) => {
                                const active = item.id === scenarioId;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => handleSwitchScenario(item.id)}
                                        className={`min-h-7 px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors ${
                                            active
                                                ? 'bg-surface text-ink shadow-sm border border-line'
                                                : 'text-ink-muted hover:text-ink border border-transparent'
                                        }`}
                                    >
                                        {item.label}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Share / Export / Complete controls (Step 6 highlight) */}
                        <div className={`flex items-center gap-1.5 rounded-full p-0.5 ${spotlightClass('share')}`}>
                            <button
                                type="button"
                                onClick={() => notify('Share link copied (demo preview).')}
                                className="min-h-8 px-2.5 rounded-full border border-line bg-surface text-ink-muted hover:text-ink text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                                title="Share trip"
                            >
                                <Share2 size={13} strokeWidth={1.85} />
                                <span className="hidden md:inline">Share</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => notify('PDF report ready after sign-in.')}
                                className="min-h-8 px-2.5 rounded-full border border-line bg-surface text-ink-muted hover:text-ink text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                                title="Export PDF"
                            >
                                <FileDown size={13} strokeWidth={1.85} />
                                <span className="hidden md:inline">PDF</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => notify('Complete locks the trip as read-only.')}
                                className="min-h-8 px-2.5 rounded-full bg-secondary-soft text-secondary-ink text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                                title="Mark complete"
                            >
                                <CheckCircle2 size={13} strokeWidth={2} />
                                <span className="hidden md:inline">Complete</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Contextual Guided Coachmark Tooltip Bar (inline-anchored, never clips or blocks UI) */}
                <AnimatePresence mode="wait">
                    {tourActive && (
                        <motion.div
                            key={currentStep.id}
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.18 }}
                            role="dialog"
                            aria-live="polite"
                            aria-label={`Tour step ${stepIndex + 1}: ${currentStep.title}`}
                            className="relative z-30 bg-primary text-white px-4 sm:px-5 py-3.5 border-b border-primary-hover flex flex-col md:flex-row md:items-center justify-between gap-3"
                        >
                            <div className="flex items-start gap-3 min-w-0">
                                <span className="w-7 h-7 rounded-full bg-white/15 text-white font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                                    {stepIndex + 1}
                                </span>
                                <div className="min-w-0 space-y-0.5">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-[10px] font-mono uppercase tracking-widest text-white/75">
                                            Guide · Step {stepIndex + 1} of {TOUR_STEPS.length}
                                        </span>
                                        <span className="text-xs font-bold text-white">
                                            {currentStep.title}
                                        </span>
                                    </div>
                                    <p className="text-xs text-white/85 leading-relaxed max-w-3xl">
                                        {currentStep.description}
                                        {currentStep.hint && (
                                            <span className="ml-1.5 font-semibold text-white">
                                                {currentStep.hint}
                                            </span>
                                        )}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 justify-end">
                                <button
                                    type="button"
                                    onClick={() => setTourActive(false)}
                                    className="min-h-9 px-3 rounded-full text-xs font-semibold text-white/80 hover:text-white hover:bg-white/10 transition-colors"
                                >
                                    Skip
                                </button>
                                <button
                                    type="button"
                                    onClick={handleBack}
                                    disabled={isFirstStep}
                                    className="min-h-9 px-3.5 rounded-full border border-white/25 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1"
                                >
                                    <ArrowLeft size={13} />
                                    <span>Back</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={handleNext}
                                    className="min-h-9 px-4 rounded-full bg-white text-[#00355F] hover:bg-white/90 text-xs font-bold transition-colors inline-flex items-center gap-1.5"
                                >
                                    <span>{isLastStep ? 'Finish' : 'Next'}</span>
                                    <ArrowRight size={13} strokeWidth={2.2} />
                                </button>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Live Toast Feedback */}
                <AnimatePresence>
                    {feedbackToast && (
                        <motion.div
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            className="relative z-30 bg-secondary-soft border-b border-line px-4 sm:px-5 py-2 text-xs font-semibold text-secondary-ink flex items-center gap-2"
                        >
                            <Check size={14} strokeWidth={2.5} />
                            <span>{feedbackToast}</span>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Simulator Body: 8/4 Desktop Layout matching real TripDetail.jsx */}
                <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    {/* Main Workspace Column */}
                    <div className="lg:col-span-8 space-y-4 min-w-0">
                        {/* Workspace Tab Switcher */}
                        <div className="bg-surface border border-line rounded-xl p-1 grid grid-cols-4 gap-1">
                            {workspaceTabs.map((tab) => {
                                const Icon = tab.icon;
                                const active = activeTab === tab.id;
                                return (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setActiveTab(tab.id)}
                                        className={`min-h-10 px-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                                            active
                                                ? 'bg-primary text-white'
                                                : 'text-ink-muted hover:text-ink hover:bg-surface-soft'
                                        }`}
                                    >
                                        <Icon size={14} strokeWidth={1.85} />
                                        <span className="hidden sm:inline">{tab.label}</span>
                                        <span
                                            className={`font-mono text-[10px] tabular-nums px-1.5 py-0.5 rounded-full ${
                                                active ? 'bg-white/20 text-white' : 'bg-surface-soft text-ink-muted'
                                            }`}
                                        >
                                            {tab.meta}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* TAB: ITINERARY */}
                        {activeTab === 'itinerary' && (
                            <div className={`bg-surface border border-line rounded-2xl p-4 sm:p-5 space-y-4 ${spotlightClass('itinerary')}`}>
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
                                        {trip.days.map((day) => {
                                            const active = day.id === selectedDay.id;
                                            return (
                                                <button
                                                    key={day.id}
                                                    type="button"
                                                    onClick={() => setSelectedDayId(day.id)}
                                                    className={`min-h-9 px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors ${
                                                        active
                                                            ? 'bg-primary-soft text-primary-ink border-primary/30'
                                                            : 'bg-surface-soft text-ink-muted border-line hover:text-ink'
                                                    }`}
                                                >
                                                    {day.label} · {day.date}
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setShowAddActivity((v) => !v)}
                                        className="btn-primary min-h-9 px-3.5 py-1.5 text-xs shrink-0"
                                    >
                                        {showAddActivity ? <X size={13} /> : <Plus size={13} strokeWidth={2.2} />}
                                        <span>{showAddActivity ? 'Cancel' : 'Add stop'}</span>
                                    </button>
                                </div>

                                <div className="flex items-baseline justify-between gap-2 border-b border-line pb-2.5">
                                    <div>
                                        <p className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                                            {selectedDay.label} Plan
                                        </p>
                                        <h4 className="text-base font-bold text-ink tracking-tight">
                                            {selectedDay.title}
                                        </h4>
                                    </div>
                                    <span className="text-xs font-mono text-ink-muted tabular-nums">
                                        {selectedDay.items.length} {selectedDay.items.length === 1 ? 'stop' : 'stops'}
                                    </span>
                                </div>

                                {showAddActivity && (
                                    <form
                                        onSubmit={handleAddActivity}
                                        className="bg-surface-soft border border-line rounded-xl p-3.5 space-y-3"
                                    >
                                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                            <input
                                                type="text"
                                                required
                                                value={activityForm.title}
                                                onChange={(e) => setActivityForm((p) => ({ ...p, title: e.target.value }))}
                                                placeholder="Activity (e.g., Baga Beach kayak)"
                                                className="input-field min-h-9 py-1.5 text-xs sm:col-span-6 bg-surface"
                                            />
                                            <input
                                                type="time"
                                                value={activityForm.time}
                                                onChange={(e) => setActivityForm((p) => ({ ...p, time: e.target.value }))}
                                                className="input-field min-h-9 py-1.5 text-xs sm:col-span-3 bg-surface font-mono"
                                            />
                                            <input
                                                type="number"
                                                min="0"
                                                value={activityForm.estCost}
                                                onChange={(e) => setActivityForm((p) => ({ ...p, estCost: e.target.value }))}
                                                placeholder={`Est. ${trip.currency}`}
                                                className="input-field min-h-9 py-1.5 text-xs sm:col-span-3 bg-surface font-mono"
                                            />
                                        </div>
                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <select
                                                    value={activityForm.category}
                                                    onChange={(e) => setActivityForm((p) => ({ ...p, category: e.target.value }))}
                                                    className="min-h-8 bg-surface border border-line rounded-full px-3 py-1 text-xs font-semibold text-ink outline-none"
                                                >
                                                    {CATEGORIES.map((c) => (
                                                        <option key={c.name} value={c.name}>{c.name}</option>
                                                    ))}
                                                </select>
                                                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={activityForm.pinned}
                                                        onChange={(e) => setActivityForm((p) => ({ ...p, pinned: e.target.checked }))}
                                                        className="rounded border-line accent-[#00355F]"
                                                    />
                                                    <span>Pin to route map</span>
                                                </label>
                                            </div>
                                            <button type="submit" className="btn-primary min-h-8 px-4 py-1 text-xs">
                                                Save to {selectedDay.label}
                                            </button>
                                        </div>
                                    </form>
                                )}

                                {/* Timeline */}
                                <div className="itinerary-timeline pt-1">
                                    {selectedDay.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="relative bg-surface-soft/60 border border-line rounded-xl p-3 flex items-center justify-between gap-3 hover:border-line-strong transition-colors"
                                        >
                                            <span
                                                className="absolute -left-[25px] top-4 w-3 h-3 rounded-full border-2 border-surface"
                                                style={{ backgroundColor: CATEGORY_COLOR_MAP[item.category] || '#475569' }}
                                            />
                                            <div className="min-w-0 space-y-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="timeline-time">{item.time}</span>
                                                    <span className="text-[11px] font-semibold text-ink-muted">
                                                        {item.category}
                                                    </span>
                                                    {item.pinned && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setFocusedPinId(item.id);
                                                                setActiveTab('map');
                                                            }}
                                                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-primary-ink hover:underline"
                                                        >
                                                            <MapPin size={10} />
                                                            <span>{item.location}</span>
                                                        </button>
                                                    )}
                                                </div>
                                                <p className="text-sm font-semibold text-ink truncate">
                                                    {item.title}
                                                </p>
                                            </div>
                                            <span className="text-xs font-mono font-bold text-ink tabular-nums shrink-0">
                                                {item.estCost > 0 ? formatMoney(trip.currency, item.estCost) : 'Free'}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* TAB: MAP (Interactive Schematic Route Map — zero external tile dependency) */}
                        {activeTab === 'map' && (
                            <div className={`bg-surface border border-line rounded-2xl p-4 sm:p-5 space-y-4 ${spotlightClass('map')}`}>
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div>
                                        <p className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                                            Interactive Route Preview
                                        </p>
                                        <h4 className="text-base font-bold text-ink tracking-tight">
                                            {trip.destination}
                                        </h4>
                                    </div>
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-soft text-secondary-ink text-xs font-mono font-semibold tabular-nums">
                                        <Route size={13} />
                                        {pinnedStops.length} pins · {totalRouteKm} km
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                                    {/* Schematic Interactive Canvas */}
                                    <div className="md:col-span-7 relative h-72 rounded-xl border border-line bg-surface-soft overflow-hidden">
                                        {/* Subtle grid + topographic contour SVG */}
                                        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                                            <defs>
                                                <pattern id="tour-map-grid" width="12.5" height="12.5" patternUnits="userSpaceOnUse">
                                                    <path d="M 12.5 0 L 0 0 0 12.5" fill="none" stroke="currentColor" strokeWidth="0.25" className="text-line-strong opacity-60" />
                                                </pattern>
                                            </defs>
                                            <rect width="100" height="100" fill="url(#tour-map-grid)" />
                                            <path d="M -5 76 Q 22 68 40 78 T 105 64 L 105 105 L -5 105 Z" className="fill-primary-soft/60" />
                                            <path d="M 0 28 Q 32 18 58 34 T 100 22" fill="none" stroke="currentColor" strokeWidth="0.7" className="text-line-strong opacity-50" />
                                            <path d="M 18 0 Q 28 45 20 100" fill="none" stroke="currentColor" strokeWidth="0.6" className="text-line-strong opacity-40" />
                                            {pinnedStops.length >= 2 && (
                                                <polyline
                                                    fill="none"
                                                    stroke="#00355F"
                                                    strokeWidth="1.2"
                                                    strokeDasharray="2.2 1.8"
                                                    points={pinnedStops.map((s) => `${s.x},${s.y}`).join(' ')}
                                                />
                                            )}
                                        </svg>

                                        {/* Numbered Interactive Pins */}
                                        {pinnedStops.map((stop, idx) => {
                                            const active = focusedStop?.id === stop.id;
                                            return (
                                                <button
                                                    key={stop.id}
                                                    type="button"
                                                    onClick={() => setFocusedPinId(stop.id)}
                                                    style={{ left: `${stop.x}%`, top: `${stop.y}%` }}
                                                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full font-mono font-bold flex items-center justify-center border-2 border-white shadow-md transition-transform ${
                                                        active
                                                            ? 'w-9 h-9 text-xs bg-accent text-white scale-110 z-20 ring-4 ring-accent/25'
                                                            : 'w-7 h-7 text-[11px] bg-primary text-white hover:scale-110 z-10'
                                                    }`}
                                                    title={`${idx + 1}. ${stop.title}`}
                                                >
                                                    {idx + 1}
                                                </button>
                                            );
                                        })}

                                        {/* Focused Stop Card */}
                                        {focusedStop && (
                                            <div className="absolute bottom-2.5 inset-x-2.5 bg-surface/95 backdrop-blur-sm border border-line rounded-xl px-3 py-2 flex items-center justify-between gap-2 z-30">
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-mono uppercase tracking-wider text-primary-ink">
                                                        {focusedStop.dayLabel} · {focusedStop.time}
                                                    </p>
                                                    <p className="text-xs font-bold text-ink truncate">
                                                        {focusedStop.title}
                                                    </p>
                                                </div>
                                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary-ink shrink-0">
                                                    <Navigation size={11} />
                                                    <span>Route</span>
                                                </span>
                                            </div>
                                        )}

                                        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface/90 border border-line text-[10px] font-medium text-ink-muted">
                                            <Compass size={11} className="text-primary-ink" />
                                            Interactive schematic (live Leaflet map inside app)
                                        </span>
                                    </div>

                                    {/* Synced Stop List */}
                                    <div className="md:col-span-5 bg-surface-soft border border-line rounded-xl divide-y divide-line overflow-y-auto max-h-72">
                                        {pinnedStops.map((stop, idx) => {
                                            const active = focusedStop?.id === stop.id;
                                            const legKm = idx > 0 ? calcLegKm(pinnedStops[idx - 1], stop) : 0;
                                            return (
                                                <button
                                                    key={stop.id}
                                                    type="button"
                                                    onClick={() => setFocusedPinId(stop.id)}
                                                    className={`w-full px-3 py-2.5 text-left flex items-start gap-2.5 transition-colors ${
                                                        active ? 'bg-secondary-soft/50' : 'hover:bg-surface'
                                                    }`}
                                                >
                                                    <span
                                                        className={`w-6 h-6 rounded-full text-white text-[11px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                                                            active ? 'bg-accent' : 'bg-primary'
                                                        }`}
                                                    >
                                                        {idx + 1}
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-semibold text-ink truncate">{stop.title}</p>
                                                        <p className="text-[10px] font-mono text-ink-muted tabular-nums truncate">
                                                            {stop.dayLabel} · {stop.time}{legKm > 0 ? ` · +${legKm} km` : ''}
                                                        </p>
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* TAB: EXPENSES */}
                        {activeTab === 'expenses' && (
                            <div className={`bg-surface border border-line rounded-2xl p-4 sm:p-5 space-y-4 ${spotlightClass('expenses')}`}>
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div>
                                        <p className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                                            Actual Trip Spend
                                        </p>
                                        <h4 className="text-base font-bold text-ink tracking-tight">
                                            Shared Expense Ledger
                                        </h4>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowAddExpense((v) => !v)}
                                        className="btn-primary min-h-9 px-3.5 py-1.5 text-xs shrink-0"
                                    >
                                        {showAddExpense ? <X size={13} /> : <Plus size={13} strokeWidth={2.2} />}
                                        <span>{showAddExpense ? 'Cancel' : 'Log expense'}</span>
                                    </button>
                                </div>

                                {showAddExpense && (
                                    <form
                                        onSubmit={handleAddExpense}
                                        className="bg-surface-soft border border-line rounded-xl p-3.5 space-y-3"
                                    >
                                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                            <input
                                                type="text"
                                                required
                                                value={expenseForm.title}
                                                onChange={(e) => setExpenseForm((p) => ({ ...p, title: e.target.value }))}
                                                placeholder="What did you pay for?"
                                                className="input-field min-h-9 py-1.5 text-xs sm:col-span-6 bg-surface"
                                            />
                                            <input
                                                type="number"
                                                required
                                                min="1"
                                                value={expenseForm.amount}
                                                onChange={(e) => setExpenseForm((p) => ({ ...p, amount: e.target.value }))}
                                                placeholder={`Amount (${trip.currency})`}
                                                className="input-field min-h-9 py-1.5 text-xs sm:col-span-3 bg-surface font-mono"
                                            />
                                            <select
                                                value={expenseForm.category}
                                                onChange={(e) => setExpenseForm((p) => ({ ...p, category: e.target.value }))}
                                                className="input-field min-h-9 py-1.5 text-xs sm:col-span-3 bg-surface"
                                            >
                                                {CATEGORIES.map((c) => (
                                                    <option key={c.name} value={c.name}>{c.name}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="flex items-center justify-between gap-2 flex-wrap">
                                            <div className="flex items-center gap-2 text-xs text-ink-muted">
                                                <span>Paid by</span>
                                                <select
                                                    value={expenseForm.paidBy}
                                                    onChange={(e) => setExpenseForm((p) => ({ ...p, paidBy: e.target.value }))}
                                                    className="min-h-8 bg-surface border border-line rounded-full px-3 py-1 text-xs font-semibold text-ink outline-none"
                                                >
                                                    {trip.travelers.map((t) => (
                                                        <option key={t.id} value={t.id}>{t.name}</option>
                                                    ))}
                                                </select>
                                                <span className="hidden sm:inline">· split equally ({trip.travelers.length})</span>
                                            </div>
                                            <button type="submit" className="btn-primary min-h-8 px-4 py-1 text-xs">
                                                Add &amp; split
                                            </button>
                                        </div>
                                    </form>
                                )}

                                <div className="divide-y divide-line border border-line rounded-xl overflow-hidden">
                                    {trip.expenses.map((exp) => {
                                        const payer = travelerById(exp.paidBy);
                                        const isSettlement = exp.category === 'Settlement';
                                        return (
                                            <div
                                                key={exp.id}
                                                className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-surface hover:bg-surface-soft/50 transition-colors"
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <span
                                                        className="w-2.5 h-2.5 rounded-full shrink-0"
                                                        style={{ backgroundColor: CATEGORY_COLOR_MAP[exp.category] || '#475569' }}
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-semibold text-ink truncate">{exp.title}</p>
                                                        <p className="text-[11px] text-ink-muted truncate">
                                                            {isSettlement
                                                                ? 'Settlement transfer'
                                                                : `${payer.name} paid · ${exp.dayLabel} · split ${trip.travelers.length}`}
                                                        </p>
                                                    </div>
                                                </div>
                                                <span
                                                    className={`text-sm font-mono font-bold tabular-nums shrink-0 ${
                                                        isSettlement ? 'text-secondary-ink' : 'text-ink'
                                                    }`}
                                                >
                                                    {isSettlement ? '' : '-'}{formatMoney(trip.currency, exp.amount)}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* TAB: GROUP & SETTLEMENTS */}
                        {activeTab === 'group' && (
                            <div className={`bg-surface border border-line rounded-2xl p-4 sm:p-5 space-y-4 ${spotlightClass('group')}`}>
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                    <div>
                                        <p className="text-[11px] font-mono uppercase tracking-wider text-ink-muted">
                                            Live Balance Engine
                                        </p>
                                        <h4 className="text-base font-bold text-ink tracking-tight">
                                            Members &amp; Simplified Settlements
                                        </h4>
                                    </div>
                                    <span className="text-[11px] font-mono text-ink-muted tabular-nums">
                                        {settlements.length} {settlements.length === 1 ? 'transfer' : 'transfers'} needed
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                    {trip.travelers.map((t) => {
                                        const net = balances[t.id] || 0;
                                        const paid = spending[t.id] || 0;
                                        const isPositive = net > 1;
                                        const isNegative = net < -1;
                                        return (
                                            <div
                                                key={t.id}
                                                className="border border-line bg-surface-soft/50 rounded-xl p-3 flex items-center justify-between gap-2"
                                            >
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                    <span className="w-8 h-8 rounded-full bg-primary-soft text-primary-ink text-xs font-bold flex items-center justify-center shrink-0">
                                                        {t.initials}
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-semibold text-ink truncate">{t.name}</p>
                                                        <p className="text-[10px] font-mono text-ink-muted tabular-nums">
                                                            Paid {formatMoney(trip.currency, paid)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <span
                                                    className={`text-xs font-mono font-bold tabular-nums px-2 py-0.5 rounded-full shrink-0 ${
                                                        isPositive
                                                            ? 'bg-secondary-soft text-secondary-ink'
                                                            : isNegative
                                                              ? 'bg-danger-soft text-danger-ink'
                                                              : 'bg-surface-muted text-ink-muted'
                                                    }`}
                                                >
                                                    {isPositive
                                                        ? `+${formatMoney(trip.currency, net)}`
                                                        : isNegative
                                                          ? `-${formatMoney(trip.currency, net)}`
                                                          : 'Settled'}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="border-t border-line pt-3 space-y-2">
                                    <p className="text-xs font-bold text-ink">Suggested settlements</p>
                                    {settlements.length === 0 ? (
                                        <div className="bg-secondary-soft/60 border border-line rounded-xl p-3 text-xs font-semibold text-secondary-ink flex items-center gap-2">
                                            <CheckCircle2 size={15} />
                                            <span>Everyone is completely settled up.</span>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {settlements.map((s, idx) => {
                                                const from = travelerById(s.from);
                                                const to = travelerById(s.to);
                                                return (
                                                    <div
                                                        key={`${s.from}-${s.to}-${idx}`}
                                                        className="border border-line bg-surface-soft/50 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap"
                                                    >
                                                        <span className="text-xs text-ink font-medium">
                                                            <strong className="font-semibold">{from.name}</strong> pays{' '}
                                                            <strong className="font-semibold">{to.name}</strong>{' '}
                                                            <span className="font-mono font-bold tabular-nums text-primary-ink">
                                                                {formatMoney(trip.currency, s.amount)}
                                                            </span>
                                                        </span>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleMarkSettled(s)}
                                                            className="min-h-7 px-3 rounded-full bg-surface border border-line hover:border-primary text-[11px] font-semibold text-primary-ink transition-colors"
                                                        >
                                                            Mark settled
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Right Sticky Trip Summary Panel (always visible so users watch live totals react) */}
                    <aside className="lg:col-span-4 space-y-4 min-w-0">
                        <div className={`bg-surface border border-line rounded-2xl p-4 space-y-3.5 transition-all duration-200 ${isBudgetSharp ? 'relative z-30 ring-1 ring-accent/50 shadow-md' : ''}`}>
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="text-[10px] font-mono uppercase tracking-wider text-ink-muted">
                                        Live Budget Meter
                                    </p>
                                    <p className="text-2xl font-mono font-bold text-ink tabular-nums mt-0.5">
                                        {formatMoney(trip.currency, totalSpent)}
                                    </p>
                                </div>
                                <span
                                    className={`px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold tabular-nums shrink-0 ${
                                        isOver
                                            ? 'bg-danger-soft text-danger-ink'
                                            : 'bg-secondary-soft text-secondary-ink'
                                    }`}
                                >
                                    {isOver
                                        ? `Over ${formatMoney(trip.currency, remaining)}`
                                        : `${formatMoney(trip.currency, remaining)} left`}
                                </span>
                            </div>

                            <div className="space-y-1.5">
                                <div className="h-2.5 w-full bg-surface-muted rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-300 ${
                                            isOver ? 'bg-danger' : 'bg-primary'
                                        }`}
                                        style={{ width: `${budgetPct}%` }}
                                    />
                                </div>
                                <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted tabular-nums">
                                    <span>{budgetPct}% used</span>
                                    <span>Cap {formatMoney(trip.currency, trip.budget)}</span>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line">
                                <div className="bg-surface-soft rounded-xl p-2.5">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                                        Planned
                                    </p>
                                    <p className="text-sm font-mono font-bold text-ink tabular-nums mt-0.5">
                                        {formatMoney(trip.currency, plannedTotal)}
                                    </p>
                                </div>
                                <div className="bg-surface-soft rounded-xl p-2.5">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                                        Pinned stops
                                    </p>
                                    <p className="text-sm font-mono font-bold text-ink tabular-nums mt-0.5">
                                        {pinnedStops.length}
                                    </p>
                                </div>
                            </div>

                            {/* Category Breakdown */}
                            <div className="pt-2 border-t border-line space-y-2">
                                <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                                    By Category
                                </p>
                                {categoryBreakdown.map(([cat, amount]) => {
                                    const share = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;
                                    return (
                                        <div key={cat} className="space-y-1">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="inline-flex items-center gap-1.5 text-ink font-medium">
                                                    <span
                                                        className="w-2 h-2 rounded-full"
                                                        style={{ backgroundColor: CATEGORY_COLOR_MAP[cat] || '#475569' }}
                                                    />
                                                    {cat}
                                                </span>
                                                <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                                                    {formatMoney(trip.currency, amount)} ({share}%)
                                                </span>
                                            </div>
                                            <div className="h-1.5 bg-surface-soft rounded-full overflow-hidden">
                                                <div
                                                    className="h-full rounded-full transition-all duration-300"
                                                    style={{
                                                        width: `${share}%`,
                                                        backgroundColor: CATEGORY_COLOR_MAP[cat] || '#475569',
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Quick Jump Hint */}
                        {!tourActive && !showFinishCard && (
                            <div className="bg-primary-soft border border-line rounded-2xl p-4 space-y-2.5">
                                <p className="text-xs font-bold text-primary-ink">Ready for your real trip?</p>
                                <p className="text-xs text-ink-muted leading-relaxed">
                                    Create a free account to sync trips in real time, invite friends, and access interactive Leaflet maps.
                                </p>
                                <div className="flex items-center gap-2 pt-0.5">
                                    <button
                                        type="button"
                                        onClick={() => onOpenAuth(true)}
                                        className="btn-primary min-h-9 px-4 py-1.5 text-xs flex-1"
                                    >
                                        Create account
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onOpenAuth(false)}
                                        className="btn-secondary min-h-9 px-3.5 py-1.5 text-xs"
                                    >
                                        Sign in
                                    </button>
                                </div>
                            </div>
                        )}
                    </aside>
                </div>

                {/* Finish Overlay Card with Create Account / Log In CTAs */}
                <AnimatePresence>
                    {showFinishCard && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 z-40 bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
                        >
                            <motion.div
                                initial={{ opacity: 0, scale: 0.96, y: 8 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.96 }}
                                transition={{ duration: 0.2 }}
                                role="dialog"
                                aria-modal="true"
                                aria-label="Tour complete"
                                className="w-full max-w-md bg-surface border border-line rounded-2xl p-6 text-center space-y-5 shadow-xl"
                            >
                                <div className="w-12 h-12 rounded-2xl bg-secondary-soft text-secondary-ink flex items-center justify-center mx-auto">
                                    <Sparkles size={22} strokeWidth={2} />
                                </div>
                                <div className="space-y-1.5">
                                    <p className="text-[11px] font-mono uppercase tracking-widest text-primary-ink font-semibold">
                                        Walkthrough Complete
                                    </p>
                                    <h3 className="text-xl font-bold text-ink tracking-tight">
                                        You know how TravelCFO works.
                                    </h3>
                                    <p className="text-sm text-ink-muted leading-relaxed">
                                        Create a free account to build your own itinerary, invite travelers, and track real expenses—or sign in to continue.
                                    </p>
                                </div>

                                <div className="space-y-2.5 pt-1">
                                    <button
                                        type="button"
                                        onClick={() => onOpenAuth(true)}
                                        className="btn-primary w-full min-h-11 text-sm"
                                    >
                                        <span>Create free account</span>
                                        <ArrowRight size={16} strokeWidth={2} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => onOpenAuth(false)}
                                        className="btn-secondary w-full min-h-11 text-sm"
                                    >
                                        Sign in to existing account
                                    </button>
                                </div>

                                <div className="flex items-center justify-center gap-4 pt-1 text-xs font-semibold text-ink-muted">
                                    <button
                                        type="button"
                                        onClick={() => setShowFinishCard(false)}
                                        className="hover:text-ink transition-colors"
                                    >
                                        Keep exploring sandbox
                                    </button>
                                    <span className="text-line-strong">·</span>
                                    <button
                                        type="button"
                                        onClick={handleReplay}
                                        className="hover:text-primary-ink transition-colors"
                                    >
                                        Replay guide
                                    </button>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </section>
    );
};

export default InteractiveProductTour;
