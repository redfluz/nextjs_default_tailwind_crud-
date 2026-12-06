import { rows } from "../db.js";

export const authRepository = {
  hasUser(id) {
    return rows("SELECT EXISTS(SELECT 1 FROM users WHERE id=?) AS found", [id]);
  },
  getUserForLogin(email) {
    return rows(
      "SELECT u.id,u.name,u.email,u.password,u.created_at,u.updated_at,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.email=?",
      [email],
    );
  },
  getSessionUser(id) {
    return rows(
      "SELECT u.id,u.name,u.email,u.created_at,u.updated_at,r.name AS role,(SELECT COUNT(*) FROM messages m WHERE m.receiver_id=u.id AND m.is_read=0) AS unread_count FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?",
      [id],
    );
  },
  getUserName(id) {
    return rows("SELECT name FROM users WHERE id=?", [id]);
  },
};
