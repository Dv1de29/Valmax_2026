import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';

export interface AuthSwitchLinkProps {
  /** e.g. "Don't have an account?" */
  prompt: string;
  /** e.g. "Sign up" */
  action: string;
  onPress: () => void;
  disabled?: boolean;
}

/** "Prompt? Action" link under an auth form: Login ⇄ Register, or the dev menu. */
export function AuthSwitchLink({ prompt, action, onPress, disabled }: AuthSwitchLinkProps) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${prompt} ${action}`}
      disabled={disabled}
      onPress={onPress}
      hitSlop={Spacing.two}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
      <ThemedText type="small" themeColor="secondary">
        {prompt}{' '}
        <ThemedText type="smallBold" themeColor="interactive">
          {action}
        </ThemedText>
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    alignSelf: 'center',
    paddingVertical: Spacing.two,
  },
  pressed: {
    opacity: 0.5,
  },
});
