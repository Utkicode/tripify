import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
    Menu,
    X,
    Receipt,
    Users,
    PieChart,
    FileDown,
    WifiOff,
    Plus,
    RotateCcw,
    ArrowRight
} from 'lucide-react';
import SEO from './common/SEO';
import Auth from './Auth';
import { SITE_URL } from '../constants';

const SAMPLE_TRIPS = {
    goa: {
        id: 'goa',
        label: 'Goa · 4 days',
        title: 'North Goa Split',
        dateRange: 'Oct 15 – Oct 18 · 4 travelers',
        currency: '₹',
        budget: 15000,
        quickAdd: { title: 'Cafe chai & snacks', payer: 'You', amount: 450, time: 'Just now' },
        initialExpenses: [
            { title: 'Villa Anjuna deposit', payer: 'Utkarsh paid · split 4', amount: 6400, time: 'Day 1' },
            { title: 'Scooter rental (4x)', payer: 'Priya paid · split 4', amount: 2400, time: 'Day 1' },
            { title: 'Thalassa dinner', payer: 'Rahul paid · split 4', amount: 3200, time: 'Day 2' },
        ],
    },
    tokyo: {
        id: 'tokyo',
        label: 'Tokyo · 7 days',
        title: 'Japan Rail & Stays',
        dateRange: 'Nov 03 – Nov 09 · 3 travelers',
        currency: '¥',
        budget: 85000,
        quickAdd: { title: '7-Eleven & Suica top-up', payer: 'You', amount: 2800, time: 'Just now' },
        initialExpenses: [
            { title: 'Shinkansen tickets', payer: 'Utkarsh paid · split 3', amount: 42600, time: 'Day 1' },
            { title: 'Shibuya izakaya', payer: 'Priya paid · split 3', amount: 11400, time: 'Day 2' },
        ],
    },
};

const LandingPage = ({ currentView, setCurrentView, isEmbedded = false }) => {
    const [authModal, setAuthModal] = useState({ open: false, isSignUp: false });
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const openAuth = (isSignUp = false) => {
        setAuthModal({ open: true, isSignUp });
    };

    const closeAuth = () => {
        setAuthModal((prev) => ({ ...prev, open: false }));
    };
    const [selectedTripId, setSelectedTripId] = useState('goa');
    const [extraAdded, setExtraAdded] = useState({ goa: [], tokyo: [] });

    const contentMap = {
        'travel-expense-tracker': {
            eyebrow: 'Travel expense tracker',
            title: 'Log it at the table. Settle after you land.',
            desc: 'Tap, pick who paid, done. No mental math or chasing receipts at checkout.',
        },
        'group-trip-planner': {
            eyebrow: 'Group trip planner',
            title: 'Plan together. Zero post-trip spreadsheet math.',
            desc: 'Everyone logs their own expenses. Balances update automatically as you travel.',
        },
        'vacation-budget-app': {
            eyebrow: 'Trip budget ledger',
            title: 'Know what you spent before the flight home.',
            desc: 'Track food, transit, and stays against one clear trip cap in real time.',
        },
        'itinerary-builder': {
            eyebrow: 'Itinerary & budget',
            title: 'Your trip, not a messy group chat.',
            desc: 'Day-by-day plans paired directly with what each booking and stop actually cost.',
        },
    };

    const heroCopy = contentMap[currentView] || {
        eyebrow: 'Group travel ledger',
        title: 'Stop texting who owes what after every trip.',
        desc: 'Set one trip budget, log expenses in seconds, and see exact balances without spreadsheets.',
    };

    const trip = SAMPLE_TRIPS[selectedTripId];
    const addedList = extraAdded[selectedTripId] || [];
    const allExpenses = [...addedList, ...trip.initialExpenses];
    const spent = allExpenses.reduce((sum, item) => sum + item.amount, 0);
    const remaining = trip.budget - spent;
    const isOver = remaining < 0;
    const pct = Math.min(100, Math.round((spent / trip.budget) * 100));

    const handleSimulateAdd = () => {
        setExtraAdded((prev) => ({
            ...prev,
            [selectedTripId]: [
                {
                    title: trip.quickAdd.title,
                    payer: `${trip.quickAdd.payer} paid · demo`,
                    amount: trip.quickAdd.amount,
                    time: trip.quickAdd.time,
                },
                ...(prev[selectedTripId] || []),
            ].slice(0, 3),
        }));
    };

    const handleResetPreview = () => {
        setExtraAdded((prev) => ({ ...prev, [selectedTripId]: [] }));
    };

    const navigateTo = (view) => {
        setMobileMenuOpen(false);
        if (setCurrentView) {
            setCurrentView(view);
            window.scrollTo(0, 0);
        }
    };

    const coreRows = [
        {
            icon: Receipt,
            label: '3-tap expense logging',
            detail: 'Pick an amount, who paid, and equal or custom splits in seconds.',
        },
        {
            icon: Users,
            label: 'Live group balances',
            detail: 'Every member adds their own bills. Who owes whom updates automatically.',
        },
        {
            icon: PieChart,
            label: 'Category pacing',
            detail: 'See whether food, stays, or transport is eating your daily allowance.',
        },
        {
            icon: FileDown,
            label: 'Clean PDF export',
            detail: 'Share a plain settlement breakdown when the trip wraps up.',
        },
        {
            icon: WifiOff,
            label: 'Works offline on the road',
            detail: 'Log a cab or night-market snack without signal and sync later.',
        },
    ];

    const scenarios = [
        {
            tag: 'Friend group',
            copy: 'Six people, four dinners, two cabs, one villa. Nobody has to reconstruct a week of Venmo and UPI screenshots.',
        },
        {
            tag: 'Couples',
            copy: 'Know halfway through Day 3 if accommodation or dining went over cap instead of finding out on your statement.',
        },
        {
            tag: 'Solo trips',
            copy: 'Replace 30 scattered phone notes saying "€12" with one structured currency ledger.',
        },
    ];

    return (
        <div className={isEmbedded ? 'bg-[#F8F9FA] text-[#0F172A] text-left overflow-x-hidden' : 'min-h-screen bg-[#F8F9FA] text-[#0F172A] overflow-x-hidden'}>
            <SEO
                title="TravelCFO — Split trip costs without the awkward spreadsheet"
                description="Create a trip, invite your friends, log expenses as you go. When it's over, everyone knows exactly who owes what."
                canonical={`${SITE_URL}/`}
            />

            <div className={isEmbedded ? 'w-full flex flex-col' : 'max-w-md mx-auto min-h-screen bg-[#F8F9FA] flex flex-col'}>
                {/* Standalone Sticky Header */}
                {!isEmbedded && (
                    <>
                        <header className="sticky top-0 z-40 h-14 bg-[#F8F9FA] border-b border-[#E2E8F0] px-4 flex items-center justify-between">
                            <button
                                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                                className="min-h-11 flex items-center text-left"
                            >
                                <span className="font-bold text-base tracking-tight text-[#0F172A]">
                                    Travel<span className="text-[#0B4F6C]">CFO</span>
                                </span>
                            </button>

                            <div className="flex items-center gap-1">
                                <button
                                    onClick={() => openAuth(false)}
                                    className="min-h-11 px-3 text-sm font-semibold text-[#0B4F6C] hover:text-[#0F172A] transition-colors"
                                >
                                    Sign in
                                </button>
                                <button
                                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                    className="min-h-11 min-w-11 flex items-center justify-center text-[#0F172A]"
                                    aria-label="Toggle menu"
                                >
                                    {mobileMenuOpen ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
                                </button>
                            </div>
                        </header>

                        {mobileMenuOpen && (
                            <nav className="bg-[#F8F9FA] border-b border-[#E2E8F0] px-4 py-2 divide-y divide-[#E2E8F0] text-left">
                                <button onClick={() => navigateTo('features')} className="min-h-11 w-full text-left text-sm font-semibold text-[#0F172A] py-2">
                                    Features
                                </button>
                                <button onClick={() => navigateTo('about')} className="min-h-11 w-full text-left text-sm font-semibold text-[#0F172A] py-2">
                                    About
                                </button>
                                <button onClick={() => navigateTo('protips')} className="min-h-11 w-full text-left text-sm font-semibold text-[#0F172A] py-2">
                                    Pro Tips
                                </button>
                            </nav>
                        )}
                    </>
                )}

                <main className={isEmbedded ? 'flex-1 space-y-6 text-left' : 'flex-1 px-4 pt-6 pb-8 space-y-7 text-left'}>
                    {/* Editorial Left-Aligned Headline */}
                    <motion.section
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.22 }}
                        className="text-left"
                    >
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-2">
                            {heroCopy.eyebrow}
                        </p>
                        <h1 className="text-[32px] leading-[1.08] font-bold text-[#0F172A] tracking-tight mb-3">
                            {heroCopy.title}
                        </h1>
                        <p className="text-sm text-[#475569] leading-relaxed">
                            {heroCopy.desc}
                        </p>
                    </motion.section>

                    {/* Compact Interactive Trip Budget Preview (ONLY White Card) */}
                    <section aria-label="Interactive trip budget preview" className="space-y-3 text-left">
                        {/* Trip Switcher Pills */}
                        <div className="flex items-center gap-2 overflow-x-auto flex-nowrap pb-0.5 scrollbar-hide">
                            {Object.values(SAMPLE_TRIPS).map((item) => {
                                const active = item.id === selectedTripId;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setSelectedTripId(item.id)}
                                        className={`min-h-11 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap border transition-colors shrink-0 ${
                                            active
                                                ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                                                : 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
                                        }`}
                                    >
                                        {item.label}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Single White Summary Card */}
                        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 text-left">
                            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] tabular-nums">
                                        {trip.dateRange}
                                    </p>
                                    <h2 className="text-base font-bold text-[#0F172A] tracking-tight truncate mt-0.5">
                                        {trip.title}
                                    </h2>
                                </div>
                                <span
                                    className={`text-[11px] font-semibold uppercase tracking-wider tabular-nums shrink-0 ${
                                        isOver ? 'text-[#DC2626]' : 'text-[#0B4F6C]'
                                    }`}
                                >
                                    {isOver
                                        ? `Over ${trip.currency}${Math.abs(remaining).toLocaleString()}`
                                        : `${trip.currency}${remaining.toLocaleString()} left`}
                                </span>
                            </div>

                            {/* Budget Figures */}
                            <div className="pt-3 pb-3 border-b border-[#E2E8F0]">
                                <div className="flex items-baseline justify-between gap-2">
                                    <div>
                                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">
                                            Spent so far
                                        </p>
                                        <p className="text-2xl font-bold text-[#0F172A] tracking-tight tabular-nums mt-0.5">
                                            {trip.currency}{spent.toLocaleString()}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">
                                            Trip cap
                                        </p>
                                        <p className="text-sm font-semibold text-[#0F172A] tracking-tight tabular-nums mt-0.5">
                                            {trip.currency}{trip.budget.toLocaleString()}
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-2.5 h-2 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-300 ${
                                            isOver ? 'bg-[#DC2626]' : 'bg-[#0B4F6C]'
                                        }`}
                                        style={{ width: `${pct}%` }}
                                    />
                                </div>
                            </div>

                            {/* Sample Expense Rows */}
                            <div className="divide-y divide-[#E2E8F0]">
                                {allExpenses.slice(0, 3).map((exp, index) => (
                                    <div key={`${exp.title}-${index}`} className="py-2.5 flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-[#0F172A] truncate">{exp.title}</p>
                                            <p className="text-[11px] text-[#475569] tabular-nums truncate">{exp.payer}</p>
                                        </div>
                                        <span className="text-sm font-semibold text-[#0F172A] tracking-tight tabular-nums shrink-0">
                                            -{trip.currency}{exp.amount.toLocaleString()}
                                        </span>
                                    </div>
                                ))}
                            </div>

                            {/* Interactive Demo Controls */}
                            <div className="pt-3 mt-1 border-t border-[#E2E8F0] flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleSimulateAdd}
                                    className="flex-1 min-h-11 px-3 py-2 bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[#E2E8F0] transition-colors tabular-nums"
                                >
                                    <Plus size={14} strokeWidth={1.75} />
                                    <span>Test +{trip.currency}{trip.quickAdd.amount.toLocaleString()}</span>
                                </button>
                                {addedList.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={handleResetPreview}
                                        className="min-h-11 min-w-11 px-3 py-2 bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0] rounded-xl text-xs font-medium flex items-center justify-center hover:text-[#0F172A] transition-colors"
                                        aria-label="Reset preview"
                                    >
                                        <RotateCcw size={14} strokeWidth={1.75} />
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Full-Width Primary CTA */}
                        <button
                            type="button"
                            onClick={() => openAuth(true)}
                            className="w-full min-h-12 px-5 py-3 bg-[#0B4F6C] text-white rounded-xl font-semibold text-base hover:bg-[#083D54] transition-colors flex items-center justify-center gap-2"
                        >
                            <span>Start your first trip</span>
                            <ArrowRight size={18} strokeWidth={1.75} />
                        </button>
                        <p className="text-xs text-[#475569] text-left">
                            Free to use. No credit card required.
                        </p>
                    </section>

                    {/* Core Capabilities — Flat Divider Rows */}
                    <section className="text-left">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-2">
                            Built for real trips
                        </p>
                        <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                            {coreRows.map((row) => (
                                <div key={row.label} className="py-3.5 flex items-start gap-3">
                                    <row.icon size={18} strokeWidth={1.75} className="text-[#0B4F6C] shrink-0 mt-0.5" />
                                    <div className="min-w-0">
                                        <h3 className="text-sm font-semibold text-[#0F172A] tracking-tight">
                                            {row.label}
                                        </h3>
                                        <p className="text-xs text-[#475569] leading-relaxed mt-0.5">
                                            {row.detail}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Travel Scenarios — Flat Rows (No 3-column card grid) */}
                    <section className="text-left">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1">
                            When money gets messy
                        </p>
                        <h2 className="text-lg font-bold text-[#0F172A] tracking-tight mb-3">
                            Made for the moments group chats break down.
                        </h2>
                        <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                            {scenarios.map((item) => (
                                <div key={item.tag} className="py-3.5">
                                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#0B4F6C] mb-1">
                                        {item.tag}
                                    </p>
                                    <p className="text-sm text-[#0F172A] leading-relaxed">
                                        {item.copy}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Bottom CTA */}
                    <section className="pt-1 text-left space-y-3">
                        <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">
                            Ready before your next departure?
                        </h2>
                        <button
                            type="button"
                            onClick={() => openAuth(true)}
                            className="w-full min-h-12 px-5 py-3 bg-[#0B4F6C] text-white rounded-xl font-semibold text-base hover:bg-[#083D54] transition-colors flex items-center justify-center gap-2"
                        >
                            <span>Create free account</span>
                            <ArrowRight size={18} strokeWidth={1.75} />
                        </button>
                    </section>
                </main>

                {/* Standalone Footer */}
                {!isEmbedded && (
                    <footer className="border-t border-[#E2E8F0] px-4 py-6 text-left">
                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-[#475569] mb-2">
                            <button onClick={() => navigateTo('features')} className="min-h-11 inline-flex items-center hover:text-[#0F172A]">
                                Features
                            </button>
                            <button onClick={() => navigateTo('about')} className="min-h-11 inline-flex items-center hover:text-[#0F172A]">
                                About
                            </button>
                            <button onClick={() => navigateTo('protips')} className="min-h-11 inline-flex items-center hover:text-[#0F172A]">
                                Pro Tips
                            </button>
                            <button onClick={() => navigateTo('privacy')} className="min-h-11 inline-flex items-center hover:text-[#0F172A]">
                                Privacy
                            </button>
                            <button onClick={() => navigateTo('terms')} className="min-h-11 inline-flex items-center hover:text-[#0F172A]">
                                Terms
                            </button>
                        </div>
                        <p className="text-[11px] uppercase tracking-wider text-[#475569] tabular-nums">
                            © {new Date().getFullYear()} TravelCFO
                        </p>
                    </footer>
                )}
            </div>

            {/* Auth Bottom Sheet */}
            <AnimatePresence>
                {authModal.open && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-[#0F172A]/50"
                        onClick={closeAuth}
                    >
                        <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-md">
                            <Auth
                                isModal={true}
                                initialIsSignUp={authModal.isSignUp}
                                onClose={closeAuth}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default LandingPage;
