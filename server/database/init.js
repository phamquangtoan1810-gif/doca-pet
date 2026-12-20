/**
 * Tạo CSDL (nếu chưa có) và các bảng theo schema.sql.
 *   npm run db:init           tạo mới nếu chưa có, giữ dữ liệu cũ
 *   npm run db:reset          XÓA CSDL rồi tạo lại và nạp dữ liệu mẫu
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { migrate } = require('./migrate');
const mysql = require('mysql2/promise');
const config = require('../src/config');

async function initDatabase({ reset = false } = {}) {
  const dbName = config.db.database;
  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error(`Tên CSDL không hợp lệ: ${dbName}`);
  }

  // Kết nối không chọn CSDL để có thể CREATE DATABASE
  const conn = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    ssl: config.db.ssl,
    multipleStatements: true
  });

  try {
    if (reset) {
      await conn.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
    }
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await conn.query(`USE \`${dbName}\``);
    const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await conn.query(schema);
    await migrate(async (sql, params) => (await conn.query(sql, params))[0]);
  } finally {
    await conn.end();
  }
  return dbName;
}

module.exports = { initDatabase };

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  initDatabase({ reset })
    .then((name) => {
      console.log(`Đã ${reset ? 'tạo lại' : 'khởi tạo'} CSDL "${name}".`);
    })
    .catch((err) => {
      console.error('Khởi tạo CSDL thất bại:', err.message);
      process.exit(1);
    });
}
