import { createContext, useContext, ReactNode } from 'react';
import { useUserLocation } from '../hooks/useUserLocation';
import { UserLocation } from '../lib/location';

interface LocationContextType {
  location: UserLocation | null;
  detecting: boolean;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: ReactNode }) {
  const { location, detecting } = useUserLocation();
  return (
    <LocationContext.Provider value={{ location, detecting }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationInfo() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationInfo must be used within a LocationProvider');
  return ctx;
}
