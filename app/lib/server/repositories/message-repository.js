import { rows, transaction } from "../db.js";

export const messageRepository = {
  async unreadSnapshot(userId, excludedSenderId) {
    const [count] = await rows(
      "SELECT COUNT(*) AS unread_count FROM messages WHERE receiver_id=? AND is_read=0 AND (?=0 OR sender_id<>?)",
      [userId, excludedSenderId, excludedSenderId],
    );
    const messages = await rows(
      "SELECT m.id AS message_id,u.id AS sender_id,u.name AS sender_name,COALESCE(NULLIF(m.message,''),CASE WHEN m.attachment_type='image' THEN 'Sent an image' ELSE 'Sent an attachment' END) AS preview,m.created_at FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.receiver_id=? AND m.is_read=0 AND (?=0 OR m.sender_id<>?) ORDER BY m.id DESC LIMIT 20",
      [userId, excludedSenderId, excludedSenderId],
    );
    return { count: count.unread_count, messages };
  },
  latestConversationEvent(userId, contactId) {
    return rows(
      "SELECT COALESCE(MAX(id),0) AS id FROM conversation_events WHERE user_id=? AND contact_id=?",
      [userId, contactId],
    );
  },
  listConversationEventsAfter(userId, contactId, eventId) {
    return rows(
      "SELECT id,event_type,contact_id FROM conversation_events WHERE user_id=? AND contact_id=? AND id>? ORDER BY id",
      [userId, contactId, eventId],
    );
  },
  listMessagesAfter(userId, contactId, messageId) {
    return rows(
      "SELECT m.id,m.sender_id,m.receiver_id,m.message,m.attachment,m.attachment_type,m.original_name,m.is_read,m.created_at,u.name AS sender_name FROM messages m JOIN users u ON u.id=m.sender_id WHERE ((m.sender_id=? AND m.receiver_id=?) OR (m.sender_id=? AND m.receiver_id=?)) AND m.id>? ORDER BY m.id",
      [userId, contactId, contactId, userId, messageId],
    );
  },
  markConversationRead(userId, contactId) {
    return rows(
      "UPDATE messages SET is_read=1 WHERE sender_id=? AND receiver_id=? AND is_read=0",
      [contactId, userId],
    );
  },
  async listInbox(userId) {
    const [recentUsers, allUsers, unread] = await Promise.all([
      rows(
        "SELECT DISTINCT u.id,u.name,u.email FROM users u JOIN messages m ON ((m.sender_id=? AND m.receiver_id=u.id) OR (m.receiver_id=? AND m.sender_id=u.id)) ORDER BY u.name",
        [userId, userId],
      ),
      rows(
        "SELECT u.id,u.name,u.email,u.created_at,u.updated_at,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id ORDER BY u.id DESC",
      ),
      this.unreadSnapshot(userId, 0),
    ]);
    return { recentUsers, allUsers, unreadCount: unread.count, unreadMessages: unread.messages };
  },
  getContact(id) {
    return rows(
      "SELECT u.id,u.name,u.email,u.created_at,u.updated_at,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?",
      [id],
    );
  },
  markConversationRead(userId, contactId) {
    return rows("UPDATE messages SET is_read=1 WHERE sender_id=? AND receiver_id=? AND is_read=0", [contactId, userId]);
  },
  listConversation(userId, contactId) {
    return rows(
      "SELECT m.id,m.sender_id,m.receiver_id,m.message,m.attachment,m.attachment_type,m.original_name,m.is_read,m.created_at,u.name AS sender_name FROM messages m JOIN users u ON u.id=m.sender_id WHERE ((m.sender_id=? AND m.receiver_id=?) OR (m.sender_id=? AND m.receiver_id=?)) ORDER BY m.id",
      [userId, contactId, contactId, userId],
    );
  },
  async createMessage(message) {
    const result = await rows(
      "INSERT INTO messages(sender_id,receiver_id,message,attachment,attachment_type,original_name) VALUES(?,?,?,?,?,?)",
      [message.senderId, message.receiverId, message.text, message.attachment, message.attachmentType, message.originalName],
    );
    const [saved] = await rows(
      "SELECT m.id,m.sender_id,m.receiver_id,m.message,m.attachment,m.attachment_type,m.original_name,m.is_read,m.created_at,u.name AS sender_name FROM messages m JOIN users u ON u.id=m.sender_id WHERE m.id=?",
      [result.insertId],
    );
    return saved;
  },
  getMessageForDelete(id) {
    return rows("SELECT id,sender_id,receiver_id,attachment FROM messages WHERE id=?", [id]);
  },
  deleteMessage(id) {
    return rows("DELETE FROM messages WHERE id=?", [id]);
  },
  async deleteConversation(userId, contactId) {
    return transaction(async connection => {
      const [files] = await connection.execute(
        "SELECT attachment FROM messages WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?)",
        [userId, contactId, contactId, userId],
      );
      await connection.execute(
        "DELETE FROM messages WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?)",
        [userId, contactId, contactId, userId],
      );
      await connection.execute(
        "INSERT INTO conversation_events(user_id,contact_id,event_type) VALUES(?,?,'conversation.deleted'),(?,?,'conversation.deleted')",
        [userId, contactId, contactId, userId],
      );
      return files;
    });
  },
  getAttachment(id) {
    return rows(
      "SELECT attachment,attachment_type,original_name,sender_id,receiver_id FROM messages WHERE id=?",
      [id],
    );
  },
};
