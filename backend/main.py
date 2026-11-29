
from datetime import datetime
import re

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy import text, inspect
from sqlglot import parse, exp

from database import engine, init_db
from gemini_service import generate_sql, explain_sql


# ==================================================
# APPLICATION
# ==================================================

app = FastAPI(
    title="QueryGuard AI API",
    version="3.0.0"
)


# ==================================================
# ROOT ENDPOINT
# ==================================================

@app.get("/")
def home():
    return {
        "name": "QueryGuard AI",
        "version": "3.0.0",
        "status": "running",
        "message": "QueryGuard AI Backend is working",
        "docs": "/docs",
        "security": "/api/security/logs"
    }


# ==================================================
# CORS CONFIGURATION
# ==================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",

        # Vercel production domain
        "https://query-guard-ai.vercel.app",

        # Current Vercel deployment domain
        "https://query-guard-18lcelhi6-anup-8df6.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==================================================
# CONFIGURATION
# ==================================================

ALLOWED_TABLES = {
    "students",
    "departments",
    "marks",
    "attendance",
    "courses"
}

MAX_ROWS = 100

query_history = []
security_logs = []


# ==================================================
# REQUEST MODELS
# ==================================================

class QuestionRequest(BaseModel):
    question: str
    database_id: str = "demo"


class SQLRequest(BaseModel):
    sql: str
    database_id: str = "demo"


# ==================================================
# STARTUP
# ==================================================

@app.on_event("startup")
def startup():
    init_db()


# ==================================================
# SECURITY EVENT LOGGER
# ==================================================

def log_security_event(sql, status, risk, message):

    security_logs.insert(0, {
        "sql": sql,
        "status": status,
        "risk": risk,
        "message": message,
        "created_at": datetime.now().isoformat(
            timespec="seconds"
        )
    })

    del security_logs[100:]


# ==================================================
# SQL RISK CLASSIFICATION
# ==================================================

def classify_sql_risk(sql):

    normalized = sql.lower()

    suspicious_patterns = [
        r"\bunion\s+all\s+select\b",
        r"\bor\s+1\s*=\s*1\b",
        r"\band\s+1\s*=\s*1\b",
        r";\s*(drop|delete|update|insert)\b",
        r"--",
        r"/\*"
    ]

    for pattern in suspicious_patterns:

        if re.search(pattern, normalized):
            return "HIGH"

    if re.search(
        r"\b(join|group by|order by)\b",
        normalized
    ):
        return "LOW"

    return "LOW"


# ==================================================
# SQL VALIDATION
# ==================================================

def validate_sql(sql):

    if not sql or not sql.strip():
        return False, "SQL query is required"

    try:

        statements = parse(sql, read="sqlite")

        if len(statements) != 1 or statements[0] is None:
            return False, "Only one SQL statement is allowed"

        statement = statements[0]

        if not isinstance(statement, exp.Select):
            return False, "Only SELECT queries are allowed"

        forbidden = (
            exp.Insert,
            exp.Update,
            exp.Delete,
            exp.Drop,
            exp.Create,
            exp.Alter,
            exp.Command,
            exp.Merge,
            exp.Transaction,
            exp.TruncateTable,
            exp.Grant,
            exp.Revoke
        )

        for kind in forbidden:

            if statement.find(kind) is not None:
                return False, "Prohibited SQL operation detected"

        tables = {
            table.name.lower()
            for table in statement.find_all(exp.Table)
        }

        if not tables:
            return False, "Query must reference an approved table"

        if not tables.issubset(ALLOWED_TABLES):
            return False, "Query references an unauthorized table"

        return True, "SQL validation passed"

    except Exception:

        return False, "Invalid SQL syntax"


# ==================================================
# DATABASE SCHEMA
# ==================================================

def get_schema_text():

    inspector = inspect(engine)

    schema_parts = []

    for table_name in inspector.get_table_names():

        if table_name.lower() not in ALLOWED_TABLES:
            continue

        columns = inspector.get_columns(table_name)

        column_details = [
            f"{column['name']} ({column['type']})"
            for column in columns
        ]

        schema_parts.append(
            f"Table: {table_name}\nColumns: "
            + ", ".join(column_details)
        )

    return "\n\n".join(schema_parts)


# ==================================================
# FALLBACK SQL
# ==================================================

def fallback_sql(question):

    normalized = question.lower()

    if (
        "average" not in normalized
        or "mark" not in normalized
        or "student" not in normalized
    ):
        return None

    limit_match = re.search(
        r"\btop\s+(\d+)\b",
        normalized
    )

    limit = int(limit_match.group(1)) if limit_match else 5

    limit = max(1, min(limit, MAX_ROWS))

    return (
        "SELECT s.student_id, s.name, AVG(m.marks) AS average_marks "
        "FROM students AS s "
        "JOIN marks AS m ON m.student_id = s.student_id "
        "GROUP BY s.student_id, s.name "
        f"ORDER BY average_marks DESC LIMIT {limit}"
    )


# ==================================================
# GENERATE SQL
# ==================================================

@app.post("/api/query/generate")
def generate_query(data: QuestionRequest):

    question = data.question.strip()

    if not question:
        raise HTTPException(
            status_code=400,
            detail="Please enter a question"
        )

    try:

        schema = get_schema_text()

        if not schema:
            raise HTTPException(
                status_code=500,
                detail="Database schema could not be loaded"
            )

        direct_sql = fallback_sql(question)

        if direct_sql:

            valid, message = validate_sql(direct_sql)

            if not valid:
                raise HTTPException(
                    status_code=422,
                    detail=message
                )

            return {
                "question": question,
                "sql": direct_sql,
                "database_id": data.database_id,
                "ai_model": "QueryGuard demo rules",
                "validation": "passed"
            }

        sql = ""
        message = ""
        valid = False

        for attempt in range(2):

            sql = generate_sql(
                question,
                schema,
                correction=message if attempt else None
            )

            if not sql:
                raise ValueError(
                    "Gemini returned an empty SQL response"
                )

            sql = (
                sql.strip()
                .replace("```sql", "")
                .replace("```", "")
                .strip()
            )

            valid, message = validate_sql(sql)

            if valid:
                break

        if not valid:

            log_security_event(
                sql,
                "blocked",
                "HIGH",
                message
            )

            raise HTTPException(
                status_code=422,
                detail=f"Unsafe generated SQL: {message}"
            )

        return {
            "question": question,
            "sql": sql,
            "database_id": data.database_id,
            "ai_model": "Gemini",
            "validation": "passed"
        }

    except HTTPException:
        raise

    except Exception as exc:

        print("GEMINI ERROR:", repr(exc))

        raise HTTPException(
            status_code=502,
            detail="Gemini SQL generation failed"
        )


# ==================================================
# VALIDATE SQL
# ==================================================

@app.post("/api/query/validate")
def validate_query(data: SQLRequest):

    sql = data.sql.strip()

    valid, message = validate_sql(sql)

    risk = classify_sql_risk(sql)

    status = "passed" if valid else "blocked"

    if not valid:
        risk = "HIGH"

    log_security_event(
        sql,
        status,
        risk,
        message
    )

    return {
        "valid": valid,
        "message": message,
        "risk": risk,
        "status": status
    }


# ==================================================
# AI SQL EXPLANATION
# ==================================================

@app.post("/api/query/explain")
def explain_query(data: SQLRequest):

    sql = data.sql.strip()

    valid, message = validate_sql(sql)

    if not valid:

        log_security_event(
            sql,
            "blocked",
            "HIGH",
            message
        )

        raise HTTPException(
            status_code=400,
            detail=message
        )

    try:

        schema = get_schema_text()

        explanation = explain_sql(
            sql,
            schema
        )

        return {
            "success": True,
            "sql": sql,
            "explanation": explanation,
            "ai_model": "Gemini"
        }

    except Exception as exc:

        print("SQL EXPLANATION ERROR:", repr(exc))

        raise HTTPException(
            status_code=502,
            detail="Could not generate SQL explanation"
        )


# ==================================================
# EXECUTE SQL
# ==================================================

@app.post("/api/query/execute")
def execute_query(data: SQLRequest):

    sql = data.sql.strip()

    valid, message = validate_sql(sql)

    risk = classify_sql_risk(sql)

    if not valid:

        log_security_event(
            sql,
            "blocked",
            "HIGH",
            message
        )

        raise HTTPException(
            status_code=400,
            detail=message
        )

    try:

        clean_sql = sql.rstrip().rstrip(";")

        safe_sql = (
            f"SELECT * FROM ({clean_sql}) "
            f"AS queryguard_result LIMIT {MAX_ROWS}"
        )

        with engine.connect() as connection:

            result = connection.execute(text(safe_sql))

            columns = list(result.keys())

            rows = [
                dict(row._mapping)
                for row in result.fetchall()
            ]

        query_history.insert(0, {
            "sql": sql,
            "status": "success",
            "rows_returned": len(rows),
            "created_at": datetime.now().isoformat(
                timespec="seconds"
            )
        })

        log_security_event(
            sql,
            "executed",
            risk,
            "SQL query executed successfully"
        )

        return {
            "success": True,
            "columns": columns,
            "rows": rows,
            "row_count": len(rows)
        }

    except Exception as exc:

        query_history.insert(0, {
            "sql": sql,
            "status": "error",
            "rows_returned": 0,
            "created_at": datetime.now().isoformat(
                timespec="seconds"
            )
        })

        log_security_event(
            sql,
            "error",
            "MEDIUM",
            "SQL execution failed"
        )

        raise HTTPException(
            status_code=400,
            detail=f"Query execution failed: {exc}"
        )


# ==================================================
# DATABASE SCHEMA API
# ==================================================

@app.get("/api/database/schema")
def get_schema():

    inspector = inspect(engine)

    tables = []

    for table_name in inspector.get_table_names():

        if table_name.lower() not in ALLOWED_TABLES:
            continue

        tables.append({
            "table": table_name,
            "columns": [
                {
                    "name": col["name"],
                    "type": str(col["type"])
                }
                for col in inspector.get_columns(table_name)
            ]
        })

    return {
        "tables": tables,
        "total_tables": len(tables)
    }


# ==================================================
# QUERY HISTORY API
# ==================================================

@app.get("/api/query/history")
def get_history():

    return {
        "history": query_history[:50],
        "total": len(query_history)
    }


# ==================================================
# SECURITY LOGS API
# ==================================================

@app.get("/api/security/logs")
def get_security_logs():

    total = len(security_logs)

    blocked = sum(
        1 for log in security_logs
        if log["status"] == "blocked"
    )

    executed = sum(
        1 for log in security_logs
        if log["status"] == "executed"
    )

    errors = sum(
        1 for log in security_logs
        if log["status"] == "error"
    )

    high_risk = sum(
        1 for log in security_logs
        if log["risk"] == "HIGH"
    )

    return {
        "total_events": total,
        "blocked_queries": blocked,
        "executed_queries": executed,
        "failed_queries": errors,
        "high_risk_events": high_risk,
        "logs": security_logs
    }


# ==================================================
# SECURITY DASHBOARD SUMMARY
# ==================================================

@app.get("/api/security/summary")
def security_summary():

    return {
        "total_events": len(security_logs),
        "blocked": sum(
            1 for log in security_logs
            if log["status"] == "blocked"
        ),
        "executed": sum(
            1 for log in security_logs
            if log["status"] == "executed"
        ),
        "high_risk": sum(
            1 for log in security_logs
            if log["risk"] == "HIGH"
        ),
        "medium_risk": sum(
            1 for log in security_logs
            if log["risk"] == "MEDIUM"
        ),
        "low_risk": sum(
            1 for log in security_logs
            if log["risk"] == "LOW"
        )
    }
