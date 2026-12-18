import React from 'react';
import { Shield } from 'lucide-react';
import SEO from './common/SEO';
import { SITE_URL } from '../constants';

const AppPrivacy = () => {
    const sections = [
        {
            num: '01',
            title: 'Information You Provide',
            body: 'When you create an account or plan a trip, we store your profile details (name, email, optional phone and preferences) along with the trip content you enter—destinations, dates, itineraries, budgets, expenses, and traveler notes. When you submit feedback, we also capture your browser User-Agent string strictly to help diagnose bugs.'
        },
        {
            num: '02',
            title: 'How We Use Your Data',
            body: 'Your information is used solely to operate TravelCFO: syncing itineraries and expense splits across your devices, computing balances and settlement plans, and generating PDF reports when you export them. We do not sell your personal data or share it with third-party ad networks.'
        },
        {
            num: '03',
            title: 'Shared Trips & Collaborators',
            body: 'Trips are private to the owner and invited collaborators. When you invite someone by email, they can view and edit that trip’s itinerary, expenses, and traveler details. Companions added only for split math or dietary notes do not receive account access.'
        },
        {
            num: '04',
            title: 'Infrastructure & External Lookups',
            body: 'Authentication and trip storage run on Google Firebase with access rules restricting trips to listed collaborators. When you generate an AI itinerary, destination, dates, budget, and traveler count are sent to our planner service. Place searches on the Map or Itinerary call OpenStreetMap geocoding services (Photon / Nominatim).'
        },
        {
            num: '05',
            title: 'Your Control & Data Deletion',
            body: 'You can delete individual expenses, travelers, or entire trips (as the trip owner) directly in the app. To request permanent deletion of your account and profile data, write to support@travelcfo.app from your registered email.'
        }
    ];

    return (
        <div className="bg-app text-left overflow-x-hidden pb-6 space-y-5">
            <SEO
                title="Privacy Policy — TravelCFO"
                description="Plain-English overview of how TravelCFO handles your account, trip plans, shared expenses, and data deletion."
                canonical={`${SITE_URL}/?view=privacy`}
            />

            <div className="pt-2 pb-5 border-b border-line">
                <div className="inline-flex items-center justify-center w-10 h-10 bg-surface rounded-xl mb-3 border border-line shadow-xs">
                    <Shield size={20} className="text-primary-ink" strokeWidth={1.75} />
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-ink mb-1">Trust &amp; Privacy</p>
                <h1 className="text-2xl font-bold text-ink tracking-tight mb-1">
                    Privacy Policy
                </h1>
                <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-ink-muted tabular-nums">
                    Effective: December 18, 2026
                </p>
            </div>

            <div className="bg-surface border border-line rounded-2xl p-5 shadow-xs">
                <p className="text-sm text-ink font-medium leading-relaxed">
                    In short: your trips and expense records belong to you. Only you and the collaborators you explicitly invite can see them.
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
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">Privacy Questions</p>
                <h2 className="text-base font-bold text-ink tracking-tight mb-1.5">Contact Us</h2>
                <p className="text-sm text-ink-muted leading-relaxed mb-2">
                    Questions about your data or deletion requests? Reach out anytime:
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

export default AppPrivacy;
