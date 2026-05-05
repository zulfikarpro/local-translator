import { HybridObject } from "react-native-nitro-modules";

export interface AudioCapture extends HybridObject<{
  ios: "swift";
  android: "kotlin";
}> {
  startRecording(sampleRate: number): void;
  stopRecording(): Promise<ArrayBuffer>;
  hasPermission(): Promise<boolean>;
  requestPermission(): Promise<boolean>;
}
