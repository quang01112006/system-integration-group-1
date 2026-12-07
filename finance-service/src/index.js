const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { getPool } = require('./db');

const app = express();
const PORT = process.env.PORT || 8001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

app.use(express.json());
app.use(cors({
  origin: CORS_ORIGIN,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));

const STUDENT_ID_REGEX = /^B\d{2}[A-Z]{4}\d{3}$/;

const sanitizeAndValidateStudentId = (rawId) => {
  if (!rawId || typeof rawId !== 'string') return null;
  const sanitized = rawId.trim().toUpperCase();
  if (!STUDENT_ID_REGEX.test(sanitized)) return null;
  return sanitized;
};

// Endpoint 3: GET /api/tuition/:studentId
app.get('/api/tuition/:studentId', async (req, res) => {
  const studentId = sanitizeAndValidateStudentId(req.params.studentId);
  
  if (!studentId) {
    return res.status(400).json({
      statusCode: 400,
      message: "Ma sinh vien khong dung dinh dang"
    });
  }

  try {
    const pool = getPool();
    if (!pool) {
      return res.status(500).json({ statusCode: 500, message: "Co so du lieu chưa sang sang" });
    }

    const [rows] = await pool.query('SELECT * FROM tuitions WHERE studentId = ?', [studentId]);
    if (rows.length === 0) {
      return res.status(404).json({
        statusCode: 404,
        message: "Khong tim thay du lieu hoc phi cua sinh vien"
      });
    }

    return res.status(200).json(rows[0]);
  } catch (err) {
    return res.status(500).json({ statusCode: 500, message: "Loi truy van co so du lieu" });
  }
});

// Endpoint 4: POST /api/tuition/pay
app.post('/api/tuition/pay', async (req, res) => {
  const { studentId: rawStudentId, amount } = req.body || {};
  const studentId = sanitizeAndValidateStudentId(rawStudentId);

  if (!studentId || typeof amount !== 'number' || isNaN(amount)) {
    return res.status(400).json({
      statusCode: 400,
      message: "Du lieu dau vao khong hop le"
    });
  }

  try {
    const pool = getPool();
    if (!pool) {
      return res.status(500).json({ statusCode: 500, message: "Co so du lieu chua san sang" });
    }

    const [rows] = await pool.query('SELECT * FROM tuitions WHERE studentId = ?', [studentId]);
    if (rows.length === 0) {
      return res.status(404).json({
        statusCode: 404,
        message: "Khong tim thay ho so hoc phi de thanh toan"
      });
    }

    const record = rows[0];
    if (amount <= 0 || amount > record.remainingDebt) {
      return res.status(400).json({
        statusCode: 400,
        message: "So tien thanh toan khong hop le hoac vuot qua so no con lai"
      });
    }

    const updatedPaidAmount = record.paidAmount + amount;
    const updatedRemainingDebt = record.remainingDebt - amount;
    const updatedPaymentStatus = updatedRemainingDebt === 0 ? "DA_HOAN_THANH" : "CHUA_HOAN_THANH";

    await pool.query(
      'UPDATE tuitions SET paidAmount = ?, remainingDebt = ?, paymentStatus = ? WHERE studentId = ?',
      [updatedPaidAmount, updatedRemainingDebt, updatedPaymentStatus, studentId]
    );

    return res.status(200).json({
      studentId: record.studentId,
      semester: record.semester,
      totalFee: record.totalFee,
      paidAmount: updatedPaidAmount,
      remainingDebt: updatedRemainingDebt,
      paymentStatus: updatedPaymentStatus
    });
  } catch (err) {
    return res.status(500).json({ statusCode: 500, message: "Loi cap nhat co so du lieu" });
  }
});

app.listen(PORT, () => {
  console.log(`[Finance Service] Running on http://localhost:${PORT}`);
});
