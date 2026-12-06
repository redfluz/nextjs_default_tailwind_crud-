import "dotenv/config";
import bcrypt from "bcryptjs";
import { database } from "../app/lib/server/db.js";

const db = database();
try {
  for (const role of ["admin", "manager", "viewer"]) await db.execute("INSERT IGNORE INTO roles(name) VALUES(?)", [role]);
  const password = await bcrypt.hash("password", 10);
  for (const [name,email,role] of [["Site Administrator","admin@example.com","admin"],["Content Manager","manager@example.com","manager"],["Read Only","viewer@example.com","viewer"]]) {
    await db.execute("INSERT IGNORE INTO users(name,email,password,role_id) SELECT ?,?,?,id FROM roles WHERE name=?",[name,email,password,role]);
  }
  const pages=[["Users","/users","users",10],["Roles","/roles","shield",20],["Pages","/pages","pages",30],["Page Permissions","/page-permissions","sliders",40],["Activity","/activity","activity",50],["Messages","/messages","messages",60]];
  for(const page of pages)await db.execute("INSERT IGNORE INTO pages(name,route_path,icon,page_order) VALUES(?,?,?,?)",page);
  const [roles]=await db.execute("SELECT id,name FROM roles"),[pageRows]=await db.execute("SELECT id FROM pages");
  for(const role of roles)for(const page of pageRows){const admin=role.name==="admin",manager=role.name==="manager";await db.execute("INSERT IGNORE INTO page_permissions(role_id,page_id,can_read,can_add,can_update,can_remove) VALUES(?,?,?,?,?,?)",[role.id,page.id,admin||manager||role.name==="viewer",admin||manager,admin||manager,admin]);}
  console.log("Seed complete. Demo users use password: password");
} finally { await db.end(); }
