import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Compact mobile-first pagination bar with 44px touch targets and tabular numbers.
 */
const Pagination = ({ currentPage, totalItems, pageSize = 10, onPageChange }) => {
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    if (totalItems <= pageSize) return null;

    const safePage = Math.min(Math.max(1, currentPage), totalPages);
    const startItem = (safePage - 1) * pageSize + 1;
    const endItem = Math.min(totalItems, safePage * pageSize);

    return (
        <div
            className="pt-3 flex items-center justify-between gap-2 text-left"
            role="navigation"
            aria-label="Pagination"
        >
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#475569] tabular-nums">
                {startItem}–{endItem} of {totalItems}
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
                <button
                    type="button"
                    onClick={() => onPageChange(safePage - 1)}
                    disabled={safePage <= 1}
                    aria-label="Previous page"
                    className="min-h-11 min-w-11 px-3 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] text-[#0F172A] text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#E2E8F0] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <ChevronLeft size={16} strokeWidth={1.75} />
                    <span>Prev</span>
                </button>

                <span className="px-2 text-xs font-semibold text-[#0F172A] tabular-nums whitespace-nowrap">
                    {safePage} / {totalPages}
                </span>

                <button
                    type="button"
                    onClick={() => onPageChange(safePage + 1)}
                    disabled={safePage >= totalPages}
                    aria-label="Next page"
                    className="min-h-11 min-w-11 px-3 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] text-[#0F172A] text-xs font-semibold inline-flex items-center justify-center gap-1 hover:bg-[#E2E8F0] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <span>Next</span>
                    <ChevronRight size={16} strokeWidth={1.75} />
                </button>
            </div>
        </div>
    );
};

export default Pagination;
