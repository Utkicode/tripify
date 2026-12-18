import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Receipt, Users, BarChart3, FileDown, Smartphone, WifiOff, ArrowRight } from 'lucide-react';
import SEO from './common/SEO';
import { SITE_URL } from '../constants';

const Features = ({ onShowAuth, setCurrentView }) => {
    const [selectedCategory, setSelectedCategory] = useState('All');

    const categories = ['All', 'Food', 'Stay', 'Transit'];

    const sampleExpenses = [
        { name: 'Airbnb (5 nights)', payer: 'Utkarsh paid · 6 people', amount: 28400, cat: 'Stay' },
        { name: 'Dinner at Locavore', payer: 'Priya paid · 6 people', amount: 4800, cat: 'Food' },
        { name: 'Scooter rental', payer: 'Rahul paid · 4 people', amount: 2600, cat: 'Transit' },
        { name: 'Cafe breakfast', payer: 'Utkarsh paid · 6 people', amount: 1400, cat: 'Food' },
    ];

    const filteredExpenses = selectedCategory === 'All'
        ? sampleExpenses
        : sampleExpenses.filter((item) => item.cat === selectedCategory);

    const featureList = [
        {
            num: '01',
            icon: Receipt,
            title: 'Log an expense in 3 taps',
            desc: 'Pick who paid, choose equal or custom split ratios, and stay in multi-currency control without carrying mental math.',
        },
        {
            num: '02',
            icon: Users,
            title: 'Everyone adds their own bills',
            desc: 'Invite your group so each person logs from their own phone instead of chasing screenshots after midnight.',
        },
        {
            num: '03',
            icon: BarChart3,
            title: 'See where the budget went',
            desc: 'Clean breakdowns by food, stays, transport, and activities show what is actually moving the total.',
        },
        {
            num: '04',
            icon: FileDown,
            title: 'Export a plain PDF settlement',
            desc: 'Share a readable breakdown of every transaction and net balance at checkout.',
        },
        {
            num: '05',
            icon: Smartphone,
            title: 'Built for phones on the move',
            desc: 'Fast thumb-first logging from a cab, ferry, or night market without needing a laptop.',
        },
        {
            num: '06',
            icon: WifiOff,
            title: 'Works offline without signal',
            desc: 'Keep recording entries in remote areas and sync cleanly once you are back on WiFi.',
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
        <div className="bg-[#F8F9FA] text-left overflow-x-hidden pb-6 space-y-6">
            <SEO
                title="What TravelCFO does — and why you'll actually use it"
                description="Six features aimed at finishing a trip without the awkward money conversation."
                canonical={`${SITE_URL}/?view=features`}
            />

            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                className="pt-2 pb-5 border-b border-[#E2E8F0]"
            >
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1">What is inside</p>
                <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight leading-tight mb-2">
                    Stop losing money to "I will figure it out later."
                </h1>
                <p className="text-sm text-[#475569] leading-relaxed">
                    Everything you need to track a trip budget and settle balances without spreadsheets.
                </p>
            </motion.div>

            {/* Single White Preview Card */}
            <section className="space-y-3">
                <div className="flex gap-2 overflow-x-auto flex-nowrap pb-0.5 scrollbar-hide">
                    {categories.map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            onClick={() => setSelectedCategory(cat)}
                            className={`min-h-11 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap border transition-colors shrink-0 ${
                                selectedCategory === cat
                                    ? 'bg-[#0B4F6C] text-white border-[#0B4F6C]'
                                    : 'bg-[#F1F5F9] text-[#475569] border-[#E2E8F0] hover:text-[#0F172A]'
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>

                <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 text-left">
                    <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
                        <div>
                            <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">Sample ledger</p>
                            <h2 className="text-base font-bold text-[#0F172A] tracking-tight">Bali Trip · 6 travelers</h2>
                        </div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0B4F6C]">Synced</span>
                    </div>

                    <div className="divide-y divide-[#E2E8F0]">
                        {filteredExpenses.map((item) => (
                            <div key={item.name} className="py-3 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-[#0F172A] truncate">{item.name}</p>
                                    <p className="text-[11px] text-[#475569] truncate">{item.payer}</p>
                                </div>
                                <span className="text-sm font-semibold text-[#0F172A] tracking-tight tabular-nums shrink-0">
                                    ₹{item.amount.toLocaleString()}
                                </span>
                            </div>
                        ))}
                    </div>

                    <div className="pt-3 mt-1 border-t border-[#E2E8F0] flex items-center justify-between">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">Your net share</span>
                        <span className="text-lg font-bold text-[#0F172A] tracking-tight tabular-nums">₹12,400</span>
                    </div>
                </div>
            </section>

            {/* Flat Feature Rows */}
            <div className="divide-y divide-[#E2E8F0] border-y border-[#E2E8F0]">
                {featureList.map((feat) => (
                    <div key={feat.num} className="py-4">
                        <div className="flex items-center gap-2.5 mb-1.5">
                            <span className="text-[11px] font-bold text-[#0B4F6C] tabular-nums">{feat.num}</span>
                            <feat.icon size={16} strokeWidth={1.75} className="text-[#0F172A]" />
                            <h3 className="text-sm font-bold text-[#0F172A] tracking-tight">{feat.title}</h3>
                        </div>
                        <p className="text-sm text-[#475569] leading-relaxed">{feat.desc}</p>
                    </div>
                ))}
            </div>

            {/* Full-width Primary CTA */}
            <div className="pt-2 space-y-2">
                <button
                    type="button"
                    onClick={handlePrimaryAction}
                    className="w-full min-h-12 px-5 py-3 bg-[#0B4F6C] text-white rounded-xl font-semibold text-base hover:bg-[#083D54] transition-colors flex items-center justify-center gap-2"
                >
                    <span>Start a trip — it is free</span>
                    <ArrowRight size={18} strokeWidth={1.75} />
                </button>
            </div>
        </div>
    );
};

export default Features;
