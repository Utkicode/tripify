import React, { Suspense, lazy } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { AppLoadingSkeleton } from './common/LoadingSkeleton';

const LandingPage = lazy(() => import('./LandingPage'));
const PublicLayout = lazy(() => import('./common/PublicLayout'));
const Features = lazy(() => import('./Features'));
const About = lazy(() => import('./About'));
const ProTips = lazy(() => import('./ProTips'));
const AppPrivacy = lazy(() => import('./AppPrivacy'));
const TermsOfService = lazy(() => import('./TermsOfService'));

const PublicViews = ({ currentView, setCurrentView }) => {
  if (currentView === 'dashboard') {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<AppLoadingSkeleton />}>
          <LandingPage currentView={currentView} setCurrentView={setCurrentView} />
        </Suspense>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={<AppLoadingSkeleton />}>
        <PublicLayout setCurrentView={setCurrentView} currentView={currentView}>
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="w-full min-w-0 overflow-x-hidden"
          >
            {currentView === 'features' && <Features setCurrentView={setCurrentView} />}
            {currentView === 'about' && <About setCurrentView={setCurrentView} />}
            {currentView === 'protips' && <ProTips setCurrentView={setCurrentView} />}
            {currentView === 'privacy' && <AppPrivacy />}
            {currentView === 'terms' && <TermsOfService />}
            {/* Fallback to Landing if unknown view or is a SEO landing view */}
            {['features', 'about', 'protips', 'privacy', 'terms'].indexOf(currentView) === -1 && (
              <LandingPage currentView={currentView} setCurrentView={setCurrentView} isEmbedded={true} />
            )}
          </motion.div>
        </PublicLayout>
      </Suspense>
    </MotionConfig>
  );
};

export default PublicViews;
