// Draw the same pick and waveform as the lesson header at native icon sizes.
import AppKit

let folder = URL(fileURLWithPath: CommandLine.arguments[1])
for size in [16, 32, 128, 256, 512] {
    for scale in [1, 2] {
        let pixels = size * scale
        let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: pixels, pixelsHigh: pixels,
            bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
            colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
        NSGraphicsContext.saveGraphicsState()
        NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)!
        let ctx = NSGraphicsContext.current!.cgContext
        ctx.scaleBy(x: CGFloat(pixels)/128, y: CGFloat(pixels)/128)
        let background = NSBezierPath(roundedRect: NSRect(x: 7,y: 7,width: 114,height: 114), xRadius: 26,yRadius: 26)
        let graphite = NSColor(srgbRed: 0.06, green: 0.10, blue: 0.15, alpha: 1)
        let sky = NSColor(srgbRed: 0.49,green: 0.81,blue: 1,alpha: 1)
        NSGradient(starting: graphite,ending: NSColor(srgbRed: 0.15,green: 0.23,blue: 0.32,alpha: 1))!.draw(in: background,angle: 90)
        let pick = NSBezierPath()
        pick.move(to: NSPoint(x: 64,y: 104))
        pick.curve(to: NSPoint(x: 25,y: 78), controlPoint1: NSPoint(x: 43,y: 104), controlPoint2: NSPoint(x: 25,y: 96))
        pick.curve(to: NSPoint(x: 64,y: 22), controlPoint1: NSPoint(x: 25,y: 57), controlPoint2: NSPoint(x: 48,y: 22))
        pick.curve(to: NSPoint(x: 103,y: 78), controlPoint1: NSPoint(x: 80,y: 22), controlPoint2: NSPoint(x: 103,y: 57))
        pick.curve(to: NSPoint(x: 64,y: 104), controlPoint1: NSPoint(x: 103,y: 96), controlPoint2: NSPoint(x: 85,y: 104))
        sky.setFill()
        pick.fill()
        graphite.setStroke()
        for (i,h) in [4,13,21,10,4].enumerated() {
            let line = NSBezierPath()
            line.lineCapStyle = .round
            line.lineWidth = 6
            line.move(to: NSPoint(x: 40+i*12, y: 69-h))
            line.line(to: NSPoint(x: 40+i*12, y: 69+h))
            line.stroke()
        }
        NSGraphicsContext.restoreGraphicsState()
        let name = "icon_\(size)x\(size)" + (scale == 2 ? "@2x" : "") + ".png"
        try rep.representation(using: .png, properties: [:])!.write(to: folder.appendingPathComponent(name))
    }
}
