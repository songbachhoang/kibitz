import { requireOptionalNativeModule } from 'expo';

type Native = {
  availability(): string;
  reword(text: string, instructions: string): Promise<string>;
};

// Missing on Android and on builds without the module: then rewording is simply unavailable.
const native = requireOptionalNativeModule<Native>('KibitzReword');

export type RewordAvailability = 'available' | 'not-enabled' | 'not-ready' | 'device-not-eligible' | 'unsupported';

export function rewordAvailability(): RewordAvailability {
  try {
    return (native?.availability() as RewordAvailability) ?? 'unsupported';
  } catch {
    return 'unsupported';
  }
}

export function rewordNative(text: string, instructions: string): Promise<string> {
  if (!native) return Promise.reject(new Error('unsupported'));
  return native.reword(text, instructions);
}
