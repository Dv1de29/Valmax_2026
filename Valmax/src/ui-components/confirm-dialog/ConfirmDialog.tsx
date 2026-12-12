import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

import { ElevatedButton } from '../elevated-button';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message?: string;
  /** e.g. "Kick". */
  confirmLabel: string;
  /** Default "Cancel". */
  cancelLabel?: string;
  /** Red confirm button, for actions that remove or can't be undone. */
  destructive?: boolean;
  onConfirm: () => void;
  /** Also called for a tap outside the card and the Android back button. */
  onCancel: () => void;
  /** Spinner on the confirm button; both buttons ignore presses meanwhile. */
  isConfirming?: boolean;
}

/**
 * A centered "are you sure?" card over a dimmed screen. Works the same on iOS, Android and web
 * (unlike `Alert`, which has no buttons on web) and follows the theme.
 *
 * @example
 * <ConfirmDialog
 *   visible={target !== null}
 *   title="Kick member"
 *   message={`Are you sure you want to kick @${target?.username} from your squad?`}
 *   confirmLabel="Kick"
 *   destructive
 *   onConfirm={kick}
 *   onCancel={() => setTarget(null)}
 * />
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
  isConfirming = false,
}: ConfirmDialogProps) {
  const colors = useColors();
  const cancel = () => {
    if (!isConfirming) onCancel();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={cancel}>
      <Pressable
        accessibilityLabel={cancelLabel}
        onPress={cancel}
        style={[styles.scrim, { backgroundColor: colors.overlay.scrim }]}>
        {/* Swallows taps so pressing the card doesn't count as "outside". */}
        <Pressable
          accessibilityRole="alert"
          onPress={() => undefined}
          style={[styles.card, { backgroundColor: colors.surface.top, borderColor: colors.border.default }]}>
          <View style={styles.text}>
            <ThemedText style={styles.title}>{title}</ThemedText>
            {message ? <ThemedText themeColor="secondary">{message}</ThemedText> : null}
          </View>
          <View style={styles.buttons}>
            <View style={styles.button}>
              <ElevatedButton variant="flat" isFullWidth disabled={isConfirming} onPress={cancel}>
                {cancelLabel}
              </ElevatedButton>
            </View>
            <View style={styles.button}>
              <ElevatedButton
                variant={destructive ? 'destructive' : 'primary'}
                isFullWidth
                isLoading={isConfirming}
                onPress={onConfirm}>
                {confirmLabel}
              </ElevatedButton>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: {
    width: '100%',
    maxWidth: MaxContentWidth / 2,
    gap: Spacing.four,
    padding: Spacing.four,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: {
    gap: Spacing.two,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: 700,
    letterSpacing: -0.4,
  },
  buttons: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  button: {
    flex: 1,
  },
});
