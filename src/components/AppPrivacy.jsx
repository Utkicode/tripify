import React from 'react';
import { Shield } from 'lucide-react';

const AppPrivacy = () => {
    const sections = [
        {
            num: '01',
            title: 'Information We Collect',
            body: "We collect information you provide directly to us when you create an account, plan a trip, or communicate with us. This includes your name, email address, and trip details. We also collect your browser's User-Agent string when you submit feedback, which helps us diagnose technical issues. This is only collected when you explicitly submit feedback and is not used for tracking."
        },
        {
            num: '02',
            title: 'How We Use Your Information',
            body: 'We use the information we collect to operate, maintain, and improve our services, including personalization of your travel experience and sending you technical notices and support messages.'
        },
        {
            num: '03',
            title: 'Data Security',
            body: 'We implement reasonable security measures to protect your personal information from unauthorized access, use, or disclosure. However, no internet transmission is completely secure, and we cannot guarantee the security of your data.'
        },
        {
            num: '04',
            title: 'Cookies',
            body: 'We may use cookies and similar technologies to collect information about your interactions with our service and to maintain your session personalization.'
        }
    ];

    return (
        <div className="bg-[#F8F9FA] text-left overflow-x-hidden pb-6">
            <div className="pt-2 pb-5 border-b border-[#E2E8F0]">
                <div className="inline-flex items-center justify-center w-10 h-10 bg-[#F1F5F9] rounded-lg mb-3 border border-[#E2E8F0]">
                    <Shield size={20} className="text-[#0B4F6C]" strokeWidth={1.75} />
                </div>
                <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight mb-1">
                    Privacy Policy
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
                    If you have any questions about this Privacy Policy, please contact us at:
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

export default AppPrivacy;
