import { useAppDispatch, useAppSelector } from '@/store';
import {
  APPEARANCE_CHOICES,
  type AppearanceChoice,
  selectAppearance,
  setAppearance,
} from '@/store/settings/settings.slice';
import { SegmentedControl } from '@/ui-components';

const LABELS: Record<AppearanceChoice, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

const OPTIONS = APPEARANCE_CHOICES.map((choice) => ({ value: choice, label: LABELS[choice] }));

/** Segmented control for the app's appearance setting. */
export function AppearancePicker() {
  const dispatch = useAppDispatch();
  const appearance = useAppSelector(selectAppearance);

  return <SegmentedControl options={OPTIONS} value={appearance} onChange={(choice) => dispatch(setAppearance(choice))} />;
}
