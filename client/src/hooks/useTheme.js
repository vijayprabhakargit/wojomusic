import { useEffect, useState, useCallback } from 'react';
import { getTheme, setTheme, subscribeTheme, DEFAULT_THEME_ID } from '../utils/theme';

// Reactive theme hook. Returns [themeId, setThemeId] and re-renders whenever
// the theme changes anywhere in the app (pickers, storage events, etc.).
export function useTheme() {
  const [theme, setThemeState] = useState(() => getTheme() || DEFAULT_THEME_ID);

  useEffect(() => {
    const unsub = subscribeTheme(() => setThemeState(getTheme() || DEFAULT_THEME_ID));
    return unsub;
  }, []);

  const update = useCallback((id) => {
    setTheme(id || DEFAULT_THEME_ID);
  }, []);

  return [theme, update];
}

export default useTheme;
