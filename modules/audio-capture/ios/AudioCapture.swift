import AVFoundation
import NitroModules

class HybridAudioCapture: HybridAudioCapture{
    private var audioEngine = AVAudioEngine()
    private var audioBuffer = [Float] = []

    func startRecording(sampleRate: Double) throws {
        let session = AVAudioSession.sharedInstance()
        try session.setCategory(.record, mode: .measurement, options: .duckOthers)
        try session.setActive(true)
        
        audioBuffer = []
        
        let inputMode = audioEngine.inputNode
        let format = AVAudioFormat(
            commonFormat: .pcmFormatFloat32,
            sampleRate: sampleRate,
            channels: 1,
            interleaved: false
        )!

        inputNode.installTap(onBus: 0, bufferSize: 1024, format: format){
            [weak self] buffer, _ in guard let channelData = buffer.floatChannelData?[0] else {return}
            let frames = Int(buffer.frameLength)
            self?.audioBuffer.append(
                contentsOf: UnsafeBufferPointer(start: channelData, count: frames)
            )
        }
        try audioEngine.start()
    }

    func stopRecording() throws -> Promise<ArrayBuffer>{
        audioEngine.inputNode.removeTap(onBus: 0)
        audioEngine.stop()

        try AvAudioSession.sharedInstance().setActive(false)
        return Promise { resolve, reject in
            let floatArray = self.audioBuffer

            let byteCount = floatArray.count * MemoryLayout<Float>.stride

            let rawBuffer = UnsafeMutableRawBufferPointer.allocate(
                byteCount: byteCount,
                alignment: MemoryLayout<Float>.alignment
            ) 

            floatArray.withUnsafeBytes{ sourceBytes in 
                rawBuffer.copyMemory(from: sourceBytes)
            }
            let arrayBuffer = ArrayBuffer(rawBuffer)
            resolve(arrayBuffer)
        }

    }

    func hasPermission() throws -> Promise<Bool>{
        if #available(iOS 17.0, *){
            let granted = AVAudioApplication.shared.recordPermission == .granted
            return Promise.resolved(granted)
        }else{
            let granted = AVAudioSession.sharedInstance().recordPermission == .granted
            return Promise.resolved(granted)
        }
    }

    func requestPermission() throws -> Promise<Bool>{
        return Promise { resolve, reject in 
            if #available(iOS 17.0, *){
                AVAudioApplication.requestRecordPermission { granted in 
                    resolve(granted)
                }
            } else {
                AvAudioSession.sharedInstance().requestRecordPermission { granted in
                    resolve(granted)
                }
            }
        }
    }
}