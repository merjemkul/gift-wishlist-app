// src/types.ts

export type EventData = {
  title: string;
  description?: string | null;
  createdAt?: string;
  inviteCode?: string | null;
  ownerId?: string | null;
};

export type WishlistItem = {
  id: string;
  name: string;
  url?: string | null;
  note?: string | null;
  reservedByUserId?: string | null;
  reservedByEmail?: string | null;
};

export type RsvpStatus = "yes" | "no" | "maybe";

export type Rsvp = {
  userId: string;
  email?: string | null;
  status: RsvpStatus;
};
