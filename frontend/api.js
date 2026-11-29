
const API_BASE =
   import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:8000/api';

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      ...options
    });
  } catch {
    throw new Error(
      'Cannot reach FastAPI. Check that the backend is running and the API URL is correct.'
    );
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const body = await response.json();
      message = body.detail || body.message || message;
    } catch {
      const bodyText = await response.text();
      if (bodyText) message = bodyText;
    }

    throw new Error(message);
  }

  return response.json();
}

export const api = {

  // Generate SQL using Gemini
  generate: (question, database_id = 'demo') =>
    request('/query/generate', {
      method: 'POST',
      body: JSON.stringify({ question, database_id })
    }),

  // Validate SQL
  validate: (sql) =>
    request('/query/validate', {
      method: 'POST',
      body: JSON.stringify({ sql })
    }),

  // Execute SQL
  execute: (sql, database_id = 'demo') =>
    request('/query/execute', {
      method: 'POST',
      body: JSON.stringify({ sql, database_id })
    }),

  // AI SQL explanation
  explain: (sql, database_id = 'demo') =>
    request('/query/explain', {
      method: 'POST',
      body: JSON.stringify({ sql, database_id })
    }),

  // Database schema
  schema: () =>
    request('/database/schema'),

  // Query history
  history: () =>
    request('/query/history'),

  // NEW: Security event logs
  securityLogs: () =>
    request('/security/logs'),

  // NEW: Security dashboard summary
  securitySummary: () =>
    request('/security/summary')
};
