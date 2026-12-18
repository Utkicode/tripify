import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Receipt, Users, BarChart3, FileDown, MapPin, Sparkles, ArrowRight } from 'lucide-react';
import SEO from './common/SEO';
import { SITE_URL } from '../constants';

const Features = ({ onShowAuth, setCurrentView }) => {
    const [selectedCategory, setSelectedCategory] = useState('All');

    const categories = ['All', 'Stay', 'Food', 'Transport', 'Activity'];

    const sampleExpenses = [
        { name: 'Villa stay (4 nights)', payer: 'Utkarsh paid · split 6', amount: 24000, cat: 'Stay', day: 'Day 1' },
        { name: 'Seafood dinner', payer: 'Priya paid · split 6', amount: 4800, cat: 'Food', day: 'Day 2' },
        { name: 'Airport cabs & scooters', payer: 'Rahul paid · split 6', amount: 3600, cat: 'Transport', day: 'Day 1' },
        { name: 'Water sports & fort entry', payer: 'Utkarsh paid · split 6', amount: 3600, cat: 'Activity', day: 'Day 3' },
    ];

    const filteredExpenses = selectedCategory === 'All'
        ? sampleExpenses
        : sampleExpenses.filter((item) => item.cat === selectedCategory);

    const filteredTotal = filteredExpenses.reduce((sum, item) => sum + item.amount, 0);
    const perPersonShare = Math.round(filteredTotal / 6);

    const featureList = [
        {
            num: '01',
            icon: Sparkles,
            accent: 'text-gold-ink',
            title: 'Day-by-day itinerary & AI drafts',
            desc: 'Organize each day with times, notes, and Planned Est. amounts—or generate and regenerate full days with AI when you need fresh ideas.',
        },
        {
            num: '02',
            icon: MapPin,
            accent: 'text-primary-ink',
            title: 'Route map & direct navigation',
            desc: 'Filter stops by day to see your route order, search any place to add it straight into your itinerary, or open Google Maps directions in one tap.',
        },
        {
            num: '03',
            icon: Receipt,
            accent: 'text-primary-ink',
            title: 'Trip-day aware expense ledger',
            desc: 'Log real expenses tied to Trip Days or Pre-Trip bookings with smart auto-categorization, quick All / Just Me splits, and tamper-free records.',
        },
        {
            num: '04',
            icon: BarChart3,
            accent: 'text-gold-ink',
            title: 'Plan vs. reality comparisons',
            desc: 'See remaining budget, daily spend rate, and simple category bars comparing what your itinerary estimated against what you actually spent.',
        },
        {
            num: '05',
            icon: Users,
            accent: 'text-primary-ink',
            title: 'Travelers, dietary notes & 1-tap settle',
            desc: 'Store phones, UPI handles, dietary preferences, and emergency contacts per traveler, then clear balances using the Settlement Plan without inflating trip spend.',
        },
        {
            num: '06',
            icon: FileDown,
            accent: 'text-primary-ink',
            title: 'Clean PDF expense reports',
            desc: 'Export a structured PDF summary across trips with per-trip breakdowns and category totals whenever you want to archive or share.',
        },
    ];

    const handlePrimaryAction = () => {
        if (onShowAuth) {
            onShowAuth();
        } else if (setCurrentView) {
            setCurrentView('dashboard');
            window.scrollTo(0, 0);
        } else {
            window.location.href = '/';
        }
    };

    return (
        <div className="bg-app text-left overflow-x-hidden pb-6 space-y-6">
            <SEO
                title="Features — TravelCFO Trip Planner & Expense Ledger"
                description="Itineraries, route maps, traveler details, plan-vs-actual budgets, and clean group settlements in one workspace."
                canonical={`${SITE_URL}/?view=features`}
            />

            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="pt-2 pb-5 border-b border-line"
            >
                <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-ink mb-1">Capabilities</p>
                <h1 className="text-2xl font-bold text-ink tracking-tight leading-tight mb-2">
                    Plan the route. Track the spend. Settle without drama.
                </h1>
                <p className="text-sm text-ink-muted leading-relaxed">
                    Six practical tools designed to work together from your first draft itinerary to your final settlement.
                </p>
            </motion.div>

            {/* Interactive Ledger Preview */}
            <section className="space-y-3">
                <div className="flex gap-2 overflow-x-auto flex-nowrap pb-0.5 scrollbar-hide">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedCategory(cat)}
                            className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 ${
                                selectedCategory === cat
                                    ? 'bg-primary text-white border-primary'
                                    : 'bg-surface text-ink-muted border-line hover:text-ink'
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                <div className="bg-surface border border-line rounded-2xl p-5 text-left shadow-xs">
                    <div className="flex items-center justify-between pb-3 border-b border-line">
                        <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Sample trip ledger</p>
                            <h2 className="text-base font-bold text-ink tracking-tight">Goa Trip · 6 travelers</h2>
                        </div>
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-surface-soft text-primary-ink border border-line">
                            On Track
                        </span>
                    </div>

                    <div className="divide-y divide-line">
                        {filteredExpenses.map((item) => (
                            <div key={item.name} className="py-3 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-sm font-semibold text-ink truncate">{item.name}</p>
                                    <p className="text-[11px] text-ink-muted truncate">
                                        {item.cat} · {item.day} · {item.payer}
                                    </p>
                                </div>
                                <span className="font-mono text-sm font-bold text-ink tracking-tight tabular-nums shrink-0">
                                    ₹{item.amount.toLocaleString()}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="pt-3 mt-1 border-t border-line flex items-center justify-between gap-3">
                        <div>
                            <span className="block text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                                {selectedCategory === 'All' ? 'Total shown' : `${selectedCategory} total`}
                            </span>
                            <span className="font-mono text-sm font-bold text-ink tabular-nums">
                                ₹{filteredTotal.toLocaleString()}
                            </span>
                        </div>
                        <div className="text-right">
                            <span className="block text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                                Per person (÷6)
                            </span>
                            <span className="font-mono text-base font-bold text-primary-ink tabular-nums">
                                ₹{perPersonShare.toLocaleString()}
                            </span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Feature Breakdown */}
            <div className="divide-y divide-line border-y border-line">
                {featureList.map((feat) => (
                    <div key={feat.num} className="py-4">
                        <div className="flex items-center gap-2.5 mb-1.5">
                            <span className="font-mono text-[11px] font-bold text-gold-ink tabular-nums">{feat.num}</span>
                            <feat.icon size={16} strokeWidth={1.75} className={feat.accent} />
                            <h3 className="text-sm font-bold text-ink tracking-tight">{feat.title}</h3>
                        </div>
                        <p className="text-sm text-ink-muted leading-relaxed">{feat.desc}</p>
                    </div>
                ))}
            </div>

            {/* Full-width Primary CTA */}
            <div className="pt-2">
                <button
                    type="button"
                    onClick={handlePrimaryAction}
                    className="w-full min-h-[44px] px-5 py-3 bg-primary text-white rounded-xl font-semibold text-base hover:bg-primary-hover transition-colors flex items-center justify-center gap-2"
                >
                    <span>Start a trip — it&apos;s free</span>
                    <ArrowRight size={18} strokeWidth={1.75} />
                </button>
            </div>
        </div>
    );
};

export default Features;
