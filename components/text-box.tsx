import { StyleSheet, View } from "react-native";
import { ThemedText } from "./themed-text";

export function TextBox({ text }: { text: string }) {
  return (
    <View style={styles.textContainer}>
      <ThemedText>{text}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  textContainer: {
    flex: 1,
  },
});
