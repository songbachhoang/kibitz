import Storage from 'expo-sqlite/kv-store';
import type { AdState } from './rules';

// The two dates the once-a-day rule needs, kept on the phone in the key-value store. Nothing else
// about ads is saved, and nothing leaves the phone from here.
const KEY = 'kibitz:ads';

export function getAdState(): AdState {
  try {
    const raw = Storage.getItemSync(KEY);
    const v = raw ? (JSON.parse(raw) as unknown) : null;
    if (!v || typeof v !== 'object') return {};
    const { firstOpenDay, lastShownAt } = v as Record<string, unknown>;
    return {
      ...(typeof firstOpenDay === 'string' && { firstOpenDay }),
      ...(typeof lastShownAt === 'number' && { lastShownAt }),
    };
  } catch {
    return {}; // a broken entry reads as "never opened": no ad until a later day
  }
}

export function setAdState(s: AdState) {
  Storage.setItemSync(KEY, JSON.stringify(s));
}
