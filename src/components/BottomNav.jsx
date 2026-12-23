import React from 'react';
import { Home, Map, Wallet, User } from 'lucide-react';

const BottomNav = ({ currentView, setCurrentView }) => {
    const navItems = [
        { id: 'dashboard', label: 'Home', icon: Home },
        { id: 'trips', label: 'Trips', icon: Map },
        { id: 'expenses', label: 'Spent', icon: Wallet },
        { id: 'profile', label: 'Profile', icon: User },
    ];

    return (
        <nav
            aria-label="Primary mobile navigation"
            className="md:hidden fixed bottom-0 inset-x-0 bg-surface/95 backdrop-blur-sm border-t border-line pb-[env(safe-area-inset-bottom)] z-50"
        >
            <div className="max-w-md mx-auto grid grid-cols-4 gap-1 px-2 py-1.5">
                {navItems.map((item) => {
                    const isActive = currentView === item.id;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() => setCurrentView(item.id)}
                            className={`flex flex-col items-center justify-center gap-0.5 min-h-[50px] rounded-xl transition-colors ${
                                isActive
                                    ? 'bg-primary-soft text-primary-ink'
                                    : 'text-ink-muted hover:text-ink'
                            }`}
                        >
                            <item.icon size={19} strokeWidth={isActive ? 2.2 : 1.75} />
                            <span className="text-[11px] font-semibold leading-none">
                                {item.label}
                            </span>
                        </button>
                    );
                })}
            </div>
        </nav>
    );
};

export default BottomNav;
