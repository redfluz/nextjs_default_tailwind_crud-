import { rows } from "../db.js";

export const roleRepository = {
  getRole(name) {
    return rows("SELECT id,name FROM roles WHERE name=?", [name]);
  },
  listRoles() {
    return rows("SELECT id,name FROM roles ORDER BY id");
  },
  insertRole(name) {
    return rows("INSERT INTO roles(name) VALUES(?)", [name]);
  },
  updateRole(id, name) {
    return rows("UPDATE roles SET name=? WHERE id=?", [name, id]);
  },
  deleteRole(id) {
    return rows("DELETE FROM roles WHERE id=?", [id]);
  },
};
