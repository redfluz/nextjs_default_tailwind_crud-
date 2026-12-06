"use client";

import { useEffect, useState } from "react";
import Index from "../pages/Messages/Index";
import { api } from "../lib/api";
import { LoadingState } from "../lib/loading";

type User = { id: number; name: string; email: string };
type RecentUser = { user: User; unread_count: number; last_message: { message: string | null; attachment_type: string | null; created_at: string } | null };

export default function MessagesRoute() {
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api<{ recent_users: User[]; all_users: User[] }>("/api/messages").then((result) => {
      setRecentUsers(result.recent_users.map((user) => ({ user, unread_count: 0, last_message: null })));
      setAllUsers(result.all_users);
    }).catch(() => window.location.assign("/login")).finally(() => setLoading(false));
  }, []);
  if (loading) return <LoadingState message="Loading messages…" />;
  return <Index recent_users={recentUsers} all_users={allUsers} status={null} error={null}/>;
}
