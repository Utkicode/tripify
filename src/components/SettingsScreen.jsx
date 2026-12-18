import React from 'react';
import { Wrench } from 'lucide-react';

const SettingsScreen = () => {
  return (
    <div className="border-y border-[#E2E8F0] py-6 text-left">
      <div className="flex items-center gap-2 text-[#0B4F6C] mb-2">
        <Wrench size={18} strokeWidth={1.75} />
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569]">
          Settings
        </p>
      </div>
      <h2 className="text-lg font-bold text-[#0F172A] tracking-tight">Coming Soon</h2>
      <p className="text-sm text-[#475569] mt-1">This module is under development.</p>
    </div>
  );
};

export default SettingsScreen;
