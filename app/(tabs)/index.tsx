import { ThemedText } from "@/components/themed-text";
import { Link } from "expo-router";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { colors } from "../../src/theme";

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.inner}>
        <ThemedText type="title" style={styles.title}>
          Gift Wishlist 🎁
        </ThemedText>
        <ThemedText style={styles.subtitle}>
          Create parties, share wishlists, and let friends reserve gifts.
        </ThemedText>

        <View style={styles.card}>
          <ThemedText style={styles.cardTitle}>Get started</ThemedText>

          <Link href="/login" asChild>
            <TouchableOpacity style={styles.primaryButton}>
              <ThemedText style={styles.primaryButtonText}>
                Log in
              </ThemedText>
            </TouchableOpacity>
          </Link>

          <Link href="/register" asChild>
            <TouchableOpacity style={styles.secondaryButton}>
              <ThemedText style={styles.secondaryButtonText}>
                Create account
              </ThemedText>
            </TouchableOpacity>
          </Link>

          <View style={styles.divider} />

          <ThemedText style={styles.sectionLabel}>Guests</ThemedText>

          <Link href="/join-event" asChild>
            <TouchableOpacity style={styles.outlineButton}>
              <ThemedText style={styles.outlineButtonText}>
                Join an event with code
              </ThemedText>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  inner: {
    flex: 1,
    justifyContent: "center",
  },
  title: {
    textAlign: "center",
    marginBottom: 8,
    color: colors.textPrimary,
  },
  subtitle: {
    textAlign: "center",
    color: colors.textSecondary,
    marginBottom: 24,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 12,
  },
  primaryButton: {
    backgroundColor: colors.accent,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: "center",
    marginTop: 4,
  },
  primaryButtonText: {
    color: colors.textPrimary,
    fontWeight: "bold",
  },
  secondaryButton: {
    backgroundColor: colors.accentSoft,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: "center",
    marginTop: 8,
  },
  secondaryButtonText: {
    color: colors.textPrimary,
    fontWeight: "bold",
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 16,
  },
  sectionLabel: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 8,
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: "center",
  },
  outlineButtonText: {
    color: colors.textSecondary,
    fontWeight: "500",
  },
});
