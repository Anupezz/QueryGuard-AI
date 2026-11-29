
import os
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY is missing from backend/.env")

client = genai.Client(
    api_key=api_key,
    http_options=types.HttpOptions(
        timeout=60000,
        retry_options=types.HttpRetryOptions(
            attempts=3,
            initial_delay=2.0,
            max_delay=10.0,
            http_status_codes=[408, 429, 500, 502, 503, 504]
        )
    )
)

MODEL = "gemini-3.5-flash-lite"


def generate_sql(question, schema, correction=None):

    prompt = f"""
You are an advanced Text-to-SQL assistant.

Database schema:
{schema}

User question:
{question}

Previous validation error:
{correction or "None"}

Rules:
1. Generate exactly one SQLite SELECT query.
2. Use only tables and columns in the provided schema.
3. Never generate INSERT, UPDATE, DELETE, DROP, ALTER or CREATE.
4. Return only SQL without Markdown.
"""

    print("Gemini: Sending SQL generation request...")

    try:
        response = client.models.generate_content(
            model=MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0,
                max_output_tokens=512
            )
        )

        if not response.candidates:
            raise ValueError("Gemini returned no candidates.")

        sql = response.text

        if not sql or not sql.strip():
            raise ValueError("Gemini returned an empty response.")

        print("Gemini: SQL received.")

        return sql.strip()

    except Exception as exc:
        print("GEMINI SQL ERROR:", repr(exc))
        raise


def explain_sql(sql, schema):

    prompt = f"""
You are QueryGuard AI, an expert SQL tutor.

Explain the following SQLite SELECT query in simple English.

Database schema:
{schema}

SQL query:
{sql}

Provide the explanation using these sections:

1. PURPOSE
Explain what the query is trying to find.

2. TABLES AND COLUMNS
Explain which tables and columns are used.

3. SQL CLAUSES
Explain the SELECT, FROM, WHERE, JOIN, GROUP BY, ORDER BY,
and other clauses that are actually present.

4. EXECUTION FLOW
Explain the logical steps of how the query works.

5. FINAL RESULT
Describe what kind of data the query returns.

Rules:
- Use simple English.
- Explain only what the SQL actually does.
- Do not invent tables, columns or conditions.
- Do not execute or modify the query.
- If something is unclear, mention it.
- Keep the explanation concise and structured.
"""

    print("Gemini: Sending SQL explanation request...")

    try:
        response = client.models.generate_content(
            model=MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.2,
                max_output_tokens=700
            )
        )

        if not response.candidates:
            raise ValueError("Gemini returned no candidates.")

        explanation = response.text

        if not explanation or not explanation.strip():
            raise ValueError("Gemini returned an empty explanation.")

        print("Gemini: SQL explanation received.")

        return explanation.strip()

    except Exception as exc:
        print("GEMINI EXPLANATION ERROR:", repr(exc))
        raise
