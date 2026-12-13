import { StyleSheet } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';

export const AVATAR_SIZE = 72;
const BADGE_SIZE = 26;

export const styles = StyleSheet.create({
  container: {
    gap: Spacing.three + 4,
  },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  pressed: {
    opacity: 0.75,
  },
  /** Dims the photo while an upload runs. */
  uploading: {
    ...StyleSheet.absoluteFill,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** Small camera chip on the photo's bottom-right edge. */
  badge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_SIZE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  names: {
    flex: 1,
    gap: 2,
    alignItems: 'flex-start',
  },
  edit: {
    marginTop: Spacing.one + 2,
    height: 30,
    paddingHorizontal: Spacing.three,
    borderRadius: Radius.pill,
    justifyContent: 'center',
  },
  editText: {
    fontWeight: '600',
  },
  stats: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  archetypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 4,
    paddingBottom: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  archetypeAvatar: {
    width: 42,
    height: 42,
    borderRadius: Radius.sm,
  },
  archetypeText: {
    flex: 1,
    gap: 1,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 32,
  },
  progress: {
    gap: Spacing.one + 2,
  },
});
