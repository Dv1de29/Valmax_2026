import { X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { MaxContentWidth, Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

import { IconButton } from '../icon-button';

export interface BottomSheetProps {
  visible: boolean;
  title: string;
  /** Called for a tap on the dimmed area and the Android back button. */
  onClose: () => void;
  /** Ignore `onClose` meanwhile (e.g. while saving). */
  isDismissDisabled?: boolean;
  /** A ✕ button left of the title that calls `onClose`. */
  showCloseButton?: boolean;
  children: ReactNode;
}

/**
 * A drawer that slides up from the bottom over a dimmed screen and stays above the keyboard.
 * Works the same on iOS, Android and web, and follows the theme.
 *
 * @example
 * <BottomSheet visible={isOpen} title="Create a squad" onClose={() => setIsOpen(false)}>
 *   <TextField label="Squad name" … />
 * </BottomSheet>
 */
export function BottomSheet({
  visible,
  title,
  onClose,
  isDismissDisabled = false,
  showCloseButton = false,
  children,
}: BottomSheetProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const close = () => {
    if (!isDismissDisabled) onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.scrim, { backgroundColor: colors.overlay.scrim }]}>
        <Pressable accessibilityLabel="Close" onPress={close} style={StyleSheet.absoluteFill} />
        <Animated.View
          entering={SlideInDown.springify().damping(22).stiffness(220)}
          style={[
            styles.sheet,
            { backgroundColor: colors.surface.top, borderColor: colors.border.default, paddingBottom: insets.bottom + Spacing.four },
          ]}>
          <View style={[styles.handle, { backgroundColor: colors.border.strong }]} />
          <View style={styles.header}>
            {showCloseButton ? (
              <IconButton
                variant="filled"
                size={36}
                disabled={isDismissDisabled}
                icon={(color) => <X color={color} size={18} />}
                accessibilityLabel="Close"
                onPress={close}
              />
            ) : null}
            <ThemedText style={[Type.heading, styles.title]} numberOfLines={1}>
              {title}
            </ThemedText>
          </View>
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: 0,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    marginBottom: Spacing.two,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  title: {
    flex: 1,
  },
});
