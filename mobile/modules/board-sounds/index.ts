import { requireOptionalNativeModule } from 'expo';

/** The sounds in ios/sounds, by file name. */
type BoardSounds = {
  /** Gets every sound ready to play at once. */
  load(): void;
  play(name: string): void;
};

/** Missing on the web and in a build made before it was added: everything still works, silently. */
export default requireOptionalNativeModule<BoardSounds>('BoardSounds');
