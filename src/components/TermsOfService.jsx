import React from 'react';
import { FileText } from 'lucide-react';
import SEO from './common/SEO';
import { SITE_URL } from '../constants';

const TermsOfService = () => {
    const sections = [
        {
            num: '01',
            title: 'What TravelCFO Provides',
            body: 'TravelCFO is a trip-planning and expense-ledger application. It helps you organize itineraries, map stops, and calculate shared splits. TravelCFO is not a bank, payment processor, or licensed financial or travel advisor—actual money transfers (such as UPI or cash settlements) take place outside the app.'
        },
        {
            num: '02',
            title: 'Accounts & Shared Trips',
            body: 'You are responsible for safeguarding your login credentials and for the collaborators you invite to your trips. Trip owners control locking a trip as completed, reopening it, or deleting it. Please invite only people you trust to view and edit your shared trip records.'
        },
        {
            num: '03',
            title: 'AI Plans, Estimates & Maps',
            body: 'AI-generated itineraries, Planned Est. amounts, and third-party map pins or directions are provided strictly as planning aids. Always verify venue hours, booking confirmations, transit schedules, and actual prices directly with providers.'
        },
        {
            num: '04',
            title: 'Your Content & Acceptable Use',
            body: 'You retain ownership of all trip plans, notes, and expense records you enter. You agree not to misuse the service, attempt unauthorized access to other users’ trips, or interfere with application availability.'
        },
        {
            num: '05',
            title: 'Service Changes & Termination',
            body: 'We may update features or modify these Terms as TravelCFO evolves, and may suspend accounts involved in abuse or security violations. Continued use of the service after updates indicates acceptance of the revised Terms.'
        }
    ];

    return (
        <div className="bg-app text-left overflow-x-hidden pb-6 space-y-5">
            <SEO
                title="Terms of Service — TravelCFO"
                description="Terms governing your use of TravelCFO for trip planning, itineraries, and shared expense tracking."
                canonical={`${SITE_URL}/?view=terms`}
            />

            <div className="pt-2 pb-5 border-b border-line">
                <div className="inline-flex items-center justify-center w-10 h-10 bg-surface rounded-xl mb-3 border border-line shadow-xs">
                    <FileText size={20} className="text-primary-ink" strokeWidth={1.75} />
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-ink mb-1">Terms</p>
                <h1 className="text-2xl font-bold text-ink tracking-tight mb-1">
                    Terms of Service
                </h1>
                <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-ink-muted tabular-nums">
                    Effective: December 18, 2026
                </p>
            </div>

            <div className="bg-surface border border-line rounded-2xl p-5 shadow-xs">
                <p className="text-sm text-ink font-medium leading-relaxed">
                    By signing in or using TravelCFO, you agree to these straightforward terms covering planning tools, shared trips, and expense tracking.
                </p>
            </div>

            <div className="divide-y divide-line border-y border-line">
                {sections.map((section) => (
                    <section key={section.num} className="py-4">
                        <div className="flex items-baseline gap-2.5 mb-1.5">
                            <span className="font-mono text-[11px] font-bold text-gold-ink tabular-nums">{section.num}</span>
                            <h2 className="text-base font-bold text-ink tracking-tight">
                                {section.title}
                            </h2>
                        </div>
                        <p className="text-sm text-ink-muted leading-relaxed">
                            {section.body}
                        </p>
                    </section>
                ))}
            </div>

            <section className="pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">Support</p>
                <h2 className="text-base font-bold text-ink tracking-tight mb-1.5">Contact Us</h2>
                <p className="text-sm text-ink-muted leading-relaxed mb-2">
                    Questions about these Terms? Contact us at:
                </p>
                <a
                    href="mailto:support@travelcfo.app"
                    className="min-h-[44px] inline-flex items-center text-sm text-primary-ink font-semibold underline underline-offset-2 break-all"
                >
                    support@travelcfo.app
                </a>
            </section>
        </div>
    );
};

export default TermsOfService;
