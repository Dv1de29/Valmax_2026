import { Stack } from 'expo-router';

/** Screens shown while signed out (see the guards in `app/_layout.tsx`). */
export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
