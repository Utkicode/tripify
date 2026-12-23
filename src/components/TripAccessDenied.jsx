import React from 'react';
import { motion } from 'motion/react';
import { Compass } from 'lucide-react';

const TripAccessDenied = ({
  onGoToTrips,
  eyebrow = 'Trip Unavailable',
  title = 'This trip does not exist',
  description = 'It may have been deleted or is no longer available.',
  buttonLabel = 'Go to My Trips',
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="flex items-center justify-center min-h-screen px-4 bg-app overflow-x-hidden"
    >
      <div className="text-center max-w-md w-full bg-surface border border-line rounded-2xl p-6 sm:p-7">
        <div className="w-12 h-12 rounded-2xl bg-surface-soft text-ink-muted flex items-center justify-center mx-auto mb-4">
          <Compass size={22} strokeWidth={1.75} />
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
          {eyebrow}
        </p>
        <h2 className="text-xl font-bold text-ink tracking-tight">{title}</h2>
        <p className="text-ink-muted mt-2 text-sm leading-relaxed">{description}</p>
        <button
          type="button"
          onClick={onGoToTrips}
          className="btn-primary mt-5 min-h-11 px-6 text-sm"
        >
          {buttonLabel}
        </button>
      </div>
    </motion.div>
  );
};

export default TripAccessDenied;
