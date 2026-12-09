import { rows } from "../db.js";

export const activityRepository = {
  listActivity(actorUserId, isAdmin) {
    const columns = "id,description,event,actor,actor_user_id,subject,changes_json,created_at";
    return isAdmin
      ? rows(`SELECT ${columns} FROM activity_log ORDER BY id DESC LIMIT 100`)
      : rows(`SELECT ${columns} FROM activity_log WHERE actor_user_id=? ORDER BY id DESC LIMIT 100`, [actorUserId]);
  },
  insertActivity({ actorUserId = null, actor, description, event, subject = "", changes = null }) {
    return rows(
      "INSERT INTO activity_log(description,event,actor,actor_user_id,subject,changes_json) VALUES(?,?,?,?,?,?)",
      [description, event, actor, actorUserId, subject, changes ? JSON.stringify(changes) : null],
    );
  },
};
