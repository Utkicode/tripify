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
    Play,
    ArrowRight,
    Wallet,
    Sparkles,
} from 'lucide-react';
import SEO from './common/SEO';
import Auth from './Auth';
import InteractiveProductTour from './InteractiveProductTour';
import { SITE_URL } from '../constants';

const LandingPage = ({ currentView, setCurrentView, isEmbedded = false }) => {
    const [authModal, setAuthModal] = useState({ open: false, isSignUp: false });
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [tourStartKey, setTourStartKey] = useState(0);

    const openAuth = (isSignUp = false) => {
        setAuthModal({ open: true, isSignUp });
    };

    const closeAuth = () => {
        setAuthModal((prev) => ({ ...prev, open: false }));
    };

    const scrollToTour = () => {
        setTourStartKey((k) => k + 1);
        const el = document.getElementById('product-tour');
        if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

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
        eyebrow: 'Collaborative trip ledger',
        title: 'Plan smarter. Spend in control.',
        desc: 'Set one trip budget, log expenses in seconds, build day-by-day plans, and settle group balances without spreadsheets.',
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
            tint: 'bg-primary-soft text-primary-ink',
            label: '3-tap expense logging',
            detail: 'Pick an amount, who paid, and equal splits in seconds.',
        },
        {
            icon: Users,
            tint: 'bg-secondary-soft text-secondary-ink',
            label: 'Live group balances',
            detail: 'Every member adds their own bills. Who owes whom updates automatically.',
        },
        {
            icon: PieChart,
            tint: 'bg-gold-soft text-gold-ink',
            label: 'Category pacing',
            detail: 'See whether food, stays, or transport is eating your daily allowance.',
        },
        {
            icon: FileDown,
            tint: 'bg-primary-soft text-primary-ink',
            label: 'Clean PDF export',
            detail: 'Share a plain consolidated expense report when the trip wraps up.',
        },
        {
            icon: WifiOff,
            tint: 'bg-surface-muted text-ink-muted',
            label: 'Works offline on the road',
            detail: 'Install as a PWA and stay ready even when signal drops.',
        },
        {
            icon: Sparkles,
            tint: 'bg-gold-soft text-gold-ink',
            label: 'Smart & AI travel tips',
            detail: 'Get weather-aware and preference-matched guidance tailored to your active trips.',
        },
    ];

    const scenarios = [
        {
            tag: 'Friend groups',
            image: '/images/scenario_friends_goa.jpg',
            alt: 'Friends walking along a scenic road in Goa',
            copy: 'Six people, four dinners, two cabs, one villa. Nobody has to reconstruct a week of UPI screenshots.',
        },
        {
            tag: 'Couples',
            image: '/images/scenario_couple_kyoto.jpg',
            alt: 'Couple traveling together through Kyoto',
            copy: 'Know halfway through Day 3 if accommodation or dining went over cap instead of finding out on your statement.',
        },
        {
            tag: 'Solo trips',
            image: '/images/coorg_coffee_hills.jpg',
            alt: 'Misty coffee plantation hills in Coorg',
            copy: 'Replace 30 scattered phone notes with one structured INR trip ledger and day-by-day route plan.',
        },
    ];

    return (
        <div className={isEmbedded ? 'bg-app text-ink text-left overflow-x-hidden' : 'min-h-screen bg-app text-ink overflow-x-hidden flex flex-col'}>
            <SEO
                title="TravelCFO — Split trip costs without the awkward spreadsheet"
                description="Create a trip, invite your friends, log expenses as you go. When it's over, everyone knows exactly who owes what."
                canonical={`${SITE_URL}/`}
            />

            {/* Standalone Sticky Header (responsive mobile + desktop) */}
            {!isEmbedded && (
                <>
                    <header className="sticky top-0 z-40 h-16 bg-app/95 backdrop-blur-sm border-b border-line">
                        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
                            <button
                                type="button"
                                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                                className="min-h-11 flex items-center gap-2.5 text-left shrink-0"
                            >
                                <span className="relative w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
                                    <Wallet size={18} strokeWidth={2} />
                                    <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent border-2 border-app" />
                                </span>
                                <span className="flex flex-col leading-tight">
                                    <span className="font-sans font-bold text-base tracking-tight text-ink">
                                        Travel<span className="text-primary-ink">CFO</span>
                                    </span>
                                    <span className="text-[10px] font-medium text-ink-muted hidden sm:block">
                                        Trip Ledger &amp; Planner
                                    </span>
                                </span>
                            </button>

                            <nav className="hidden md:flex items-center gap-1" aria-label="Marketing navigation">
                                <button type="button" onClick={() => navigateTo('features')} className="min-h-10 px-3.5 py-2 rounded-full text-sm font-semibold text-ink-muted hover:text-ink hover:bg-surface-soft transition-colors">
                                    Features
                                </button>
                                <button type="button" onClick={() => navigateTo('about')} className="min-h-10 px-3.5 py-2 rounded-full text-sm font-semibold text-ink-muted hover:text-ink hover:bg-surface-soft transition-colors">
                                    About
                                </button>
                                <button type="button" onClick={() => navigateTo('protips')} className="min-h-10 px-3.5 py-2 rounded-full text-sm font-semibold text-ink-muted hover:text-ink hover:bg-surface-soft transition-colors">
                                    Pro Tips
                                </button>
                            </nav>

                            <div className="flex items-center gap-2 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => openAuth(false)}
                                    className="min-h-10 px-3.5 rounded-full text-sm font-semibold text-primary-ink hover:bg-primary-soft transition-colors"
                                >
                                    Sign in
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openAuth(true)}
                                    className="hidden sm:inline-flex btn-primary min-h-10 py-2 px-4 text-sm"
                                >
                                    Start a trip
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                    className="md:hidden min-h-11 min-w-11 flex items-center justify-center rounded-full text-ink hover:bg-surface-soft transition-colors"
                                    aria-label="Toggle menu"
                                >
                                    {mobileMenuOpen ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
                                </button>
                            </div>
                        </div>
                    </header>

                    {mobileMenuOpen && (
                        <nav className="md:hidden bg-surface border-b border-line px-4 py-3 space-y-1 text-left">
                            <button type="button" onClick={() => navigateTo('features')} className="min-h-11 w-full px-3 rounded-xl text-left text-sm font-semibold text-ink hover:bg-surface-soft">
                                Features
                            </button>
                            <button type="button" onClick={() => navigateTo('about')} className="min-h-11 w-full px-3 rounded-xl text-left text-sm font-semibold text-ink hover:bg-surface-soft">
                                About
                            </button>
                            <button type="button" onClick={() => navigateTo('protips')} className="min-h-11 w-full px-3 rounded-xl text-left text-sm font-semibold text-ink hover:bg-surface-soft">
                                Pro Tips
                            </button>
                            <div className="pt-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setMobileMenuOpen(false);
                                        openAuth(true);
                                    }}
                                    className="btn-primary w-full min-h-11 text-sm"
                                >
                                    Start a trip
                                </button>
                            </div>
                        </nav>
                    )}
                </>
            )}

            <main className={isEmbedded ? 'flex-1 space-y-10 text-left' : 'flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-14 space-y-14 text-left'}>
                {/* Hero + Interactive Trip Budget Preview (12-col split on desktop) */}
                <div className={isEmbedded ? 'space-y-6' : 'grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center'}>
                    {/* Left Copy Column + Editorial Hero Image */}
                    <motion.section
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.22 }}
                        className={isEmbedded ? 'space-y-4' : 'lg:col-span-6 space-y-5'}
                    >
                        {/* Mobile scrim hero image matching Stitch TravelCFOLanding */}
                        {!isEmbedded && (
                            <div className="sm:hidden relative h-52 w-full rounded-2xl overflow-hidden border border-line">
                                <img
                                    src="/images/hero_travelcfo_editorial.jpg"
                                    alt="Scenic coastal travel route"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex flex-col justify-end p-5">
                                    <span className="text-[10px] font-semibold uppercase tracking-widest text-white/85 mb-1">
                                        {heroCopy.eyebrow}
                                    </span>
                                    <h1 className="text-[28px] leading-[1.1] font-extrabold text-white tracking-tight">
                                        {heroCopy.title}
                                    </h1>
                                </div>
                            </div>
                        )}

                        <span className={`${!isEmbedded ? 'hidden sm:inline-flex' : 'inline-flex'} items-center gap-2 px-3 py-1.5 rounded-full bg-secondary-soft text-secondary-ink text-[11px] font-semibold uppercase tracking-wider`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                            {heroCopy.eyebrow}
                        </span>
                        <h1 className={`${!isEmbedded ? 'hidden sm:block' : ''} text-3xl sm:text-4xl lg:text-[42px] leading-[1.1] font-extrabold text-ink tracking-tight`}>
                            {heroCopy.title}
                        </h1>
                        <p className="text-sm sm:text-base text-ink-muted leading-relaxed max-w-xl">
                            {heroCopy.desc}
                        </p>

                        <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3">
                            <button
                                type="button"
                                onClick={() => openAuth(true)}
                                className="btn-primary min-h-12 px-6 text-base w-full sm:w-auto"
                            >
                                <span>Start your first trip</span>
                                <ArrowRight size={18} strokeWidth={2} />
                            </button>
                            <button
                                type="button"
                                onClick={scrollToTour}
                                className="btn-secondary min-h-12 px-6 text-sm w-full sm:w-auto"
                            >
                                <Play size={15} strokeWidth={2} className="text-primary-ink" />
                                <span>Take interactive tour</span>
                            </button>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-ink-muted flex-wrap">
                            <span>Free to use. No credit card required.</span>
                            <button
                                type="button"
                                onClick={() => openAuth(false)}
                                className="font-semibold text-primary-ink hover:underline"
                            >
                                Sign in to workspace
                            </button>
                        </div>
                    </motion.section>

                    {/* Right Editorial Visual Column (clean photography, no toy card) */}
                    {!isEmbedded && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.24, delay: 0.05 }}
                            className="hidden sm:block lg:col-span-6"
                        >
                            <div className="relative h-72 lg:h-[360px] w-full rounded-2xl overflow-hidden border border-line bg-surface-soft">
                                <img
                                    src="/images/hero_travelcfo_editorial.jpg"
                                    alt="Scenic coastal travel route"
                                    decoding="async"
                                    className="w-full h-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex flex-col justify-end p-5">
                                    <div className="bg-surface/95 backdrop-blur-sm border border-line rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-mono uppercase tracking-wider text-primary-ink font-semibold">
                                                6-Step Live Simulator
                                            </p>
                                            <p className="text-sm font-bold text-ink truncate">
                                                Itinerary · Route Map · Expense Splits · Settlements
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={scrollToTour}
                                            className="btn-primary min-h-9 px-3.5 py-1.5 text-xs shrink-0"
                                        >
                                            <span>Try it</span>
                                            <ArrowRight size={13} strokeWidth={2.2} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </div>

                {/* Full-Width Interactive Workspace Simulator & Guided Tour */}
                <InteractiveProductTour onOpenAuth={openAuth} startTourKey={tourStartKey} />

                {/* Core Capabilities Grid */}
                <section className="space-y-4">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-ink">
                            Built for real trips
                        </p>
                        <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight mt-1">
                            Everything your trip wallet &amp; plan need.
                        </h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {coreRows.map((row) => (
                            <div
                                key={row.label}
                                className="bg-surface border border-line rounded-2xl p-4 sm:p-5 flex items-start gap-3.5"
                            >
                                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${row.tint}`}>
                                    <row.icon size={18} strokeWidth={1.85} />
                                </span>
                                <div className="min-w-0">
                                    <h3 className="text-sm font-bold text-ink tracking-tight">
                                        {row.label}
                                    </h3>
                                    <p className="text-xs text-ink-muted leading-relaxed mt-1">
                                        {row.detail}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Travel Scenarios with Real Stitch Photography */}
                <section className="space-y-4">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-secondary">
                            When money gets messy
                        </p>
                        <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight mt-1">
                            Made for the moments group chats break down.
                        </h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {scenarios.map((item) => (
                            <article key={item.tag} className="bg-surface border border-line rounded-2xl overflow-hidden flex flex-col">
                                <div className="h-44 w-full bg-surface-soft overflow-hidden border-b border-line">
                                    <img
                                        src={item.image}
                                        alt={item.alt}
                                        loading="lazy"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div className="p-5 space-y-2 flex-1">
                                    <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-primary-ink bg-primary-soft px-2.5 py-1 rounded-full">
                                        {item.tag}
                                    </span>
                                    <p className="text-sm text-ink leading-relaxed pt-1">
                                        {item.copy}
                                    </p>
                                </div>
                            </article>
                        ))}
                    </div>
                </section>

                {/* Bottom Banner CTA */}
                <section className="bg-primary text-white rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
                    <div className="space-y-1.5">
                        <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                            Ready before your next departure?
                        </h2>
                        <p className="text-sm text-white/80">
                            Set up a shared trip workspace in under 60 seconds.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => openAuth(true)}
                        className="min-h-12 px-6 py-3 rounded-full bg-white text-[#00355F] font-semibold text-sm hover:bg-white/90 transition-colors inline-flex items-center justify-center gap-2 shrink-0"
                    >
                        <span>Create free account</span>
                        <ArrowRight size={16} strokeWidth={2} />
                    </button>
                </section>
            </main>

            {/* Standalone Footer */}
            {!isEmbedded && (
                <footer className="border-t border-line bg-surface">
                    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-left">
                        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-ink-muted">
                            <button type="button" onClick={() => navigateTo('features')} className="min-h-10 inline-flex items-center hover:text-ink transition-colors">
                                Features
                            </button>
                            <button type="button" onClick={() => navigateTo('about')} className="min-h-10 inline-flex items-center hover:text-ink transition-colors">
                                About
                            </button>
                            <button type="button" onClick={() => navigateTo('protips')} className="min-h-10 inline-flex items-center hover:text-ink transition-colors">
                                Pro Tips
                            </button>
                            <button type="button" onClick={() => navigateTo('privacy')} className="min-h-10 inline-flex items-center hover:text-ink transition-colors">
                                Privacy
                            </button>
                            <button type="button" onClick={() => navigateTo('terms')} className="min-h-10 inline-flex items-center hover:text-ink transition-colors">
                                Terms
                            </button>
                        </div>
                        <p className="text-[11px] font-mono uppercase tracking-wider text-ink-muted tabular-nums">
                            © {new Date().getFullYear()} TravelCFO
                        </p>
                    </div>
                </footer>
            )}

            {/* Auth Modal (Wide split-screen on desktop lg+, bottom sheet on mobile) */}
            <AnimatePresence>
                {authModal.open && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-black/55 backdrop-blur-[2px]"
                        onClick={closeAuth}
                    >
                        <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-md lg:max-w-4xl">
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
