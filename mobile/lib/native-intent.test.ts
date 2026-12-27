import { describe, expect, it } from 'vitest';
import { redirectSystemPath } from '../app/+native-intent';

const to = (path: string) => redirectSystemPath({ path, initial: true });

describe('where links from outside go', () => {
  it('something shared from another app opens the screen that reads it', () => {
    expect(to('matewise://expo-sharing')).toMatch(/^\/incoming\?at=\d+$/);
    expect(to('/expo-sharing')).toMatch(/^\/incoming\?at=\d+$/);
  });
  it('a game link keeps its game, and other paths stay as they are', () => {
    expect(to('https://www.livesoft.ca/matewise/g#AbC_1')).toBe('/shared?g=AbC_1');
    expect(to('matewise://g#AbC')).toBe('/shared?g=AbC');
    expect(to('matewise://traps/legal')).toBe('matewise://traps/legal');
  });
});
