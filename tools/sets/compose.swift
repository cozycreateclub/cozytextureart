// compose.swift <spec.json>: room photo, wall patches (cloned from beside), paintings with soft shadows, crop, JPEG out.
import Foundation
import CoreGraphics
import ImageIO
import UniformTypeIdentifiers

struct Art: Codable { let src: String; let x: Double; let y: Double; let w: Double; let h: Double }
struct Patch: Codable { let x: Double; let y: Double; let w: Double; let h: Double; let dx: Double; let dy: Double }
struct Spec: Codable { let bg: String; let patches: [Patch]; let art: [Art]; let crop: [Double]; let out: String; let pxPerCm: Double?; let outW: Int?; let light: String? }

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
  // Trim 1.5% off every side of the photo: the edges carry slivers of background and canvas side.
  let src = load(a.src), iw = Double(src.width), ih = Double(src.height), t = 0.015
  let art = src.cropping(to: CGRect(x: iw * t, y: ih * t, width: iw * (1 - 2 * t), height: ih * (1 - 2 * t)))!
  // Two shadows, as from a soft light above: a wide faint one and a tight one where the canvas meets the wall.
  ctx.saveGState()
  let dx = (spec.light == "left" ? 1.0 : spec.light == "right" ? -1.0 : 0) * a.w * 0.03   // shadow falls away from the light
  ctx.setShadow(offset: CGSize(width: dx, height: a.w * 0.035), blur: a.w * 0.10, color: CGColor(red: 0.12, green: 0.09, blue: 0.06, alpha: 0.30))
  ctx.setFillColor(CGColor(gray: 0.8, alpha: 1)); ctx.fill(r); ctx.restoreGState()
  ctx.saveGState()
  ctx.setShadow(offset: CGSize(width: 0, height: a.w * 0.008), blur: a.w * 0.015, color: CGColor(red: 0.1, green: 0.08, blue: 0.05, alpha: 0.35))
  ctx.setFillColor(CGColor(gray: 0.8, alpha: 1)); ctx.fill(r); ctx.restoreGState()
  drawImg(art, r)
  // light falls from above: the top edge catches a hint of light, the bottom edge a hint of shade
  ctx.setFillColor(CGColor(gray: 1, alpha: 0.10)); ctx.fill(CGRect(x: r.minX, y: r.minY, width: r.width, height: 1.5))
  ctx.setFillColor(CGColor(gray: 0, alpha: 0.10)); ctx.fill(CGRect(x: r.minX, y: r.maxY - 1.5, width: r.width, height: 1.5))
}
var img = ctx.makeImage()!
let c = spec.crop; img = img.cropping(to: CGRect(x: c[0], y: c[1], width: c[2], height: c[3]))!
if let ow = spec.outW {   // scale the crop to the output width
  let oh = Int(Double(ow) * c[3] / c[2])
  let o = CGContext(data: nil, width: ow, height: oh, bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  o.interpolationQuality = .high; o.draw(img, in: CGRect(x: 0, y: 0, width: ow, height: oh)); img = o.makeImage()!
}
let dest = CGImageDestinationCreateWithURL(URL(fileURLWithPath: spec.out) as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(dest, img, [kCGImageDestinationLossyCompressionQuality: 0.86] as CFDictionary)
CGImageDestinationFinalize(dest)
print("wrote", spec.out, img.width, "x", img.height)
