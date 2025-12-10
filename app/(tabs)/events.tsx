import { Link } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  where
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../../src/firebaseConfig";
import { colors } from "../../src/theme";


type EventItem = {
  id: string;
  title: string;
  description?: string;
  createdAt?: string;
  ownerId?: string;
};

export default function EventsScreen() {
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  // Listen to auth state (who is logged in)
  useEffect(() => {
  let eventsUnsubscribe: (() => void) | undefined;

  const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
    if (user) {
      setUserId(user.uid);
      setUserEmail(user.email ?? null);
      eventsUnsubscribe = subscribeToEvents(user.uid);
    } else {
      setUserId(null);
      setUserEmail(null);
      setEvents([]);
      if (eventsUnsubscribe) {
        eventsUnsubscribe();
        eventsUnsubscribe = undefined;
      }
    }
  });

  return () => {
    unsubscribeAuth();
    if (eventsUnsubscribe) {
      eventsUnsubscribe();
    }
  };
}, []);


  const subscribeToEvents = (uid: string) => {
  setLoading(true);
  const eventsRef = collection(db, "events");
  const q = query(eventsRef, where("ownerId", "==", uid));

  const unsubscribe = onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as any),
      }));
      setEvents(list);
      setLoading(false);
    },
    (error) => {
      console.log("Error subscribing to events:", error);
      setLoading(false);
    }
  );

  return unsubscribe;
};


  const generateInviteCode = () => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
};

  const createEvent = async () => {
    if (!userId) {
      Alert.alert("Not logged in", "Please log in to create an event.");
      return;
    }

    if (!title.trim()) {
      Alert.alert("Validation", "Please enter a title.");
      return;
    }

    const code = generateInviteCode();
  console.log("Generated invite code:", code);

    setLoading(true);
    try {
await addDoc(collection(db, "events"), {
  title: title.trim(),
  description: description.trim() || null,
  createdAt: new Date().toISOString(),
  ownerId: userId,
  inviteCode: code,
});

      setTitle("");
      setDescription("");
    } catch (error) {
      console.log("Error creating event:", error);
      Alert.alert("Error", "Failed to create event.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
  try {
    await auth.signOut();
  } catch (error) {
    console.log("Sign out error:", error);
    Alert.alert("Error", "Failed to sign out.");
  }
};

const deleteEvent = async (eventId: string) => {
  Alert.alert(
    "Delete event",
    "Are you sure you want to delete this event? This cannot be undone.",
    [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDoc(doc(db, "events", eventId));
          } catch (error) {
            console.log("Error deleting event:", error);
            Alert.alert("Error", "Failed to delete event.");
          }
        },
      },
    ]
  );
};


  if (!userId) {
    // User is not logged in – show a friendly message
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Events</Text>
        <Text style={styles.infoText}>
          You need to be logged in to create and view your events.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Your Events</Text>
{userEmail && (
  <View style={styles.headerRow}>
    <Text style={styles.infoText}>Logged in as: {userEmail}</Text>
    <TouchableOpacity style={styles.logoutButton} onPress={handleSignOut}>
      <Text style={styles.logoutButtonText}>Sign out</Text>
    </TouchableOpacity>
  </View>
)}


      {/* Create Event Form */}
      <View style={styles.form}>
        <Text style={styles.formLabel}>Event title</Text>
        <TextInput
          style={styles.input}
          placeholder="Birthday party, Graduation..."
          placeholderTextColor="#888"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.formLabel}>Description (optional)</Text>
        <TextInput
          style={[styles.input, styles.multilineInput]}
          placeholder="Short description..."
          placeholderTextColor="#888"
          value={description}
          onChangeText={setDescription}
          multiline
        />

        <TouchableOpacity
          style={styles.button}
          onPress={createEvent}
          disabled={loading}
        >
          <Text style={styles.buttonText}>Create event</Text>
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator style={{ marginTop: 16 }} />}

      {/* Events list */}
      {events.map((event) => (
  <View key={event.id} style={styles.eventCard}>
    <Link
      href={{
        pathname: "/event/[eventId]",
        params: { eventId: event.id },
      }}
      style={styles.eventMain}
    >
      <View>
        <Text style={styles.eventTitle}>{event.title}</Text>
        {event.description ? (
          <Text style={styles.eventDescription}>{event.description}</Text>
        ) : null}
        {event.createdAt && (
          <Text style={styles.eventMeta}>Created: {event.createdAt}</Text>
        )}
      </View>
    </Link>
<View style={styles.eventActions}>
    <TouchableOpacity onPress={() => deleteEvent(event.id)}>
              <Text style={styles.eventDeleteText}>Delete</Text>
    </TouchableOpacity>
  </View>
  </View>
))}



      {events.length === 0 && !loading && (
        <Text style={styles.infoText}>You don’t have any events yet.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: 24,
    paddingBottom: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginBottom: 8,
  },
  infoText: {
    color: colors.textSecondary,
    marginBottom: 16,
  },
  form: {
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.surface,
  },
  formLabel: {
    color: colors.textPrimary,
    marginBottom: 4,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    color: colors.textPrimary,
  },
  multilineInput: {
    minHeight: 60,
    textAlignVertical: "top",
  },
  button: {
    backgroundColor: colors.accent,
    paddingVertical: 10,
    borderRadius: 999,      // pill-like
    alignItems: "center",
    marginTop: 12,
  },
  buttonText: {
    color: colors.textPrimary,
    fontWeight: "bold",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  logoutButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  logoutButtonText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  eventLink: {
    marginBottom: 12,
  },
  eventCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: colors.surface,
    marginBottom: 12,
  },
  eventTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: "bold",
  },
  eventDescription: {
    color: colors.textSecondary,
    marginTop: 4,
  },
  eventMeta: {
    color: colors.textMuted,
    marginTop: 4,
    fontSize: 12,
  },

eventDeleteButton: {
  marginTop: 4,
  alignSelf: "flex-end",
  paddingHorizontal: 8,
  paddingVertical: 4,
},

eventDeleteText: {
  color: colors.danger,
  fontSize: 13,
    fontWeight: "600",
},

eventMain: {
  // This makes the main content take up horizontal space
},

eventActions: {
  marginTop: 8,
  flexDirection: "row",
  justifyContent: "flex-end",
},

});
