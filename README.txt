# QueryGuard AI
### AI-Powered Text-to-SQL Agent with Security Validation

QueryGuard AI is an intelligent SQL assistant that converts natural language questions into SQL queries, validates them for potential security risks, executes safe queries and visualizes database results.

## Features

- Natural Language to SQL generation using Gemini AI
- SQL validation using SQLGlot
- SQL risk classification
- Secure SELECT query execution
- AI-powered SQL explanations
- Interactive result visualization
- Query history
- Security Center with event logs and analytics
- Database schema explorer

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React, Vite, CSS |
| Backend | Python, FastAPI |
| AI | Google Gemini API |
| Database | SQLite |
| ORM | SQLAlchemy |
| SQL Validation | SQLGlot |
| Charts | Recharts |

## Database Tables

- students
- departments
- marks
- attendance
- courses

## Project Structure

```text
QueryGuard-AI/
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── gemini_service.py
│   ├── requirements.txt
│   ├── .env
│   └── queryguard.db
├── frontend/
│   ├── App.jsx
│   ├── api.js
│   ├── main.jsx
│   ├── style.css
│   └── package.json
└── README.md
```

## Running the Project

### Backend

```bash
cd backend
pip install -r requirements.txt
py -m uvicorn main:app --reload --port 8000
```

### Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Open: http://localhost:5173

## Security

QueryGuard AI uses SQL parsing, query validation, table allowlisting and risk classification to reject disallowed SQL operations.

**Note:** This is an academic prototype. It is not a production-grade database security system.

## Developer

Anup  
Computer Science and Engineering  
Canara Engineering College
