import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { DAY_NIGHT } from '../config';
import type { MapVariant, MapVariantMode } from '../types';

export interface DayNightVariant {
  mode: MapVariantMode;
  variant: MapVariant;
  setMode: (mode: MapVariantMode) => void;
}

export function variantAt(date: Date): MapVariant {
  const hour = date.getHours();
  return hour >= DAY_NIGHT.dayStartHour && hour < DAY_NIGHT.nightStartHour ? 'day' : 'night';
}

const localTimeVariant = () => variantAt(new Date());

export function useDayNightVariant(initialMode: MapVariantMode = 'auto'): DayNightVariant {
  const [mode, setMode] = useState<MapVariantMode>(initialMode);
  const [localVariant, setLocalVariant] = useState<MapVariant>(localTimeVariant);

  useEffect(() => {
    if (mode !== 'auto') return;
    const sync = () => setLocalVariant(localTimeVariant());
    sync();
    const timer = setInterval(sync, DAY_NIGHT.checkMs);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [mode]);

  return { mode, variant: mode === 'auto' ? localVariant : mode, setMode };
}
