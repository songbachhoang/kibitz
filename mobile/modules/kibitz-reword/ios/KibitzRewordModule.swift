import ExpoModulesCore
#if canImport(FoundationModels)
import FoundationModels
#endif

final class RewordUnavailableException: Exception {
  override var reason: String { "On-device rewording needs Apple Intelligence on iOS 26 or later" }
}

/// Rewords a lesson note with Apple's on-device model. Nothing leaves the phone. The app checks every
/// answer against the original's facts before showing it (src/lib/reword.ts), so this only has to ask.
public class KibitzRewordModule: Module {
  public func definition() -> ModuleDefinition {
    Name("KibitzReword")

    /// "available", or why not: "not-enabled", "not-ready", "device-not-eligible", "unsupported".
    Function("availability") { () -> String in
      #if canImport(FoundationModels)
      if #available(iOS 26.0, *) {
        switch SystemLanguageModel.default.availability {
        case .available:
          return "available"
        case .unavailable(let reason):
          switch reason {
          case .appleIntelligenceNotEnabled: return "not-enabled"
          case .modelNotReady: return "not-ready"
          case .deviceNotEligible: return "device-not-eligible"
          @unknown default: return "unsupported"
          }
        }
      }
      #endif
      return "unsupported"
    }

    AsyncFunction("reword") { (text: String, instructions: String) async throws -> String in
      #if canImport(FoundationModels)
      if #available(iOS 26.0, *) {
        let session = LanguageModelSession(instructions: instructions)
        let response = try await session.respond(to: text, options: GenerationOptions(temperature: 0.3))
        return response.content
      }
      #endif
      throw RewordUnavailableException()
    }
  }
}
