import { Clover, Gift, type LucideIcon, Sparkle, Ticket } from 'lucide-react-native';

import { useColors } from '@/hooks/use-colors';
import type { WheelIconApi } from '@/services/api/api.types';

const ICONS: Record<WheelIconApi, LucideIcon> = {
  TICKET: Ticket,
  GIFT: Gift,
  STAR: Sparkle,
  CLOVER: Clover,
};

interface WheelPrizeIconProps {
  icon: WheelIconApi;
  size: number;
}

/** The icon of a wheel prize, in the wheel's colors: tickets in navy, special prizes in crimson. */
export function WheelPrizeIcon({ icon, size }: WheelPrizeIconProps) {
  const colors = useColors();
  const Icon = ICONS[icon];
  return (
    <Icon
      color={icon === 'TICKET' ? colors.wheel.icon : colors.wheel.iconHighlight}
      size={size}
      strokeWidth={1.6}
    />
  );
}
