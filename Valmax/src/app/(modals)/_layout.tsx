import { Stack } from 'expo-router';

/** Slide-up screens. The root stack presents this group with `presentation: 'modal'`. */
export default function ModalsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
