import React from 'react';
import { Wrench } from 'lucide-react';

const SettingsScreen = () => {
  return (
    <div className="border-y border-line py-6 text-left">
      <div className="flex items-center gap-2 text-primary-ink mb-2">
        <Wrench size={18} strokeWidth={1.75} />
        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
          Settings
        </p>
      </div>
      <h2 className="text-lg font-bold text-ink tracking-tight">Coming Soon</h2>
      <p className="text-sm text-ink-muted mt-1">This module is under development.</p>
    </div>
  );
};

export default SettingsScreen;
