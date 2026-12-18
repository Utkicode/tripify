import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import SEO from './common/SEO';
import { SITE_URL } from '../constants';

const About = ({ setCurrentView }) => {
    const principles = [
        {
            num: '01',
            title: 'Plan and reality in one workspace',
            desc: 'Build your day-by-day itinerary with rough estimates, then track real expenses separately so you always see how the actual trip compares to the plan.'
        },
        {
            num: '02',
            title: 'Built for groups from day one',
            desc: 'Invite collaborators by email or add companions for headcount, dietary notes, and split math—so nobody has to chase screenshots after the trip.'
        },
        {
            num: '03',
            title: 'Clear settlements, zero awkward math',
            desc: 'Balances update automatically as expenses are logged, and the settlement plan turns a messy group tab into the fewest possible transfers.'
        },
        {
            num: '04',
            title: 'Useful on the ground, not just before you leave',
            desc: 'Jump from any itinerary stop to your route map and directions, check group dietary notes before picking a restaurant, or copy a friend’s UPI ID to settle up.'
        }
    ];

    const scenarios = [
        {
            group: 'Friend groups',
            story: 'Six people, shared stays, cabs, and dinners. Everyone sees what was spent, who paid, and the exact settlement plan—no post-trip spreadsheet.'
        },
        {
            group: 'Couples & duo trips',
            story: 'Set one shared budget, track your daily spend rate, and spot when dining or activities are drifting over plan while there’s still time to adjust.'
        },
        {
            group: 'Solo travelers',
            story: 'Pair your daily route and pinned stops with a clean expense ledger and PDF summary instead of scattered notes and bank screenshots.'
        },
        {
            group: 'Family trips',
            story: 'Keep ages, dietary preferences, medical notes, and emergency contacts alongside your itinerary so whoever is booking has everything in one place.'
        }
    ];

    return (
        <div className="bg-app text-left overflow-x-hidden pb-6 space-y-6">
            <SEO
                title="About TravelCFO — Plan Together, Spend in Control"
                description="Why TravelCFO exists: bringing itineraries, maps, group details, and real expense splitting into one calm workspace."
                canonical={`${SITE_URL}/?view=about`}
            />

            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="pt-2 pb-5 border-b border-line"
            >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-ink mb-1">About TravelCFO</p>
                <h1 className="text-2xl font-bold text-ink tracking-tight leading-tight mb-2">
                    Trips shouldn&apos;t end with three days of spreadsheet math.
                </h1>
                <p className="text-sm text-ink-muted leading-relaxed">
                    TravelCFO brings your itinerary, route map, traveler notes, and shared expense ledger into one focused space—so planning feels organized and settling up takes seconds.
                </p>
            </motion.div>

            {/* Mission + Problem Solved */}
            <div className="bg-surface border border-line rounded-2xl divide-y divide-line shadow-xs">
                <div className="p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-ink mb-1">Why we built it</p>
                    <h2 className="text-base font-bold text-ink tracking-tight mb-1.5">
                        One place for the plan and the real spend.
                    </h2>
                    <p className="text-sm text-ink-muted leading-relaxed">
                        Most trips live across four disconnected apps: notes for the schedule, maps for pins, chat for group preferences, and a spreadsheet for bills. TravelCFO connects them without the clutter.
                    </p>
                </div>
                <div className="p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-ink mb-1">Design philosophy</p>
                    <h2 className="text-base font-bold text-ink tracking-tight mb-1.5">
                        Simple while traveling, informative when reviewing.
                    </h2>
                    <p className="text-sm text-ink-muted leading-relaxed">
                        Built mobile-first for quick logging at a cafe or cab stand, with clean plan-vs-actual comparisons and PDF exports ready whenever you want the full picture.
                    </p>
                </div>
            </div>

            {/* Principles */}
            <div className="pt-1 pb-2 border-b border-line">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">How it helps</p>
                <h2 className="text-lg font-bold text-ink tracking-tight mb-3">
                    Built around how real trips unfold.
                </h2>
                <div className="divide-y divide-line border-t border-line">
                    {principles.map((item) => (
                        <div key={item.num} className="py-4">
                            <div className="flex items-baseline gap-2.5 mb-1">
                                <span className="font-mono text-[11px] font-bold text-gold-ink tabular-nums shrink-0">{item.num}</span>
                                <h3 className="font-semibold text-ink text-sm tracking-tight">{item.title}</h3>
                            </div>
                            <p className="text-sm text-ink-muted leading-relaxed">{item.desc}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Who It Is For */}
            <div className="pt-1 pb-2 border-b border-line">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">Who it&apos;s for</p>
                <h2 className="text-lg font-bold text-ink tracking-tight mb-3">
                    Made for every kind of trip crew.
                </h2>
                <div className="divide-y divide-line border-t border-line">
                    {scenarios.map((s) => (
                        <div key={s.group} className="py-3.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-ink mb-1">{s.group}</p>
                            <p className="text-sm text-ink leading-relaxed">{s.story}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Founder Note + CTA */}
            <div className="bg-surface border border-line rounded-2xl p-5 shadow-xs space-y-4">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-2">From the builder</p>
                    <blockquote className="text-sm font-medium text-ink leading-relaxed border-l-2 border-gold pl-3">
                        &ldquo;After a group trip where settling bills took longer than planning the trip itself, I wanted one fast, calm workspace that handles itineraries and money cleanly from start to finish.&rdquo;
                    </blockquote>
                </div>
                <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 bg-primary flex items-center justify-center text-white font-bold text-xs rounded-full shrink-0">
                            TC
                        </div>
                        <div>
                            <p className="text-xs font-semibold text-ink">TravelCFO</p>
                            <p className="text-[11px] text-ink-muted">Independent product</p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => setCurrentView('dashboard')}
                        className="min-h-[44px] px-4 py-2.5 bg-primary text-white rounded-xl font-semibold text-sm hover:bg-primary-hover transition-colors inline-flex items-center gap-1.5 shrink-0"
                    >
                        <span>Open Trips</span>
                        <ArrowRight size={15} strokeWidth={1.75} />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default About;
