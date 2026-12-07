const mysql = require('mysql2/promise');
require('dotenv').config();

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = process.env.DB_PORT || 3306;
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || 'root';
const DB_NAME = process.env.DB_NAME || 'finance_db';

const initialData = [
  { studentId: "B24DCCC001", semester: "2026-1", totalFee: 15000000, paidAmount: 10000000, remainingDebt: 5000000, paymentStatus: "CHUA_HOAN_THANH" },
  { studentId: "B24DCCC002", semester: "2026-1", totalFee: 15000000, paidAmount: 15000000, remainingDebt: 0, paymentStatus: "DA_HOAN_THANH" },
  { studentId: "B24DCCC003", semester: "2026-1", totalFee: 12000000, paidAmount: 6000000, remainingDebt: 6000000, paymentStatus: "CHUA_HOAN_THANH" },
  { studentId: "B24DCCC004", semester: "2026-1", totalFee: 15000000, paidAmount: 0, remainingDebt: 15000000, paymentStatus: "CHUA_HOAN_THANH" },
  { studentId: "B24DCCC005", semester: "2026-1", totalFee: 15000000, paidAmount: 15000000, remainingDebt: 0, paymentStatus: "DA_HOAN_THANH" },
  { studentId: "B24DCCC006", semester: "2026-1", totalFee: 14000000, paidAmount: 7000000, remainingDebt: 7000000, paymentStatus: "CHUA_HOAN_THANH" },
  { studentId: "B24DCCC007", semester: "2026-1", totalFee: 15000000, paidAmount: 5000000, remainingDebt: 10000000, paymentStatus: "CHUA_HOAN_THANH" },
  { studentId: "B24DCCC008", semester: "2026-1", totalFee: 15000000, paidAmount: 15000000, remainingDebt: 0, paymentStatus: "DA_HOAN_THANH" },
  { studentId: "B24DCCC009", semester: "2026-1", totalFee: 13000000, paidAmount: 13000000, remainingDebt: 0, paymentStatus: "DA_HOAN_THANH" },
  { studentId: "B24DCCC010", semester: "2026-1", totalFee: 15000000, paidAmount: 2000000, remainingDebt: 13000000, paymentStatus: "CHUA_HOAN_THANH" },
  { studentId: "B24DCCC011", semester: "2026-1", totalFee: 15000000, paidAmount: 15000000, remainingDebt: 0, paymentStatus: "DA_HOAN_THANH" },
  { studentId: "B24DCCC012", semester: "2026-1", totalFee: 16000000, paidAmount: 8000000, remainingDebt: 8000000, paymentStatus: "CHUA_HOAN_THANH" },
  { studentId: "B24DCCC013", semester: "2026-1", totalFee: 15000000, paidAmount: 15000000, remainingDebt: 0, paymentStatus: "DA_HOAN_THANH" },
  { studentId: "B24DCCC014", semester: "2026-1", totalFee: 15000000, paidAmount: 0, remainingDebt: 15000000, paymentStatus: "CHUA_HOAN_THANH" }
];

let pool;

async function initDB() {
  try {
    const rootConnection = await mysql.createConnection({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
      allowPublicKeyRetrieval: true
    });
    await rootConnection.query("CREATE DATABASE IF NOT EXISTS `" + DB_NAME + "`;");
    await rootConnection.end();

    pool = mysql.createPool({
      host: DB_HOST,
      port: DB_PORT,
      user: DB_USER,
      password: DB_PASSWORD,
      database: DB_NAME,
      allowPublicKeyRetrieval: true,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    await pool.query(`
      CREATE TABLE IF NOT EXISTS tuitions (
        studentId VARCHAR(20) PRIMARY KEY,
        semester VARCHAR(20) NOT NULL,
        totalFee INT NOT NULL,
        paidAmount INT NOT NULL,
        remainingDebt INT NOT NULL,
        paymentStatus VARCHAR(30) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);

    const [rows] = await pool.query('SELECT COUNT(*) AS count FROM tuitions');
    if (rows[0].count === 0) {
      for (const item of initialData) {
        await pool.query(
          'INSERT INTO tuitions (studentId, semester, totalFee, paidAmount, remainingDebt, paymentStatus) VALUES (?, ?, ?, ?, ?, ?)',
          [item.studentId, item.semester, item.totalFee, item.paidAmount, item.remainingDebt, item.paymentStatus]
        );
      }
      console.log('[MySQL DB] Da nap thanh cong 14 ban ghi mau vao MySQL Database.');
    } else {
      console.log('[MySQL DB] Ket noi MySQL thanh cong. Da co du lieu.');
    }
  } catch (error) {
    console.error('[MySQL Error] Khong the khoi tao MySQL Database:', error.message);
  }
}

initDB();

module.exports = {
  getPool: () => pool
};
