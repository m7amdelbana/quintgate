// Encodes PNG frames into an H.264 MP4 with AVFoundation, and probes the result.
// No ffmpeg needed; ships with macOS. Built by tools/video/build.mjs:
//
//   encode <frames-dir> <out.mp4> <fps> <bits-per-second>
//   encode --probe <file.mp4> <out-dir> <seconds> [<seconds>…]   → prints duration, size and fps, saves frames
import AVFoundation
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

func fail(_ message: String) -> Never {
  FileHandle.standardError.write((message + "\n").data(using: .utf8)!)
  exit(1)
}

func encode(framesDir: String, output: String, fps: Int32, bitrate: Int) {
  let dir = URL(fileURLWithPath: framesDir)
  let frames = ((try? FileManager.default.contentsOfDirectory(atPath: framesDir)) ?? [])
    .filter { $0.hasSuffix(".png") }.sorted().map { dir.appendingPathComponent($0) }
  guard let first = frames.first,
        let firstSource = CGImageSourceCreateWithURL(first as CFURL, nil),
        let firstImage = CGImageSourceCreateImageAtIndex(firstSource, 0, nil) else { fail("No PNG frames in \(framesDir)") }
  let width = firstImage.width, height = firstImage.height
  let out = URL(fileURLWithPath: output)
  try? FileManager.default.removeItem(at: out)
  guard let writer = try? AVAssetWriter(outputURL: out, fileType: .mp4) else { fail("Can't write \(output)") }
  let settings: [String: Any] = [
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
  ]
  let input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
  input.expectsMediaDataInRealTime = false
  let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
    kCVPixelBufferWidthKey as String: width,
    kCVPixelBufferHeightKey as String: height,
    kCVPixelBufferCGImageCompatibilityKey as String: true,
    kCVPixelBufferCGBitmapContextCompatibilityKey as String: true,
  ])
  writer.add(input)
  guard writer.startWriting() else { fail("Writer failed: \(writer.error?.localizedDescription ?? "unknown")") }
  writer.startSession(atSourceTime: .zero)
  let space = CGColorSpace(name: CGColorSpace.sRGB)!
  for (index, url) in frames.enumerated() {
    while !input.isReadyForMoreMediaData { Thread.sleep(forTimeInterval: 0.002) }
    autoreleasepool {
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
        fail("Append failed at frame \(index): \(writer.error?.localizedDescription ?? "unknown")")
      }
    }
  }
  input.markAsFinished()
  let done = DispatchSemaphore(value: 0)
  writer.finishWriting { done.signal() }
  done.wait()
  if writer.status != .completed { fail("Writer ended as \(writer.status.rawValue): \(writer.error?.localizedDescription ?? "")") }
  print("encoded \(frames.count) frames at \(fps) fps → \(output)")
}

func probe(file: String, outDir: String, times: [Double]) async {
  let asset = AVURLAsset(url: URL(fileURLWithPath: file))
  do {
    let duration = try await asset.load(.duration)
    guard let track = try await asset.loadTracks(withMediaType: .video).first else { fail("No video track") }
    let size = try await track.load(.naturalSize)
    let fps = try await track.load(.nominalFrameRate)
    let rate = try await track.load(.estimatedDataRate)
    print(String(format: "duration %.3f s · %dx%d · %.2f fps · %.2f Mbit/s", duration.seconds, Int(size.width), Int(size.height), fps, rate / 1_000_000))
    let generator = AVAssetImageGenerator(asset: asset)
    generator.requestedTimeToleranceBefore = .zero
    generator.requestedTimeToleranceAfter = .zero
    for t in times {
      let (image, _) = try await generator.image(at: CMTime(seconds: t, preferredTimescale: 600))
      let url = URL(fileURLWithPath: outDir).appendingPathComponent(String(format: "mp4-%05.2f.png", t))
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
} else if args.count == 5, let fps = Int32(args[3]), let bitrate = Int(args[4]) {
  encode(framesDir: args[1], output: args[2], fps: fps, bitrate: bitrate)
} else {
  fail("usage: encode <frames-dir> <out.mp4> <fps> <bits-per-second>\n       encode --probe <file.mp4> <out-dir> <seconds>…")
}
