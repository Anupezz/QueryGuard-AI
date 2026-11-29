
import React, { useEffect, useMemo, useState } from 'react';
import { api } from './api';

import {
  Activity, AlertTriangle, ArrowDownToLine, ArrowUpRight, BarChart3, Bot, Check,
  CheckCircle2, ChevronDown, ChevronRight, CircleHelp, Clock3, Code2, Database,
  Download, FileCode2, History, LayoutDashboard, LockKeyhole, Menu, MessageSquare,
  MoreHorizontal, Play, Plus, Search, Send, Settings, Shield, ShieldAlert,
  ShieldCheck, Sparkles, Table2, Terminal, X, Zap
} from 'lucide-react';

import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  CartesianGrid, PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts';

const tables = [
  {
    name: 'students',
    count: 'Database table',
    cols: ['student_id · integer', 'name · varchar', 'department_id · integer']
  },
  {
    name: 'departments',
    count: 'Database table',
    cols: ['department_id · integer', 'department_name · varchar']
  },
  {
    name: 'marks',
    count: 'Database table',
    cols: ['mark_id · integer', 'student_id · integer', 'subject · varchar', 'marks · numeric']
  },
  {
    name: 'attendance',
    count: 'Database table',
    cols: ['attendance_id · integer', 'student_id · integer', 'total_classes · integer', 'attended_classes · integer']
  },
  {
    name: 'courses',
    count: 'Database table',
    cols: ['course_id · integer', 'course_name · varchar', 'department_id · integer']
  }
];

const chartColors = ['#7c8cff', '#36c9a0', '#f5a65b', '#e879a9', '#55b8e8'];

function App() {
  const [active, setActive] = useState('Workspace');
  const [question, setQuestion] = useState('');
  const [sql, setSql] = useState('');
  const [queryRan, setQueryRan] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [expanded, setExpanded] = useState('students');
  const [toast, setToast] = useState('');
  const [search, setSearch] = useState('');
  const [resultRows, setResultRows] = useState([]);
  const [resultColumns, setResultColumns] = useState([]);
  const [validation, setValidation] = useState(null);
  const [backendMode, setBackendMode] = useState(false);

  const notify = (msg) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2600);
  };

  const clearResults = () => {
    setQueryRan(false);
    setResultRows([]);
    setResultColumns([]);
    setValidation(null);
  };

  const handleSqlChange = (value) => {
    setSql(value);
    clearResults();
  };

  const validateAndExecute = async (query) => {
    const cleanQuery = query.trim();

    if (!cleanQuery) {
      notify('Enter SQL first.');
      return;
    }

    setBusy(true);
    clearResults();

    try {
      const check = await api.validate(cleanQuery);

      console.log('SQL SENT:', cleanQuery);
      console.log('VALIDATION RESPONSE:', check);

      if (!check || check.valid !== true) {
        setValidation({
          valid: false,
          message: check?.message || 'SQL rejected by backend validation.'
        });
        setBackendMode(true);
        notify(check?.message || 'Unsafe SQL blocked.');
        return;
      }

      setValidation({
        valid: true,
        message: check.message || 'SQL validation passed.'
      });

      setBackendMode(true);

      const result = await api.execute(cleanQuery, 'demo');

      setResultRows(result.rows || []);
      setResultColumns(result.columns || []);
      setQueryRan(true);

      notify('SQL executed successfully.');
    } catch (error) {
      console.error('QueryGuard error:', error);

      setValidation({
        valid: false,
        message: error.message || 'Backend request failed.'
      });

      setBackendMode(false);
      setQueryRan(false);
      setResultRows([]);
      setResultColumns([]);

      notify(`Request failed: ${error.message}`);
    } finally {
      setBusy(false);
    }
  };

  const runQuery = async () => {
    if (!question.trim()) {
      notify('Enter a question first.');
      return;
    }

    setBusy(true);
    clearResults();

    try {
      const generated = await api.generate(question, 'demo');

      if (!generated?.sql) {
        throw new Error('AI did not return SQL.');
      }

      setSql(generated.sql);

      const check = await api.validate(generated.sql);

      console.log('GENERATED SQL:', generated.sql);
      console.log('VALIDATION RESPONSE:', check);

      if (!check || check.valid !== true) {
        setValidation({
          valid: false,
          message: check?.message || 'Generated SQL was rejected.'
        });
        setBackendMode(true);
        notify(check?.message || 'Unsafe generated SQL blocked.');
        return;
      }

      setValidation({
        valid: true,
        message: check.message || 'SQL validation passed.'
      });

      setBackendMode(true);

      const result = await api.execute(generated.sql, 'demo');

      setResultRows(result.rows || []);
      setResultColumns(result.columns || []);
      setQueryRan(true);

      notify('Database query completed successfully.');
    } catch (error) {
      console.error(error);

      setValidation({
        valid: false,
        message: error.message || 'Backend request failed.'
      });

      setBackendMode(false);
      notify(`Backend error: ${error.message}`);
    } finally {
      setBusy(false);
    }
  };

  const runSql = () => validateAndExecute(sql);

  const filteredTables = useMemo(
    () => tables.filter(t => t.name.includes(search.toLowerCase())),
    [search]
  );

  const nav = [
    { label: 'Overview', icon: LayoutDashboard },
    { label: 'Workspace', icon: MessageSquare },
    { label: 'Schema explorer', icon: Database },
    { label: 'Query history', icon: History },
    { label: 'Security center', icon: ShieldCheck }
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><Shield size={19} /></div>
          <div>
            <strong>Query<span>.ai</span></strong>
            <small>YOUR DATA, MADE CLEAR</small>
          </div>
          <button className="icon-btn mobile-close" onClick={() => setMobileOpen(false)}>
            <X size={18} />
          </button>
        </div>

        <div className="workspace-switch">
          <div className="workspace-icon"><Database size={16} /></div>
          <div className="workspace-label">
            <b>College Analytics</b>
            <small>SQLite · Connected</small>
          </div>
          <ChevronDown size={15} className="muted" />
        </div>

        <div className="nav-caption">WORKSPACE</div>
        <nav>
          {nav.map(item => (
            <button
              key={item.label}
              className={`nav-item ${active === item.label ? 'active' : ''}`}
              onClick={() => {
                setActive(item.label);
                setMobileOpen(false);
              }}
            >
              <item.icon size={17} />
              <span>{item.label}</span>
              {item.label === 'Security center' && <i className="nav-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="usage-card">
            <div className="usage-top">
              <span>Monthly usage</span>
              <b>68%</b>
            </div>
            <div className="progress"><i /></div>
            <small>Usage statistics are demo values</small>
          </div>

          <button className="nav-item">
            <Settings size={17} />
            <span>Settings</span>
          </button>

          <div className="profile">
            <div className="avatar">AS</div>
            <div>
              <b>Workspace User</b>
              <small>Workspace owner</small>
            </div>
            <MoreHorizontal size={18} className="muted" />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="top-left">
            <button className="icon-btn menu-btn" onClick={() => setMobileOpen(true)}>
              <Menu size={20} />
            </button>
            <div className="breadcrumb">
              Workspace <ChevronRight size={14} /> <b>{active}</b>
            </div>
          </div>

          <div className="top-actions">
            <div className="live-status"><i /> All systems operational</div>
            <button className="icon-btn" title="Help" onClick={() => notify('Help center coming soon.')}>
              <CircleHelp size={18} />
            </button>
            <button className="icon-btn notification" title="Notifications" onClick={() => notify('You are all caught up.')}>
              <Activity size={18} /><i />
            </button>
            <div className="top-avatar">AS</div>
          </div>
        </header>

        {active === 'Workspace' ? (
          <Workspace
            question={question}
            setQuestion={setQuestion}
            sql={sql}
            setSql={handleSqlChange}
            queryRan={queryRan}
            busy={busy}
            runQuery={runQuery}
            runSql={runSql}
            notify={notify}
            resultRows={resultRows}
            resultColumns={resultColumns}
            validation={validation}
            backendMode={backendMode}
          />
        ) : active === 'Schema explorer' ? (
          <SchemaPage
            expanded={expanded}
            setExpanded={setExpanded}
            search={search}
            setSearch={setSearch}
            filteredTables={filteredTables}
          />
        ) : active === 'Query history' ? (
          <HistoryPage />
        ) : active === 'Security center' ? (
          <SecurityPage />
        ) : (
          <OverviewPage setActive={setActive} />
        )}
      </main>

      {toast && <div className="toast"><CheckCircle2 size={17} />{toast}</div>}
    </div>
  );
}

function PageHeading({ eyebrow, title, subtitle, action }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

function Workspace({
  question, setQuestion, sql, setSql, queryRan, busy, runQuery,
  runSql, notify, resultRows, resultColumns, validation, backendMode
}) {
  const [tab, setTab] = useState('Results');
  const [showSql, setShowSql] = useState(true);
  const [chartType, setChartType] = useState('bar');
  const [aiExplanation, setAiExplanation] = useState('');
  const [explainBusy, setExplainBusy] = useState(false);
  const [explainError, setExplainError] = useState('');

  const generateExplanation = async () => {
    if (!sql.trim()) return notify('Generate or enter SQL first.');
    if (!queryRan) return notify('Run a valid query first.');

    setExplainBusy(true);
    setExplainError('');
    setAiExplanation('');

    try {
      const response = await api.explain(sql, 'demo');
      setAiExplanation(response.explanation || 'No explanation received.');
      notify('AI explanation generated successfully.');
    } catch (error) {
      console.error(error);
      setExplainError(error.message || 'Could not generate explanation.');
    } finally {
      setExplainBusy(false);
    }
  };

  const numericColumns = resultColumns.filter(column =>
    resultRows.some(row =>
      row[column] !== null &&
      row[column] !== '' &&
      Number.isFinite(Number(row[column]))
    )
  );

  const labelColumn =
    resultColumns.find(column => !numericColumns.includes(column)) ||
    resultColumns[0];

  const valueColumn = numericColumns[0];

  const visualizationData = resultRows
    .map(row => ({
      label: String(row[labelColumn] ?? ''),
      value: Number(row[valueColumn])
    }))
    .filter(item => Number.isFinite(item.value));

  const sqlUpper = sql.toUpperCase();

  const tablesUsed = [
    ...new Set(
      [...sql.matchAll(/\b(?:FROM|JOIN)\s+([a-zA-Z_][\w]*)/gi)]
        .map(match => match[1])
    )
  ];

  const exportCSV = () => {
    if (!resultRows.length) return notify('No results to export.');

    const escapeCSV = value =>
      `"${String(value ?? '').replace(/"/g, '""')}"`;

    const csv = [
      resultColumns.map(escapeCSV).join(','),
      ...resultRows.map(row =>
        resultColumns.map(column => escapeCSV(row[column])).join(',')
      )
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'queryguard-results.csv';
    link.click();
    URL.revokeObjectURL(url);
    notify('CSV downloaded.');
  };

  const copySQL = async () => {
    try {
      await navigator.clipboard.writeText(sql);
      notify('SQL copied.');
    } catch {
      notify('Could not copy SQL.');
    }
  };

  const validationPassed = validation?.valid === true;
  const validationFailed = validation !== null && validation?.valid !== true;

  return (
    <div className="content">
      <PageHeading
        eyebrow="YOUR DATA WORKSPACE"
        title="What would you like to know?"
        subtitle="Ask in your own words. We’ll help turn it into a query you can review."
        action={
          <button className="btn btn-secondary" onClick={() => {
            setQuestion('');
            setSql('');
            setAiExplanation('');
            setExplainError('');
            notify('New query started.');
          }}>
            <Plus size={16} /> New query
          </button>
        }
      />

      <div className="connection-strip">
        <div className="connection-left">
          <span className="db-badge"><Database size={16} /></span>
          <div>
            <b>college_analytics</b>
            <small>SQLite database <span className="separator">·</span> Read-only query validation</small>
          </div>
        </div>
        <div className="connection-right">
          <span className="connected"><i /> Connected</span>
          <button className="text-btn" onClick={() => notify('Database settings are configured in the backend.')}>
            Manage connection <ArrowUpRight size={14} />
          </button>
        </div>
      </div>

      <section className="prompt-card">
        <div className="prompt-title">
          <div className="ai-icon"><Sparkles size={17} /></div>
          <div>
            <b>Ask QueryGuard AI</b>
            <small>Tell us what you’re looking for — no SQL required</small>
          </div>
          <span className="model-pill"><span /> {backendMode ? 'Backend connected' : 'Backend ready'}</span>
        </div>

        <textarea
          value={question}
          onChange={e => setQuestion(e.target.value)}
          placeholder="e.g. Show all student names..."
          rows="3"
        />

        <div className="prompt-footer">
          <div className="prompt-hints">
            <span><Zap size={13} /> Natural language</span>
            <span><ShieldCheck size={13} /> Guardrails enabled</span>
          </div>
          <button className="btn btn-primary" onClick={runQuery} disabled={busy}>
            <span>{busy ? 'Working on it…' : 'Find my answer'}</span>
            {busy ? <span className="spinner" /> : <Send size={15} />}
          </button>
        </div>

        <div className="suggestions">
          <span>TRY:</span>
          {[
            'Show the names of all students',
            'Average marks by department',
            'Students with low attendance',
            'Count students by course'
          ].map(s => (
            <button key={s} onClick={() => setQuestion(s)}>
              {s} <ArrowUpRight size={12} />
            </button>
          ))}
        </div>
      </section>

      <div className="section-title-row">
        <div>
          <h2>Your answer</h2>
          <p>Here’s the result, along with the SQL used to get it.</p>
        </div>
        <div className="output-actions">
          <button className="btn btn-ghost" onClick={copySQL}>
            <Code2 size={15} /> Copy SQL
          </button>
          <button className="btn btn-ghost" onClick={exportCSV}>
            <Download size={15} /> Export CSV
          </button>
        </div>
      </div>

      <div className="workspace-grid">
        <section className="panel sql-panel">
          <div className="panel-header">
            <div className="panel-heading">
              <FileCode2 size={16} /><b>Query details</b>
              <span className="language-tag">SQL</span>
            </div>
            <button className="icon-btn" onClick={() => setShowSql(!showSql)}>
              <ChevronDown size={16} />
            </button>
          </div>

          {showSql && (
            <>
              <div className="code-wrap">
                <div className="line-numbers">
                  {(sql || '').split('\n').map((_, i) => <span key={i}>{i + 1}</span>)}
                </div>
                <textarea
                  className="sql-editor"
                  value={sql}
                  onChange={e => setSql(e.target.value)}
                  spellCheck="false"
                  placeholder="Generated SQL will appear here..."
                />
              </div>

              <div className="sql-footer">
                <span><LockKeyhole size={13} /> Read-only execution</span>
                <button className="run-small" onClick={runSql} disabled={busy}>
                  <Play size={13} fill="currentColor" /> Run query
                </button>
              </div>
            </>
          )}
        </section>

        <section className="panel validation-panel">
          <div className="panel-header">
            <div className="panel-heading">
              <ShieldCheck size={16} /><b>Safety check</b>
            </div>

            <span className={`pass-pill ${validationFailed ? 'blocked' : ''}`}>
              {validationPassed
                ? <Check size={12} />
                : validationFailed
                  ? <ShieldAlert size={12} />
                  : <Clock3 size={12} />
              }
              {validationPassed ? 'Passed' : validationFailed ? 'Blocked' : 'Waiting'}
            </span>
          </div>

          <div className="validation-score">
            <div className={`score-ring ${validationFailed ? 'failed' : ''}`}>
              <div>
                <b>{validationPassed ? 'OK' : validationFailed ? 'NO' : '—'}</b>
                <small>{validation ? 'API' : 'WAIT'}</small>
              </div>
            </div>

            <div>
              <b>
                {validationPassed
                  ? 'SQL validation passed'
                  : validationFailed
                    ? 'SQL validation blocked'
                    : 'Waiting for validation'}
              </b>
              <p>{validation?.message || 'Run a query to validate it on the backend.'}</p>
            </div>
          </div>

          <div className="check-list">
            <div>
              {validationPassed
                ? <CheckCircle2 size={14} />
                : validationFailed
                  ? <ShieldAlert size={14} />
                  : <Clock3 size={14} />
              }
              Backend validation: {validationPassed ? 'Passed' : validationFailed ? 'Blocked' : 'Not run'}
            </div>
          </div>

          <div className="validation-note">
            <ShieldAlert size={14} />
            Starter validation only; add stronger controls before production use.
          </div>
        </section>
      </div>

      <section className="panel results-panel">
        <div className="results-head">
          <div className="tabs">
            {['Results', 'Visualization', 'Explanation'].map(t => (
              <button
                className={tab === t ? 'selected' : ''}
                onClick={() => {
                  setTab(t);
                  if (t === 'Explanation' && queryRan && sql.trim()) generateExplanation();
                }}
                key={t}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="result-meta">
            <span><i /> {queryRan ? 'Query completed' : validationFailed ? 'Query blocked' : 'Waiting for query'}</span>
            <span><Table2 size={13} /> {resultRows.length} rows</span>
          </div>
        </div>

        {tab === 'Results' && (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {resultColumns.map(column => (
                    <th key={column}>{column.replaceAll('_', ' ').toUpperCase()}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {resultRows.map((row, index) => (
                  <tr key={index}>
                    {resultColumns.map(column => (
                      <td key={column}>{String(row[column] ?? '')}</td>
                    ))}
                  </tr>
                ))}
                {queryRan && resultRows.length === 0 && (
                  <tr><td colSpan={Math.max(resultColumns.length, 1)}>No records returned.</td></tr>
                )}
                {!queryRan && (
                  <tr>
                    <td colSpan={Math.max(resultColumns.length, 1)}>
                      {validationFailed
                        ? 'Query blocked. No results were executed.'
                        : 'Run a query to display database results.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'Visualization' && (
          <div className="chart-area">
            <div className="chart-heading">
              <div>
                <b>Database Results Visualization</b>
                <small>
                  {valueColumn ? `${valueColumn} grouped by ${labelColumn}` : 'Charts use your actual query results'}
                </small>
              </div>
              <div className="tabs">
                {['bar', 'line', 'pie'].map(type => (
                  <button
                    key={type}
                    className={chartType === type ? 'selected' : ''}
                    onClick={() => setChartType(type)}
                  >
                    {type.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {!queryRan ? (
              <p>{validationFailed ? 'Query blocked. No chart data is available.' : 'Run a database query to generate a visualization.'}</p>
            ) : !numericColumns.length ? (
              <p>No numeric columns found. Try a query containing marks, attendance, counts or averages.</p>
            ) : visualizationData.length === 0 ? (
              <p>No numeric data available for visualization.</p>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                {chartType === 'bar' ? (
                  <BarChart data={visualizationData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#263148" />
                    <XAxis dataKey="label" stroke="#8793a9" />
                    <YAxis stroke="#8793a9" />
                    <Tooltip />
                    <Bar dataKey="value" fill="#7c8cff" radius={[5, 5, 0, 0]} />
                  </BarChart>
                ) : chartType === 'line' ? (
                  <LineChart data={visualizationData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#263148" />
                    <XAxis dataKey="label" stroke="#8793a9" />
                    <YAxis stroke="#8793a9" />
                    <Tooltip />
                    <Line type="monotone" dataKey="value" stroke="#7c8cff" strokeWidth={3} />
                  </LineChart>
                ) : (
                  <PieChart>
                    <Pie data={visualizationData} dataKey="value" nameKey="label" cx="50%" cy="50%" outerRadius={100} label>
                      {visualizationData.map((entry, index) => (
                        <Cell key={index} fill={chartColors[index % chartColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                )}
              </ResponsiveContainer>
            )}
          </div>
        )}

        {tab === 'Explanation' && (
          <div className="explanation">
            <div className="explain-icon"><Bot size={19} /></div>
            <div className="ai-explanation-content">
              <b>AI SQL Query Explanation</b>
              <p>Understand your SQL query with Gemini AI.</p>

              {!queryRan && <div className="explain-detail">Run a valid query first to generate its AI explanation.</div>}

              {explainBusy && (
                <div className="explain-detail">
                  <span className="spinner" />
                  <p>Gemini is analyzing your SQL query. Please wait...</p>
                </div>
              )}

              {explainError && (
                <div className="explain-detail">
                  <b>Explanation error</b>
                  <p>{explainError}</p>
                  <button className="btn btn-secondary" onClick={generateExplanation} disabled={explainBusy}>Try again</button>
                </div>
              )}

              {aiExplanation && !explainBusy && (
                <div className="explain-detail ai-explanation-text">
                  <b><Sparkles size={15} /> Gemini AI Explanation</b>
                  <div className="ai-explanation-output">{aiExplanation}</div>
                </div>
              )}

              {queryRan && (
                <button className="btn btn-secondary" onClick={generateExplanation} disabled={explainBusy}>
                  <Sparkles size={15} />
                  {explainBusy ? 'Generating...' : 'Regenerate explanation'}
                </button>
              )}

              <div className="explain-tags">
                {tablesUsed.map(table => <span key={table}>{table}</span>)}
                {sqlUpper.includes('AVG(') && <span>AVG aggregation</span>}
                {sqlUpper.includes('COUNT(') && <span>COUNT aggregation</span>}
                {sqlUpper.includes('LIMIT') && <span>LIMIT applied</span>}
              </div>
            </div>
          </div>
        )}

        <div className="results-footer">
          <span>
            Showing {resultRows.length} returned records
            <span className="separator"> · </span> Backend query result
          </span>
          <button className="text-btn" onClick={exportCSV}>
            Export results <ArrowUpRight size={13} />
          </button>
        </div>
      </section>

      <div className="bottom-note">
        <ShieldCheck size={15} />
        <span>
          <b>Security-first by design.</b> SQL validation and execution are requested from FastAPI.
          Use production-grade database permissions before deployment.
        </span>
      </div>
    </div>
  );
}

function SchemaPage({ expanded, setExpanded, search, setSearch, filteredTables }) {
  return (
    <div className="content">
      <PageHeading
        eyebrow="DATABASE STRUCTURE"
        title="Schema explorer"
        subtitle="Browse tables and columns in your connected database."
        action={<button className="btn btn-secondary"><Database size={15} /> Refresh schema</button>}
      />

      <div className="schema-summary">
        <div className="mini-stat"><Database /><div><b>5</b><small>Tables</small></div></div>
        <div className="mini-stat"><Table2 /><div><b>14</b><small>Columns (approx.)</small></div></div>
        <div className="mini-stat"><Activity /><div><b>—</b><small>Records</small></div></div>
      </div>

      <section className="panel schema-panel">
        <div className="panel-header">
          <div className="panel-heading"><Database size={16} /><b>college_analytics</b><span className="language-tag">SQLITE</span></div>
          <div className="search-box">
            <Search size={14} />
            <input placeholder="Search tables..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        {filteredTables.map(t => (
          <div className="schema-table" key={t.name}>
            <button className="schema-table-head" onClick={() => setExpanded(expanded === t.name ? '' : t.name)}>
              <div><Table2 size={16} /><b>{t.name}</b><small>{t.count}</small></div>
              {expanded === t.name ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            {expanded === t.name && (
              <div className="columns">
                {t.cols.map((c, i) => (
                  <div className="column-row" key={c}>
                    <span className="column-type">{i === 0 ? 'PK' : c.includes('id') ? 'FK' : 'TXT'}</span>
                    {c}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </section>

      <div className="bottom-note">
        <ShieldCheck size={15} />
        <span>Schema metadata helps provide database context to the AI. This page currently displays starter schema information.</span>
      </div>
    </div>
  );
}

function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.history();
      setHistory(response.history || []);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Unable to load query history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const formatDate = date => {
    if (!date) return 'Unknown';
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleString();
  };

  return (
    <div className="content">
      <PageHeading
        eyebrow="ACTIVITY"
        title="Query history"
        subtitle="Review actual queries executed through your backend."
        action={
          <button className="btn btn-secondary" onClick={loadHistory} disabled={loading}>
            <History size={15} /> {loading ? 'Loading...' : 'Refresh history'}
          </button>
        }
      />

      <section className="panel history-panel">
        <div className="panel-header">
          <div className="panel-heading"><History size={16} /><b>Recent queries</b></div>
          <span className="language-tag">LIVE BACKEND DATA</span>
        </div>

        {loading ? (
          <div className="empty-state">Loading query history...</div>
        ) : error ? (
          <div className="empty-state">
            <p>{error}</p>
            <button className="btn btn-secondary" onClick={loadHistory}>Try again</button>
          </div>
        ) : history.length === 0 ? (
          <div className="empty-state">No query history available. Execute a query first.</div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr><th>SQL QUERY</th><th>ROWS RETURNED</th><th>EXECUTED AT</th><th>STATUS</th></tr>
              </thead>
              <tbody>
                {history.map((item, index) => (
                  <tr key={`${item.created_at}-${index}`}>
                    <td><code>{item.sql}</code></td>
                    <td>{item.rows_returned}</td>
                    <td>{formatDate(item.created_at)}</td>
                    <td><span className={item.status === 'success' ? 'status-chip' : 'blocked-chip'}>{item.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function SecurityPage() {
  const [summary, setSummary] = useState(null);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSecurityData = async () => {
    setLoading(true);
    setError('');

    try {
      const [summaryData, logsData] = await Promise.all([
        api.securitySummary(),
        api.securityLogs()
      ]);

      setSummary(summaryData);
      setLogs(logsData.logs || []);
    } catch (err) {
      console.error('Security API error:', err);
      setError(err.message || 'Unable to load security data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSecurityData();

    const interval = window.setInterval(loadSecurityData, 10000);
    return () => window.clearInterval(interval);
  }, []);

  const formatDate = date => {
    if (!date) return 'Unknown';

    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime())
      ? date
      : parsed.toLocaleString();
  };

  const riskCounts = [
    { name: 'High', value: logs.filter(log => log.risk === 'HIGH').length },
    { name: 'Medium', value: logs.filter(log => log.risk === 'MEDIUM').length },
    { name: 'Low', value: logs.filter(log => log.risk === 'LOW').length }
  ];

  const statusCounts = [
    { name: 'Blocked', value: summary?.blocked || 0 },
    { name: 'Executed', value: summary?.executed || 0 }
  ];

  return (
    <div className="content">
      <PageHeading
        eyebrow="PROTECTION & AUDIT"
        title="Security center"
        subtitle="Monitor SQL validation, risk levels and security events."
        action={
          <button
            className="btn btn-secondary"
            onClick={loadSecurityData}
            disabled={loading}
          >
            <Activity size={15} />
            {loading ? 'Refreshing...' : 'Refresh data'}
          </button>
        }
      />

      {error && (
        <section className="panel" style={{ padding: 18 }}>
          <b style={{ color: '#ef6464' }}>
            <ShieldAlert size={17} /> Security API error
          </b>
          <p>{error}</p>
          <button className="btn btn-secondary" onClick={loadSecurityData}>
            Try again
          </button>
        </section>
      )}

      <div className="security-stats">
        <div className="security-stat">
          <div className="stat-icon green"><ShieldCheck /></div>
          <div>
            <small>Total security events</small>
            <b>{loading ? '...' : summary?.total_events ?? 0}</b>
            <span>Backend audit records</span>
          </div>
        </div>

        <div className="security-stat">
          <div className="stat-icon red"><ShieldAlert /></div>
          <div>
            <small>Queries blocked</small>
            <b>{loading ? '...' : summary?.blocked ?? 0}</b>
            <span>Rejected by validation</span>
          </div>
        </div>

        <div className="security-stat">
          <div className="stat-icon amber"><AlertTriangle /></div>
          <div>
            <small>High-risk events</small>
            <b>{loading ? '...' : summary?.high_risk ?? 0}</b>
            <span>High-risk classifications</span>
          </div>
        </div>

        <div className="security-stat">
          <div className="stat-icon green"><CheckCircle2 /></div>
          <div>
            <small>Executed queries</small>
            <b>{loading ? '...' : summary?.executed ?? 0}</b>
            <span>Successful executions</span>
          </div>
        </div>
      </div>

      <div className="overview-grid">
        <section className="panel">
          <div className="panel-header">
            <div className="panel-heading">
              <BarChart3 size={16} />
              <b>Risk distribution</b>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">Loading risk data...</div>
          ) : logs.length === 0 ? (
            <div className="empty-state">No security events yet.</div>
          ) : (
            <div style={{ width: '100%', height: 260, padding: 12 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={riskCounts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#263148" />
                  <XAxis dataKey="name" stroke="#8793a9" />
                  <YAxis allowDecimals={false} stroke="#8793a9" />
                  <Tooltip />
                  <Bar dataKey="value" name="Events" fill="#7c8cff" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <div className="panel-heading">
              <Activity size={16} />
              <b>Query status</b>
            </div>
          </div>

          {loading ? (
            <div className="empty-state">Loading status data...</div>
          ) : (
            <div style={{ width: '100%', height: 260, padding: 12 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusCounts}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={85}
                    label
                  >
                    <Cell fill="#ef6464" />
                    <Cell fill="#36c9a0" />
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <div className="panel-heading">
            <Activity size={16} />
            <b>Live security event logs</b>
          </div>
          <span className="language-tag">BACKEND DATA</span>
        </div>

        {loading ? (
          <div className="empty-state">Loading security events...</div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            No security events found. Validate or execute a query first.
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>SQL QUERY</th>
                  <th>STATUS</th>
                  <th>RISK</th>
                  <th>MESSAGE</th>
                  <th>TIME</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log, index) => (
                  <tr key={`${log.created_at}-${index}`}>
                    <td><code>{log.sql}</code></td>
                    <td>
                      <span className={log.status === 'blocked' ? 'blocked-chip' : 'status-chip'}>
                        {log.status}
                      </span>
                    </td>
                    <td>
                      <span className={log.risk === 'HIGH' ? 'blocked-chip' : 'status-chip'}>
                        {log.risk}
                      </span>
                    </td>
                    <td>{log.message}</td>
                    <td>{formatDate(log.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="results-footer">
          <span>Showing {logs.length} backend security events</span>
          <button className="text-btn" onClick={loadSecurityData}>
            Refresh logs <ArrowUpRight size={13} />
          </button>
        </div>
      </section>

      <div className="bottom-note">
        <LockKeyhole size={15} />
        <span>
          <b>Security monitoring active.</b>
          {' '}Events come from the FastAPI backend.
          Logs currently reset when the backend restarts.
        </span>
      </div>
    </div>
  );
}

function OverviewPage({ setActive }) {
  return (
    <div className="content">
      <PageHeading
        eyebrow="OVERVIEW"
        title="Welcome to QueryGuard AI."
        subtitle="Your database workspace at a glance."
        action={
          <button className="btn btn-primary" onClick={() => setActive('Workspace')}>
            <Plus size={16} /> New query
          </button>
        }
      />

      <div className="overview-stats">
        <div className="overview-stat"><span>Database</span><b>SQLite</b><small className="positive">Connected</small></div>
        <div className="overview-stat"><span>AI model</span><b>Gemini</b><small className="positive">Available</small></div>
        <div className="overview-stat"><span>SQL validation</span><b>Active</b><small>Backend validation</small></div>
        <div className="overview-stat"><span>Query results</span><b>Live</b><small>From connected database</small></div>
      </div>

      <div className="overview-grid">
        <section className="panel">
          <div className="panel-header">
            <div className="panel-heading"><Database size={16} /><b>Database tables</b></div>
          </div>
          {tables.map(t => (
            <div className="event-row" key={t.name}>
              <Database size={16} />
              <div className="event-copy">
                <b>{t.name}</b>
                <small>{t.cols.length} listed columns</small>
              </div>
            </div>
          ))}
        </section>

        <section className="panel">
          <div className="panel-header">
            <div className="panel-heading"><ShieldCheck size={16} /><b>Security overview</b></div>
          </div>
          <div className="security-overview">
            <div className="big-shield"><ShieldCheck size={34} /></div>
            <b>SQL protection active</b>
            <p>Queries are validated by the FastAPI backend before execution.</p>
            <div className="policy-line"><span>SELECT-only validation</span><CheckCircle2 /></div>
            <div className="policy-line"><span>Table allowlist</span><CheckCircle2 /></div>
            <div className="policy-line"><span>Query row limit</span><CheckCircle2 /></div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;
