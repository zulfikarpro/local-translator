import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { useModelDownload } from "@/hooks/use-model-download";
import { ModelData, ModelStatus, useModelStore } from "@/store/useModelStore";
import {
  useNavigationContainerRef,
  useRootNavigationState,
  useRouter,
} from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { MD3Colors, ProgressBar } from "react-native-paper";

export default function HomeScreen() {
  const router = useRouter();
  const { model, setItem }: { model: ModelData[]; setItem: (e: any) => void } =
    useModelStore();
  const { download } = useModelDownload();
  const rootNavigationState = useRootNavigationState();
  const navigationRef = useNavigationContainerRef();
  const [isNavReady, setIsNavReady] = useState<boolean>(false);
  const loadingStatus: boolean = useMemo(() => {
    console.log("model", model);
    return (
      model.length > 0 &&
      model.every((item) => item.status === ModelStatus.READY)
    );
  }, [model]);

  useEffect(() => {
    model.map((item, index) => {
      download(item);
    });
  }, []);

  useEffect(() => {
    if (navigationRef.isReady()) {
      setIsNavReady(true);
      return;
    }
    const unsubscribe = navigationRef.addListener("state", () => {
      console.log("listening");
      if (navigationRef.isReady()) setIsNavReady(true);
    });
    return unsubscribe();
  }, []);

  useEffect(() => {
    console.log("key", rootNavigationState?.key);
    console.log("loadingStatus", loadingStatus, isNavReady);
    if (!!loadingStatus && !!isNavReady) router.navigate("/main");
  }, [loadingStatus, isNavReady]);

  const modelDownloadStatus = ({
    index,
    item,
  }: {
    index: number;
    item: ModelData;
  }) => {
    return (
      <View
        style={{
          flex: 1,
          width: "100%",
          flexDirection: "column",
          marginVertical: "auto",
          marginBottom: 20,
        }}
      >
        <ThemedText>{item.id}</ThemedText>
        <View
          style={{ flex: 1, flexDirection: "row", marginVertical: "auto" }}
        ></View>
        <ThemedText>{item.name}</ThemedText>
        <ThemedText>{`${item.size} MB`}</ThemedText>
        <ThemedText>
          {item.progress !== 100
            ? `${Math.floor(item.progress)}%`
            : item.status}
        </ThemedText>

        {item.progress !== 100 && (
          <ProgressBar
            progress={item.progress / 100}
            color={MD3Colors.error50}
          />
        )}
      </View>
    );
  };
  return (
    <ThemedView style={styles.screenContainer}>
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ThemedText
          style={{
            textAlign: "center",
          }}
        >
          {(loadingStatus as boolean) && "Now Loading..."}
        </ThemedText>
        <FlatList
          data={model}
          style={{
            flexGrow: 0,
            minHeight: "50%",
            minWidth: "80%",
            marginHorizontal: "10%",
          }}
          keyExtractor={(item, index) => `${item.name}-${index}`}
          renderItem={modelDownloadStatus}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    flexDirection: "column",
  },
});
