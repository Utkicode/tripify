import React from 'react';
import { motion } from 'motion/react';

const TripAccessDenied = ({
  onGoToTrips,
  eyebrow = 'Trip Unavailable',
  title = 'This trip does not exist',
  description = 'It may have been deleted or is no longer available.',
  buttonLabel = 'Go to My Trips',
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="flex items-center justify-center min-h-screen px-4 bg-app overflow-x-hidden"
    >
      <div className="text-left max-w-md w-full border-y border-line py-6">
        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-1">
          {eyebrow}
        </p>
        <h2 className="text-xl font-bold text-ink tracking-tight">{title}</h2>
        <p className="text-ink-muted mt-2 text-sm">{description}</p>
        <button
          onClick={onGoToTrips}
          className="btn-primary mt-4 min-h-11 px-5 py-2.5 rounded-lg text-sm"
        >
          {buttonLabel}
        </button>
      </div>
    </motion.div>
  );
};

export default TripAccessDenied;
