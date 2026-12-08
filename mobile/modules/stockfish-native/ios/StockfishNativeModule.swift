import ExpoModulesCore

/// Stockfish 19 compiled into the app (see SFEngine.mm). JS starts it once, sends UCI commands and
/// listens to "onLines".
public class StockfishNativeModule: Module {
  static let network = "nn-1a298aa575a0"
  /// Every core but one (the app stays responsive), at most 4: reviews search each position to a
  /// fixed depth, and past 4 threads that got no faster on an M-series Mac (85 plies at depth 14:
  /// 8.5 s on 1 thread, 6.9 s on 4 or 6).
  static let threads = min(4, max(1, ProcessInfo.processInfo.activeProcessorCount - 1))

  public func definition() -> ModuleDefinition {
    Name("StockfishNative")

    Events("onLines")

    Function("info") { () -> [String: Any] in
      ["name": "Stockfish 19", "network": "\(Self.network).nnue", "threads": Self.threads]
    }

    // Returns nil once the engine is running, or why it couldn't start.
    Function("start") { () -> String? in
      guard let path = Bundle.main.path(forResource: Self.network, ofType: "nnue") else {
        return "The Stockfish network file is missing from the app."
      }
      return SFEngine.start(withNetwork: path, threads: Self.threads) { [weak self] lines in
        self?.sendEvent("onLines", ["lines": lines])
      }
    }

    Function("send") { (command: String) in
      SFEngine.send(command)
    }
  }
}
