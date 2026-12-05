// Speaks a batch of lines into WAV files with the best English voice on this Mac.
//
//   swift tts.swift <jobs.json> [voice-identifier]      (jobs: [{ "text": "…", "out": "/path/line-01.wav" }])
//
// Run it with the `swift` interpreter, not a compiled binary: on recent macOS the
// interpreter can use the neural and Siri voices, which compiled tools don't see.
// Prints the voice it used, then one line per file with its duration.
import AVFoundation
import Foundation

struct Job: Decodable { let text: String; let out: String }

let args = CommandLine.arguments
guard args.count >= 2, let data = FileManager.default.contents(atPath: args[1]),
      let jobs = try? JSONDecoder().decode([Job].self, from: data) else {
  FileHandle.standardError.write("usage: swift tts.swift <jobs.json> [voice-identifier]\n".data(using: .utf8)!)
  exit(2)
}

let voices = AVSpeechSynthesisVoice.speechVoices()
let preferred = (args.count >= 3 ? [args[2]] : []) + [
  "com.apple.siri.natural.Aaron",
  "com.apple.ttsbundle.gryphon-neural_Simone_en-US_premium",
]
func pick() -> AVSpeechSynthesisVoice {
  for id in preferred { if let v = voices.first(where: { $0.identifier == id }) { return v } }
  if let v = voices.filter({ $0.language.hasPrefix("en") }).max(by: { $0.quality.rawValue < $1.quality.rawValue }), v.quality != .default { return v }
  return voices.first(where: { $0.identifier.contains("compact.en-US.Samantha") }) ?? AVSpeechSynthesisVoice(language: "en-US")!
}
let voice = pick()
let quality = voice.quality == .premium ? "premium" : voice.quality == .enhanced ? "enhanced" : "default"
print("voice \(voice.identifier) (\(voice.name), \(quality))")

let synth = AVSpeechSynthesizer()
for job in jobs {
  let utterance = AVSpeechUtterance(string: job.text)
  utterance.voice = voice
  utterance.rate = 0.49
  utterance.pitchMultiplier = 1.0
  let url = URL(fileURLWithPath: job.out)
  try? FileManager.default.removeItem(at: url)
  var file: AVAudioFile?
  var frames: AVAudioFrameCount = 0
  var rate: Double = 0
  var finished = false
  synth.write(utterance) { buffer in
    guard let pcm = buffer as? AVAudioPCMBuffer else { return }
    if pcm.frameLength == 0 { finished = true; return }
    if file == nil {
      rate = pcm.format.sampleRate
      file = try? AVAudioFile(forWriting: url, settings: pcm.format.settings, commonFormat: pcm.format.commonFormat, interleaved: pcm.format.isInterleaved)
    }
    try? file?.write(from: pcm)
    frames += pcm.frameLength
  }
  let deadline = Date().addingTimeInterval(90)
  while !finished && Date() < deadline { RunLoop.current.run(until: Date().addingTimeInterval(0.02)) }
  file = nil
  print(String(format: "%@ %.3f", url.lastPathComponent, rate > 0 ? Double(frames) / rate : 0))
}
