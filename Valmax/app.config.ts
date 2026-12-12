import type { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * `app.json` is the real config. With `VALMAX_WEB_SPA=1`, web is served as a single-page app
 * (no server rendering), which makes `npx expo start --web` usable for quick design previews in a
 * browser. Phones and builds are unaffected.
 */
export default ({ config }: ConfigContext): ExpoConfig => {
  const base = config as ExpoConfig;
  if (process.env.VALMAX_WEB_SPA !== '1') return base;
  return { ...base, web: { ...base.web, output: 'single' } };
};
