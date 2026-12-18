import React from 'react';
import { motion } from 'motion/react';

const TripAccessDenied = ({ onGoToTrips }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="flex items-center justify-center min-h-screen px-4 bg-[#F8F9FA] overflow-x-hidden"
    >
      <div className="text-left max-w-md w-full border-y border-[#E2E8F0] py-6">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-1">
          Restricted
        </p>
        <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">Access Denied</h2>
        <p className="text-[#475569] mt-2 text-sm">You don&apos;t have access to this trip.</p>
        <button
          onClick={onGoToTrips}
          className="btn-primary mt-4 min-h-11 px-5 py-2.5 rounded-lg text-sm"
        >
          Go to My Trips
        </button>
      </div>
    </motion.div>
  );
};

export default TripAccessDenied;
