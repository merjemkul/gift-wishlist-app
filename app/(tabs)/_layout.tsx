// app/_layout.tsx
import { auth } from "@/src/firebaseConfig";
import { Redirect, Tabs, usePathname } from "expo-router";
import { onAuthStateChanged, User } from "firebase/auth";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

export default function TabsLayout() {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  if (loading) {
    // Simple loading screen while we figure out if user is logged in
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: "#000",
        }}
      >
        <ActivityIndicator />
      </View>
    );
  }
  

  const isAuthRoute = pathname === "/login" || pathname === "/register";

  // Not logged in → always send to /login (unless already there)
  if (!user && !isAuthRoute) {
    return <Redirect href="/login" />;
  }

  // Logged in but on login/register → push them to the main app
  if (user && isAuthRoute) {
    return <Redirect href="/home" />;
  }

  // Normal navigation: show stack
  return (
    <Tabs>
      <Tabs.Screen
        name="home"
        options={{title: "Home"  }}
      />
      <Tabs.Screen
        name="events"
        options={{ title: "Events" }}
      />
      <Tabs.Screen
        name="invitations"
        options={{ title: "Invitations" }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: "Profile" }}
      />
    </Tabs>
  );
}
