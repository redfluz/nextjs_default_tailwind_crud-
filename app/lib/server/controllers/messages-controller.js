import { messageService } from "../services/message-service.js";
import { fail, idOf, json } from "../http.js";

export async function handleMessages(request, route, method, userId) {
  const match = /^\/(messages|message-conversations|conversations|message-attachments)(?:\/([^/]+))?$/.exec(route);
  if (!match) return null;

  const [, resource, rawId] = match;
  const isCollection = rawId === undefined;
  const id = isCollection ? null : idOf(rawId);

  switch (resource) {
    case "messages":
      if (isCollection && method === "GET") {
        const url = new URL(request.url);
        if (url.searchParams.has("unread")) {
          const excludedSender = Number(url.searchParams.get("exclude_sender")) || 0;
          return json(await messageService.listUnread(userId, excludedSender));
        }
        const inbox = await messageService.listInbox(userId);
        return json({
          recent_users: inbox.recentUsers,
          all_users: inbox.allUsers,
          unread_count: inbox.unreadCount,
          unread_messages: inbox.unreadMessages,
        });
      }
      if (isCollection) return null;

      switch (method) {
        case "GET":
          if (!id) return fail("Invalid contact");
          if (new URL(request.url).searchParams.has("after")) {
            const afterId = Number(new URL(request.url).searchParams.get("after"));
            if (!Number.isSafeInteger(afterId) || afterId < 0) return fail("Invalid message cursor");
            return json(await messageService.getMessagesAfter(userId, id, afterId));
          }
          return json(await messageService.getConversation(userId, id));

        case "POST": {
          let text = "";
          let file = null;
          if (request.headers.get("content-type")?.includes("multipart/form-data")) {
            const form = await request.formData();
            text = String(form.get("message") || "");
            const selectedFile = form.get("attachment");
            if (selectedFile instanceof File) file = selectedFile;
          } else {
            try {
              text = String((await request.json()).message || "");
            } catch {
              return fail("Write a message or attach a file");
            }
          }
          return json(await messageService.sendMessage(userId, id, text, file), 201);
        }

        case "DELETE":
          if (!id) return fail("Invalid message id");
          await messageService.deleteMessage(userId, id);
          return new Response(null, { status: 204 });

        default:
          return null;
      }

    case "message-conversations":
    case "conversations":
      if (isCollection || method !== "DELETE") return null;
      await messageService.deleteConversation(userId, id);
      return new Response(null, { status: 204 });

    case "message-attachments": {
      if (isCollection || method !== "GET") return null;
      if (!id) return fail("Invalid message id");
      const attachment = await messageService.getAttachment(userId, id);
      return new Response(attachment.bytes, {
        headers: {
          "Content-Type": attachment.contentType,
          "Content-Disposition": "inline; filename*=UTF-8''" + encodeURIComponent(attachment.originalName),
          "Cache-Control": "private, no-store",
        },
      });
    }

    default:
      return null;
  }
}
