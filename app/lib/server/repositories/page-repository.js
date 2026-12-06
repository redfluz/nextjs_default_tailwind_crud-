import { rows } from "../db.js";

export const pageRepository = {
  listPages() {
    return rows("SELECT id,name,route_path,icon,page_order AS 'order' FROM pages ORDER BY page_order");
  },
  insertPage({ name, routePath, icon, order }) {
    return rows("INSERT INTO pages(name,route_path,icon,page_order) VALUES(?,?,?,?)", [name, routePath, icon, order]);
  },
  updatePage({ id, name, routePath, icon, order }) {
    return rows("UPDATE pages SET name=?,route_path=?,icon=?,page_order=? WHERE id=?", [name, routePath, icon, order, id]);
  },
  deletePage(id) {
    return rows("DELETE FROM pages WHERE id=?", [id]);
  },
};
