import { useState, useEffect } from 'react';
import { detectUserLocation, getCachedLocation, UserLocation } from '../lib/location';
import { useConsent } from '../contexts/ConsentContext';

export function useUserLocation() {
  const { consent } = useConsent();
  const [location, setLocation] = useState<UserLocation | null>(() => getCachedLocation());
  const [detecting, setDetecting] = useState(false);

  useEffect(() => {
    if (!consent.decided) return;
    if (!consent.functional) {
      setLocation(null);
      return;
    }
    if (location) return;
    let cancelled = false;
    setDetecting(true);
    detectUserLocation()
      .then((loc) => { if (!cancelled && loc) setLocation(loc); })
      .finally(() => { if (!cancelled) setDetecting(false); });
    return () => { cancelled = true; };
  }, [consent.decided, consent.functional, location]);

  return { location, detecting };
}
