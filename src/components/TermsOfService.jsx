import React from 'react';
import { FileText } from 'lucide-react';

const TermsOfService = () => {
    const sections = [
        {
            num: '01',
            title: 'Acceptance of Terms',
            body: 'By accessing or using TravelCFO, you agree to be bound by these Terms of Service. If you strictly disagree with any part of the terms, you may not access the service.'
        },
        {
            num: '02',
            title: 'Use of Service',
            body: 'You are responsible for maintaining the confidentiality of your account and password. You agree to accept responsibility for all activities that occur under your account.'
        },
        {
            num: '03',
            title: 'User Content',
            body: 'Our service allows you to post, link, store, share and otherwise make available certain information, text, graphics, videos, or other material. You are responsible for the legality, reliability, and appropriateness of your content.'
        },
        {
            num: '04',
            title: 'Termination',
            body: 'We may terminate or suspend access to our service immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms.'
        },
        {
            num: '05',
            title: 'Changes',
            body: "We reserve the right, at our sole discretion, to modify or replace these Terms at any time. We will try to provide at least 30 days' notice prior to any new terms taking effect."
        }
    ];

    return (
        <div className="bg-[#F8F9FA] text-left overflow-x-hidden pb-6">
            <div className="pt-2 pb-5 border-b border-[#E2E8F0]">
                <div className="inline-flex items-center justify-center w-10 h-10 bg-[#F1F5F9] rounded-lg mb-3 border border-[#E2E8F0]">
                    <FileText size={20} className="text-[#0B4F6C]" strokeWidth={1.75} />
                </div>
                <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight mb-1">
                    Terms of Service
                </h1>
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] tabular-nums">
                    Last updated: {new Date().toLocaleDateString()}
                </p>
            </div>

            <div className="divide-y divide-[#E2E8F0] border-b border-[#E2E8F0]">
                {sections.map((section) => (
                    <section key={section.num} className="py-4">
                        <div className="flex items-baseline gap-2.5 mb-1.5">
                            <span className="text-[11px] font-bold text-[#0B4F6C] tabular-nums">{section.num}</span>
                            <h2 className="text-base font-bold text-[#0F172A] tracking-tight">
                                {section.title}
                            </h2>
                        </div>
                        <p className="text-sm text-[#475569] leading-relaxed">
                            {section.body}
                        </p>
                    </section>
                ))}
            </div>

            <section className="pt-5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1">Support</p>
                <h2 className="text-base font-bold text-[#0F172A] tracking-tight mb-1.5">Contact Us</h2>
                <p className="text-sm text-[#475569] leading-relaxed mb-2">
                    If you have any questions about these Terms, please contact us at:
                </p>
                <a
                    href="mailto:support@travelcfo.app"
                    className="min-h-11 inline-flex items-center text-sm text-[#0B4F6C] font-semibold underline underline-offset-2 break-all"
                >
                    support@travelcfo.app
                </a>
            </section>
        </div>
    );
};

export default TermsOfService;
