// Encodes PNG frames (H.264) and a WAV soundtrack (AAC) into one MP4, with
// AVFoundation only (no ffmpeg). Built and run by tools/video/feature-story/build.mjs:
//
//   mux <frames-dir> <sound.wav> <out.mp4> <fps> <video-bits-per-second>
//   mux --probe <file.mp4> <out-dir> <seconds>…    → duration, size, fps, audio; saves those frames as PNGs
import AVFoundation
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

func fail(_ message: String) -> Never {
  FileHandle.standardError.write((message + "\n").data(using: .utf8)!)
  exit(1)
}

func mux(framesDir: String, sound: String, track: AVAssetTrack, asset: AVURLAsset, output: String, fps: Int32, bitrate: Int) {
  let dir = URL(fileURLWithPath: framesDir)
  let frames = ((try? FileManager.default.contentsOfDirectory(atPath: framesDir)) ?? [])
    .filter { $0.hasSuffix(".png") }.sorted().map { dir.appendingPathComponent($0) }
  guard let first = frames.first, let firstSource = CGImageSourceCreateWithURL(first as CFURL, nil),
        let firstImage = CGImageSourceCreateImageAtIndex(firstSource, 0, nil) else { fail("No PNG frames in \(framesDir)") }
  let width = firstImage.width, height = firstImage.height
  let out = URL(fileURLWithPath: output)
  try? FileManager.default.removeItem(at: out)
  guard let writer = try? AVAssetWriter(outputURL: out, fileType: .mp4) else { fail("Can't write \(output)") }

  let video = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: width,
    AVVideoHeightKey: height,
    AVVideoCompressionPropertiesKey: [
      AVVideoAverageBitRateKey: bitrate,
      AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel,
      AVVideoMaxKeyFrameIntervalKey: Int(fps) * 2,
      AVVideoExpectedSourceFrameRateKey: Int(fps),
      AVVideoAllowFrameReorderingKey: true,
    ],
    AVVideoColorPropertiesKey: [
      AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
      AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
      AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
    ],
  ])
  video.expectsMediaDataInRealTime = false
  let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: video, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
    kCVPixelBufferWidthKey as String: width,
    kCVPixelBufferHeightKey as String: height,
    kCVPixelBufferCGImageCompatibilityKey as String: true,
    kCVPixelBufferCGBitmapContextCompatibilityKey as String: true,
  ])

  guard let reader = try? AVAssetReader(asset: asset) else { fail("Can't read \(sound)") }
  let pcm = AVAssetReaderTrackOutput(track: track, outputSettings: [
    AVFormatIDKey: kAudioFormatLinearPCM,
    AVLinearPCMBitDepthKey: 16,
    AVLinearPCMIsFloatKey: false,
    AVLinearPCMIsBigEndianKey: false,
    AVLinearPCMIsNonInterleaved: false,
  ])
  reader.add(pcm)
  let audio = AVAssetWriterInput(mediaType: .audio, outputSettings: [
    AVFormatIDKey: kAudioFormatMPEG4AAC,
    AVSampleRateKey: 48000,
    AVNumberOfChannelsKey: 2,
    AVEncoderBitRateKey: 192_000,
  ])
  audio.expectsMediaDataInRealTime = false

  writer.add(video)
  writer.add(audio)
  guard writer.startWriting() else { fail("Writer failed: \(writer.error?.localizedDescription ?? "unknown")") }
  guard reader.startReading() else { fail("Reader failed: \(reader.error?.localizedDescription ?? "unknown")") }
  writer.startSession(atSourceTime: .zero)

  let space = CGColorSpace(name: CGColorSpace.sRGB)!
  let group = DispatchGroup()
  var index = 0
  group.enter()
  video.requestMediaDataWhenReady(on: DispatchQueue(label: "video")) {
    while video.isReadyForMoreMediaData {
      if index >= frames.count { video.markAsFinished(); group.leave(); return }
      autoreleasepool {
        let url = frames[index]
        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
              let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { fail("Can't read \(url.lastPathComponent)") }
        var buffer: CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &buffer)
        guard let pixels = buffer else { fail("No pixel buffer") }
        CVPixelBufferLockBaseAddress(pixels, [])
        let context = CGContext(data: CVPixelBufferGetBaseAddress(pixels), width: width, height: height, bitsPerComponent: 8,
                                bytesPerRow: CVPixelBufferGetBytesPerRow(pixels), space: space,
                                bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)!
        context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
        CVPixelBufferUnlockBaseAddress(pixels, [])
        if !adaptor.append(pixels, withPresentationTime: CMTime(value: Int64(index), timescale: fps)) {
          fail("Video append failed at frame \(index): \(writer.error?.localizedDescription ?? "unknown")")
        }
      }
      index += 1
    }
  }
  group.enter()
  audio.requestMediaDataWhenReady(on: DispatchQueue(label: "audio")) {
    while audio.isReadyForMoreMediaData {
      guard let sample = pcm.copyNextSampleBuffer() else { audio.markAsFinished(); group.leave(); return }
      if !audio.append(sample) { fail("Audio append failed: \(writer.error?.localizedDescription ?? "unknown")") }
    }
  }
  group.wait()
  let done = DispatchSemaphore(value: 0)
  writer.finishWriting { done.signal() }
  done.wait()
  if writer.status != .completed { fail("Writer ended as \(writer.status.rawValue): \(writer.error?.localizedDescription ?? "")") }
  print("encoded \(frames.count) frames at \(fps) fps with sound → \(output)")
}

func probe(file: String, outDir: String, times: [Double]) async {
  let asset = AVURLAsset(url: URL(fileURLWithPath: file))
  do {
    let duration = try await asset.load(.duration)
    guard let track = try await asset.loadTracks(withMediaType: .video).first else { fail("No video track") }
    let size = try await track.load(.naturalSize)
    let fps = try await track.load(.nominalFrameRate)
    let audioTracks = try await asset.loadTracks(withMediaType: .audio)
    var audioInfo = "no audio"
    if let a = audioTracks.first {
      let fmts = try await a.load(.formatDescriptions)
      let rate = try await a.load(.estimatedDataRate)
      if let f = fmts.first, let asbd = CMAudioFormatDescriptionGetStreamBasicDescription(f)?.pointee {
        audioInfo = String(format: "audio %@ %.0f Hz %d ch %.0f kbit/s", asbd.mFormatID == kAudioFormatMPEG4AAC ? "AAC" : "other", asbd.mSampleRate, asbd.mChannelsPerFrame, rate / 1000)
      }
    }
    print(String(format: "duration %.3f s · %dx%d · %.2f fps · %@", duration.seconds, Int(size.width), Int(size.height), fps, audioInfo))
    let generator = AVAssetImageGenerator(asset: asset)
    generator.requestedTimeToleranceBefore = .zero
    generator.requestedTimeToleranceAfter = .zero
    for t in times {
      let (image, _) = try await generator.image(at: CMTime(seconds: t, preferredTimescale: 600))
      let url = URL(fileURLWithPath: outDir).appendingPathComponent(String(format: "story-%05.2f.png", t))
      guard let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil) else { fail("Can't write \(url.path)") }
      CGImageDestinationAddImage(dest, image, nil)
      CGImageDestinationFinalize(dest)
      print("frame \(t) s → \(url.path)")
    }
  } catch {
    fail("Probe failed: \(error.localizedDescription)")
  }
}

let args = CommandLine.arguments
if args.count >= 4 && args[1] == "--probe" {
  await probe(file: args[2], outDir: args[3], times: args.dropFirst(4).compactMap(Double.init))
} else if args.count == 6, let fps = Int32(args[4]), let bitrate = Int(args[5]) {
  let asset = AVURLAsset(url: URL(fileURLWithPath: args[2]))
  guard let track = try? await asset.loadTracks(withMediaType: .audio).first else { fail("No audio in \(args[2])") }
  mux(framesDir: args[1], sound: args[2], track: track, asset: asset, output: args[3], fps: fps, bitrate: bitrate)
} else {
  fail("usage: mux <frames-dir> <sound.wav> <out.mp4> <fps> <bits-per-second>\n       mux --probe <file.mp4> <out-dir> <seconds>…")
}
