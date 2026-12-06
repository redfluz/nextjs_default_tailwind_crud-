"use client";

import { useEffect, useState } from "react";
import Show from "../../pages/Messages/Show";
import { api } from "../../lib/api";
import { LoadingState } from "../../lib/loading";

type User = { id: number; name: string; email: string };
type Message = { id: number; sender_id: number; receiver_id: number; parent_id: number | null; message: string | null; attachment: string | null; attachment_type: "image" | "document" | null; original_name: string | null; is_read: boolean; created_at: string; sender: User | null; parent: null };
type RecentUser = { user: User; unread_count: number; last_message: Message | null };

export default function ConversationRoute({ id }: { id: string }) {
  const [value, setValue] = useState<{ contact: User; messages: Message[]; recent_users: RecentUser[]; all_users: User[] } | null>(null);
  useEffect(() => {
    Promise.all([
      api<{ contact: User; messages: (Message & { sender_name?: string })[] }>(`/api/messages/${id}`),
      api<{ recent_users: User[]; all_users: User[] }>("/api/messages"),
    ]).then(([conversation, lists]) => setValue({
      contact: conversation.contact,
      messages: conversation.messages.map((message) => ({ ...message, sender: { id: message.sender_id, name: message.sender_name ?? "", email: "" }, parent: null })),
      recent_users: lists.recent_users.map((user) => ({ user, unread_count: 0, last_message: null })),
      all_users: lists.all_users,
    })).catch(() => window.location.assign("/login"));
  }, [id]);
  if (!value) return <LoadingState message="Loading conversation…" />;
  return <Show {...value}/>;
}
