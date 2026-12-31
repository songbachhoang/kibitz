import AVFoundation
import ExpoModulesCore

/// The board's short sounds, held in memory and played from the first sample. They mix with your music and
/// follow the silent switch.
public class BoardSoundsModule: Module {
  /// Everything happens here, never on the main thread: starting the audio system can take a moment.
  private let queue = DispatchQueue(label: "app.matewise.sounds", qos: .userInitiated)
  /// Two players a sound, taken in turns: quick moves overlap instead of cutting each other off.
  private var players: [String: [AVAudioPlayer]] = [:]
  private var turn: [String: Int] = [:]

  public func definition() -> ModuleDefinition {
    Name("BoardSounds")

    Function("load") {
      self.queue.async { self.load() }
    }

    Function("play") { (name: String) in
      self.queue.async {
        self.load()
        guard let pair = self.players[name], !pair.isEmpty else { return }
        let next = ((self.turn[name] ?? 0) + 1) % pair.count
        self.turn[name] = next
        pair[next].currentTime = 0
        pair[next].play()
      }
    }
  }

  private func load() {
    guard players.isEmpty,
      let url = Bundle(for: BoardSoundsModule.self).url(forResource: "BoardSounds", withExtension: "bundle") ?? Bundle.main.url(forResource: "BoardSounds", withExtension: "bundle"),
      let files = Bundle(url: url)?.urls(forResourcesWithExtension: "wav", subdirectory: nil)
    else { return }
    try? AVAudioSession.sharedInstance().setCategory(.ambient)
    for file in files {
      players[file.deletingPathExtension().lastPathComponent] = (0..<2).compactMap { _ in
        let player = try? AVAudioPlayer(contentsOf: file)
        player?.prepareToPlay()
        return player
      }
    }
  }
}
