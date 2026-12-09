import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { activityRepository } from "../repositories/activity-repository.js";
import { userRepository } from "../repositories/user-repository.js";
import { messageRepository } from "../repositories/message-repository.js";
import { AppError } from "../errors.js";

const MESSAGE_UPLOAD_DIR = process.env.MESSAGE_UPLOAD_DIR
  ? path.resolve(process.env.MESSAGE_UPLOAD_DIR)
  : path.join(process.cwd(), "storage", "messages");

function messageFilePath(name) {
  const fileName = path.basename(String(name || ""));
  if (!fileName || fileName === "." || fileName === "..") {
    throw new AppError("Attachment not found", 404);
  }
  return path.join(MESSAGE_UPLOAD_DIR, fileName);
}

export const messageService = {
  listInbox(userId) {
    return messageRepository.listInbox(userId);
  },

  async getConversation(userId, contactId) {
    const [contact] = await messageRepository.getContact(contactId);
    if (!contact) throw new AppError("User not found", 404);
    await messageRepository.markConversationRead(userId, contactId);
    const messages = await messageRepository.listConversation(userId, contactId);
    return { contact, messages };
  },

  async getMessagesAfter(userId, contactId, afterId) {
    const messages = await messageRepository.listMessagesAfter(userId, contactId, afterId);
    if (messages.some(message => message.receiver_id === userId && !message.is_read)) {
      await messageRepository.markConversationRead(userId, contactId);
    }
    return messages.map(message => message.receiver_id === userId ? { ...message, is_read: true } : message);
  },

  async listUnread(userId, excludedSenderId = 0) {
    const unread = await messageRepository.unreadSnapshot(userId, excludedSenderId);
    return { unread_count: unread.count, messages: unread.messages };
  },

  async sendMessage(userId, receiverId, text, file) {
    if (!receiverId) throw new AppError("Invalid contact");
    let message = String(text || "").trim();
    let attachment = null;
    let attachmentType = null;
    let originalName = null;

    if (file && file.size > 0) {
      if (file.size > 10 * 1024 * 1024) throw new AppError("Attachment must be 10 MB or smaller");
      const directory = MESSAGE_UPLOAD_DIR;
      attachment = randomUUID() + path.extname(file.name).slice(0, 16);
      await mkdir(directory, { recursive: true });
      await writeFile(messageFilePath(attachment), Buffer.from(await file.arrayBuffer()), { flag: "wx" });
      attachmentType = file.type.startsWith("image/") ? "image" : "document";
      originalName = path.basename(file.name).slice(0, 255);
    }
    if ((!message && !attachment) || message.length > 10000) {
      if (attachment) await unlink(messageFilePath(attachment)).catch(() => {});
      throw new AppError("Write a message (up to 10,000 characters)");
    }

    try {
      const saved = await messageRepository.createMessage({
        senderId: userId,
        receiverId,
        text: message,
        attachment,
        attachmentType,
        originalName,
      });
      const [actor] = await userRepository.getUserName(userId);
      await activityRepository.insertActivity({
        actorUserId: userId,
        actor: actor?.name || "Unknown",
        description: "sent a direct message",
        event: "created",
        subject: "Message #" + saved.id,
      });
      return saved;
    } catch (error) {
      if (attachment) await unlink(messageFilePath(attachment)).catch(() => {});
      throw error;
    }
  },

  async deleteMessage(userId, messageId) {
    const [message] = await messageRepository.getMessageForDelete(messageId);
    if (!message || (message.sender_id !== userId && message.receiver_id !== userId)) {
      throw new AppError("Message not found", 404);
    }
    await messageRepository.deleteMessage(messageId);
    if (message.attachment) await unlink(messageFilePath(message.attachment)).catch(() => {});
  },

  async deleteConversation(userId, contactId) {
    if (!contactId) throw new AppError("Invalid contact");
    const files = await messageRepository.deleteConversation(userId, contactId);
    for (const file of files) {
      if (file.attachment) await unlink(messageFilePath(file.attachment)).catch(() => {});
    }
  },

  async getAttachment(userId, messageId) {
    const [file] = await messageRepository.getAttachment(messageId);
    if (!file || (file.sender_id !== userId && file.receiver_id !== userId) || !file.attachment) {
      throw new AppError("Attachment not found", 404);
    }
    let bytes;
    try {
      bytes = await readFile(messageFilePath(file.attachment));
    } catch {
      throw new AppError("Attachment not found", 404);
    }
    const extension = path.extname(file.original_name || "").toLowerCase();
    const imageTypes = {
      ".png": "image/png",
      ".webp": "image/webp",
      ".gif": "image/gif",
      ".svg": "image/svg+xml",
    };
    return {
      bytes,
      contentType: file.attachment_type === "image" ? imageTypes[extension] || "image/jpeg" : "application/octet-stream",
      originalName: file.original_name || "attachment",
    };
  },
};
