import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import Auth from '../Auth';

const PublicLayout = ({ children, setCurrentView, currentView }) => {
    const [authModal, setAuthModal] = useState({ open: false, isSignUp: false });
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const openAuth = (isSignUp = false) => {
        setAuthModal({ open: true, isSignUp });
    };

    const closeAuth = () => {
        setAuthModal((prev) => ({ ...prev, open: false }));
    };

    const navLinks = [
        { id: 'features', label: 'Features' },
        { id: 'about', label: 'About' },
        { id: 'protips', label: 'Pro Tips' },
    ];

    const handleNav = (viewId) => {
        if (setCurrentView) {
            setCurrentView(viewId);
        }
        setMobileMenuOpen(false);
        window.scrollTo(0, 0);
    };

    return (
        <div className="min-h-screen bg-[#F7F6F2] text-[#111827] overflow-x-hidden">
            <div className="max-w-md mx-auto min-h-screen bg-[#F7F6F2] flex flex-col">
                {/* Sticky Header (h-14) */}
                <header className="sticky top-0 z-40 h-14 bg-[#F7F6F2] border-b border-[#E5E2DC] px-4 flex items-center justify-between">
                    <button
                        onClick={() => handleNav('dashboard')}
                        className="min-h-11 flex items-center gap-2 text-left"
                    >
                        <span className="font-bold text-base tracking-tight text-[#0F172A]">
                            Travel<span className="text-[#D97706]">CFO</span>
                        </span>
                    </button>

                    <div className="flex items-center gap-1">
                        <button
                            onClick={() => openAuth(false)}
                            className="min-h-11 px-3 text-sm font-semibold text-[#88B8C8] hover:text-[#111827] transition-colors"
                        >
                            Sign in
                        </button>
                        <button
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                            className="min-h-11 min-w-11 flex items-center justify-center text-[#111827]"
                            aria-label="Toggle navigation menu"
                        >
                            {mobileMenuOpen ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
                        </button>
                    </div>
                </header>

                {/* Collapsible Mobile Menu */}
                {mobileMenuOpen && (
                    <nav className="bg-[#F7F6F2] border-b border-[#E5E2DC] px-4 py-2 divide-y divide-[#E5E2DC] text-left">
                        {navLinks.map((link) => (
                            <button
                                key={link.id}
                                onClick={() => handleNav(link.id)}
                                className={`min-h-11 w-full flex items-center justify-between text-sm font-semibold py-2 text-left ${currentView === link.id ? 'text-[#88B8C8]' : 'text-[#111827]'
                                    }`}
                            >
                                <span>{link.label}</span>
                            </button>
                        ))}
                        <div className="pt-3 pb-2">
                            <button
                                onClick={() => {
                                    openAuth(true);
                                    setMobileMenuOpen(false);
                                }}
                                className="w-full min-h-12 bg-[#88B8C8] text-[#111827] rounded-xl font-semibold text-sm hover:bg-[#72A8BA] transition-colors"
                            >
                                Start a trip
                            </button>
                        </div>
                    </nav>
                )}

                {/* Main Content */}
                <main className="flex-1 px-4 py-6 text-left">
                    {children}
                </main>

                {/* Editorial Footer */}
                <footer className="border-t border-[#E5E2DC] px-4 py-6 text-left">
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-[#6B7280] mb-3">
                        <button onClick={() => handleNav('features')} className="min-h-11 inline-flex items-center hover:text-[#111827]">
                            Features
                        </button>
                        <button onClick={() => handleNav('about')} className="min-h-11 inline-flex items-center hover:text-[#111827]">
                            About
                        </button>
                        <button onClick={() => handleNav('protips')} className="min-h-11 inline-flex items-center hover:text-[#111827]">
                            Pro Tips
                        </button>
                        <button onClick={() => handleNav('privacy')} className="min-h-11 inline-flex items-center hover:text-[#111827]">
                            Privacy
                        </button>
                        <button onClick={() => handleNav('terms')} className="min-h-11 inline-flex items-center hover:text-[#111827]">
                            Terms
                        </button>
                        <a href="mailto:support@travelcfo.app" className="min-h-11 inline-flex items-center hover:text-[#111827]">
                            Contact
                        </a>
                    </div>
                    <p className="text-[11px] uppercase tracking-wider text-[#6B7280] tabular-nums">
                        © {new Date().getFullYear()} TravelCFO
                    </p>
                </footer>
            </div>

            {/* Auth Bottom Sheet */}
            {authModal.open && (
                <div
                    className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-[#111827]/50"
                    onClick={closeAuth}
                >
                    <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-md">
                        <Auth
                            isModal={true}
                            initialIsSignUp={authModal.isSignUp}
                            onClose={closeAuth}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default PublicLayout;
