import { rows } from "../db.js";

export const userRepository = {
  listUsers() {
    return rows(
      "SELECT u.id,u.name,u.email,u.created_at,u.updated_at,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id ORDER BY u.id DESC",
    );
  },
  getUserName(id) {
    return rows("SELECT name FROM users WHERE id=?", [id]);
  },
  getUserDeleteDetails(id) {
    return rows("SELECT id,name FROM users WHERE id=?", [id]);
  },
  insertUser({ name, email, password, roleId }) {
    return rows("INSERT INTO users(name,email,password,role_id) VALUES(?,?,?,?)", [name, email, password, roleId]);
  },
  updateUser({ id, name, email, password, roleId }) {
    if (password) {
      return rows("UPDATE users SET name=?,email=?,password=?,role_id=? WHERE id=?", [name, email, password, roleId, id]);
    }
    return rows("UPDATE users SET name=?,email=?,role_id=? WHERE id=?", [name, email, roleId, id]);
  },
  deleteUser(id) {
    return rows("DELETE FROM users WHERE id=?", [id]);
  },
  getSavedUser(id) {
    return rows(
      "SELECT u.id,u.name,u.email,u.created_at,u.updated_at,r.name AS role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?",
      [id],
    );
  },
};
