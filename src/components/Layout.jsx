import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { MotionConfig } from 'motion/react';
import Header from './Header';
import BottomNav from './BottomNav';
import Footer from './Footer';

const FeedbackModal = lazy(() => import('./FeedbackModal'));

const Layout = ({ children, user, handleLogout, currentView, setCurrentView, setCurrentTripId, tripsList = [] }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
    const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
    const mainScrollRef = useRef(null);

    useEffect(() => {
        if (mainScrollRef.current) {
            mainScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [currentView]);

    useEffect(() => {
        if (!searchQuery.trim()) {
            setSearchResults([]);
            return;
        }

        const lowerQuery = searchQuery.toLowerCase();
        const results = tripsList.filter((trip) =>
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
            <div className="min-h-screen w-full overflow-x-hidden bg-app text-ink flex flex-col">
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

                <main
                    ref={mainScrollRef}
                    className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-28 md:pb-10"
                >
                    <div className="min-w-0">
                        {children}
                    </div>
                    <div className="pt-12">
                        <Footer setCurrentView={setCurrentView} onOpenFeedback={() => setIsFeedbackOpen(true)} />
                    </div>
                </main>

                {isFeedbackOpen && (
                    <Suspense fallback={null}>
                        <FeedbackModal
                            isOpen={isFeedbackOpen}
                            onClose={() => setIsFeedbackOpen(false)}
                            user={user}
                        />
                    </Suspense>
                )}

                <BottomNav currentView={currentView} setCurrentView={setCurrentView} />
            </div>
        </MotionConfig>
    );
};

export default Layout;
