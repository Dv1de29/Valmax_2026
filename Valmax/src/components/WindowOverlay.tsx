import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

export function WindowOverlay({ children }: { children: ReactNode }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {children}
    </View>
  );
}
