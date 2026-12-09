"use client";

import type { NavPage } from "../lib/admin-types";
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { enableMessageSound, playMessageSound } from "../lib/message-sound";
import type { Me } from "../lib/admin-types";

export interface AuthUser { id: number; name: string; email: string }
export interface UnreadMessageNotice { messageId: number; senderId: number; senderName: string; preview: string; createdAt: string }
export interface NavEntry extends NavPage { can_add: boolean; can_update: boolean; can_remove: boolean }
export interface SharedProps { name: string; status: string | null; error: string | null; auth: { user: AuthUser | null; abilities: string[]; roles: string[]; nav: NavEntry[]; unread_message_count: number } }

const defaultNav: NavEntry[] = [
  { name: "Dashboard", route_path: "/dashboard", icon: "layout-dashboard", can_read: true, can_add: false, can_update: false, can_remove: false },
  { name: "Users", route_path: "/users", icon: "layout-list", can_read: true, can_add: true, can_update: true, can_remove: true },
  { name: "Roles", route_path: "/roles", icon: "shield-check", can_read: true, can_add: true, can_update: true, can_remove: true },
  { name: "Pages", route_path: "/pages", icon: "book-open", can_read: true, can_add: true, can_update: true, can_remove: true },
  { name: "Page Permissions", route_path: "/page-permissions", icon: "key-round", can_read: true, can_add: false, can_update: true, can_remove: false },
  { name: "Activity", route_path: "/activity", icon: "activity", can_read: true, can_add: false, can_update: false, can_remove: false },
];

export function useAbilities(): string[] { return []; }
export function useCan() { return (_ability: string) => true; }
let adminIdentityRequest: Promise<Me> | null = null;
function loadAdminIdentity(): Promise<Me> {
  if (!adminIdentityRequest) {
    adminIdentityRequest = api<Me>("/api/auth/me").catch((error) => {
      adminIdentityRequest = null;
      throw error;
    });
  }
  return adminIdentityRequest;
}
function useAdminIdentity() {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => { void loadAdminIdentity().then(setMe).catch(() => undefined); }, []);
  return me;
}
export function useAuthUser(): AuthUser | null { return useAdminIdentity()?.user ?? null; }
export function useRoles(): string[] { const me = useAdminIdentity(); return me?.role ? [me.role] : []; }
export function useNav(): NavEntry[] { return (useAdminIdentity()?.nav as NavEntry[] | undefined) ?? defaultNav; }
export function useIsAdmin(): boolean { return useAdminIdentity()?.is_admin ?? false; }
export interface PageAccess { route_path: string; can_read: boolean; can_add: boolean; can_update: boolean; can_remove: boolean }
export function usePageAccess(routePath: string): PageAccess | null {
  const [access, setAccess] = useState<PageAccess | null>(null);
  useEffect(() => {
    void api<PageAccess>(`/api/pages/access?route=${encodeURIComponent(routePath)}`)
      .then(setAccess)
      .catch(() => setAccess(null));
  }, [routePath]);
  return access;
}
export function useMessageNotifications(): { unreadCount: number; messages: UnreadMessageNotice[] } {
  const [unreadCount, setUnreadCount] = useState(0);
  const [messages, setMessages] = useState<UnreadMessageNotice[]>([]);

  useEffect(() => {
    let socket: WebSocket | null = null;
    let reconnectTimer = 0;
    let pollingTimer = 0;
    let reconnectDelay = 500;
    let disposed = false;
    let socketConnected = false;
    let unreadBaselineLoaded = false;
    const knownUnreadIds = new Set<number>();
    // Mobile browsers (iOS Safari/Firefox) require audio unlock inside a user gesture.
    const unlockAudio = () => enableMessageSound();
    window.addEventListener("pointerdown", unlockAudio, { passive: true });
    window.addEventListener("touchend", unlockAudio, { passive: true });
    window.addEventListener("click", unlockAudio, { passive: true });
    window.addEventListener("keydown", unlockAudio);

    const notificationURL = () => {
      const url = process.env.NEXT_PUBLIC_REALTIME_URL
        ? new URL(process.env.NEXT_PUBLIC_REALTIME_URL)
        : new URL("/ws/notifications", `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.hostname}:8081`);
      url.pathname = "/ws/notifications";
      url.search = "";
      const activeChat = window.location.pathname.match(/^\/messages\/(\d+)(?:\/|$)/);
      if (activeChat) url.searchParams.set("active_contact", activeChat[1]);
      return url;
    };

    const applyUnread = (count: number, unread: { message_id: number; sender_id: number; sender_name: string; preview: string; created_at: string }[], notify: boolean) => {
      const freshMessages = unread.filter((message) => !knownUnreadIds.has(message.message_id));
      if (notify && freshMessages.length > 0) playMessageSound();
      knownUnreadIds.clear();
      unread.forEach((message) => knownUnreadIds.add(message.message_id));
      setUnreadCount(count);
      setMessages(unread.map((message) => ({
        messageId: message.message_id,
        senderId: message.sender_id,
        senderName: message.sender_name,
        preview: message.preview,
        createdAt: message.created_at,
      })));
      unreadBaselineLoaded = true;
    };

    const pollUnread = async () => {
      const params = new URLSearchParams({ unread: "1" });
      const activeChat = window.location.pathname.match(/^\/messages\/(\d+)(?:\/|$)/);
      if (activeChat) params.set("exclude_sender", activeChat[1]);
      try {
        const result = await api<{ unread_count: number; messages: { message_id: number; sender_id: number; sender_name: string; preview: string; created_at: string }[] }>(`/api/messages?${params}`);
        if (disposed) return;
        const hasNew = result.messages.some((message) => !knownUnreadIds.has(message.message_id));
        applyUnread(result.unread_count, result.messages, unreadBaselineLoaded && hasNew);
      } catch {
        // Keep the last unread state while the API is temporarily unavailable.
      }
    };

    const connect = () => {
      if (disposed) return;
      socket = new WebSocket(notificationURL());
      socket.addEventListener("open", () => {
        reconnectDelay = 500;
        socketConnected = true;
      });
      socket.addEventListener("message", (event) => {
        try {
          const update = JSON.parse(event.data) as {
            type?: string;
            unread_count?: number;
            notify?: boolean;
            messages?: { message_id: number; sender_id: number; sender_name: string; preview: string; created_at: string }[];
          };
          if (update.type !== "unread.count" || typeof update.unread_count !== "number") return;
          applyUnread(update.unread_count, update.messages ?? [], Boolean(update.notify));
        } catch {
          // Ignore malformed notification frames.
        }
      });
      socket.addEventListener("close", () => {
        socketConnected = false;
        if (disposed) return;
        reconnectTimer = window.setTimeout(connect, reconnectDelay);
        reconnectDelay = Math.min(reconnectDelay * 2, 10000);
      });
    };

    void loadAdminIdentity()
      .then((identity) => {
        if (disposed) return;
        if (!/^\/messages\/\d+(?:\/|$)/.test(window.location.pathname)) {
          setUnreadCount(identity.unread_count);
        }
        void pollUnread();
        pollingTimer = window.setInterval(() => {
          if (!socketConnected) void pollUnread();
        }, 4000);
        connect();
      })
      .catch(() => undefined);

    return () => {
      disposed = true;
      window.clearTimeout(reconnectTimer);
      window.clearInterval(pollingTimer);
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("touchend", unlockAudio);
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      socket?.close();
    };
  }, []);

  return { unreadCount, messages };
}
