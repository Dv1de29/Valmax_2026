import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

export interface LoadOnFocusOptions {
  /**
   * Also run when the screen mounts (default `true`). Pass `false` when the screen's content
   * already loads itself on mount (e.g. `UserListSection`s) and only needs refreshing on return.
   */
  onMount?: boolean;
}

/**
 * Runs `load` when the screen mounts and again every time it regains focus (e.g. back from another
 * tab or screen). Use it instead of `useFocusEffect` alone: on the app's first screen (Home, right
 * after launch or login) the initial focus event doesn't arrive, so a focus-only screen stays empty
 * until the user switches tabs. A call while one is still running is skipped, so mount + focus
 * firing together send the requests once.
 *
 * `load` must be stable (`useCallback`) and handle its own errors.
 */
export function useLoadOnFocus(load: () => Promise<void> | void, { onMount = true }: LoadOnFocusOptions = {}): void {
  const running = useRef<Promise<void> | null>(null);
  /** True until the mount's effects have all run: a focus event in that window is the mount itself. */
  const isMounting = useRef(true);

  const run = useCallback(() => {
    running.current ??= Promise.resolve(load()).finally(() => {
      running.current = null;
    });
  }, [load]);

  useEffect(() => {
    if (onMount) run();
    // Runs after every effect of this commit, including an initial focus event if one arrives.
    const done = setTimeout(() => {
      isMounting.current = false;
    });
    return () => clearTimeout(done);
    // Mount only: later changes of `load` don't count as a new mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFocusEffect(
    useCallback(() => {
      // The mount already loaded (or, with `onMount: false`, the content loads itself).
      if (isMounting.current) return;
      run();
    }, [run]),
  );
}
