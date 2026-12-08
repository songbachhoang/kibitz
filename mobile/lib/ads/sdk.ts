import type { AdSdk } from './types';

/** Web demo: no ads. The phone code is in sdk.native.ts. */
export const sdk: AdSdk = {
  available: false,
  unitId: () => null,
  setup: async () => false,
  readyQuietly: async () => false,
  load: () => undefined,
  isLoaded: () => false,
  show: async () => false,
  privacyOptionsRequired: async () => false,
  showPrivacyOptions: async () => false,
};
