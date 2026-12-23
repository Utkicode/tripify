import React, { useState } from 'react';
import { Menu, X, Wallet } from 'lucide-react';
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
        <div className="min-h-screen bg-app text-ink overflow-x-hidden flex flex-col">
            {/* Sticky Header (h-16, responsive max-w-6xl) */}
            <header className="sticky top-0 z-40 h-16 bg-app/95 backdrop-blur-sm border-b border-line">
                <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
                    <button
                        type="button"
                        onClick={() => handleNav('dashboard')}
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

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
                        {navLinks.map((link) => {
                            const active = currentView === link.id;
                            return (
                                <button
                                    key={link.id}
                                    type="button"
                                    onClick={() => handleNav(link.id)}
                                    className={`min-h-10 px-3.5 py-2 rounded-full text-sm font-semibold transition-colors ${
                                        active
                                            ? 'bg-primary-soft text-primary-ink'
                                            : 'text-ink-muted hover:text-ink hover:bg-surface-soft'
                                    }`}
                                >
                                    {link.label}
                                </button>
                            );
                        })}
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
                            aria-label="Toggle navigation menu"
                        >
                            {mobileMenuOpen ? <X size={20} strokeWidth={1.75} /> : <Menu size={20} strokeWidth={1.75} />}
                        </button>
                    </div>
                </div>
            </header>

            {/* Collapsible Mobile Menu */}
            {mobileMenuOpen && (
                <nav className="md:hidden bg-surface border-b border-line px-4 py-3 space-y-1 text-left">
                    {navLinks.map((link) => (
                        <button
                            key={link.id}
                            type="button"
                            onClick={() => handleNav(link.id)}
                            className={`min-h-11 w-full flex items-center justify-between px-3 rounded-xl text-sm font-semibold text-left transition-colors ${
                                currentView === link.id
                                    ? 'bg-primary-soft text-primary-ink'
                                    : 'text-ink hover:bg-surface-soft'
                            }`}
                        >
                            <span>{link.label}</span>
                        </button>
                    ))}
                    <div className="pt-2">
                        <button
                            type="button"
                            onClick={() => {
                                openAuth(true);
                                setMobileMenuOpen(false);
                            }}
                            className="btn-primary w-full min-h-11 text-sm"
                        >
                            Start a trip
                        </button>
                    </div>
                </nav>
            )}

            {/* Main Content */}
            <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-8 text-left">
                <div className="max-w-3xl mx-auto">{children}</div>
            </main>

            {/* Editorial Footer */}
            <footer className="border-t border-line bg-surface">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-left">
                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs font-medium text-ink-muted">
                        <button type="button" onClick={() => handleNav('features')} className="min-h-10 inline-flex items-center hover:text-ink transition-colors">
                            Features
                        </button>
                        <button type="button" onClick={() => handleNav('about')} className="min-h-10 inline-flex items-center hover:text-ink transition-colors">
                            About
                        </button>
                        <button type="button" onClick={() => handleNav('protips')} className="min-h-10 inline-flex items-center hover:text-ink transition-colors">
                            Pro Tips
                        </button>
                        <button type="button" onClick={() => handleNav('privacy')} className="min-h-10 inline-flex items-center hover:text-ink transition-colors">
                            Privacy
                        </button>
                        <button type="button" onClick={() => handleNav('terms')} className="min-h-10 inline-flex items-center hover:text-ink transition-colors">
                            Terms
                        </button>
                        <a href="mailto:support@travelcfo.app" className="min-h-10 inline-flex items-center hover:text-ink transition-colors">
                            Contact
                        </a>
                    </div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-ink-muted tabular-nums">
                        © {new Date().getFullYear()} TravelCFO
                    </p>
                </div>
            </footer>

            {/* Auth Bottom Sheet / Modal */}
            {authModal.open && (
                <div
                    className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-black/50 backdrop-blur-[2px]"
                    onClick={closeAuth}
                >
                    <div onClick={(e) => e.stopPropagation()} className="relative w-full max-w-md lg:max-w-4xl">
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
