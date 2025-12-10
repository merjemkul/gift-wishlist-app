import { useLocalSearchParams } from "expo-router";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc
} from "firebase/firestore";
import { auth, db } from "../../src/firebaseConfig";

import * as Clipboard from "expo-clipboard";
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
import { colors } from "../../src/theme";
import { EventData, Rsvp, RsvpStatus, WishlistItem } from "../../src/types";


export default function EventDetailsScreen() {
  const params = useLocalSearchParams();
const eventId = Array.isArray(params.eventId)
  ? params.eventId[0]
  : params.eventId ?? null;

  const [event, setEvent] = useState<EventData | null>(null);
  const [loading, setLoading] = useState(true);

  const [items, setItems] = useState<WishlistItem[]>([]);
  const [itemName, setItemName] = useState("");
  const [itemUrl, setItemUrl] = useState("");
  const [itemNote, setItemNote] = useState("");
  const [addingItem, setAddingItem] = useState(false);

  const [rsvps, setRsvps] = useState<Rsvp[]>([]);

  const [reservingId, setReservingId] = useState<string | null>(null);
const [editingEvent, setEditingEvent] = useState(false);
const [editTitle, setEditTitle] = useState("");
const [editDescription, setEditDescription] = useState("");
const [editingItemId, setEditingItemId] = useState<string | null>(null);

const saveEventChanges = async () => {
  if (!eventId || !event) return;
  if (!editTitle.trim()) {
    Alert.alert("Validation", "Title cannot be empty.");
    return;
  }

  try {
    const ref = doc(db, "events", eventId as string);
    await updateDoc(ref, {
      title: editTitle.trim(),
      description: editDescription.trim() || null,
    });

    setEvent({
      ...event,
      title: editTitle.trim(),
      description: editDescription.trim() || null,
    });
    setEditingEvent(false);
  } catch (error) {
    console.log("Error updating event:", error);
    Alert.alert("Error", "Failed to update event.");
  }
};

const updateMyRsvpStatus = async (newStatus: RsvpStatus): Promise<void> => {
  const user = auth.currentUser;
  if (!user) {
    Alert.alert("Not logged in", "Please log in to update your RSVP.");
    return;
  }
  if (!eventId) return;

  try {
    const rsvpRef = doc(
      db,
      "events",
      eventId as string,
      "rsvps",
      user.uid
    );

    await setDoc(
      rsvpRef,
      {
        userId: user.uid,
        email: user.email ?? null,
        status: newStatus,
      },
      { merge: true }
    );
    // onSnapshot will update rsvps[] automatically
  } catch (error) {
    console.log("Error updating RSVP:", error);
    Alert.alert("Error", "Failed to update your RSVP status.");
  }
};

const handleCopyInviteCode = async () => {
  if (!event?.inviteCode) return;
  try {
    await Clipboard.setStringAsync(event.inviteCode);
    Alert.alert("Copied", "Invite code copied to clipboard.");
  } catch (error) {
    console.log("Error copying invite code:", error);
    Alert.alert("Error", "Failed to copy invite code.");
  }
};


  const currentUserId = auth.currentUser?.uid ?? null;
const isOwner =
  !!currentUserId && !!event && event.ownerId === currentUserId;

  const addItem = async () => {
    if (!eventId) return;

    if (!itemName.trim()) {
      Alert.alert("Validation", "Please enter a gift name.");
      return;
    }

    setAddingItem(true);
    try {
      const itemsRef = collection(db, "events", eventId as string, "items");
      await addDoc(itemsRef, {
        name: itemName.trim(),
        url: itemUrl.trim() || null,
        note: itemNote.trim() || null,
      });

      setItemName("");
      setItemUrl("");
      setItemNote("");
    } catch (error) {
      console.log("Error adding item:", error);
      Alert.alert("Error", "Failed to add wishlist item.");
    } finally {
      setAddingItem(false);
    }
  };

  const saveItemChanges = async () => {
  if (!eventId || !editingItemId) return;

  if (!itemName.trim()) {
    Alert.alert("Validation", "Please enter a gift name.");
    return;
  }

  setAddingItem(true);
  try {
    const itemRef = doc(
      db,
      "events",
      eventId as string,
      "items",
      editingItemId
    );

    await updateDoc(itemRef, {
      name: itemName.trim(),
      url: itemUrl.trim() || null,
      note: itemNote.trim() || null,
    });

    setEditingItemId(null);
    setItemName("");
    setItemUrl("");
    setItemNote("");
  } catch (error) {
    console.log("Error updating item:", error);
    Alert.alert("Error", "Failed to update wishlist item.");
  } finally {
    setAddingItem(false);
  }
};

const reserveItem = async (itemId: string) => {
  const user = auth.currentUser;
  if (!user) {
    Alert.alert("Not logged in", "Please log in to reserve a gift.");
    return;
  }
  if (!eventId) return;

  // Prevent owner from reserving their own items
  if (event && event.ownerId === user.uid) {
    Alert.alert(
      "Not allowed",
      "You can't reserve gifts on your own wishlist."
    );
    return;
  }

  setReservingId(itemId);
  try {
    const itemRef = doc(
      db,
      "events",
      eventId as string,
      "items",
      itemId
    );

    const snap = await getDoc(itemRef);
    if (!snap.exists()) {
      Alert.alert("Error", "Item not found.");
      return;
    }

    const data = snap.data() as WishlistItem;

    // If already reserved by someone else, don't allow
    if (
      data.reservedByUserId &&
      data.reservedByUserId !== user.uid
    ) {
      Alert.alert(
        "Already reserved",
        "Someone else has already reserved this gift."
      );
      return;
    }

    // Either free or reserved by the same user (idempotent)
    await updateDoc(itemRef, {
      reservedByUserId: user.uid,
      reservedByEmail: user.email ?? null,
    });

  } catch (error) {
    console.log("Error reserving item:", error);
    Alert.alert("Error", "Failed to reserve this gift.");
  } finally {
    setReservingId(null);
  }
};

const unreserveItem = async (itemId: string) => {
  const user = auth.currentUser;
  if (!user) {
    Alert.alert("Not logged in", "Please log in to unreserve a gift.");
    return;
  }
  if (!eventId) return;

  setReservingId(itemId);
  try {
    const itemRef = doc(
      db,
      "events",
      eventId as string,
      "items",
      itemId
    );

    const snap = await getDoc(itemRef);
    if (!snap.exists()) {
      Alert.alert("Error", "Item not found.");
      return;
    }

    const data = snap.data() as WishlistItem;

    // Only the person who reserved it can unreserve
    if (data.reservedByUserId && data.reservedByUserId !== user.uid) {
      Alert.alert(
        "Not allowed",
        "Only the person who reserved this gift can unreserve it."
      );
      return;
    }

    await updateDoc(itemRef, {
      reservedByUserId: null,
      reservedByEmail: null,
    });

  } catch (error) {
    console.log("Error unreserving item:", error);
    Alert.alert("Error", "Failed to unreserve this gift.");
  } finally {
    setReservingId(null);
  }
};


const deleteWishlistItem = async (itemId: string) => {
  if (!isOwner) {
    Alert.alert("Not allowed", "Only the event owner can delete items.");
    return;
  }
  if (!eventId) return;

  Alert.alert(
    "Delete item",
    "Are you sure you want to delete this wishlist item?",
    [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDoc(
              doc(db, "events", eventId as string, "items", itemId)
            );
          } catch (error) {
            console.log("Error deleting item:", error);
            Alert.alert("Error", "Failed to delete item.");
          }
        },
      },
    ]
  );
};


  useEffect(() => {
  if (!eventId) return;

  setLoading(true);

  // Subscribe to event document
  const eventRef = doc(db, "events", eventId as string);
  const unsubscribeEvent = onSnapshot(
    eventRef,
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as EventData;
        setEvent(data);
        setEditTitle(data.title);
        setEditDescription(data.description ?? "");
        setLoading(false);
      } else {
        setEvent(null);
        setLoading(false);
      }
    },
    (error) => {
      console.log("Error subscribing to event:", error);
      setLoading(false);
    }
  );

  // Subscribe to wishlist items
  const itemsRef = collection(db, "events", eventId as string, "items");
  const unsubscribeItems = onSnapshot(
    itemsRef,
    (snapshot) => {
      const list: WishlistItem[] = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as any),
      }));
      setItems(list);
    },
    (error) => {
      console.log("Error subscribing to items:", error);
    }
  );

  // Subscribe to RSVPs
  const rsvpsRef = collection(db, "events", eventId as string, "rsvps");
  const unsubscribeRsvps = onSnapshot(
    rsvpsRef,
    (snapshot) => {
      const list: Rsvp[] = snapshot.docs.map((docSnap) => docSnap.data() as Rsvp);
      setRsvps(list);
    },
    (error) => {
      console.log("Error subscribing to RSVPs:", error);
    }
  );

  return () => {
    unsubscribeEvent();
    unsubscribeItems();
    unsubscribeRsvps();
  };
}, [eventId]);


  if (loading && !event) {
    return (
      <View style={styles.centeredContainer}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!event) {
    return (
      <View style={styles.centeredContainer}>
        <Text style={styles.errorText}>Event not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {isOwner ? (
      <>
        {/* Owner view with edit mode */}
        {editingEvent ? (
          <>
            <Text style={styles.sectionTitle}>Edit event</Text>

            <Text style={styles.label}>Title</Text>
            <TextInput
              style={styles.input}
              value={editTitle}
              onChangeText={setEditTitle}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              value={editDescription}
              onChangeText={setEditDescription}
              multiline
            />

            <View style={{ flexDirection: "row", marginTop: 8 }}>
              <TouchableOpacity
                style={[styles.button, { flex: 1, marginRight: 4 }]}
                onPress={saveEventChanges}
              >
                <Text style={styles.buttonText}>Save</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.button,
                  { flex: 1, marginLeft: 4, backgroundColor: "#555" },
                ]}
                onPress={() => {
                  setEditingEvent(false);
                  setEditTitle(event.title);
                  setEditDescription(event.description ?? "");
                }}
              >
                <Text style={styles.buttonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : (
          <>
            <Text style={styles.title}>{event.title}</Text>
            {event.description ? (
              <Text style={styles.description}>{event.description}</Text>
            ) : null}
            {event.createdAt && (
              <Text style={styles.meta}>Created: {event.createdAt}</Text>
            )}
            {event.inviteCode && (
  <View style={styles.inviteRow}>
    <Text style={styles.inviteCodeLabel}>Invite code:</Text>
    <Text style={styles.inviteCodeValue}>{event.inviteCode}</Text>
    <TouchableOpacity
      style={styles.copyButton}
      onPress={handleCopyInviteCode}
    >
      <Text style={styles.copyButtonText}>Copy</Text>
    </TouchableOpacity>
  </View>
)}


            <TouchableOpacity
              style={[styles.button, { marginTop: 8, width: 140 }]}
              onPress={() => setEditingEvent(true)}
            >
              <Text style={styles.buttonText}>Edit event</Text>
            </TouchableOpacity>
          </>
        )}
      </>
    ) : (
      <>
        {/* Guest view */}
        <Text style={styles.title}>{event.title}</Text>
        {event.description ? (
          <Text style={styles.description}>{event.description}</Text>
        ) : null}
        {event.createdAt && (
          <Text style={styles.meta}>Created: {event.createdAt}</Text>
        )}
      </>
    )}
      {isOwner ? (
      <View style={styles.form}>
        <Text style={styles.sectionTitle}>Add wishlist item</Text>


        <Text style={styles.label}>Gift name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. AirPods, Book, Perfume"
          placeholderTextColor="#888"
          value={itemName}
          onChangeText={setItemName}
        />

        <Text style={styles.label}>Link (optional)</Text>
        <TextInput
          style={styles.input}
          placeholder="https://example.com/product"
          placeholderTextColor="#888"
          value={itemUrl}
          onChangeText={setItemUrl}
        />

        <Text style={styles.label}>Note (optional)</Text>
        <TextInput
          style={[styles.input, styles.multilineInput]}
          placeholder="Any additional details..."
          placeholderTextColor="#888"
          value={itemNote}
          onChangeText={setItemNote}
          multiline
        />

        <TouchableOpacity
  style={styles.button}
  onPress={editingItemId ? saveItemChanges : addItem}
  disabled={addingItem}
>
  <Text style={styles.buttonText}>
    {addingItem
      ? editingItemId
        ? "Saving..."
        : "Adding..."
      : editingItemId
      ? "Save changes"
      : "Add item"}
  </Text>
</TouchableOpacity>

{editingItemId && (
  <TouchableOpacity
    style={[styles.button, { marginTop: 8, backgroundColor: "#555" }]}
    onPress={() => {
      setEditingItemId(null);
      setItemName("");
      setItemUrl("");
      setItemNote("");
    }}
  >
    <Text style={styles.buttonText}>Cancel edit</Text>
  </TouchableOpacity>
)}

      </View>
      ) : (
  <Text style={styles.infoText}>
    Only the event owner can edit the wishlist. You can reserve gifts below.
  </Text>
)}

      {/* Wishlist items list */}
      <Text style={styles.sectionTitle}>Wishlist</Text>
      {items.length === 0 && (
        <Text style={styles.infoText}>No items yet. Add the first gift!</Text>
      )}

      {items.map((item) => {
        const currentUserId = auth.currentUser?.uid;
        const isReserved = !!item.reservedByUserId;
        const reservedByYou =
          isReserved && item.reservedByUserId === currentUserId;

        return (
          <View
            key={item.id}
            style={[
              styles.itemCard,
              isReserved && !reservedByYou && styles.itemCardReserved,
            ]}
          >
            <Text style={styles.itemName}>{item.name}</Text>

            {item.url ? (
              <Text style={styles.itemUrl}>{item.url}</Text>
            ) : null}

            {item.note ? (
              <Text style={styles.itemNote}>{item.note}</Text>
            ) : null}

            {/* Reservation area */}
            {!isReserved && (
              <TouchableOpacity
                style={styles.reserveButton}
                onPress={() => reserveItem(item.id)}
                disabled={reservingId === item.id}
              >
                <Text style={styles.reserveButtonText}>
                  {reservingId === item.id
                    ? "Reserving..."
                    : "Reserve this gift"}
                </Text>
              </TouchableOpacity>
            )}

            {isReserved && reservedByYou && (
              <>
              <Text style={styles.reservedByYou}>
                You reserved this gift
              </Text>
              <TouchableOpacity
            style={styles.unreserveButton}
            onPress={() => unreserveItem(item.id)}
            disabled={reservingId === item.id}
          >
            <Text style={styles.unreserveButtonText}>
              {reservingId === item.id
                ? "Updating..."
                : "Cancel reservation"}
            </Text>
          </TouchableOpacity>
        </>
            )}

            {isReserved && !reservedByYou && (
              <Text style={styles.reservedByOther}>
                Reserved by someone else
              </Text>
            )}

            {/* Owner-only info about who reserved */}
      {isReserved && isOwner && item.reservedByEmail && (
        <Text style={styles.reservedForLabel}>
          Reserved by: {item.reservedByEmail}
        </Text>
      )}

        {isOwner && (
        <View style={styles.itemOwnerActions}>
          <TouchableOpacity
            style={styles.itemEditButton}
            onPress={() => {
              setEditingItemId(item.id);
              setItemName(item.name);
              setItemUrl(item.url ?? "");
              setItemNote(item.note ?? "");
            }}
          >
            <Text style={styles.itemEditText}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.itemDeleteButton}
            onPress={() => deleteWishlistItem(item.id)}
          >
            <Text style={styles.itemDeleteText}>Delete</Text>
          </TouchableOpacity>
        </View>
      )}

          </View>
        );
      })}

            {/* RSVPs */}
      <Text style={styles.sectionTitle}>Guests</Text>
      {rsvps.length === 0 && (
        <Text style={styles.infoText}>No one has joined yet.</Text>
      )}

      {rsvps.map((r) => {
        const isMe = currentUserId === r.userId;

        const statusLabel =
          r.status === "yes"
            ? "Coming"
            : r.status === "no"
            ? "Not coming"
            : "Maybe";
        const statusStyle =
          r.status === "yes"
            ? styles.rsvpStatusYes
            : r.status === "no"
            ? styles.rsvpStatusNo
            : styles.rsvpStatusMaybe;

        return (
          <View key={r.userId} style={styles.itemCard}>
            <Text style={styles.itemName}>
              {r.email ?? "Guest"}
            </Text>

            <Text style={[styles.rsvpStatus, statusStyle]}>
              {statusLabel}
            </Text>

            {isMe && (
              <View style={styles.rsvpButtonsRow}>
                <TouchableOpacity
                  style={[
                    styles.rsvpButton,
                    r.status === "yes" && styles.rsvpButtonActiveYes,
                  ]}
                  onPress={() => updateMyRsvpStatus("yes")}
                >
                  <Text
                    style={[
                      styles.rsvpButtonText,
                      r.status === "yes" &&
                        styles.rsvpButtonTextActiveYes,
                    ]}
                  >
                    Yes
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.rsvpButton,
                    r.status === "maybe" &&
                      styles.rsvpButtonActiveMaybe,
                  ]}
                  onPress={() => updateMyRsvpStatus("maybe")}
                >
                  <Text
                    style={[
                      styles.rsvpButtonText,
                      r.status === "maybe" &&
                        styles.rsvpButtonTextActiveMaybe,
                    ]}
                  >
                    Maybe
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.rsvpButton,
                    r.status === "no" && styles.rsvpButtonActiveNo,
                  ]}
                  onPress={() => updateMyRsvpStatus("no")}
                >
                  <Text
                    style={[
                      styles.rsvpButtonText,
                      r.status === "no" &&
                        styles.rsvpButtonTextActiveNo,
                    ]}
                  >
                    No
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        );
      })}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  padding: 24,
  backgroundColor: colors.background,
  },
  centeredContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: colors.textPrimary,
    marginBottom: 8,
  },
  description: {
    color: colors.textSecondary,
    marginBottom: 4,
  },
  meta: {
    color: colors.textMuted,
    marginBottom: 16,
    fontSize: 12,
  },
  errorText: {
    color: colors.textPrimary,
  },
  form: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
    marginBottom: 24,
    backgroundColor: colors.surface,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 8,
  },
  label: {
    color: colors.textPrimary,
    marginTop: 8,
    marginBottom: 4,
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
  borderRadius: 999,
  alignItems: "center",
  marginTop: 12,
},
buttonText: {
  color: colors.textPrimary,
  fontWeight: "bold",
},
  infoText: {
  color: colors.textSecondary,
  marginBottom: 12,
},
itemCard: {
  borderWidth: 1,
  borderColor: colors.border,
  borderRadius: 12,
  padding: 12,
  marginBottom: 12,
  backgroundColor: colors.surface,
},
itemName: {
  color: colors.textPrimary,
  fontSize: 16,
  fontWeight: "bold",
},
  itemUrl: {
  color: colors.link,
  marginTop: 4,
},
itemNote: {
  color: colors.textSecondary,
  marginTop: 4,
},
inviteCode: {
  color: colors.link,
  fontSize: 16,
  marginBottom: 12,
},
itemCardReserved: {
  opacity: 0.5,
},
reserveButton: {
  marginTop: 8,
  backgroundColor: colors.accentSoft,
  paddingVertical: 8,
  borderRadius: 999,
  alignItems: "center",
},
reserveButtonText: {
  color: colors.textPrimary,
  fontWeight: "bold",
},
reservedByYou: {
  marginTop: 8,
  color: colors.success,
  fontWeight: "bold",
},
reservedByOther: {
  marginTop: 8,
  color: colors.danger,
  fontWeight: "bold",
},
itemOwnerActions: {
  flexDirection: "row",
  justifyContent: "flex-end",
  marginTop: 8,
  gap: 12,
},
itemEditButton: {
  paddingHorizontal: 8,
  paddingVertical: 4,
},
itemEditText: {
  color: colors.link,
  fontSize: 12,
},
itemDeleteButton: {
  paddingHorizontal: 8,
  paddingVertical: 4,
},
itemDeleteText: {
  color: colors.danger,
  fontSize: 12,
},
unreserveButton: {
  marginTop: 8,
  borderWidth: 1,
  borderColor: colors.border,
  paddingVertical: 8,
  borderRadius: 999,
  alignItems: "center",
},
unreserveButtonText: {
  color: colors.textSecondary,
  fontWeight: "bold",
},
reservedForLabel: {
  marginTop: 4,
  color: colors.textMuted,
  fontSize: 12,
},
  rsvpStatus: {
    marginTop: 4,
    fontSize: 12,
  },
  rsvpStatusYes: {
    color: colors.success,
  },
  rsvpStatusNo: {
    color: colors.danger,
  },
  rsvpStatusMaybe: {
    color: colors.textSecondary,
  },
  rsvpButtonsRow: {
    flexDirection: "row",
    marginTop: 8,
    gap: 8,
  },
  rsvpButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rsvpButtonText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  rsvpButtonActiveYes: {
    borderColor: colors.success,
    backgroundColor: "rgba(74, 222, 128, 0.1)",
  },
  rsvpButtonActiveNo: {
    borderColor: colors.danger,
    backgroundColor: "rgba(249, 115, 115, 0.1)",
  },
  rsvpButtonActiveMaybe: {
    borderColor: colors.textMuted,
    backgroundColor: "rgba(156, 163, 175, 0.1)",
  },
  rsvpButtonTextActiveYes: {
    color: colors.success,
  },
  rsvpButtonTextActiveNo: {
    color: colors.danger,
  },
  rsvpButtonTextActiveMaybe: {
    color: colors.textSecondary,
  },
inviteRow: {
  flexDirection: "row",
  alignItems: "center",
  marginTop: 8,
  marginBottom: 8,
  flexWrap: "wrap",
},
inviteCodeLabel: {
  color: colors.textMuted,
  marginRight: 4,
},
inviteCodeValue: {
  color: colors.link,
  fontWeight: "600",
  marginRight: 8,
},
copyButton: {
  paddingHorizontal: 10,
  paddingVertical: 6,
  borderRadius: 999,
  borderWidth: 1,
  borderColor: colors.border,
},
copyButtonText: {
  color: colors.textSecondary,
  fontSize: 12,
  fontWeight: "500",
},

});
