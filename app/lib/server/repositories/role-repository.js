import { rows } from "../db.js";

export const roleRepository = {
  getRole(id) {
    return rows("SELECT id,name,is_admin FROM roles WHERE id=?", [id]);
  },
  getRoleByName(name) {
    return rows("SELECT id,name,is_admin FROM roles WHERE name=?", [name]);
  },
  listRoles() {
    return rows("SELECT id,name,is_admin FROM roles ORDER BY id");
  },
  insertRole(name, isAdmin) {
    return rows("INSERT INTO roles(name,is_admin) VALUES(?,?)", [name, isAdmin ? 1 : 0]);
  },
  updateRole(id, name, isAdmin) {
    return rows("UPDATE roles SET name=?,is_admin=? WHERE id=?", [name, isAdmin ? 1 : 0, id]);
  },
  deleteRole(id) {
    return rows("DELETE FROM roles WHERE id=?", [id]);
  },
  hasAnotherAdminRole(excludeId) {
    return rows(
      "SELECT EXISTS(SELECT 1 FROM roles r JOIN users u ON u.role_id=r.id WHERE r.is_admin=1 AND r.id<>?) AS has_another",
      [excludeId],
    );
  },
};
