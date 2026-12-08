// Sends each note in <dir>/notes.json to Apple's on-device model with <dir>/instr.txt and writes <dir>/out.json.
import Foundation
import FoundationModels

let dir = CommandLine.arguments[1]
let notes = try JSONDecoder().decode([String].self, from: Data(contentsOf: URL(fileURLWithPath: dir + "/notes.json")))
let instructions = try String(contentsOfFile: dir + "/instr.txt", encoding: .utf8)
print("availability:", SystemLanguageModel.default.availability)
var out: [String?] = []
for n in notes {
  do {
    let s = LanguageModelSession(instructions: instructions)
    let r = try await s.respond(to: n, options: GenerationOptions(temperature: 0.3))
    out.append(r.content)
  } catch {
    print("error:", error)
    out.append(nil)
  }
}
try JSONEncoder().encode(out).write(to: URL(fileURLWithPath: dir + "/out.json"))
print("done", out.count)
