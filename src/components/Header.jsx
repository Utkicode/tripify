import React from 'react';
import { Search, X, User, Lightbulb } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import NotificationBell from './NotificationBell';

const VIEW_TITLES = {
    dashboard: 'Overview',
    trips: 'My Trips',
    expenses: 'Expenses',
    profile: 'Profile',
    protips: 'Pro Tips',
    about: 'About',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    settings: 'Settings',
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
    const userInitial = (user?.displayName || user?.email || '').trim()[0]?.toUpperCase();

    return (
        <header className="h-14 bg-surface border-b border-line flex items-center justify-between px-4 sticky top-0 z-30">
            <div className="flex items-center gap-2 text-left min-w-0">
                <button
                    type="button"
                    onClick={() => {
                        setCurrentTripId?.(null);
                        setCurrentView('dashboard');
                    }}
                    className="min-h-11 flex items-center gap-2.5 text-left min-w-0 group"
                    aria-label="Go to Overview"
                >
                    <span className="relative w-8 h-8 rounded-lg bg-primary text-white font-bold text-sm tracking-tight flex items-center justify-center shrink-0">
                        T
                        <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-gold-bright border border-surface" />
                    </span>
                    <h1 className="font-bold text-base tracking-tight text-ink truncate capitalize">
                        {viewTitle}
                    </h1>
                </button>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
                <button
                    type="button"
                    onClick={() => {
                        setCurrentTripId?.(null);
                        setCurrentView('protips');
                    }}
                    className={`min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors ${
                        currentView === 'protips'
                            ? 'text-gold-ink bg-surface-soft'
                            : 'text-ink-muted hover:text-ink'
                    }`}
                    aria-label="Open Pro Tips"
                    title="Pro Tips"
                >
                    <Lightbulb size={18} strokeWidth={1.75} />
                </button>
                <div className="relative z-50">
                    <button
                        onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
                        className="min-w-11 min-h-11 flex items-center justify-center text-ink-muted hover:text-ink rounded-lg transition-colors"
                        aria-label="Toggle search"
                    >
                        <Search size={18} strokeWidth={1.75} />
                    </button>

                    <AnimatePresence>
                        {isMobileSearchOpen && (
                            <motion.div
                                initial={{ opacity: 0, y: -6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -6 }}
                                transition={{ duration: 0.14 }}
                                className="fixed top-14 inset-x-0 z-50"
                            >
                                <div className="max-w-md mx-auto bg-surface border-b border-line px-4 py-2">
                                    <div className="flex items-center rounded-lg bg-surface-soft px-3 w-full border border-line">
                                        <Search size={16} strokeWidth={1.75} className="text-ink-muted shrink-0" />
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Search trips..."
                                            autoFocus
                                            className="bg-transparent border-none focus:ring-0 text-base w-full text-ink placeholder:text-ink-muted outline-none ml-2 min-h-11"
                                        />
                                        {searchQuery && (
                                            <button
                                                onClick={() => setSearchQuery('')}
                                                className="min-w-11 min-h-11 -mr-2 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink shrink-0"
                                                aria-label="Clear search"
                                            >
                                                <X size={16} strokeWidth={1.75} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {searchQuery && (
                        <div className="fixed top-[7.25rem] inset-x-0 z-50 px-4">
                            <div className="max-w-md mx-auto bg-surface rounded-lg border border-line overflow-hidden">
                                {searchResults.length > 0 ? (
                                    <div className="divide-y divide-line">
                                        <p className="px-3 py-2 text-[11px] font-medium text-ink-muted uppercase tracking-wider text-left">Trips</p>
                                        {searchResults.map(trip => (
                                            <button
                                                key={trip.id}
                                                onClick={() => handleResultClick(trip.id)}
                                                className="w-full min-h-11 text-left px-3 py-2.5 hover:bg-app flex items-center gap-3 transition-colors"
                                            >
                                                <div className="w-8 h-8 rounded-lg bg-surface-soft text-ink flex items-center justify-center shrink-0">
                                                    <Search size={14} strokeWidth={1.75} />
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
                                    <div className="p-4 text-left text-ink-muted text-sm">
                                        No trips found.
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <NotificationBell
                    user={user}
                    tripId={null}
                    setCurrentTripId={setCurrentTripId}
                    setCurrentView={setCurrentView}
                />

                <button
                    onClick={() => setCurrentView('profile')}
                    className="min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors"
                    aria-label="Open profile"
                    title="Profile"
                >
                    <span className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-semibold transition-colors ${currentView === 'profile'
                        ? 'bg-[#88B8C8] border-[#88B8C8] text-ink'
                        : 'bg-surface-soft border-line text-ink'
                        }`}>
                        {userInitial || <User size={14} strokeWidth={1.75} />}
                    </span>
                </button>
            </div>
        </header>
    );
};

export default Header;
