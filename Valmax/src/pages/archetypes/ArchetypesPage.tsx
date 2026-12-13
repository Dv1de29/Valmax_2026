import { Image } from 'expo-image';
import { Check, CircleAlert, Lock } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/ThemedView';
import { Radius, ScreenPadding, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import {
  ARCHETYPE_AVATARS,
  ARCHETYPE_ORDER,
  getArchetypeProgress,
  PROFILE_ARCHETYPES,
  type ProfileArchetypeInput,
  resolveProfileArchetype,
} from '@/pages/home/components/profile-archetype';
import { useMapDiscovery } from '@/pages/home/use-map-discovery';
import { apiErrorMessage } from '@/services/api/api-error';
import { getLineup } from '@/services/api/lineup.api';
import { getMyPrizes } from '@/services/api/prizes.api';
import { getMySquad } from '@/services/api/squads.api';
import { getMyProgress } from '@/services/api/users.api';
import { ElevatedButton, EmptyState, ScreenHeader, SectionHeader } from '@/ui-components';

const HERO_AVATAR = 64;
const ROW_AVATAR = 54;

type ArchetypesState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; input: Omit<ProfileArchetypeInput, 'discoveryPercent'> };

/**
 * Archetypes showcase (Profile → Archetypes): displays the user's current active festival
 * archetype at the top, followed by all 7 archetypes (locked vs. active) with clear requirements
 * and live progress toward unlocking each one.
 */
export function ArchetypesPage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const discovery = useMapDiscovery();
  const [state, setState] = useState<ArchetypesState>({ status: 'loading' });
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const reload = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setState((prev) => (prev.status === 'ready' ? prev : { status: 'loading' }));
    try {
      const [progress, lineup, squad, prizes] = await Promise.all([
        getMyProgress(),
        getLineup(),
        getMySquad(),
        getMyPrizes(0, 1),
      ]);
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      setState({
        status: 'ready',
        input: {
          progress,
          squadSize: squad?.members.length ?? 0,
          savedSets: lineup.artists.filter((artist) => artist.saved).length,
          activePrizes: prizes.totalItems,
        },
      });
    } catch (e) {
      if (!mountedRef.current || requestId !== requestIdRef.current) return;
      setState({ status: 'error', message: apiErrorMessage(e, "Couldn't load archetypes.") });
    }
  }, []);

  useLoadOnFocus(reload);

  const renderBody = () => {
    if (state.status === 'loading') {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.streak.solid} />
        </View>
      );
    }

    if (state.status === 'error') {
      return (
        <View style={styles.center}>
          <EmptyState
            icon={CircleAlert}
            title="Couldn't load archetypes"
            message={state.message}
            action={
              <ElevatedButton variant="secondary" onPress={() => void reload()}>
                Try again
              </ElevatedButton>
            }
          />
        </View>
      );
    }

    const fullInput: ProfileArchetypeInput = {
      ...state.input,
      discoveryPercent: discovery ? discovery.percent : null,
    };
    const active = resolveProfileArchetype(fullInput);

    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + Spacing.five }]}>
        <View
          style={[
            styles.hero,
            { backgroundColor: colors.surface.top, borderColor: colors.streak.solid },
          ]}>
          <View
            style={[
              styles.heroAvatarFrame,
              { backgroundColor: colors.surface.underground, borderColor: colors.border.default },
            ]}>
            <Image
              source={ARCHETYPE_AVATARS[active.id]}
              style={styles.heroAvatar}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={0}
              accessibilityIgnoresInvertColors
            />
          </View>
          <View style={styles.heroText}>
            <Text style={[Type.label, { color: colors.streak.text }]}>Your current archetype</Text>
            <Text style={[styles.heroTitle, { color: colors.text.primary }]} numberOfLines={1}>
              {active.label}
            </Text>
            <Text style={[Type.caption, { color: colors.text.secondary }]}>{active.tagline}</Text>
          </View>
        </View>

        <View style={styles.listSection}>
          <SectionHeader
            eyebrow="7 festival identities"
            title="All archetypes"
          />

          <View style={styles.list}>
            {ARCHETYPE_ORDER.map((id) => {
              const item = PROFILE_ARCHETYPES[id];
              const isActive = active.id === id;
              const isLocked = !isActive;
              const metric = getArchetypeProgress(id, fullInput);

              return (
                <View
                  key={id}
                  style={[
                    styles.card,
                    {
                      backgroundColor: colors.surface.top,
                      borderColor: isActive ? colors.streak.solid : colors.border.default,
                    },
                  ]}>
                  <View style={styles.cardTop}>
                    <View
                      style={[
                        styles.rowAvatarFrame,
                        { backgroundColor: colors.surface.underground, borderColor: colors.border.default },
                      ]}>
                      <Image
                        source={ARCHETYPE_AVATARS[id]}
                        style={[styles.rowAvatar, isLocked && styles.lockedAvatar]}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                        transition={0}
                        accessibilityIgnoresInvertColors
                      />
                      {isLocked ? (
                        <View style={[StyleSheet.absoluteFill, styles.lockOverlay, { backgroundColor: colors.overlay.scrim }]}>
                          <Lock color={colors.text.inverted} size={18} strokeWidth={2.4} />
                        </View>
                      ) : null}
                    </View>

                    <View style={styles.cardInfo}>
                      <View style={styles.titleRow}>
                        <Text
                          style={[
                            Type.subheading,
                            { color: isActive ? colors.text.primary : colors.text.secondary },
                          ]}
                          numberOfLines={1}>
                          {item.label}
                        </Text>

                        {isActive ? (
                          <View style={[styles.badge, { backgroundColor: colors.streak.solid }]}>
                            <Check color={colors.streak.onSolid} size={12} strokeWidth={2.8} />
                            <Text style={[styles.badgeText, { color: colors.streak.onSolid }]}>Active</Text>
                          </View>
                        ) : (
                          <View style={[styles.badge, { backgroundColor: colors.surface.selected }]}>
                            <Lock color={colors.text.tertiary} size={11} strokeWidth={2.4} />
                            <Text style={[styles.badgeText, { color: colors.text.tertiary }]}>Locked</Text>
                          </View>
                        )}
                      </View>

                      <Text style={[Type.caption, { color: colors.text.tertiary }]} numberOfLines={1}>
                        {item.tagline}
                      </Text>
                    </View>
                  </View>

                  <Text style={[Type.caption, styles.requirement, { color: colors.text.secondary }]}>
                    {item.requirement}
                  </Text>

                  <View style={styles.progressBlock}>
                    <View style={[styles.track, { backgroundColor: colors.surface.selected }]}>
                      <View
                        style={[
                          styles.fill,
                          {
                            width: `${Math.max(4, Math.round(metric.fraction * 100))}%`,
                            backgroundColor: isActive ? colors.streak.solid : colors.text.tertiary,
                          },
                        ]}
                      />
                    </View>
                    <Text style={[styles.metricLabel, { color: colors.text.tertiary }]}>{metric.status}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader eyebrow="Profile" title="Archetypes" showBack />
      {renderBody()}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: ScreenPadding,
  },
  scroll: {
    paddingHorizontal: ScreenPadding,
    paddingTop: Spacing.two,
    gap: Spacing.four,
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three + 2,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
  },
  heroAvatarFrame: {
    width: HERO_AVATAR + 6,
    height: HERO_AVATAR + 6,
    borderRadius: Radius.md + 3,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  heroAvatar: {
    width: HERO_AVATAR,
    height: HERO_AVATAR,
    borderRadius: Radius.md,
  },
  heroText: {
    flex: 1,
    gap: 2,
  },
  heroTitle: {
    fontSize: 24,
    lineHeight: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  listSection: {
    gap: Spacing.three,
  },
  list: {
    gap: Spacing.three - 2,
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.three + 2,
    gap: Spacing.two + 2,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  rowAvatarFrame: {
    width: ROW_AVATAR + 4,
    height: ROW_AVATAR + 4,
    borderRadius: Radius.md + 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rowAvatar: {
    width: ROW_AVATAR,
    height: ROW_AVATAR,
    borderRadius: Radius.md - 2,
  },
  lockedAvatar: {
    opacity: 0.42,
  },
  lockOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: {
    flex: 1,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 24,
    paddingHorizontal: 9,
    borderRadius: Radius.pill,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  requirement: {
    lineHeight: 19,
  },
  progressBlock: {
    gap: 5,
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  metricLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
});
