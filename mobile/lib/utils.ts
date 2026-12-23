import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** For Alert.alert: Android's back button and a tap outside close the question. iPhone ignores it. */
export const CANCELABLE = { cancelable: true };
