import { requireOptionalNativeModule, type NativeModule } from 'expo';

type Events = { onLines: (event: { lines: string[] }) => void };

declare class StockfishNativeModule extends NativeModule<Events> {
  info(): { name: string; network: string; threads: number };
  /** Starts the engine once. Returns null when it runs, or why it couldn't start. */
  start(): string | null;
  /** One UCI command, without the line break. */
  send(command: string): void;
}

/** Stockfish 19 compiled into the iOS app; null where the module isn't built (Android, web). */
export const StockfishNative = requireOptionalNativeModule<StockfishNativeModule>('StockfishNative');
