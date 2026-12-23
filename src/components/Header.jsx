import React from 'react';
import { Search, X, User, Lightbulb, Wallet, Home, Map, Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import NotificationBell from './NotificationBell';
import { useTheme } from '../context/ThemeContext';

const VIEW_TITLES = {
    dashboard: 'Overview',
    trips: 'My Trips',
    expenses: 'Spent',
    profile: 'Profile',
    protips: 'Pro Tips',
    about: 'About',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    settings: 'Settings',
};

const DESKTOP_NAV = [
    { id: 'dashboard', label: 'Overview', icon: Home },
    { id: 'trips', label: 'Trips', icon: Map },
    { id: 'expenses', label: 'Spent', icon: Wallet },
    { id: 'profile', label: 'Profile', icon: User },
];

const getInitials = (user) => {
    const source = (user?.displayName || user?.email || '').trim();
    if (!source) return '';
    const parts = source.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return source.slice(0, 2).toUpperCase();
};

const Header = ({
    currentView,
    setCurrentView,
    setCurrentTripId,
    user,
    searchQuery,
    setSearchQuery,
    searchResults,
    isMobileSearchOpen,
    setIsMobileSearchOpen,
    handleResultClick,
}) => {
    const viewTitle = VIEW_TITLES[currentView] || currentView;
    const userInitials = getInitials(user);
    const { resolvedMode, setMode } = useTheme();

    const toggleTheme = () => {
        setMode(resolvedMode === 'dark' ? 'light' : 'dark');
    };

    return (
        <header className="h-16 bg-surface/95 backdrop-blur-sm border-b border-line sticky top-0 z-30">
            <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
                {/* Brand / Current View */}
                <div className="flex items-center gap-2.5 min-w-0">
                    <button
                        type="button"
                        onClick={() => {
                            setCurrentTripId?.(null);
                            setCurrentView('dashboard');
                        }}
                        className="min-h-11 flex items-center gap-2.5 text-left min-w-0 group"
                        aria-label="Go to Overview"
                    >
                        <span className="relative w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
                            <Wallet size={18} strokeWidth={2} />
                            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-accent border-2 border-surface" />
                        </span>
                        <span className="flex flex-col leading-tight min-w-0">
                            <h1 className="font-sans font-bold text-base tracking-tight text-ink truncate md:hidden capitalize">
                                {viewTitle}
                            </h1>
                            <span className="hidden md:block font-sans font-bold text-base tracking-tight text-ink">
                                Travel<span className="text-primary-ink">CFO</span>
                            </span>
                            <span className="text-[10px] font-medium text-ink-muted truncate">
                                <span className="md:hidden">TravelCFO</span>
                                <span className="hidden md:inline">Maritime Ledger</span>
                            </span>
                        </span>
                    </button>
                </div>

                {/* Desktop Primary Navigation Pills */}
                <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1 bg-surface-soft border border-line rounded-full p-1">
                    {DESKTOP_NAV.map((item) => {
                        const active = currentView === item.id;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                    setCurrentTripId?.(null);
                                    setCurrentView(item.id);
                                }}
                                className={`min-h-9 px-3.5 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                                    active
                                        ? 'bg-primary text-white'
                                        : 'text-ink-muted hover:text-ink'
                                }`}
                            >
                                <item.icon size={14} strokeWidth={1.85} />
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </nav>

                {/* Right Utility Cluster */}
                <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                    <button
                        type="button"
                        onClick={() => {
                            setCurrentTripId?.(null);
                            setCurrentView('protips');
                        }}
                        className={`min-w-10 min-h-10 flex items-center justify-center rounded-full transition-colors ${
                            currentView === 'protips'
                                ? 'text-gold-ink bg-gold-soft'
                                : 'text-ink-muted hover:text-ink hover:bg-surface-soft'
                        }`}
                        aria-label="Open Pro Tips"
                        title="Pro Tips"
                    >
                        <Lightbulb size={18} strokeWidth={1.75} />
                    </button>

                    <button
                        type="button"
                        onClick={toggleTheme}
                        className="min-w-10 min-h-10 flex items-center justify-center rounded-full text-ink-muted hover:text-ink hover:bg-surface-soft transition-colors"
                        aria-label={resolvedMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                        title={resolvedMode === 'dark' ? 'Light mode' : 'Dark mode'}
                    >
                        {resolvedMode === 'dark' ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
                    </button>

                    <div className="relative z-50">
                        <button
                            type="button"
                            onClick={() => {
                                if (isMobileSearchOpen) {
                                    setIsMobileSearchOpen(false);
                                    setSearchQuery('');
                                } else {
                                    setIsMobileSearchOpen(true);
                                }
                            }}
                            className={`min-w-10 min-h-10 flex items-center justify-center rounded-full transition-colors ${
                                isMobileSearchOpen
                                    ? 'text-primary-ink bg-primary-soft'
                                    : 'text-ink-muted hover:text-ink hover:bg-surface-soft'
                            }`}
                            aria-label="Toggle search"
                        >
                            {isMobileSearchOpen ? <X size={18} strokeWidth={1.75} /> : <Search size={18} strokeWidth={1.75} />}
                        </button>

                        <AnimatePresence>
                            {isMobileSearchOpen && (
                                <motion.div
                                    initial={{ opacity: 0, y: -6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{ duration: 0.14 }}
                                    className="fixed top-16 inset-x-0 z-50 px-4"
                                >
                                    <div className="max-w-6xl mx-auto flex justify-end">
                                        <div className="w-full max-w-md bg-surface border border-line rounded-2xl p-2.5 shadow-card-hover">
                                            <div className="flex items-center rounded-xl bg-surface-soft px-3 w-full border border-line focus-within:border-primary-ink transition-colors">
                                                <Search size={16} strokeWidth={1.75} className="text-ink-muted shrink-0" />
                                                <input
                                                    type="text"
                                                    value={searchQuery}
                                                    onChange={(e) => setSearchQuery(e.target.value)}
                                                    placeholder="Search trips by name or destination..."
                                                    autoFocus
                                                    className="bg-transparent border-none focus:ring-0 text-sm w-full text-ink placeholder:text-ink-muted outline-none ml-2 min-h-11"
                                                />
                                                {searchQuery && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSearchQuery('')}
                                                        className="min-w-9 min-h-9 -mr-1.5 flex items-center justify-center rounded-full text-ink-muted hover:text-ink shrink-0"
                                                        aria-label="Clear search"
                                                    >
                                                        <X size={15} strokeWidth={1.75} />
                                                    </button>
                                                )}
                                            </div>

                                            {searchQuery && (
                                                <div className="mt-2 pt-2 border-t border-line">
                                                    {searchResults.length > 0 ? (
                                                        <div className="space-y-1">
                                                            <p className="px-2 py-1 text-[11px] font-semibold text-ink-muted uppercase tracking-wider text-left">
                                                                Trips
                                                            </p>
                                                            {searchResults.map((trip) => (
                                                                <button
                                                                    key={trip.id}
                                                                    type="button"
                                                                    onClick={() => handleResultClick(trip.id)}
                                                                    className="w-full min-h-11 text-left px-2.5 py-2 rounded-xl hover:bg-surface-soft flex items-center gap-3 transition-colors"
                                                                >
                                                                    <div className="w-8 h-8 rounded-lg bg-primary-soft text-primary-ink flex items-center justify-center shrink-0">
                                                                        <Map size={14} strokeWidth={1.85} />
                                                                    </div>
                                                                    <div className="min-w-0 text-left">
                                                                        <p className="text-sm font-semibold text-ink truncate">{trip.tripName}</p>
                                                                        <p className="text-[11px] uppercase tracking-wider text-ink-muted font-medium truncate">
                                                                            {trip.destination?.name || trip.destination || 'No location'}
                                                                        </p>
                                                                    </div>
                                                                </button>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <div className="px-3 py-4 text-center text-ink-muted text-sm">
                                                            No trips found.
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    <NotificationBell
                        user={user}
                        tripId={null}
                        setCurrentTripId={setCurrentTripId}
                        setCurrentView={setCurrentView}
                    />

                    <button
                        type="button"
                        onClick={() => setCurrentView('profile')}
                        className="min-w-10 min-h-10 flex items-center justify-center rounded-full transition-colors ml-0.5"
                        aria-label="Open profile"
                        title="Profile"
                    >
                        <span
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold tracking-tight transition-colors ${
                                currentView === 'profile'
                                    ? 'bg-primary text-white ring-2 ring-accent/40'
                                    : 'bg-primary-soft text-primary-ink border border-line hover:border-line-strong'
                            }`}
                        >
                            {userInitials || <User size={14} strokeWidth={1.85} />}
                        </span>
                    </button>
                </div>
            </div>
        </header>
    );
};

export default Header;
