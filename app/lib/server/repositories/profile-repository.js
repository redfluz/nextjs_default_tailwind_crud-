import { rows } from "../db.js";

export const profileRepository = {
  getProfile(id) {
    return rows(
      "SELECT u.id,u.name,u.email,u.password,u.created_at,u.updated_at,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?",
      [id],
    );
  },
  updateEmail(id, email) {
    return rows("UPDATE users SET email=? WHERE id=?", [email, id]);
  },
  updatePassword(id, password) {
    return rows("UPDATE users SET password=? WHERE id=?", [password, id]);
  },
};
