import React from 'react';
import { motion } from 'motion/react';

const ProTips = () => {
    const tips = [
        {
            id: 1,
            num: '01',
            category: 'Money',
            title: "Log it while the waiter's still at the table.",
            content: "The #1 reason expense tracking fails: people wait until the end of the day and forget half of it. Pull out your phone right now. It takes 8 seconds. You'll thank yourself at checkout."
        },
        {
            id: 2,
            num: '02',
            category: 'Navigation',
            title: "Download offline maps before you leave the hotel.",
            content: "Google Maps lets you save entire cities for offline use. Do it on hotel WiFi. The moment at the airport when you realize you didn't — that's a bad moment."
        },
        {
            id: 3,
            num: '03',
            category: 'Safety',
            title: "Get travel insurance. No, seriously.",
            content: "One cancelled flight, one hospital visit, one lost bag. That's when you'll wish you had it. Basic policies start around ₹800 for a week. Just get it."
        },
        {
            id: 4,
            num: '04',
            category: 'Photography',
            title: "Wake up an hour early. Just once.",
            content: "Golden hour — the 45 minutes after sunrise — gives you light that no filter can replicate and crowds that haven't shown up yet. Do it once and you'll keep doing it."
        },
        {
            id: 5,
            num: '05',
            category: 'Food',
            title: "If the menu has photos, keep walking.",
            content: "Picture menus, waiters waving you in, laminated English translations — all signs you're about to pay tourist prices for mediocre food. One street over is almost always better."
        }
    ];

    const [featured, ...rest] = tips;

    return (
        <div className="bg-[#F8F9FA] text-left overflow-x-hidden pb-6">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className="pt-2 pb-5 border-b border-[#E2E8F0]"
            >
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1">Practical advice</p>
                <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight leading-tight mb-2">
                    Stuff we wish someone told us first.
                </h1>
                <p className="text-sm text-[#475569] leading-relaxed">
                    No "pack light" advice. These are things that actually changed how we travel.
                </p>
            </motion.div>

            {/* Featured Tip Row */}
            <div className="py-5 border-b border-[#E2E8F0] border-l-2 border-l-[#0B4F6C] pl-4">
                <div className="flex items-center gap-2.5 mb-2">
                    <span className="text-[11px] font-bold text-[#0B4F6C] tabular-nums">{featured.num}</span>
                    <span className="text-[11px] font-medium uppercase tracking-wider text-[#0B4F6C]">{featured.category}</span>
                </div>
                <h2 className="text-lg font-bold text-[#0F172A] tracking-tight mb-1.5">
                    {featured.title}
                </h2>
                <p className="text-sm text-[#475569] leading-relaxed">{featured.content}</p>
            </div>

            {/* Flat Divider Rows */}
            <div className="divide-y divide-[#E2E8F0] border-b border-[#E2E8F0]">
                {rest.map((tip) => (
                    <div key={tip.id} className="py-4">
                        <div className="flex items-center gap-2.5 mb-1.5">
                            <span className="text-[11px] font-bold text-[#475569] tabular-nums">{tip.num}</span>
                            <span className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">{tip.category}</span>
                        </div>
                        <h3 className="text-base font-semibold text-[#0F172A] tracking-tight mb-1">{tip.title}</h3>
                        <p className="text-sm text-[#475569] leading-relaxed">{tip.content}</p>
                    </div>
                ))}
            </div>

            {/* Honest Footer Note */}
            <div className="pt-5">
                <p className="text-xs text-[#475569] leading-relaxed">
                    Got a tip that actually helped?{' '}
                    <a
                        href="mailto:support@travelcfo.app"
                        className="inline-flex items-center min-h-11 text-[#0B4F6C] font-semibold underline underline-offset-2"
                    >
                        Send it our way.
                    </a>{' '}
                    The good ones end up on this page.
                </p>
            </div>
        </div>
    );
};

export default ProTips;
