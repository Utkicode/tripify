import React from 'react';
import { Mail, Shield, FileText, Bug } from 'lucide-react';

const Footer = ({ setCurrentView, onOpenFeedback }) => {
    const currentYear = new Date().getFullYear();

    const handleNavigation = (view) => {
        setCurrentView(view);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <footer className="border-t border-[#E2E8F0] bg-[#F8F9FA] pt-8 pb-6 text-left">
            <div className="space-y-6">
                <div className="space-y-2">
                    <div className="flex items-center gap-2 font-bold text-base tracking-tight text-[#0F172A]">
                        <div className="w-6 h-6 bg-[#0B4F6C] rounded-md flex items-center justify-center text-white text-xs font-bold">
                            T
                        </div>
                        TravelCFO
                    </div>
                    <p className="text-[#475569] leading-relaxed text-xs">
                        A no-nonsense tool for tracking travel expenses and splitting costs with friends.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-6">
                    <div>
                        <h4 className="font-medium text-[#475569] mb-2 text-[11px] uppercase tracking-wider">Product</h4>
                        <ul className="text-[#0F172A] font-medium text-xs">
                            <li>
                                <button onClick={() => handleNavigation('dashboard')} className="hover:text-[#0B4F6C] transition-colors min-h-11 inline-flex items-center">
                                    Overview
                                </button>
                            </li>
                            <li>
                                <button onClick={() => handleNavigation('features')} className="hover:text-[#0B4F6C] transition-colors min-h-11 inline-flex items-center">
                                    Features
                                </button>
                            </li>
                            <li>
                                <button onClick={() => handleNavigation('protips')} className="hover:text-[#0B4F6C] transition-colors min-h-11 inline-flex items-center">
                                    Pro Tips
                                </button>
                            </li>
                            <li>
                                <button onClick={() => handleNavigation('about')} className="hover:text-[#0B4F6C] transition-colors min-h-11 inline-flex items-center">
                                    About
                                </button>
                            </li>
                        </ul>
                    </div>

                    <div>
                        <h4 className="font-medium text-[#475569] mb-2 text-[11px] uppercase tracking-wider">Support & Legal</h4>
                        <ul className="text-[#0F172A] font-medium text-xs">
                            <li>
                                <a href="mailto:support@travelcfo.app" className="hover:text-[#0B4F6C] transition-colors inline-flex items-center gap-1.5 min-h-11">
                                    <Mail size={13} strokeWidth={1.75} className="text-[#475569]" />
                                    Contact
                                </a>
                            </li>
                            <li>
                                <button onClick={onOpenFeedback} className="hover:text-[#0B4F6C] transition-colors inline-flex items-center gap-1.5 min-h-11">
                                    <Bug size={13} strokeWidth={1.75} className="text-[#475569]" />
                                    Report a bug
                                </button>
                            </li>
                            <li>
                                <button onClick={() => handleNavigation('privacy')} className="hover:text-[#0B4F6C] transition-colors inline-flex items-center gap-1.5 min-h-11">
                                    <Shield size={13} strokeWidth={1.75} className="text-[#475569]" />
                                    Privacy Policy
                                </button>
                            </li>
                            <li>
                                <button onClick={() => handleNavigation('terms')} className="hover:text-[#0B4F6C] transition-colors inline-flex items-center gap-1.5 min-h-11">
                                    <FileText size={13} strokeWidth={1.75} className="text-[#475569]" />
                                    Terms of Service
                                </button>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="pt-4 border-t border-[#E2E8F0] text-xs text-[#475569] tabular-nums">
                    <p>© {currentYear} TravelCFO. All rights reserved.</p>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
