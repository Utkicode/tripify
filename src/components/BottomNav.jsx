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
            className="fixed bottom-0 inset-x-0 bg-white border-t border-[#E2E8F0] pb-[env(safe-area-inset-bottom)] z-50"
        >
            <div className="max-w-md mx-auto flex items-stretch justify-around px-2">
                {navItems.map((item) => {
                    const isActive = currentView === item.id;
                    return (
                        <button
                            key={item.id}
                            onClick={() => setCurrentView(item.id)}
                            className={`relative flex-1 flex flex-col items-center justify-center gap-1 min-h-11 min-w-11 py-2 transition-colors ${isActive ? 'text-[#0B4F6C]' : 'text-[#475569] hover:text-[#0F172A]'
                                }`}
                        >
                            {isActive && (
                                <span className="absolute top-0 inset-x-4 h-[2px] bg-[#D97706]" />
                            )}
                            <item.icon size={20} strokeWidth={1.75} />
                            <span className="text-[11px] font-medium uppercase tracking-wider leading-none">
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
