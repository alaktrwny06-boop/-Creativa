import type { CapacitorConfig } from '@capacitor/cli';

/**
 * iOS app settings.
 * appId must match the Bundle ID you register in your Apple Developer account. Change it before submission.
 */
const config: CapacitorConfig = {
  appId: 'sa.bad.planner2027',
  appName: 'بدء 2027',
  webDir: 'dist',
  backgroundColor: '#FFFFFF',
  ios: {
    contentInset: 'never',
    backgroundColor: '#FFFFFF',
    limitsNavigationsToAppBoundDomains: false,
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#FFFFFF',
      showSpinner: false,
    },
  },
};

export default config;
