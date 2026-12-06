import "dotenv/config";
import { createServer } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { authRepository } from "../app/lib/server/repositories/auth-repository.js";
import { messageRepository } from "../app/lib/server/repositories/message-repository.js";
import { sessionUserId } from "../app/lib/server/session.js";

const PORT = Number(process.env.REALTIME_PORT || 8081);
const POLL_INTERVAL_MS = 750;
const configuredOrigins = process.env.REALTIME_ALLOWED_ORIGINS
  ?.split(",")
  .map(origin => origin.trim())
  .filter(Boolean);
const ALLOWED_ORIGINS = configuredOrigins || ["localhost:3000", "127.0.0.1:3000"];

function isAllowedOrigin(origin, request) {
  if (!origin || ALLOWED_ORIGINS.includes(origin)) return true;
  if (configuredOrigins) return false;

  // Local Next.js may use another port or be opened from another device on the LAN.
  // Allow the frontend when it shares the realtime server's host.
  try {
    const originUrl = new URL("http://" + origin);
    const serverHostname = new URL("http://" + (request.headers.host || "localhost")).hostname;
    const hostname = originUrl.hostname;
    return hostname === serverHostname
      || hostname === "localhost"
      || hostname === "127.0.0.1"
      || hostname === "[::1]";
  } catch {
    return false;
  }
}

const server = createServer();
const websocketServer = new WebSocketServer({ noServer: true });

function send(socket, event) {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(event));
  }
}

function readSessionCookie(request) {
  const cookie = request.headers.cookie
    ?.split(";")
    .map(value => value.trim())
    .find(value => value.startsWith("admin_session="));

  if (!cookie) return null;
  return sessionUserId(decodeURIComponent(cookie.slice("admin_session=".length)));
}

async function validateConnection(request, url) {
  const origin = request.headers.origin ? new URL(request.headers.origin).host : "";
  if (!isAllowedOrigin(origin, request)) return null;

  const userId = readSessionCookie(request);
  if (!userId || !(await authRepository.hasUser(userId))[0].found) return null;

  if (url.pathname === "/ws/notifications") {
    return { userId, contactId: 0, url };
  }
  if (url.pathname !== "/ws/messages") return null;

  const contactId = Number(url.searchParams.get("contact"));
  if (!Number.isSafeInteger(contactId) || contactId < 1 || contactId === userId) return null;
  if (!(await authRepository.hasUser(contactId))[0].found) return null;
  return { userId, contactId, url };
}

server.on("upgrade", async (request, socket, head) => {
  try {
    const url = new URL(request.url, "http://" + (request.headers.host || "localhost"));
    const connection = await validateConnection(request, url);
    if (!connection) {
      socket.destroy();
      return;
    }

    websocketServer.handleUpgrade(request, socket, head, client => {
      Object.assign(client, connection);
      websocketServer.emit("connection", client, request);
    });
  } catch {
    socket.destroy();
  }
});

async function unreadSnapshot(userId, excludedSenderId) {
  return messageRepository.unreadSnapshot(userId, excludedSenderId);
}

async function serveNotifications(socket) {
  const activeContactId = Number(socket.url.searchParams.get("active_contact")) || 0;
  const excludedSenderId = activeContactId === socket.userId ? 0 : activeContactId;
  let previous = await unreadSnapshot(socket.userId, excludedSenderId);
  send(socket, {
    type: "unread.count",
    unread_count: previous.count,
    messages: previous.messages,
  });

  while (socket.readyState === WebSocket.OPEN) {
    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS));
    if (socket.readyState !== WebSocket.OPEN) return;

    const current = await unreadSnapshot(socket.userId, excludedSenderId);
    const previousIds = new Set(previous.messages.map(message => message.message_id));
    const notify = current.messages.some(message => !previousIds.has(message.message_id));
    const changed = current.count !== previous.count
      || JSON.stringify(current.messages) !== JSON.stringify(previous.messages);

    if (changed) {
      send(socket, {
        type: "unread.count",
        unread_count: current.count,
        notify,
        messages: current.messages,
      });
      previous = current;
    }
  }
}

async function latestConversationEvent(userId, contactId) {
  const [event] = await messageRepository.latestConversationEvent(userId, contactId);
  return event.id;
}

async function conversationEventsAfter(userId, contactId, eventId) {
  return messageRepository.listConversationEventsAfter(userId, contactId, eventId);
}

async function messagesAfter(userId, contactId, messageId) {
  return messageRepository.listMessagesAfter(userId, contactId, messageId);
}

async function serveConversation(socket) {
  const userId = socket.userId;
  const contactId = socket.contactId;
  let lastMessageId = Math.max(0, Number(socket.url.searchParams.get("after")) || 0);
  let lastEventId = Number(socket.url.searchParams.get("events_after"));
  if (!Number.isSafeInteger(lastEventId) || lastEventId < 0) {
    lastEventId = await latestConversationEvent(userId, contactId);
  }

  while (socket.readyState === WebSocket.OPEN) {
    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS));
    if (socket.readyState !== WebSocket.OPEN) return;

    const events = await conversationEventsAfter(userId, contactId, lastEventId);
    for (const event of events) {
      send(socket, { type: event.event_type, contact_id: event.contact_id });
      lastEventId = event.id;
    }

    const messages = await messagesAfter(userId, contactId, lastMessageId);
    const hasIncomingMessage = messages.some(message => message.receiver_id === userId);
    if (hasIncomingMessage) {
      await messageRepository.markConversationRead(userId, contactId);
    }
    for (const message of messages) {
      if (message.receiver_id === userId) message.is_read = true;
      send(socket, { type: "message.created", message });
      lastMessageId = message.id;
    }
  }
}

websocketServer.on("connection", socket => {
  const serve = socket.contactId ? serveConversation(socket) : serveNotifications(socket);
  serve.catch(error => {
    console.error("Realtime connection failed:", error);
    socket.close(1011, "Realtime update failed");
  });
});

server.listen(PORT, () => {
  console.log("Realtime server listening on port " + PORT);
});
