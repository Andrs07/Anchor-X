import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pasantias.maritime',
  appName: 'Anchor',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#0f172a'
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0f172a'
    }
  }
};

export default config;
