// compose.swift <spec.json>: room photo, wall patches (cloned from beside), paintings with soft shadows, crop, JPEG out.
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

struct Art: Codable { let src: String; let x: Double; let y: Double; let w: Double; let h: Double }
struct Patch: Codable { let x: Double; let y: Double; let w: Double; let h: Double; let dx: Double; let dy: Double }
struct Spec: Codable { let bg: String; let patches: [Patch]; let art: [Art]; let crop: [Double]; let out: String }

func load(_ p: String) -> CGImage {
  let s = CGImageSourceCreateWithURL(URL(fileURLWithPath: p) as CFURL, nil)!
  return CGImageSourceCreateImageAtIndex(s, 0, nil)!
}
let spec = try! JSONDecoder().decode(Spec.self, from: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1])))
let bg = load(spec.bg), W = bg.width, H = bg.height
let ctx = CGContext(data: nil, width: W, height: H, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
// top-left coordinates
ctx.translateBy(x: 0, y: CGFloat(H)); ctx.scaleBy(x: 1, y: -1)
func drawImg(_ img: CGImage, _ r: CGRect) {   // images draw upright in the flipped context
  ctx.saveGState(); ctx.translateBy(x: r.minX, y: r.maxY); ctx.scaleBy(x: 1, y: -1)
  ctx.draw(img, in: CGRect(x: 0, y: 0, width: r.width, height: r.height)); ctx.restoreGState()
}
drawImg(bg, CGRect(x: 0, y: 0, width: W, height: H))
// Wall patches: fill each rectangle with a smooth blend of the wall just outside it (left/right and top/bottom
// edges, averaged over a few pixels), so gradients and light carry through. A little noise keeps the wall texture.
if !spec.patches.isEmpty {
  let buf = ctx.data!.bindMemory(to: UInt8.self, capacity: ctx.bytesPerRow * H), bpr = ctx.bytesPerRow
  // the context is flipped: memory row 0 is the top of the image
  func px(_ x: Int, _ y: Int) -> [Double] { let o = y * bpr + x * 4; return [Double(buf[o]), Double(buf[o+1]), Double(buf[o+2])] }
  func avg(_ pts: [(Int, Int)]) -> [Double] { var a = [0.0, 0, 0]; for (x, y) in pts { let p = px(x, y); for i in 0..<3 { a[i] += p[i] } }; return a.map { $0 / Double(pts.count) } }
  for p in spec.patches {
    let x0 = Int(p.x), y0 = Int(p.y), x1 = Int(p.x + p.w), y1 = Int(p.y + p.h), band = 4
    var L: [[Double]] = [], R: [[Double]] = [], T: [[Double]] = [], B: [[Double]] = []
    for y in y0..<y1 { L.append(avg((1...band).map { (x0 - $0, y) })); R.append(avg((0..<band).map { (x1 + $0, y) })) }
    for x in x0..<x1 { T.append(avg((1...band).map { (x, y0 - $0) })); B.append(avg((0..<band).map { (x, y1 + $0) })) }
    for y in y0..<y1 { for x in x0..<x1 {
      let u = Double(x - x0) / Double(x1 - x0), v = Double(y - y0) / Double(y1 - y0)
      let hz = (0..<3).map { L[y - y0][$0] * (1 - u) + R[y - y0][$0] * u }, vt = (0..<3).map { T[x - x0][$0] * (1 - v) + B[x - x0][$0] * v }
      let wh = min(u, 1 - u), wv = min(v, 1 - v), wsum = wh + wv + 1e-6   // nearer edge counts more
      let n = Double.random(in: -1.6...1.6), o = y * bpr + x * 4
      for i in 0..<3 { let c = (hz[i] * wv + vt[i] * wh) / wsum + n; buf[o + i] = UInt8(max(0, min(255, c.rounded()))) }
    } }
  }
}
for a in spec.art {
  let r = CGRect(x: a.x, y: a.y, width: a.w, height: a.h)
  ctx.saveGState()
  // shadow falls down-right (flipped context: positive y is down on screen, so offset height is negative in CG terms)
  ctx.setShadow(offset: CGSize(width: a.w * 0.025, height: a.w * 0.04), blur: a.w * 0.09, color: CGColor(red: 0.15, green: 0.1, blue: 0.05, alpha: 0.45))
  ctx.setFillColor(CGColor(gray: 0.85, alpha: 1)); ctx.fill(r)
  ctx.restoreGState()
  drawImg(load(a.src), r)
  // canvas edge: a thin darker line at the right and bottom for depth
  ctx.setFillColor(CGColor(gray: 0, alpha: 0.12)); ctx.fill(CGRect(x: r.maxX - 2, y: r.minY, width: 2, height: r.height)); ctx.fill(CGRect(x: r.minX, y: r.maxY - 2, width: r.width, height: 2))
}
var img = ctx.makeImage()!
let c = spec.crop; img = img.cropping(to: CGRect(x: c[0], y: c[1], width: c[2], height: c[3]))!
let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: spec.out) as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, img, [kCGImageDestinationLossyCompressionQuality: 0.86] as CFDictionary)
CGImageDestinationFinalize(dest)
print("wrote", spec.out, img.width, "x", img.height)
