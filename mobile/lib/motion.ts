import { Easing, withTiming, ZoomIn } from 'react-native-reanimated';

// How things arrive, the same everywhere.

/** Pops up, past its size once and back, in under half a second. */
export const pop = (delay = 0) => ZoomIn.delay(delay).springify().damping(15).stiffness(320).mass(0.8);

/**
 * The next thing takes the place of the last: a short slide from the right. It's opaque from the first
 * frame, as fading in would let the dark page flash through a board.
 */
export const takePlace = () => {
  'worklet';
  return {
    initialValues: { transform: [{ translateX: 44 }] },
    animations: { transform: [{ translateX: withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) }) }] },
  };
};
