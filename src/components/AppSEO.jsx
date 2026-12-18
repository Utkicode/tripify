import React from 'react';
import { SITE_URL } from '../constants.js';
import SEO from './common/SEO';

const AppSEO = ({ currentView }) => {
  return (
    <SEO
      title={
        currentView === 'dashboard' ? 'Dashboard' :
          currentView === 'about' ? 'About Us' :
            currentView === 'profile' ? 'My Profile' :
              currentView === 'protips' ? 'Pro Tips' :
                currentView === 'travel-expense-tracker' ? 'Best Travel Expense Tracker & Split Bill App' :
                  currentView === 'group-trip-planner' ? 'Group Trip Planner & Organizer' :
                    currentView === 'vacation-budget-app' ? 'Vacation Budget Planner & Calculator' :
                      currentView === 'itinerary-builder' ? 'Free Travel Itinerary Builder' : 'Trip Planner'
      }
      description={
        currentView === 'travel-expense-tracker' ? 'Track shared travel expenses, split bills instantly, and manage your vacation budget with TravelCFO. The best free app for group travel costs.' :
          currentView === 'group-trip-planner' ? 'Collaborate on trip itineraries with friends in real-time. Vote on activities, share documents, and plan the perfect group trip together.' :
            currentView === 'vacation-budget-app' ? 'Calculate your travel costs, set daily limits, and stay on budget. Visual analytics for your flight, hotel, and food expenses.' :
              currentView === 'itinerary-builder' ? 'Build detailed day-by-day travel itineraries. Drag and drop activities, add maps, and export your travel plan to PDF.' : "TravelCFO is the smartest way to plan trips, track expenses, and manage travel budgets. Free, private, and secure."
      }
      keywords={
        currentView === 'travel-expense-tracker' ? 'travel expense tracker, split bills, travel budget, cost sharing, expense manager' :
          currentView === 'group-trip-planner' ? 'group travel, plan trip with friends, collaborative itinerary, travel organizer' :
            currentView === 'vacation-budget-app' ? 'vacation cost, holiday budget, travel finance, trip calculator' :
              currentView === 'itinerary-builder' ? 'trip itinerary, travel schedule, daily planner, travel map' : 'travel planner, expense tracker, group travel, itinerary builder'
      }
      canonical={`${SITE_URL}/?view=${currentView}`}
    />
  );
};

export default AppSEO;
