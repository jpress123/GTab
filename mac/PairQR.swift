// Generate on this Mac only. A QR contains a short-lived invite, never a device key.
import AppKit
import CoreImage

let input = FileHandle.standardInput.readDataToEndOfFile()
guard let code = String(data: input, encoding: .ascii), code.count == 16,
      let qr = CIFilter(name: "CIQRCodeGenerator") else { exit(1) }
qr.setValue(Data("https://www.josephpress.com/GTab/#pair=\(code)".utf8), forKey:"inputMessage")
qr.setValue("M", forKey:"inputCorrectionLevel")
guard let image = qr.outputImage else { exit(1) }
let area = image.extent.insetBy(dx: -4, dy: -4)
let quiet = CIImage(color: CIColor.white).cropped(to:area)
let scaled = image.composited(over:quiet).transformed(by:CGAffineTransform(scaleX:8, y:8))
let context = CIContext(options: [.useSoftwareRenderer:true])
guard let png = context.pngRepresentation(of:scaled,format:.RGBA8,colorSpace:CGColorSpaceCreateDeviceRGB())
else { exit(1) }
FileHandle.standardOutput.write(png)
