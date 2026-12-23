import React from 'react';
import { Mail, Shield, FileText, Bug, Wallet } from 'lucide-react';

const Footer = ({ setCurrentView, onOpenFeedback }) => {
    const currentYear = new Date().getFullYear();

    const handleNavigation = (view) => {
        setCurrentView(view);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <footer className="border-t border-line pt-8 pb-4 text-left">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-8">
                <div className="space-y-2.5 max-w-xs">
                    <div className="flex items-center gap-2 font-sans font-bold text-base tracking-tight text-ink">
                        <span className="relative w-7 h-7 bg-primary rounded-lg flex items-center justify-center text-white shrink-0">
                            <Wallet size={14} strokeWidth={2} />
                            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-accent border border-app" />
                        </span>
                        <span>
                            Travel<span className="text-primary-ink">CFO</span>
                        </span>
                    </div>
                    <p className="text-ink-muted leading-relaxed text-xs">
                        Plan smarter. Spend in control. One calm workspace for collaborative itineraries and INR expense ledgers.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-8 sm:gap-12">
                    <div>
                        <h4 className="font-semibold text-ink-muted mb-2 text-[11px] uppercase tracking-wider">Product</h4>
                        <ul className="text-ink font-medium text-xs space-y-0.5">
                            <li>
                                <button type="button" onClick={() => handleNavigation('dashboard')} className="hover:text-primary-ink transition-colors min-h-9 inline-flex items-center">
                                    Overview
                                </button>
                            </li>
                            <li>
                                <button type="button" onClick={() => handleNavigation('features')} className="hover:text-primary-ink transition-colors min-h-9 inline-flex items-center">
                                    Features
                                </button>
                            </li>
                            <li>
                                <button type="button" onClick={() => handleNavigation('protips')} className="hover:text-primary-ink transition-colors min-h-9 inline-flex items-center">
                                    Pro Tips
                                </button>
                            </li>
                            <li>
                                <button type="button" onClick={() => handleNavigation('about')} className="hover:text-primary-ink transition-colors min-h-9 inline-flex items-center">
                                    About
                                </button>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-semibold text-ink-muted mb-2 text-[11px] uppercase tracking-wider">Support &amp; Legal</h4>
                        <ul className="text-ink font-medium text-xs space-y-0.5">
                            <li>
                                <a href="mailto:support@travelcfo.app" className="hover:text-primary-ink transition-colors inline-flex items-center gap-1.5 min-h-9">
                                    <Mail size={13} strokeWidth={1.75} className="text-ink-muted" />
                                    Contact
                                </a>
                            </li>
                            <li>
                                <button type="button" onClick={onOpenFeedback} className="hover:text-primary-ink transition-colors inline-flex items-center gap-1.5 min-h-9">
                                    <Bug size={13} strokeWidth={1.75} className="text-ink-muted" />
                                    Report a bug
                                </button>
                            </li>
                            <li>
                                <button type="button" onClick={() => handleNavigation('privacy')} className="hover:text-primary-ink transition-colors inline-flex items-center gap-1.5 min-h-9">
                                    <Shield size={13} strokeWidth={1.75} className="text-ink-muted" />
                                    Privacy Policy
                                </button>
                            </li>
                            <li>
                                <button type="button" onClick={() => handleNavigation('terms')} className="hover:text-primary-ink transition-colors inline-flex items-center gap-1.5 min-h-9">
                                    <FileText size={13} strokeWidth={1.75} className="text-ink-muted" />
                                    Terms of Service
                                </button>
                            </li>
                        </ul>
                    </div>
                </div>
            </div>

            <div className="mt-6 pt-4 border-t border-line text-[11px] font-mono text-ink-muted tabular-nums">
                <p>© {currentYear} TravelCFO. All rights reserved.</p>
            </div>
        </footer>
    );
};

export default Footer;
