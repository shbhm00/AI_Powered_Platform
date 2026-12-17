import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { initializeExperienceRegistry } from '../registration/registerExperiences';
import { ExperienceDashboard } from './ExperienceDashboard';

// Explicitly register all experiences once during application initialization,
// prior to rendering the dashboard.
initializeExperienceRegistry();

export function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <ExperienceDashboard />
    </SafeAreaProvider>
  );
}

export default App;
