import { StyleSheet } from 'react-native';

import { ElevatedButton, type ElevatedButtonProps } from '../elevated-button';

/**
 * Small pill for list-row actions ("Accept", "Add"): the app's `ElevatedButton`
 * at row size. Solid `pink` by default (no gradient, like the Quests buttons); `flat` for passive states
 * like "Requested".
 */
export function RowButton({ variant = 'pink', ...props }: ElevatedButtonProps) {
  return (
    <ElevatedButton
      variant={variant}
      faceHeight={36}
      containerStyle={styles.container}
      textStyle={styles.label}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
  },
});
