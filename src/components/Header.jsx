import React from 'react';
import { Search, X, User } from 'lucide-react';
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
        <header className="h-14 bg-[#FFFFFF] border-b border-[#E2E8F0] flex items-center justify-between px-4 sticky top-0 z-30">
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
                    <span className="relative w-8 h-8 rounded-lg bg-[#0B4F6C] text-white font-bold text-sm tracking-tight flex items-center justify-center shrink-0">
                        T
                        <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#F59E0B] border border-[#FFFFFF]" />
                    </span>
                    <h1 className="font-bold text-base tracking-tight text-[#111827] truncate capitalize">
                        {viewTitle}
                    </h1>
                </button>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
                <div className="relative z-50">
                    <button
                        onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
                        className="min-w-11 min-h-11 flex items-center justify-center text-[#6B7280] hover:text-[#111827] rounded-lg transition-colors"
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
                                <div className="max-w-md mx-auto bg-[#FFFFFF] border-b border-[#E5E2DC] px-4 py-2">
                                    <div className="flex items-center rounded-lg bg-[#EFECE6] px-3 w-full border border-[#E5E2DC]">
                                        <Search size={16} strokeWidth={1.75} className="text-[#6B7280] shrink-0" />
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder="Search trips..."
                                            autoFocus
                                            className="bg-transparent border-none focus:ring-0 text-base w-full text-[#111827] placeholder:text-[#6B7280] outline-none ml-2 min-h-11"
                                        />
                                        {searchQuery && (
                                            <button
                                                onClick={() => setSearchQuery('')}
                                                className="min-w-11 min-h-11 -mr-2 flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#111827] shrink-0"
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
                            <div className="max-w-md mx-auto bg-[#FFFFFF] rounded-lg border border-[#E5E2DC] overflow-hidden">
                                {searchResults.length > 0 ? (
                                    <div className="divide-y divide-[#E5E2DC]">
                                        <p className="px-3 py-2 text-[11px] font-medium text-[#6B7280] uppercase tracking-wider text-left">Trips</p>
                                        {searchResults.map(trip => (
                                            <button
                                                key={trip.id}
                                                onClick={() => handleResultClick(trip.id)}
                                                className="w-full min-h-11 text-left px-3 py-2.5 hover:bg-[#F7F6F2] flex items-center gap-3 transition-colors"
                                            >
                                                <div className="w-8 h-8 rounded-lg bg-[#EFECE6] text-[#111827] flex items-center justify-center shrink-0">
                                                    <Search size={14} strokeWidth={1.75} />
                                                </div>
                                                <div className="min-w-0 text-left">
                                                    <p className="text-sm font-semibold text-[#111827] truncate">{trip.tripName}</p>
                                                    <p className="text-[11px] uppercase tracking-wider text-[#6B7280] font-medium truncate">
                                                        {trip.destination?.name || trip.destination || 'No location'}
                                                    </p>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="p-4 text-left text-[#6B7280] text-sm">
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
                        ? 'bg-[#88B8C8] border-[#88B8C8] text-[#111827]'
                        : 'bg-[#EFECE6] border-[#E5E2DC] text-[#111827]'
                        }`}>
                        {userInitial || <User size={14} strokeWidth={1.75} />}
                    </span>
                </button>
            </div>
        </header>
    );
};

export default Header;
