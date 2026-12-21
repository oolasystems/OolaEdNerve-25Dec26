import { useColorScheme as useRNColorScheme } from 'react-native';

/**
 * Web color scheme hook. React Native's `useColorScheme` already reads the
 * active scheme on the client, so no extra hydration state is required.
 */
export function useColorScheme() {
  return useRNColorScheme() ?? 'light';
}
