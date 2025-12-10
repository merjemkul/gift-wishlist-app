import { Link } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import {
    collectionGroup,
    getDoc,
    getDocs,
    query,
    where,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { auth, db } from "../../src/firebaseConfig";
import { colors } from "../../src/theme";
import { RsvpStatus } from "../../src/types";


type Invitation = {
  eventId: string;
  title: string;
  description?: string | null;
  createdAt?: string | null;
  status: RsvpStatus;
};

export default function InvitationsScreen() {
  const [loading, setLoading] = useState(false);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const loadInvitations = async (uid: string) => {
    setLoading(true);
    try {
      // Find all RSVP docs for this user in any event
      const rsvpsQuery = query(
        collectionGroup(db, "rsvps"),
        where("userId", "==", uid)
      );

      const rsvpSnapshot = await getDocs(rsvpsQuery);

      const invites: Invitation[] = [];

      for (const rsvpDoc of rsvpSnapshot.docs) {
        const rsvpData = rsvpDoc.data() as any;
        const status = rsvpData.status ?? "maybe";

        // rsvpDoc.ref.parent is the "rsvps" collection
        // rsvpDoc.ref.parent.parent is the event document
        const eventRef = rsvpDoc.ref.parent.parent;
        if (!eventRef) continue;

        const eventSnap = await getDoc(eventRef);
        if (!eventSnap.exists()) continue;

        const eventData = eventSnap.data() as any;

        invites.push({
          eventId: eventRef.id,
          title: eventData.title ?? "Untitled event",
          description: eventData.description ?? null,
          createdAt: eventData.createdAt ?? null,
          status,
        });
      }

      setInvitations(invites);
    } catch (error: any) {
  console.log("Error loading invitations:", error);
  Alert.alert(
    "Error",
    error?.message ?? "Failed to load invitations."
  );
} finally {
  setLoading(false);
}

  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUserId(user.uid);
        setUserEmail(user.email ?? null);
        loadInvitations(user.uid);
      } else {
        setUserId(null);
        setUserEmail(null);
        setInvitations([]);
      }
    });

    return unsubscribe;
  }, []);

  if (!userId) {
    return (
      <View style={styles.centeredContainer}>
        <Text style={styles.title}>Invitations</Text>
        <Text style={styles.infoText}>
          You need to be logged in to see your invitations.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>My Invitations</Text>
      {userEmail && (
        <Text style={styles.infoText}>Logged in as: {userEmail}</Text>
      )}

      {loading && <ActivityIndicator style={{ marginVertical: 16 }} />}

      {invitations.length === 0 && !loading && (
        <Text style={styles.infoText}>
          You don't have any invitations yet. Ask a friend to share an invite
          code with you!
        </Text>
      )}

      {invitations.map((inv) => (
        <Link
          key={inv.eventId}
          href={{
            pathname: "/event/[eventId]",
            params: { eventId: inv.eventId },
          }}
          style={styles.invitationLink}
        >
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{inv.title}</Text>

            {inv.description ? (
              <Text style={styles.cardDescription}>{inv.description}</Text>
            ) : null}

            {inv.createdAt && (
              <Text style={styles.cardMeta}>Created: {inv.createdAt}</Text>
            )}

            <Text style={styles.cardStatus}>Your RSVP: {inv.status}</Text>
          </View>
        </Link>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 24,
    paddingBottom: 40,
  },
  centeredContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginBottom: 12,
  },
  infoText: {
    color: colors.textSecondary,
    marginBottom: 12,
  },
  invitationLink: {
    marginBottom: 12,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.surface,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 4,
  },
  cardDescription: {
    color: colors.textSecondary,
    marginBottom: 4,
  },
  cardMeta: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 4,
  },
  cardStatus: {
    color: colors.link,
    fontWeight: "bold",
    marginTop: 4,
  },
});

