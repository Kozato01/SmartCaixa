import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.smartcaixa.app',
  appName: 'SmartCaixa AI',
  webDir: 'dist',
  server: {
    // Em desenvolvimento o backend roda em http:// (sem TLS); o esquema http
    // evita bloqueio de "mixed content" e o cleartext libera o tráfego no Android.
    androidScheme: 'http',
    cleartext: true,
  },
};

export default config;
