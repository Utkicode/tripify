import React from 'react';
import { motion } from 'motion/react';
import SEO from './common/SEO';
import { SITE_URL } from '../constants';

const About = ({ setCurrentView }) => {
    const usps = [
        {
            num: '01',
            title: "It's clean. No clutter.",
            desc: "You see your expenses, your balances, your trip. That's it. Nothing else fighting for your attention."
        },
        {
            num: '02',
            title: "Charts that actually tell you something",
            desc: "Not just a pie chart. Breakdowns by category, by day, by person. You'll know exactly who overspent on food. (It's always food.)"
        },
        {
            num: '03',
            title: "Built for groups from the start",
            desc: "Invite your friends. They log their own stuff. Balances calculate automatically. You don't email anyone a spreadsheet."
        },
        {
            num: '04',
            title: "Phone, laptop — it doesn't matter",
            desc: "Log from your phone at the restaurant. Check the totals on your laptop later. Always in sync."
        },
        {
            num: '05',
            title: "Categories that fit actual travel",
            desc: "Food, transport, stays, activities. Not \"accounts receivable.\" Real categories for real trips."
        },
        {
            num: '06',
            title: "AI recommendations (coming soon)",
            desc: "We're building smart nudges — like when you're 80% through your food budget on day 3 of a 7-day trip."
        },
        {
            num: '07',
            title: "First expense in under 30 seconds",
            desc: "Sign up. Create a trip. Add an expense. There's no onboarding wizard. No tutorial. Just go."
        }
    ];

    const scenarios = [
        {
            group: "The friend group",
            story: "Six people. Four dinners, two Ubers, one Airbnb, and one very expensive boat thing. Nobody can remember who paid for what. TravelCFO does."
        },
        {
            group: "The couple",
            story: "'Wait, didn't we already go over budget?' Yes. Now you'll know before it happens, not on the flight home."
        },
        {
            group: "The solo traveler",
            story: "Your Notes app has 31 entries that say '€12.' That's not tracking. That's wishful thinking."
        },
        {
            group: "The family",
            story: "One villa. Four adults. Two sets of in-laws. Someone's keeping a mental tally. It might as well be TravelCFO."
        }
    ];

    return (
        <div className="bg-[#F8F9FA] text-left overflow-x-hidden pb-6">
            <SEO
                title="About TravelCFO — why we built it and who it's actually for"
                description="TravelCFO started as a shared Google Sheet after a Goa trip. Now it's an app. Here's the real story."
                canonical={`${SITE_URL}/?view=about`}
            />

            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="pt-2 pb-5 border-b border-[#E2E8F0]"
            >
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1">The story</p>
                <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight leading-tight mb-2">
                    We got tired of post-trip spreadsheet debt.
                </h1>
                <p className="text-sm text-[#475569] leading-relaxed">
                    TravelCFO started as a shared Google Sheet after a Goa trip. The settling-up took three days. Now it's a real app. Built by someone who kept losing friends to post-trip money arguments.
                </p>
            </motion.div>

            {/* Mission + Origin — flat divider rows */}
            <div className="divide-y divide-[#E2E8F0] border-b border-[#E2E8F0]">
                <div className="py-5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#0B4F6C] mb-1">Mission</p>
                    <h2 className="text-base font-bold text-[#0F172A] tracking-tight mb-1.5">
                        Make the money part disappear.
                    </h2>
                    <p className="text-sm text-[#475569] leading-relaxed">
                        Whether it's a two-week Europe trip or splitting one dinner bill — TravelCFO should handle the math so thoroughly that you forget there is any math.
                    </p>
                </div>
                <div className="py-5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1">Origin</p>
                    <h2 className="text-base font-bold text-[#0F172A] tracking-tight mb-1.5">
                        A Goa trip that took 3 days to settle.
                    </h2>
                    <p className="text-sm text-[#475569] leading-relaxed">
                        After a trip where the post-trip money stuff lasted longer than the trip itself, Utkarsh built the first version in a weekend. It was rough. It worked. Now it doesn't look rough.
                    </p>
                </div>
            </div>

            {/* Why TravelCFO — numbered rows */}
            <div className="pt-5 pb-2 border-b border-[#E2E8F0]">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1">Why it works</p>
                <h2 className="text-lg font-bold text-[#0F172A] tracking-tight mb-3">
                    Why it's worth trying.
                </h2>
                <div className="divide-y divide-[#E2E8F0]">
                    {usps.map((usp, idx) => (
                        <div key={idx} className="py-3.5">
                            <div className="flex items-baseline gap-2.5 mb-1">
                                <span className="text-[11px] font-bold text-[#475569] tabular-nums shrink-0">{usp.num}</span>
                                <h3 className="font-semibold text-[#0F172A] text-sm tracking-tight">{usp.title}</h3>
                            </div>
                            <p className="text-sm text-[#475569] leading-relaxed">{usp.desc}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Real Scenarios — flat rows */}
            <div className="pt-5 pb-2 border-b border-[#E2E8F0]">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1">Use cases</p>
                <h2 className="text-lg font-bold text-[#0F172A] tracking-tight mb-1">
                    Who we actually built it for.
                </h2>
                <p className="text-xs text-[#475569] mb-3">
                    Not "every type of traveler." These four specific types of people.
                </p>
                <div className="divide-y divide-[#E2E8F0]">
                    {scenarios.map((s, i) => (
                        <div key={i} className="py-3.5">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-[#0B4F6C] mb-1">{s.group}</p>
                            <p className="text-sm text-[#0F172A] leading-relaxed">{s.story}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Founder Note */}
            <div className="pt-5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-2">From the founder</p>
                <blockquote className="text-base font-semibold text-[#0F172A] leading-snug tracking-tight mb-4 border-l-2 border-[#0B4F6C] pl-3">
                    "I built TravelCFO after a trip to Japan where 5 friends spent 2 weeks arguing about who paid for what. I wanted something fast, human, and free of post-trip spreadsheets."
                </blockquote>
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#0B4F6C] flex items-center justify-center text-white font-bold text-xs rounded-full shrink-0">
                            TC
                        </div>
                        <p className="text-xs font-medium text-[#475569]">Founder note</p>
                    </div>
                    <button
                        onClick={() => setCurrentView('dashboard')}
                        className="min-h-11 px-5 py-2.5 bg-[#0B4F6C] text-white rounded-xl font-semibold text-sm hover:bg-[#083D54] transition-colors shrink-0"
                    >
                        Go to trips
                    </button>
                </div>
            </div>
        </div>
    );
};

export default About;
