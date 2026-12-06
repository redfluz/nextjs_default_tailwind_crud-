import mysql from "mysql2/promise";

let pool = null;

export function database() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST || "127.0.0.1",
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASS || "",
      database: process.env.DB_NAME || "nextjs_admin",
      waitForConnections: true,
      connectionLimit: 20,
      charset: "utf8mb4",
      dateStrings: true,
    });
  }
  return pool;
}

export async function rows(sql, values = []) {
  const [result] = await database().execute(sql, values);
  return result;
}

export async function transaction(callback) {
  const connection = await database().getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
