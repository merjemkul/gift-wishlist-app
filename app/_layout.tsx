// app/_layout.tsx
import { auth } from "@/src/firebaseConfig";
import { Stack, usePathname, useRouter } from "expo-router";
import { onAuthStateChanged, User } from "firebase/auth";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, View } from "react-native";

function AuthGate({ user, loading }: { user: User | null; loading: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const hasNavigatedRef = useRef(false);

  useEffect(() => {
    if (loading) return;

    // Public (unauthenticated) routes
    const isAuthRoute = pathname === "/" || pathname === "/login" || pathname === "/register";

    // Prevent repeated replaces during rapid rerenders
    if (hasNavigatedRef.current) return;

    if (!user && !isAuthRoute) {
      hasNavigatedRef.current = true;
      router.replace("/"); // your landing screen with 2 buttons
      return;
    }

    if (user && isAuthRoute) {
      hasNavigatedRef.current = true;

      // IMPORTANT:
      // - if your Home is app/(tabs)/index.tsx, then the path is "/"
      // - if you renamed it to app/(tabs)/home.tsx, then the path is "/home"
      // router.replace("/"); // <-- keep "/" if Home route is index.tsx
      router.replace("/home"); // <-- use this ONLY if you actually created /home route
    }
  }, [user, loading, pathname, router]);

  // reset the guard once route changes
  useEffect(() => {
    hasNavigatedRef.current = false;
  }, [pathname]);

  return null;
}

export default function RootLayout() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      console.log("Auth state changed. User:", u ? u.uid : "null");
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#000" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <>
      <AuthGate user={user} loading={loading} />
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="index" options={{ title: "Welcome" }} />
        <Stack.Screen name="login" options={{ title: "Login" }} />
        <Stack.Screen name="register" options={{ title: "Register" }} />
      </Stack>
    </>
  );
}
