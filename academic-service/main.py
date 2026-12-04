import os
import re
from contextlib import asynccontextmanager
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from psycopg.rows import dict_row

# Cau hinh va ket noi database
load_dotenv(Path(__file__).with_name(".env"))

STUDENT_ID_REGEX = re.compile(r"^B\d{2}[A-Z]{4}\d{3}$")
SELECT_STUDENTS = """
    SELECT student_id AS "studentId", full_name AS "fullName",
           class_name AS "className", major, status
    FROM students
"""


def get_connection():
    return psycopg.connect(
        # host="localhost",
        host="127.0.0.1",
        port=os.environ["POSTGRES_PORT"],
        dbname=os.environ["POSTGRES_DB"],
        user=os.environ["POSTGRES_USER"],
        password=os.environ["POSTGRES_PASSWORD"],
        row_factory=dict_row,
        connect_timeout=3,
    )


# Tao bang va chi seed khi bang trong
def init_db():
    with get_connection() as conn, conn.cursor() as cur:
        cur.execute("""
            CREATE TABLE IF NOT EXISTS students (
                student_id VARCHAR(10) PRIMARY KEY,
                full_name VARCHAR(100) NOT NULL,
                class_name VARCHAR(30) NOT NULL,
                major VARCHAR(100) NOT NULL,
                status VARCHAR(20) NOT NULL
                    CHECK (status IN ('DANG_HOC', 'BAO_LUU', 'DA_TOT_NGHIEP'))
            )
        """)
        if cur.execute("SELECT 1 FROM students LIMIT 1").fetchone() is None:
            # Du lieu giong mockData.ts cua Portal
            names = [
                "Nguyễn Văn An", "Trần Thị Bình", "Lê Hoàng Cường",
                "Phạm Minh Dũng", "Hoàng Thị Hạnh", "Vũ Quốc Hùng",
                "Đặng Thu Hương", "Bùi Quang Khải", "Đỗ Thị Lan",
                "Ngô Đức Minh", "Dương Ngọc Nam", "Lý Thị Oanh",
                "Phan Tuấn Phong", "Trịnh Thanh Quân", "Nguyễn Văn Oánh",
            ]
            statuses = ["DANG_HOC", "DANG_HOC", "DANG_HOC", "BAO_LUU", "DA_TOT_NGHIEP"]
            cur.executemany(
                """
                INSERT INTO students (student_id, full_name, class_name, major, status)
                VALUES (%s, %s, %s, %s, %s)
                """,
                [
                    (
                        f"B24DCCC{i + 1:03d}", name, f"D24CQCC0{i % 3 + 1}-B",
                        "Công nghệ thông tin" if i % 2 == 0 else "An toàn thông tin",
                        statuses[i % len(statuses)],
                    )
                    for i, name in enumerate(names)
                ],
            )


# Khoi tao database truoc khi nhan request
@asynccontextmanager
async def lifespan(app):
    init_db()
    yield


api = FastAPI(title="Academic Service", lifespan=lifespan)


# Hai endpoint nghiep vu
@api.get("/api/students")
def get_students():
    with get_connection() as conn, conn.cursor() as cur:
        return cur.execute(SELECT_STUDENTS + " ORDER BY student_id").fetchall()


@api.get("/api/students/{student_id}")
def get_student(student_id: str):
    student_id = student_id.strip().upper()
    if not STUDENT_ID_REGEX.fullmatch(student_id):
        return JSONResponse(
            status_code=400,
            content={"statusCode": 400, "message": "Ma sinh vien khong hop le"},
        )

    with get_connection() as conn, conn.cursor() as cur:
        student = cur.execute(
            SELECT_STUDENTS + " WHERE student_id = %s", (student_id,)
        ).fetchone()

    if student is None:
        return JSONResponse(
            status_code=404,
            content={"statusCode": 404, "message": "Khong tim thay du lieu sinh vien"},
        )
    return student


# Boc ngoai FastAPI de response loi cung co CORS
app = CORSMiddleware(
    api,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET"],
    allow_headers=["*"],
)
