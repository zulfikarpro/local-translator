import { ThemedText } from "@/components/themed-text";
import Translation from "@/components/translation/translation";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function MainScreen() {
  return (
    // <ThemedView style={styles.container}>
    <SafeAreaView style={{ flex: 1, flexDirection: "column" }}>
      <ThemedText type="title" style={styles.titleContainer}>
        Test
      </ThemedText>
      <Translation />
    </SafeAreaView>
    // </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: "column",
  },
  titleContainer: {
    marginVertical: 20,
    minWidth: "20%",
    textAlign: "center",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
});
