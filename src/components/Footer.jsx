import React from 'react';
import { Mail, Shield, FileText, Bug } from 'lucide-react';

const Footer = ({ setCurrentView, onOpenFeedback }) => {
    const currentYear = new Date().getFullYear();

    const handleNavigation = (view) => {
        setCurrentView(view);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <footer className="border-t border-line bg-app pt-8 pb-6 text-left">
            <div className="space-y-6">
                <div className="space-y-2">
                    <div className="flex items-center gap-2 font-bold text-base tracking-tight text-ink">
                        <div className="w-6 h-6 bg-primary rounded-md flex items-center justify-center text-white text-xs font-bold">
                            T
                        </div>
                        TravelCFO
                    </div>
                    <p className="text-ink-muted leading-relaxed text-xs">
                        A no-nonsense tool for tracking travel expenses and splitting costs with friends.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-6">
                    <div>
                        <h4 className="font-medium text-ink-muted mb-2 text-[11px] uppercase tracking-wider">Product</h4>
                        <ul className="text-ink font-medium text-xs">
                            <li>
                                <button onClick={() => handleNavigation('dashboard')} className="hover:text-primary-ink transition-colors min-h-11 inline-flex items-center">
                                    Overview
                                </button>
                            </li>
                            <li>
                                <button onClick={() => handleNavigation('features')} className="hover:text-primary-ink transition-colors min-h-11 inline-flex items-center">
                                    Features
                                </button>
                            </li>
                            <li>
                                <button onClick={() => handleNavigation('protips')} className="hover:text-primary-ink transition-colors min-h-11 inline-flex items-center">
                                    Pro Tips
                                </button>
                            </li>
                            <li>
                                <button onClick={() => handleNavigation('about')} className="hover:text-primary-ink transition-colors min-h-11 inline-flex items-center">
                                    About
                                </button>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-medium text-ink-muted mb-2 text-[11px] uppercase tracking-wider">Support & Legal</h4>
                        <ul className="text-ink font-medium text-xs">
                            <li>
                                <a href="mailto:support@travelcfo.app" className="hover:text-primary-ink transition-colors inline-flex items-center gap-1.5 min-h-11">
                                    <Mail size={13} strokeWidth={1.75} className="text-ink-muted" />
                                    Contact
                                </a>
                            </li>
                            <li>
                                <button onClick={onOpenFeedback} className="hover:text-primary-ink transition-colors inline-flex items-center gap-1.5 min-h-11">
                                    <Bug size={13} strokeWidth={1.75} className="text-ink-muted" />
                                    Report a bug
                                </button>
                            </li>
                            <li>
                                <button onClick={() => handleNavigation('privacy')} className="hover:text-primary-ink transition-colors inline-flex items-center gap-1.5 min-h-11">
                                    <Shield size={13} strokeWidth={1.75} className="text-ink-muted" />
                                    Privacy Policy
                                </button>
                            </li>
                            <li>
                                <button onClick={() => handleNavigation('terms')} className="hover:text-primary-ink transition-colors inline-flex items-center gap-1.5 min-h-11">
                                    <FileText size={13} strokeWidth={1.75} className="text-ink-muted" />
                                    Terms of Service
                                </button>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="pt-4 border-t border-line text-xs text-ink-muted tabular-nums">
                    <p>© {currentYear} TravelCFO. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
