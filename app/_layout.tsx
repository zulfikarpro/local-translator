import {
  DarkTheme,
  DefaultTheme,
  ThemeProvider,
} from "@react-navigation/native";
import { SplashScreen, Stack } from "expo-router";
import "react-native-reanimated";

import { useColorScheme } from "@/hooks/use-color-scheme";
import { useCallback, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

// export const unstable_settings = {
//   anchor: "(tabs)",
// };

export default function RootLayout() {
  const [downloadReady, setDownloadReady] = useState<boolean>(false);
  useCallback(async () => {
    // console.log("checking download");
    await new Promise((resolve) => setTimeout(resolve, 40000));
    if (downloadReady) {
      await SplashScreen.hideAsync();
    }
  }, [])();
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <SafeAreaProvider>
        <Stack>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="main" options={{ headerShown: false }} />
          {/* <Stack.Screen name="translator" options={{ headerShown: false }} /> */}
          {/* <Stack.Screen name="(tabs)" options={{ headerShown: false }} /> */}
          {/* <Stack.Screen
            name="modal"
            options={{ presentation: "modal", title: "Modal" }}
          /> */}
        </Stack>
      </SafeAreaProvider>
    </ThemeProvider>
  );
}
