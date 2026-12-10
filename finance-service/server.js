const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 8001;
const DATA_FILE = path.join(__dirname, 'tuitions.json');
const STUDENT_ID_REGEX = /^B\d{2}[A-Z]{4}\d{3}$/;

app.use(cors());
app.use(express.json());

function initSeedData() {
  if (fs.existsSync(DATA_FILE)) {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8').trim();
    if (raw && JSON.parse(raw).length > 0) return;
  }

  const seed = [];
  for (let i = 1; i <= 14; i++) {
    const id = `B24DCCC${String(i).padStart(3, '0')}`;
    const totalFee = 15000000;
    const paidAmount = i % 3 === 0 ? 15000000 : 10000000;
    const remainingDebt = totalFee - paidAmount;

    seed.push({
      studentId: id,
      semester: '2026-1',
      totalFee,
      paidAmount,
      remainingDebt,
      paymentStatus: remainingDebt === 0 ? 'DA_HOAN_THANH' : 'CHUA_HOAN_THANH'
    });
  }

  fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), 'utf-8');
}

function readTuitions() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
}

function writeTuitions(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

initSeedData();

app.get('/api/tuition/:studentId', (req, res) => {
  const studentId = (req.params.studentId || '').trim().toUpperCase();

  if (!STUDENT_ID_REGEX.test(studentId)) {
    return res.status(400).json({
      statusCode: 400,
      message: 'Ma sinh vien khong dung dinh dang (VD: B24DCCC001)'
    });
  }

  const tuitions = readTuitions();
  const record = tuitions.find((item) => item.studentId === studentId);

  if (!record) {
    return res.status(404).json({
      statusCode: 404,
      message: 'Khong tim thay du lieu hoc phi sinh vien'
    });
  }

  return res.status(200).json(record);
});

app.post('/api/tuition/pay', (req, res) => {
  const rawId = req.body && req.body.studentId;
  const amount = Number(req.body && req.body.amount);
  const studentId = typeof rawId === 'string' ? rawId.trim().toUpperCase() : '';

  if (!STUDENT_ID_REGEX.test(studentId)) {
    return res.status(400).json({
      statusCode: 400,
      message: 'Ma sinh vien khong dung dinh dang (VD: B24DCCC001)'
    });
  }

  const tuitions = readTuitions();
  const index = tuitions.findIndex((item) => item.studentId === studentId);

  if (index === -1) {
    return res.status(404).json({
      statusCode: 404,
      message: 'Khong tim thay du lieu hoc phi sinh vien'
    });
  }

  const record = tuitions[index];

  if (!Number.isFinite(amount) || amount <= 0 || amount > record.remainingDebt) {
    return res.status(400).json({
      statusCode: 400,
      message: 'So tien dong khong hop le hoac vuot qua cong no con lai'
    });
  }

  record.paidAmount += amount;
  record.remainingDebt -= amount;
  if (record.remainingDebt === 0) {
    record.paymentStatus = 'DA_HOAN_THANH';
  }

  tuitions[index] = record;
  writeTuitions(tuitions);

  return res.status(200).json(record);
});

app.listen(PORT, () => {
  console.log(`Finance Service running at http://localhost:${PORT}`);
});