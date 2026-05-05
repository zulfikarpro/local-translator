import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ThemedText } from "../themed-text";
import { ThemedView } from "../themed-view";

export default function Translation() {
  //   const {} = useTranslation();
  const [isRecording, setIsRecording] = useState<boolean>(false);

  useEffect(() => {
    console.log(isRecording);
  }, [isRecording]);
  return (
    <ThemedView style={styles.container}>
      <Pressable
        onLongPress={() => {
          setIsRecording(true);
        }}
        onPressOut={() => setIsRecording(false)}
        delayLongPress={100}
      >
        <View style={styles.translateButton}>
          <ThemedText>test</ThemedText>
        </View>
      </Pressable>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "column-reverse",
    alignItems: "center",
  },
  translateButton: {
    borderRadius: 28,
    borderWidth: 2,
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
  },
});
