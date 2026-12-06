import { rows } from "../db.js";

export const activityRepository = {
  listActivity() {
    return rows("SELECT id,description,event,actor,subject,changes_json,created_at FROM activity_log ORDER BY id DESC LIMIT 100");
  },
  insertActivity({ actor, description, event, subject = "", changes = null }) {
    return rows(
      "INSERT INTO activity_log(description,event,actor,subject,changes_json) VALUES(?,?,?,?,?)",
      [description, event, actor, subject, changes ? JSON.stringify(changes) : null],
    );
  },
};
