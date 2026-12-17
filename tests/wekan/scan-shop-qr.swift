// On macOS, compile with swiftc and set WEKAN_TEST_QR_DECODER to the
// executable's absolute path before running the Shop browser tests.
import CoreImage
import Foundation
let encoded = readLine()!.components(separatedBy: ",")[1]
let image = CIImage(data: Data(base64Encoded: encoded)!)!
let detector = CIDetector(ofType: CIDetectorTypeQRCode, context: CIContext(options: [.useSoftwareRenderer:true]), options: [CIDetectorAccuracy:CIDetectorAccuracyHigh])!
let features = detector.features(in: image)
guard let code = features.first as? CIQRCodeFeature else {exit(1)}
print(code.messageString ?? "")
