import { rows, transaction } from "../db.js";

export const permissionRepository = {
  hasPageAccess(userId, routePath, action) {
    return rows(
      "SELECT EXISTS(SELECT 1 FROM users u JOIN page_permissions p ON p.role_id=u.role_id JOIN pages g ON g.id=p.page_id WHERE u.id=? AND g.route_path=? AND CASE ? WHEN 'read' THEN p.can_read WHEN 'add' THEN p.can_add WHEN 'update' THEN p.can_update WHEN 'remove' THEN p.can_remove END=1) AS allowed",
      [userId, routePath, action],
    );
  },
  async getPermissionGrid() {
    const [roles, pages, permissions] = await Promise.all([
      rows("SELECT id,name FROM roles ORDER BY name"),
      rows("SELECT id,name FROM pages ORDER BY page_order"),
      rows("SELECT role_id,page_id,can_read,can_add,can_update,can_remove FROM page_permissions"),
    ]);
    return { roles, pages, permissions };
  },
  savePermissions(roleId, permissions) {
    return transaction(async connection => {
      for (const [pageId, permission] of permissions) {
        await connection.execute(
          "INSERT INTO page_permissions(role_id,page_id,can_read,can_add,can_update,can_remove) VALUES(?,?,?,?,?,?) ON DUPLICATE KEY UPDATE can_read=VALUES(can_read),can_add=VALUES(can_add),can_update=VALUES(can_update),can_remove=VALUES(can_remove)",
          [roleId, pageId, permission.can_read, permission.can_add, permission.can_update, permission.can_remove],
        );
      }
    });
  },
};
