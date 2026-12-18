import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

const InsightCard = ({ label, value, subtext, trend, trendLabel }) => {
    let TrendIcon = Minus;
    let trendColor = 'text-[#475569]';

    if (trend === 'up') {
        TrendIcon = ArrowUpRight;
        trendColor = 'text-[#0B4F6C]';
    } else if (trend === 'down') {
        TrendIcon = ArrowDownRight;
        trendColor = 'text-[#DC2626]';
    }

    return (
        <div className="py-3 first:pt-0 last:pb-0 text-left flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-1">
                <h3 className="text-[11px] uppercase font-medium tracking-wider text-[#475569]">{label}</h3>
                {trend && (
                    <span className={`inline-flex items-center text-[11px] font-medium uppercase tracking-wider ${trendColor}`}>
                        {trendLabel} <TrendIcon size={12} strokeWidth={1.75} className="ml-0.5" />
                    </span>
                )}
            </div>
            <p className="text-lg font-bold text-[#0F172A] tabular-nums tracking-tight leading-none">{value}</p>
            {subtext && <p className="text-xs text-[#475569] mt-1">{subtext}</p>}
        </div>
    );
};

export default InsightCard;
