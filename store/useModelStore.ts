import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import models from "../models.json";

export enum ModelStatus {
  NOT_DOWNLOADED = "NOT_DOWNLOADED",
  DOWNLOADING = "DOWNLOADING",
  READY = "READY",
  ERROR = "ERROR",
}

export interface ModelJson {
  id: string;
  name: string;
  size: number;
  url: string;
  checksum: string;
  filename: string;
  isZipped?: boolean;
  outputName?: string;
}
export interface ModelData extends ModelJson {
  status: ModelStatus;
  progress: number;
}

export interface ModelStore {
  model: ModelData[];
  // setItem: (e: ModelData[]) => void;
  updateStatus: (id: string, status: ModelStatus) => void;
  updateProgress: (id: string, progress: number) => void;
}
const defaultModel: ModelData[] = models.map((model: ModelJson) => ({
  ...model,
  status: ModelStatus.NOT_DOWNLOADED,
  progress: 0,
}));

export const useModelStore = create<ModelStore>()(
  persist(
    (set, get) => ({
      model: defaultModel,
      updateStatus: (id, status) =>
        set((state) => ({
          model: state.model.map((item: ModelData) =>
            item.id === id ? { ...item, status: status } : item,
          ),
        })),
      updateProgress: (id, progress) =>
        set((state) => ({
          model: state.model.map((item: ModelData) =>
            item.id === id ? { ...item, progress: progress } : item,
          ),
        })),
    }),
    {
      name: "model-storage",
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
