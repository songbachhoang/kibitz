import { requireOptionalNativeModule, type NativeModule } from 'expo';

type Events = { onLines: (event: { lines: string[] }) => void };

declare class StockfishNativeModule extends NativeModule<Events> {
  info(): { name: string; network: string; threads: number };
  /**
   * Starts the engine once. Returns null when it runs, or why it couldn't start: at once on iOS, as
   * a promise on Android, which unpacks the network off the JS thread on first launch.
   */
  start(): string | null | Promise<string | null>;
  /** One UCI command, without the line break. */
  send(command: string): void;
}

/** Stockfish 19 compiled into the iOS and Android apps; null where the module isn't built (web). */
export const StockfishNative = requireOptionalNativeModule<StockfishNativeModule>('StockfishNative');
