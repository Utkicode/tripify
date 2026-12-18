import React, { useState, useEffect, useRef } from 'react';
import { MotionConfig } from 'motion/react';
import Header from './Header';
import BottomNav from './BottomNav';
import Footer from './Footer';
import FeedbackModal from './FeedbackModal';

const Layout = ({ children, user, handleLogout, currentView, setCurrentView, setCurrentTripId, tripsList = [] }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
    const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
    const mainScrollRef = useRef(null);

    // Scroll to top when view changes
    useEffect(() => {
        if (mainScrollRef.current) {
            mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [currentView]);

    // Filtering logic
    useEffect(() => {
        if (!searchQuery.trim()) {
            setSearchResults([]);
            return;
        }

        const lowerQuery = searchQuery.toLowerCase();
        const results = tripsList.filter(trip =>
            (trip.tripName && trip.tripName.toLowerCase().includes(lowerQuery)) ||
            (trip.destination && typeof trip.destination === 'string' && trip.destination.toLowerCase().includes(lowerQuery)) ||
            (trip.destination && trip.destination.name && trip.destination.name.toLowerCase().includes(lowerQuery))
        ).slice(0, 5);

        setSearchResults(results);
    }, [searchQuery, tripsList]);

    const handleResultClick = (tripId) => {
        setCurrentTripId(tripId);
        setSearchQuery('');
        setSearchResults([]);
        setIsMobileSearchOpen(false);
    };

    return (
        <MotionConfig reducedMotion="user">
            <div className="min-h-screen w-full overflow-x-hidden bg-[#F8F9FA] text-[#0F172A]">
                <div className="max-w-md mx-auto min-h-screen flex flex-col bg-[#F8F9FA] md:border-x md:border-[#E2E8F0]">
                    {/* Sticky Top Header (h-14) */}
                    <Header
                        currentView={currentView}
                        setCurrentView={setCurrentView}
                        setCurrentTripId={setCurrentTripId}
                        user={user}
                        searchQuery={searchQuery}
                        setSearchQuery={setSearchQuery}
                        searchResults={searchResults}
                        isMobileSearchOpen={isMobileSearchOpen}
                        setIsMobileSearchOpen={setIsMobileSearchOpen}
                        handleResultClick={handleResultClick}
                    />

                    {/* Main Content */}
                    <main ref={mainScrollRef} className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-5 pb-24">
                        <div className="min-w-0">
                            {children}
                        </div>
                        <div className="pt-10">
                            <Footer setCurrentView={setCurrentView} onOpenFeedback={() => setIsFeedbackOpen(true)} />
                        </div>
                    </main>
                </div>

                {/* Global Modals */}
                <FeedbackModal
                    isOpen={isFeedbackOpen}
                    onClose={() => setIsFeedbackOpen(false)}
                    user={user}
                />

                {/* Fixed Bottom Thumb Navigation (Max 4 Tabs) */}
                <BottomNav currentView={currentView} setCurrentView={setCurrentView} />
            </div>
        </MotionConfig>
    );
};

export default Layout;
