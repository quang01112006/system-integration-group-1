const express = require('express');
const cors = require('cors');
require('dotenv').config();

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

let tuitionDatabase = [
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

const sanitizeAndValidateStudentId = (rawId) => {
  if (!rawId || typeof rawId !== 'string') return null;
  const sanitized = rawId.trim().toUpperCase();
  if (!STUDENT_ID_REGEX.test(sanitized)) return null;
  return sanitized;
};

app.get('/api/tuition/:studentId', (req, res) => {
  const studentId = sanitizeAndValidateStudentId(req.params.studentId);
  if (!studentId) {
    return res.status(400).json({ statusCode: 400, message: "Ma sinh vien khong dung dinh dang" });
  }
  const tuitionRecord = tuitionDatabase.find(item => item.studentId === studentId);
  if (!tuitionRecord) {
    return res.status(404).json({ statusCode: 404, message: "Khong tim thay du lieu hoc phi cua sinh vien" });
  }
  return res.status(200).json(tuitionRecord);
});

app.post('/api/tuition/pay', (req, res) => {
  const { studentId: rawStudentId, amount } = req.body || {};
  const studentId = sanitizeAndValidateStudentId(rawStudentId);

  if (!studentId || typeof amount !== 'number' || isNaN(amount)) {
    return res.status(400).json({ statusCode: 400, message: "Du lieu dau vao khong hop le" });
  }

  const recordIndex = tuitionDatabase.findIndex(item => item.studentId === studentId);
  if (recordIndex === -1) {
    return res.status(404).json({ statusCode: 404, message: "Khong tim thay ho so hoc phi de thanh toan" });
  }

  const currentRecord = tuitionDatabase[recordIndex];
  if (amount <= 0 || amount > currentRecord.remainingDebt) {
    return res.status(400).json({ statusCode: 400, message: "So tien thanh toan khong hop le hoac vuot qua so no con lai" });
  }

  const updatedPaidAmount = currentRecord.paidAmount + amount;
  const updatedRemainingDebt = currentRecord.remainingDebt - amount;
  const updatedPaymentStatus = updatedRemainingDebt === 0 ? "DA_HOAN_THANH" : "CHUA_HOAN_THANH";

  const updatedRecord = {
    ...currentRecord,
    paidAmount: updatedPaidAmount,
    remainingDebt: updatedRemainingDebt,
    paymentStatus: updatedPaymentStatus
  };

  tuitionDatabase[recordIndex] = updatedRecord;
  return res.status(200).json(updatedRecord);
});

app.listen(PORT, () => {
  console.log(`[Finance Service] Running on http://localhost:${PORT}`);
});
