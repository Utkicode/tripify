import React, { lazy, Suspense } from 'react';
import { motion } from 'motion/react';
import { LoadingSkeleton } from './common/LoadingSkeleton';

const SettingsScreen = lazy(() => import('./SettingsScreen'));

const TripList = lazy(() => import('./TripList'));
const Dashboard = lazy(() => import('./Dashboard'));
const About = lazy(() => import('./About'));
const Profile = lazy(() => import('./Profile'));
const ProTips = lazy(() => import('./ProTips'));
const GlobalExpenses = lazy(() => import('./GlobalExpenses'));
const AppPrivacy = lazy(() => import('./AppPrivacy'));
const TermsOfService = lazy(() => import('./TermsOfService'));

const VALID_AUTH_VIEWS = new Set([
  'dashboard',
  'trips',
  'about',
  'profile',
  'protips',
  'privacy',
  'terms',
  'expenses',
  'settings',
]);

const AuthenticatedViews = ({
  currentView,
  setCurrentView,
  user,
  tripsList,
  tripLoading = false,
  setCurrentTripId,
  createNewTrip,
  deleteTrip,
  setTargetTab,
  handleLogout,
}) => {
  const resolvedView = VALID_AUTH_VIEWS.has(currentView) ? currentView : 'dashboard';

  return (
    <motion.div
      key={resolvedView}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="w-full min-w-0 overflow-x-hidden"
    >
      {resolvedView === 'dashboard' && (
        <Dashboard
          user={user}
          tripsList={tripsList}
          isLoading={tripLoading}
          setCurrentTripId={setCurrentTripId}
          createNewTrip={createNewTrip}
          deleteTrip={deleteTrip}
          setCurrentView={setCurrentView}
          setTargetTab={setTargetTab}
        />
      )}

      {resolvedView === 'trips' && (
        <TripList
          tripsList={tripsList}
          setCurrentTripId={setCurrentTripId}
          createNewTrip={createNewTrip}
          deleteTrip={deleteTrip}
        />
      )}

      {resolvedView === 'about' && <About setCurrentView={setCurrentView} />}
      {resolvedView === 'profile' && <Profile user={user} onLogout={handleLogout} />}
      {resolvedView === 'protips' && (
        <ProTips
          user={user}
          tripsList={tripsList}
          setCurrentView={setCurrentView}
          setCurrentTripId={setCurrentTripId}
        />
      )}
      {resolvedView === 'privacy' && <AppPrivacy />}
      {resolvedView === 'terms' && <TermsOfService />}

      {resolvedView === 'expenses' && (
        <GlobalExpenses
          tripsList={tripsList}
          setCurrentView={setCurrentView}
          setCurrentTripId={setCurrentTripId}
        />
      )}

      {resolvedView === 'settings' && (
        <Suspense fallback={<LoadingSkeleton count={1} height="h-40" />}>
          <SettingsScreen />
        </Suspense>
      )}
    </motion.div>
  );
};

export default AuthenticatedViews;
