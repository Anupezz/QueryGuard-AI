from sqlalchemy import (
    create_engine, MetaData, Table, Column, Integer, String,
    Float, ForeignKey, insert, select
)

DATABASE_URL = "sqlite:///./queryguard.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
metadata = MetaData()

departments = Table(
    "departments", metadata,
    Column("department_id", Integer, primary_key=True),
    Column("department_name", String(100), nullable=False)
)
students = Table(
    "students", metadata,
    Column("student_id", Integer, primary_key=True),
    Column("name", String(100), nullable=False),
    Column("department_id", Integer, ForeignKey("departments.department_id")),
    Column("year", Integer)
)
marks = Table(
    "marks", metadata,
    Column("mark_id", Integer, primary_key=True),
    Column("student_id", Integer, ForeignKey("students.student_id")),
    Column("subject", String(100)),
    Column("marks", Float)
)
attendance = Table(
    "attendance", metadata,
    Column("attendance_id", Integer, primary_key=True),
    Column("student_id", Integer, ForeignKey("students.student_id")),
    Column("total_classes", Integer),
    Column("attended_classes", Integer)
)
courses = Table(
    "courses", metadata,
    Column("course_id", Integer, primary_key=True),
    Column("course_name", String(100)),
    Column("department_id", Integer, ForeignKey("departments.department_id"))
)

def init_db():
    metadata.create_all(engine)
    with engine.begin() as conn:
        if conn.execute(select(students.c.student_id).limit(1)).first():
            return
        conn.execute(insert(departments), [
            {"department_id": 1, "department_name": "Computer Science"},
            {"department_id": 2, "department_name": "Electronics"},
            {"department_id": 3, "department_name": "Information Science"}
        ])
        conn.execute(insert(students), [
            {"student_id": 1, "name": "Anil Kumar", "department_id": 1, "year": 2},
            {"student_id": 2, "name": "Priya Rao", "department_id": 1, "year": 3},
            {"student_id": 3, "name": "Rahul Shetty", "department_id": 2, "year": 2},
            {"student_id": 4, "name": "Sneha Pai", "department_id": 3, "year": 3},
            {"student_id": 5, "name": "Kiran Nair", "department_id": 1, "year": 2},
            {"student_id": 6, "name": "Meera Bhat", "department_id": 2, "year": 1}
        ])
        conn.execute(insert(marks), [
            {"mark_id": 1, "student_id": 1, "subject": "DBMS", "marks": 85},
            {"mark_id": 2, "student_id": 1, "subject": "Python", "marks": 91},
            {"mark_id": 3, "student_id": 2, "subject": "DBMS", "marks": 92},
            {"mark_id": 4, "student_id": 2, "subject": "Python", "marks": 88},
            {"mark_id": 5, "student_id": 3, "subject": "DBMS", "marks": 78},
            {"mark_id": 6, "student_id": 4, "subject": "DBMS", "marks": 88},
            {"mark_id": 7, "student_id": 5, "subject": "DBMS", "marks": 95},
            {"mark_id": 8, "student_id": 6, "subject": "DBMS", "marks": 81}
        ])
        conn.execute(insert(attendance), [
            {"attendance_id": 1, "student_id": 1, "total_classes": 100, "attended_classes": 92},
            {"attendance_id": 2, "student_id": 2, "total_classes": 100, "attended_classes": 68},
            {"attendance_id": 3, "student_id": 3, "total_classes": 100, "attended_classes": 74},
            {"attendance_id": 4, "student_id": 4, "total_classes": 100, "attended_classes": 88},
            {"attendance_id": 5, "student_id": 5, "total_classes": 100, "attended_classes": 61},
            {"attendance_id": 6, "student_id": 6, "total_classes": 100, "attended_classes": 95}
        ])
        conn.execute(insert(courses), [
            {"course_id": 1, "course_name": "Computer Networks", "department_id": 1},
            {"course_id": 2, "course_name": "Database Systems", "department_id": 1},
            {"course_id": 3, "course_name": "Digital Electronics", "department_id": 2},
            {"course_id": 4, "course_name": "Data Structures", "department_id": 3}
        ])
