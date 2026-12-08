export type AdSdk = {
  /** False on the web demo. */
  available: boolean;
  /** The interstitial unit to load: Google's test unit in debug builds, the real one in release, or null (no ads). */
  unitId(): string | null;
  /** Consent (Google UMP, a form only where the law asks for it) then SDK start. true = ads may be requested; false = no consent; null = couldn't tell (offline). */
  setup(): Promise<boolean | null>;
  /** Like setup, but never shows a form: true only if consent is already settled and allows ads. */
  readyQuietly(): Promise<boolean>;
  /** Start loading an ad in the background, unless one is loaded or loading. */
  load(unitId: string): void;
  isLoaded(): boolean;
  /** Show the loaded ad; resolves when it closes. `onShown` runs once it is on screen. Resolves false if nothing was shown. */
  show(onShown: () => void): Promise<boolean>;
  privacyOptionsRequired(): Promise<boolean>;
  /** Google's form to change the consent answer; resolves to the new setup() result. */
  showPrivacyOptions(): Promise<boolean | null>;
};
