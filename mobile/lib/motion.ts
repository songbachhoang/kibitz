import { Easing, FadeIn, FadeOut, withTiming, ZoomIn } from 'react-native-reanimated';

// How things arrive and leave, the same everywhere. What stays the same between two things doesn't move:
// the next puzzle comes up on the board the last one was on.

const OUT = Easing.out(Easing.cubic);

/** Pops up, past its size once and back, in under half a second. */
export const pop = (delay = 0) => ZoomIn.delay(delay).springify().damping(15).stiffness(320).mass(0.8);

const CHANGE_MS = 220;

/**
 * The next thing comes up over the last one, which stays in full underneath until it's covered (`stay`):
 * the page never shows through, and where both have a board only the pieces change.
 */
export const comeUp = FadeIn.duration(CHANGE_MS).easing(Easing.inOut(Easing.quad));
/** The same for a whole page: building it takes a few frames, which would come out of the fade. */
export const pageUp = FadeIn.delay(90).duration(CHANGE_MS + 40).easing(Easing.inOut(Easing.quad));
export const stay = () => {
  'worklet';
  return {
    initialValues: { opacity: 1 },
    // Almost nothing, but it holds the view for longer than the next one needs.
    animations: { opacity: withTiming(0.99, { duration: CHANGE_MS + 200 }) },
  };
};

/** What lay over a page goes, and the page is there. */
export const uncover = FadeOut.duration(CHANGE_MS).easing(Easing.inOut(Easing.quad));

/** New words in the same place: a small step up. Opaque from the first frame, or the bubble would blink empty. */
export const settle = () => {
  'worklet';
  return {
    initialValues: { transform: [{ translateY: 7 }] },
    animations: { transform: [{ translateY: withTiming(0, { duration: 200, easing: OUT }) }] },
  };
};

/** Something extra that comes and goes where nothing was: an arrow, a row of choices. */
export const appear = FadeIn.duration(160);
export const vanish = FadeOut.duration(120);

/** How long a screen takes to slide in: heavy work waits for it, or the slide stutters. */
export const SLIDE_MS = 450;
