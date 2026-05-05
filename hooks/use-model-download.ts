import { ModelData, ModelStatus, useModelStore } from "@/store/useModelStore";
import { Directory, File, Paths } from "expo-file-system";
import { fetch as expoFetch } from "expo/fetch";

export function useModelDownload() {
  const { updateStatus, updateProgress } = useModelStore();

  const download = async (model: ModelData) => {
    const destination = new Directory(Paths.document, "models");
    console.log(destination);
    if (!destination.exists) {
      await destination.create();
    }
    // Check if already exists
    const existing = new File(destination, model.filename);
    console.log("existing", existing);
    if (existing.exists) {
      console.log(existing);
      updateStatus(model.id, ModelStatus.READY);
      return;
    }

    updateStatus(model.id, ModelStatus.DOWNLOADING);
    const response = await expoFetch(model.url);
    const reader = response?.body?.getReader();
    let received = 0;
    const total = parseInt(response.headers.get("content-length") || "0", 10);

    while (true) {
      const { done, value } = (await reader?.read()) || {};
      if (done) {
        console.log(response);
        existing.write(await response.bytes());
        break;
      }

      received += value?.length || 0;
      // ((received / total) * 100) % 1 === 0 &&
      updateProgress(model.id, (received / total) * 100);

      if (received === total) {
        updateStatus(model.id, ModelStatus.READY);
      }
      // console.log(`${model.id} Progress: ${(received / total) * 100}`);
    }

    // const downloadResumable = FileSystem.createDownloadResumable(
    //   model.url,
    //   destPath,
    //   {},
    //   ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
    //     const progress = totalBytesWritten / totalBytesExpectedToWrite;
    //     updateProgress(model.id, progress);
    //   },
    // );

    // try {
    //   const result = await downloadResumable.downloadAsync();
    //   if (!result) throw new Error("Download failed");

    //   // If zipped, unzip it
    //   if (model.isZipped) {
    //     // unzip step — add react-native-zip-archive later
    //     // const outputPath = MODELS_DIR + model.outputName;
    //     // await unzip(destPath, MODELS_DIR);
    //     // await FileSystem.deleteAsync(destPath);
    //   }

    //   updateStatus(model.id, "READY", result.uri);
    // } catch (e) {
    //   updateStatus(model.id, "ERROR");
    // }
  };

  return { download };
}
