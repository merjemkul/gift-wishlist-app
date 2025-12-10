import { useRouter } from "expo-router";
import {
    collection,
    doc,
    getDocs,
    query,
    setDoc,
    where,
} from "firebase/firestore";
import { useState } from "react";
import {
    Alert,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { auth, db } from "../src/firebaseConfig";

export default function JoinEventScreen() {
  const [code, setCode] = useState("");
  const router = useRouter();
  const joinEvent = async () => {
    const user = auth.currentUser;
    if (!user) {
      Alert.alert("Error", "You must be logged in to join an event.");
      return;
    }

    if (!code.trim()) {
      Alert.alert("Error", "Please enter an invite code.");
      return;
    }

    try {
      // Find event with given invite code
      const eventsRef = collection(db, "events");
      const q = query(eventsRef, where("inviteCode", "==", code.trim()));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        Alert.alert("Not found", "No event found with that invite code.");
        return;
      }

      const eventDoc = snapshot.docs[0];
      const eventId = eventDoc.id;

      // Add user to rsvps
      await setDoc(
  doc(db, "events", eventId, "rsvps", user.uid),
  {
    userId: user.uid,
    email: user.email,
    status: "maybe",
  }
);

Alert.alert("Success", "You joined the event!");
router.push({
  pathname: "/event/[eventId]",
  params: { eventId },
});


      Alert.alert("Success", "You joined the event!");
    } catch (error) {
      console.log(error);
      Alert.alert("Error", "Something went wrong.");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Join Event</Text>

      <TextInput
        style={styles.input}
        placeholder="Enter invite code"
        placeholderTextColor="#888"
        value={code}
        onChangeText={setCode}
      />

      <TouchableOpacity style={styles.button} onPress={joinEvent}>
        <Text style={styles.buttonText}>Join</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
    backgroundColor: "#000",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: "#555",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    color: "#fff",
  },
  button: {
    backgroundColor: "#4f46e5",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
