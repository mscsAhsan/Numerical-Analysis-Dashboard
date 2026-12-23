import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  PieChart, Pie, Cell, Legend,
} from 'recharts'
import baked from './data/students.json'
import { MAX, pct, fmt, gradeOf, enrich, averages, componentPercents, parseCsvStudents, toCsv, computeDerived, EDIT_FIELDS, getField, setField, toFullCsv } from './lib.js'

const THEMES = [
  { name: 'Navy', accent: '#1B2A6B', accent2: '#3B5BDB' },
  { name: 'Emerald', accent: '#0B6B4F', accent2: '#12B886' },
  { name: 'Violet', accent: '#5F3DC4', accent2: '#9775FA' },
  { name: 'Crimson', accent: '#A61E4D', accent2: '#F06595' },
  { name: 'Amber', accent: '#B7791F', accent2: '#F59F00' },
  { name: 'Slate', accent: '#334155', accent2: '#64748B' },
]
const PIE_COLORS = ['#1B2A6B', '#3B5BDB', '#12B886', '#F59F00', '#F06595', '#9775FA', '#94A3B8']

function useLocal(key, init) {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem(key); return s != null ? JSON.parse(s) : init } catch { return init }
  })
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(v)) } catch {} }, [key, v])
  return [v, setV]
}

function Bar01({ value, color }) {
  const w = value == null ? 0 : Math.max(0, Math.min(100, value))
  return (
    <div className="bar01"><div style={{ width: `${w}%`, background: color || 'var(--accent2)' }} /></div>
  )
}

function StatCard({ label, value, sub }) {
  return (
    <div className="card stat">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  )
}

export default function App() {
  const [view, setView] = useState('overview')
  const [dark, setDark] = useLocal('na-dark', false)
  const [themeIdx, setThemeIdx] = useLocal('na-theme', 0)
  const [density, setDensity] = useLocal('na-density', 'comfortable')
  const [csvUrl, setCsvUrl] = useLocal('na-csv-url', '')
  const [baseStudents, setBaseStudents] = useState(baked)
  const [source, setSource] = useState('Built-in data (23 Dec 2026, refreshed)')
  const [edits, setEdits] = useLocal('na-admin-edits-v1', {})
  const [changeLog, setChangeLog] = useLocal('na-admin-log-v1', [])
  const [admin, setAdmin] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('na-admin-session') || 'null') } catch { return null }
  })
  const rawStudents = useMemo(() => baseStudents.map((s) => {
    const e = edits[s.roll]
    let merged = s
    if (e) for (const [k, v] of Object.entries(e)) merged = setField(merged, k, v)
    return computeDerived(merged)
  }), [baseStudents, edits])
  const editCount = Object.values(edits).reduce((a, e) => a + Object.keys(e).length, 0)
  const [selectedRoll, setSelectedRoll] = useState(null)
  const [query, setQuery] = useState('')
  const [showSugg, setShowSugg] = useState(false)
  const searchRef = useRef(null)

  const students = useMemo(() => enrich(rawStudents), [rawStudents])
  const avg = useMemo(() => averages(students), [students])
  const selected = students.find((s) => s.roll === selectedRoll) || null

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    const t = THEMES[themeIdx] || THEMES[0]
    document.documentElement.style.setProperty('--accent', t.accent)
    document.documentElement.style.setProperty('--accent2', t.accent2)
  }, [dark, themeIdx])

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return students.filter((s) =>
      s.roll.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)).slice(0, 8)
  }, [query, students])

  function openStudent(roll) {
    setSelectedRoll(roll); setView('student'); setShowSugg(false); setQuery('')
    window.scrollTo({ top: 0 })
  }
  function onSearchEnter(e) {
    if (e.key === 'Enter' && suggestions.length) openStudent(suggestions[0].roll)
  }

  async function syncLive(url) {
    const target = (url ?? csvUrl).trim()
    if (!target) return 'Paste a published CSV URL first.'
    try {
      const res = await fetch(target)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const parsed = parseCsvStudents(await res.text())
      if (!parsed.length) throw new Error('No student rows found in that CSV.')
      setBaseStudents(parsed)
      setSource(`Live sheet sync — ${parsed.length} students`)
      return `Synced ${parsed.length} students from the live sheet.`
    } catch (err) {
      return `Sync failed: ${err.message}. Built-in data is still shown.`
    }
  }

  const nav = [
    ['overview', 'Overview'], ['students', 'Students'],
    ['compare', 'Compare'], ['admin', 'Admin'], ['settings', 'Settings'],
  ]

  function applyEdit(roll, key, value, label) {
    const student = rawStudents.find((s) => s.roll === roll)
    const old = student ? getField(student, key) : null
    setEdits((prev) => ({ ...prev, [roll]: { ...(prev[roll] || {}), [key]: value } }))
    setChangeLog((prev) => [{
      at: new Date().toISOString(), by: admin ? `${admin.role} (${admin.email})` : 'Admin',
      roll, name: student ? student.name : '', field: label,
      from: old == null ? 'blank' : old, to: value == null ? 'blank' : value,
    }, ...prev].slice(0, 200))
  }
  function resetEdits() { setEdits({}); setChangeLog([]) }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-badge">NA</div>
          <div>
            <div className="brand-title">Numerical Analysis</div>
            <div className="brand-sub">MT241T · BSEE 2025 · ITU Lahore</div>
          </div>
        </div>
        <div className="search-wrap">
          <input
            ref={searchRef} className="search" value={query}
            placeholder="Search roll number or name… e.g. 25010"
            onChange={(e) => { setQuery(e.target.value); setShowSugg(true) }}
            onFocus={() => setShowSugg(true)}
            onKeyDown={onSearchEnter}
          />
          {showSugg && suggestions.length > 0 && (
            <div className="sugg">
              {suggestions.map((s) => (
                <button key={s.roll} onClick={() => openStudent(s.roll)}>
                  <span><b>{s.roll}</b> — {s.name}</span>
                  <span className="sugg-total">{fmt(s.total)} / 100</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button className="icon-btn" title="Toggle dark mode" onClick={() => setDark(!dark)}>
          {dark ? '☀' : '☾'}
        </button>
      </header>

      <nav className="tabs">
        {nav.map(([k, label]) => (
          <button key={k} className={view === k || (k === 'students' && view === 'student') ? 'tab active' : 'tab'}
            onClick={() => setView(k)}>{label}</button>
        ))}
        <span className="source-note">{source} · {students.length} students</span>
      </nav>

      <main>
        {view === 'overview' && <Overview students={students} avg={avg} openStudent={openStudent} />}
        {view === 'students' && <StudentsTable students={students} openStudent={openStudent} density={density} />}
        {view === 'student' && selected && (
          <StudentDetail s={selected} students={students} avg={avg} back={() => setView('students')} />
        )}
        {view === 'compare' && <Compare students={students} />}
        {view === 'admin' && (
          <AdminPortal students={students} admin={admin} setAdmin={setAdmin}
            applyEdit={applyEdit} resetEdits={resetEdits} editCount={editCount}
            changeLog={changeLog} />
        )}
        {view === 'settings' && (
          <Settings dark={dark} setDark={setDark} themeIdx={themeIdx} setThemeIdx={setThemeIdx}
            density={density} setDensity={setDensity} csvUrl={csvUrl} setCsvUrl={setCsvUrl}
            syncLive={syncLive} resetData={() => { setBaseStudents(baked); setSource('Built-in data (23 Dec 2026, refreshed)') }} />
        )}
      </main>

      <footer className="footer">
        Numerical Analysis (MT241T) · Instructor: Dr Aqeel Ur Rehman · Scheme: Final 50 + Mid 30 + Quiz best-3 9 + CEP 7 + Assignment best-1 4 = 100
      </footer>
    </div>
  )
}

function Overview({ students, avg, openStudent }) {
  const byTotal = [...students].sort((a, b) => (b.total ?? -1) - (a.total ?? -1))
  const top = byTotal.slice(0, 10)
  const bottom = byTotal.slice(-10).reverse()
  const hist = useMemo(() => {
    const bins = []
    for (let lo = 0; lo < 100; lo += 10) {
      bins.push({ range: `${lo}–${lo + 10}`, count: students.filter((s) => s.total != null && s.total >= lo && s.total < lo + 10 + (lo === 90 ? 1 : 0)).length })
    }
    return bins
  }, [students])
  const compAvg = [
    { name: 'Quiz 1', avg: avg.quiz1 }, { name: 'Quiz 2', avg: avg.quiz2 },
    { name: 'Quiz 3', avg: avg.quiz3 }, { name: 'Quiz 5', avg: avg.quiz5 },
    { name: 'Assign 1', avg: avg.assignment1 }, { name: 'Assign 2', avg: avg.assignment2 },
    { name: 'Mid', avg: pct(avg.mid, MAX.midTotal) }, { name: 'CEP', avg: pct(avg.cep, MAX.cep) },
    { name: 'Final', avg: pct(avg.final, MAX.final) },
  ]
  const bands = useMemo(() => {
    const defs = [['90+', 90, 101], ['80–89', 80, 90], ['70–79', 70, 80], ['60–69', 60, 70], ['50–59', 50, 60], ['40–49', 40, 50], ['Below 40', 0, 40]]
    return defs.map(([name, lo, hi]) => ({
      name, value: students.filter((s) => s.total != null && s.total >= lo && s.total < hi).length,
    })).filter((b) => b.value > 0)
  }, [students])

  return (
    <div>
      <div className="grid stats">
        <StatCard label="Students" value={students.length} sub="BSEE 2025" />
        <StatCard label="Class Average Total" value={`${fmt(avg.total)} / 100`} sub={`Grade ${gradeOf(avg.total)}`} />
        <StatCard label="Highest" value={`${fmt(top[0]?.total)} / 100`} sub={top[0] ? `${top[0].name} (${top[0].roll})` : ''} />
        <StatCard label="Lowest" value={`${fmt(bottom[0]?.total)} / 100`} sub={bottom[0] ? `${bottom[0].name} (${bottom[0].roll})` : ''} />
        <StatCard label="Average Aggregate" value={`${fmt(avg.aggregate)} / 50`} sub="Pre-finals" />
        <StatCard label="Average Final" value={`${fmt(avg.final)} / 50`} sub={`${students.filter((s) => s.final != null).length} finals entered`} />
        <StatCard label="Average Mid" value={`${fmt(avg.mid)} / 30`} sub={`${fmt(pct(avg.mid, 30), 0)}%`} />
        <StatCard label="Average Quiz (9%)" value={`${fmt(avg.quizWeight)} / 9`} sub="Best 3 of Quiz 1, 2, 3, 5" />
      </div>

      <div className="grid two">
        <div className="card">
          <h3>Total Marks Distribution</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={hist}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="range" tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <Tooltip />
              <Bar dataKey="count" name="Students" fill="var(--accent2)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3>Grade Bands (Total / 100)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={bands} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={2} label>
                {bands.map((b, i) => <Cell key={b.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip /><Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <h3>Component Averages (% of max)</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={compAvg}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted)' }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
            <Tooltip formatter={(v) => [`${fmt(v, 1)}%`, 'Class average']} />
            <Bar dataKey="avg" name="Class average %" fill="var(--accent)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid two">
        <Leaderboard title="Top 10" list={top} openStudent={openStudent} />
        <Leaderboard title="Bottom 10" list={bottom} openStudent={openStudent} />
      </div>
    </div>
  )
}

function Leaderboard({ title, list, openStudent }) {
  return (
    <div className="card">
      <h3>{title}</h3>
      <div className="leader">
        {list.map((s) => (
          <button key={s.roll} className="leader-row" onClick={() => openStudent(s.roll)}>
            <span className="rank">#{s.rank}</span>
            <span className="leader-name">{s.name}<small>{s.roll}</small></span>
            <Bar01 value={s.total} />
            <b>{fmt(s.total)}</b>
            <span className="grade-pill">{s.grade}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function StudentsTable({ students, openStudent, density }) {
  const [filter, setFilter] = useState('')
  const [sortKey, setSortKey] = useState('rank')
  const [sortDir, setSortDir] = useState(1)
  const cols = [
    ['rank', 'Rank'], ['name', 'Student'], ['roll', 'Roll No'],
    ['quizWeight', 'Quiz /9'], ['assignmentWeight', 'Assign /4'],
    ['midTotal', 'Mid /30'], ['cep', 'CEP /7'], ['aggregate', 'Aggregate /50'],
    ['final', 'Final /50'], ['total', 'Total /100'], ['grade', 'Grade'],
  ]
  const rows = useMemo(() => {
    const q = filter.trim().toLowerCase()
    const filtered = q
      ? students.filter((s) => s.name.toLowerCase().includes(q) || s.roll.toLowerCase().includes(q))
      : [...students]
    return filtered.sort((a, b) => {
      const va = a[sortKey], vb = b[sortKey]
      if (typeof va === 'string') return va.localeCompare(vb) * sortDir
      return ((va ?? -1) - (vb ?? -1)) * sortDir
    })
  }, [students, filter, sortKey, sortDir])

  function toggleSort(k) {
    if (k === sortKey) setSortDir(-sortDir)
    else { setSortKey(k); setSortDir(k === 'name' || k === 'roll' ? 1 : -1) }
  }
  function exportCsv() {
    const blob = new Blob([toCsv(rows)], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'numerical-analysis-marks.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div className="card">
      <div className="table-tools">
        <h3>All Students ({rows.length})</h3>
        <input className="filter" placeholder="Filter by name or roll…" value={filter}
          onChange={(e) => setFilter(e.target.value)} />
        <button className="btn" onClick={exportCsv}>Export CSV</button>
      </div>
      <div className="table-scroll">
        <table className={density === 'compact' ? 'tbl compact' : 'tbl'}>
          <thead>
            <tr>{cols.map(([k, label]) => (
              <th key={k} onClick={() => toggleSort(k)}>
                {label}{sortKey === k ? (sortDir === 1 ? ' ↑' : ' ↓') : ''}
              </th>
            ))}</tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.roll} onClick={() => openStudent(s.roll)}>
                <td>#{s.rank}</td><td className="td-name">{s.name}</td><td>{s.roll}</td>
                <td>{fmt(s.quizWeight)}</td><td>{fmt(s.assignmentWeight)}</td>
                <td>{fmt(s.midTotal)}</td><td>{fmt(s.cep)}</td>
                <td>{fmt(s.aggregate)}</td><td>{fmt(s.final)}</td>
                <td><b>{fmt(s.total)}</b></td>
                <td><span className="grade-pill">{s.grade}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="hint">Click any row for full details. Click a column header to sort.</p>
    </div>
  )
}

function MarkRow({ label, value, max }) {
  const p = pct(value, max)
  return (
    <div className="mark-row">
      <span className="mark-label">{label}</span>
      <Bar01 value={p} />
      <span className="mark-val">{value == null ? 'Not entered' : `${fmt(value)} / ${max}`}</span>
      <span className="mark-pct">{p == null ? '' : `${fmt(p, 0)}%`}</span>
    </div>
  )
}

function StudentDetail({ s, students, avg, back }) {
  const [expectedFinal, setExpectedFinal] = useState(s.final ?? 35)
  const projected = (s.aggregate ?? 0) + Number(expectedFinal)
  const vsAvg = componentPercents(s).map((c) => ({
    name: c.name,
    student: c.value,
    average: {
      Quizzes: pct(avg.quizWeight, MAX.quizWeight),
      Assignments: pct(avg.assignmentWeight, MAX.assignmentWeight),
      Mid: pct(avg.mid, MAX.midTotal),
      CEP: pct(avg.cep, MAX.cep),
      Final: pct(avg.final, MAX.final),
    }[c.name],
  }))
  const radar = componentPercents(s).map((c) => ({ name: c.name, value: c.value ?? 0 }))

  return (
    <div className="report">
      <div className="detail-head">
        <button className="btn ghost no-print" onClick={back}>← All students</button>
        <button className="btn no-print" onClick={() => window.print()}>Print report card</button>
      </div>

      <div className="card hero">
        <div className="avatar">{s.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</div>
        <div className="hero-info">
          <h2>{s.name}</h2>
          <div className="hero-sub">{s.roll} · BSEE 2025 · Numerical Analysis (MT241T)</div>
          <div className="hero-tags">
            <span className="tag">Rank #{s.rank} of {students.length}</span>
            <span className="tag">{s.percentile}th percentile</span>
            <span className="tag">Grade {s.grade}</span>
          </div>
        </div>
        <div className="hero-total">
          <div className="hero-total-num">{fmt(s.total)}</div>
          <div className="hero-total-label">Total / 100</div>
          <Bar01 value={s.total} />
        </div>
      </div>

      <div className="grid stats">
        <StatCard label="Pre-Finals Aggregate" value={`${fmt(s.aggregate)} / 50`} sub={`Class avg ${fmt(avg.aggregate)}`} />
        <StatCard label="Final" value={`${fmt(s.final)} / 50`} sub={`Class avg ${fmt(avg.final)}`} />
        <StatCard label="Mid" value={`${fmt(s.midTotal)} / 30`} sub={`Class avg ${fmt(avg.mid)}`} />
        <StatCard label="Quizzes (best 3)" value={`${fmt(s.quizWeight)} / 9`} sub={`Class avg ${fmt(avg.quizWeight)}`} />
        <StatCard label="Assignment (best 1)" value={`${fmt(s.assignmentWeight)} / 4`} sub={`Class avg ${fmt(avg.assignmentWeight)}`} />
        <StatCard label="CEP" value={`${fmt(s.cep)} / 7`} sub={`Class avg ${fmt(avg.cep)}`} />
      </div>

      <div className="grid two">
        <div className="card">
          <h3>Quizzes</h3>
          <MarkRow label="Quiz 1" value={s.quiz1} max={MAX.quiz1} />
          <MarkRow label="Quiz 2" value={s.quiz2} max={MAX.quiz2} />
          <MarkRow label="Quiz 3" value={s.quiz3} max={MAX.quiz3} />
          <MarkRow label="Quiz 4 (ungraded)" value={s.quiz4} max={MAX.quiz4} />
          <MarkRow label="Quiz 5" value={s.quiz5} max={MAX.quiz5} />
          <MarkRow label="Quiz 6" value={s.quiz6} max={MAX.quiz6} />
          <p className="hint">Best 3 of Quiz 1, 2, 3, 5 count — 3% each.</p>
          <h3 className="mt">Assignments</h3>
          <MarkRow label="Assignment 1" value={s.assignment1} max={MAX.assignment1} />
          <MarkRow label="Assignment 2" value={s.assignment2} max={MAX.assignment2} />
          <p className="hint">Best 1 of 2 counts — 4% total.</p>
        </div>
        <div className="card">
          <h3>Mid Term (question-wise)</h3>
          {s.midQ.map((v, i) => <MarkRow key={i} label={`Mid Q${i + 1}`} value={v} max={MAX.midQ} />)}
          <MarkRow label="Mid Total" value={s.midTotal} max={MAX.midTotal} />
          <h3 className="mt">Final (question-wise)</h3>
          {s.finalQ.map((v, i) => <MarkRow key={i} label={`Final Q${i + 1}`} value={v} max={MAX.finalQ} />)}
          <MarkRow label="Final Total" value={s.final} max={MAX.final} />
          <h3 className="mt">CEP</h3>
          <MarkRow label="CEP Presentation" value={s.cep} max={MAX.cep} />
        </div>
      </div>

      <div className="grid two">
        <div className="card">
          <h3>Student vs Class Average (%)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={vsAvg}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <Tooltip formatter={(v) => `${fmt(v, 1)}%`} />
              <Legend />
              <Bar dataKey="student" name="Student" fill="var(--accent2)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="average" name="Class average" fill="#94A3B8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3>Component Radar (%)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={radar}>
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <PolarRadiusAxis domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--muted)' }} />
              <Radar dataKey="value" name="Student %" stroke="var(--accent2)" fill="var(--accent2)" fillOpacity={0.35} />
              <Tooltip formatter={(v) => `${fmt(v, 1)}%`} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid two no-print">
        <div className="card">
          <h3>Grade Projection</h3>
          <p className="hint">Slide the expected final marks to see the projected total.</p>
          <div className="slider-row">
            <input type="range" min="0" max="50" step="0.5" value={expectedFinal}
              onChange={(e) => setExpectedFinal(e.target.value)} />
            <b>{fmt(Number(expectedFinal), 1)} / 50</b>
          </div>
          <div className="projection">
            Projected total: <b>{fmt(projected)} / 100</b>
            <span className="grade-pill big">{gradeOf(projected)}</span>
          </div>
          <p className="hint">Aggregate {fmt(s.aggregate)} + Final {fmt(Number(expectedFinal), 1)} = {fmt(projected)}</p>
        </div>
        <div className="card">
          <h3>Final Marks Needed</h3>
          <table className="tbl mini">
            <thead><tr><th>Target total</th><th>Final needed / 50</th><th>Status</th></tr></thead>
            <tbody>
              {[50, 60, 70, 80, 90].map((target) => {
                const need = target - (s.aggregate ?? 0)
                return (
                  <tr key={target}>
                    <td>{target} ({gradeOf(target)})</td>
                    <td>{need <= 0 ? '0' : fmt(need)}</td>
                    <td>{need <= 0 ? 'Already secured' : need > 50 ? 'Not possible' : 'Achievable'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function Compare({ students }) {
  const sorted = [...students].sort((a, b) => a.name.localeCompare(b.name))
  const [rollA, setRollA] = useState(sorted[0]?.roll)
  const [rollB, setRollB] = useState(sorted[1]?.roll)
  const a = students.find((s) => s.roll === rollA)
  const b = students.find((s) => s.roll === rollB)
  if (!a || !b) return null
  const chart = componentPercents(a).map((c, i) => ({
    name: c.name, [a.name]: c.value, [b.name]: componentPercents(b)[i].value,
  }))
  const rows = [
    ['Total / 100', a.total, b.total], ['Grade', a.grade, b.grade],
    ['Rank', `#${a.rank}`, `#${b.rank}`],
    ['Aggregate / 50', a.aggregate, b.aggregate], ['Final / 50', a.final, b.final],
    ['Mid / 30', a.midTotal, b.midTotal], ['Quizzes / 9', a.quizWeight, b.quizWeight],
    ['Assignment / 4', a.assignmentWeight, b.assignmentWeight], ['CEP / 7', a.cep, b.cep],
  ]
  const picker = (value, set) => (
    <select className="select" value={value} onChange={(e) => set(e.target.value)}>
      {sorted.map((s) => <option key={s.roll} value={s.roll}>{s.roll} — {s.name}</option>)}
    </select>
  )
  return (
    <div>
      <div className="card">
        <h3>Compare Two Students</h3>
        <div className="compare-pickers">{picker(rollA, setRollA)}<span className="vs">vs</span>{picker(rollB, setRollB)}</div>
      </div>
      <div className="grid two">
        <div className="card">
          <h3>Component Comparison (%)</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <Tooltip formatter={(v) => `${fmt(v, 1)}%`} />
              <Legend />
              <Bar dataKey={a.name} fill="var(--accent2)" radius={[6, 6, 0, 0]} />
              <Bar dataKey={b.name} fill="#F59F00" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3>Head to Head</h3>
          <table className="tbl mini">
            <thead><tr><th>Component</th><th>{a.name}</th><th>{b.name}</th></tr></thead>
            <tbody>
              {rows.map(([label, va, vb]) => (
                <tr key={label}><td>{label}</td>
                  <td className={typeof va === 'number' && typeof vb === 'number' && va > vb ? 'win' : ''}>{typeof va === 'number' ? fmt(va) : va}</td>
                  <td className={typeof va === 'number' && typeof vb === 'number' && vb > va ? 'win' : ''}>{typeof vb === 'number' ? fmt(vb) : vb}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function Settings({ dark, setDark, themeIdx, setThemeIdx, density, setDensity, csvUrl, setCsvUrl, syncLive, resetData }) {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  async function doSync() {
    setBusy(true); setMsg(await syncLive()); setBusy(false)
  }
  return (
    <div className="grid two">
      <div className="card">
        <h3>Appearance</h3>
        <div className="setting-row">
          <span>Dark mode</span>
          <button className="btn" onClick={() => setDark(!dark)}>{dark ? 'Switch to light' : 'Switch to dark'}</button>
        </div>
        <div className="setting-row">
          <span>Accent theme</span>
          <div className="swatches">
            {THEMES.map((t, i) => (
              <button key={t.name} title={t.name}
                className={i === themeIdx ? 'swatch active' : 'swatch'}
                style={{ background: `linear-gradient(135deg, ${t.accent}, ${t.accent2})` }}
                onClick={() => setThemeIdx(i)} />
            ))}
          </div>
        </div>
        <div className="setting-row">
          <span>Table density</span>
          <div>
            <button className={density === 'comfortable' ? 'btn' : 'btn ghost'} onClick={() => setDensity('comfortable')}>Comfortable</button>{' '}
            <button className={density === 'compact' ? 'btn' : 'btn ghost'} onClick={() => setDensity('compact')}>Compact</button>
          </div>
        </div>
        <p className="hint">Preferences are saved in this browser (localStorage).</p>
      </div>
      <div className="card">
        <h3>Live Google Sheet Sync</h3>
        <p className="hint">
          In Google Sheets: File → Share → Publish to web → choose the sheet → CSV → Publish.
          Paste that CSV link here to refresh the dashboard with the latest marks.
          The built-in data stays as fallback.
        </p>
        <input className="filter wide" placeholder="https://docs.google.com/spreadsheets/d/…/pub?output=csv"
          value={csvUrl} onChange={(e) => setCsvUrl(e.target.value)} />
        <div className="setting-row">
          <button className="btn" disabled={busy} onClick={doSync}>{busy ? 'Syncing…' : 'Sync now'}</button>
          <button className="btn ghost" onClick={() => { resetData(); setMsg('Back to built-in data.') }}>Use built-in data</button>
        </div>
        {msg && <p className="hint">{msg}</p>}
      </div>
    </div>
  )
}

// ---------------- TA / Instructor Admin Portal ----------------
// Front-end-only gate: credentials live in client code and edits are stored
// in this browser (localStorage). Nothing is written back to Google Sheets;
// use "Export updated CSV" to carry changes back to the sheet manually.
const ADMIN_USERS = {
  'mscs26017@itu.edu.pk': { role: 'TA', name: 'Syed Ahsan' },
  'aqeel.rehman@itu.edu.pk': { role: 'Instructor', name: 'Dr Aqeel Ur Rehman' },
}
const ADMIN_PASSWORD = 'ITU@NAEE25'

function AdminPortal({ students, admin, setAdmin, applyEdit, resetEdits, editCount, changeLog }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('')
  const [msg, setMsg] = useState('')

  function login(e) {
    e.preventDefault()
    const em = email.trim().toLowerCase()
    const user = ADMIN_USERS[em]
    if (!user) { setError('This email is not authorized for the admin portal.'); return }
    if (password !== ADMIN_PASSWORD) { setError('Incorrect password. Please try again.'); return }
    const session = { email: em, role: user.role, name: user.name }
    try { sessionStorage.setItem('na-admin-session', JSON.stringify(session)) } catch {}
    setAdmin(session); setError(''); setPassword('')
  }
  function logout() {
    try { sessionStorage.removeItem('na-admin-session') } catch {}
    setAdmin(null)
  }
  function exportCsv() {
    const blob = new Blob([toFullCsv(students)], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'numerical-analysis-marks-updated.csv'
    a.click()
    URL.revokeObjectURL(a.href)
    setMsg('Updated CSV exported — paste/upload it back to the Google Sheet to make changes permanent there.')
  }

  if (!admin) {
    return (
      <div className="card login-card">
        <h3>TA / Instructor Portal</h3>
        <p className="hint">Sign in to update student marks directly. Access is limited to the course TA and Instructor.</p>
        <form onSubmit={login} className="login-form">
          <label>Email
            <input type="email" className="filter wide" value={email} autoComplete="username"
              placeholder="you@itu.edu.pk" onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>Password
            <input type="password" className="filter wide" value={password} autoComplete="current-password"
              placeholder="Admin password" onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {error && <p className="login-error">{error}</p>}
          <button className="btn" type="submit">Sign in</button>
        </form>
        <p className="hint">Note: this is a front-end-only gate for convenience. Edits are saved in this browser only and do not write back to the Google Sheet — export the CSV to carry updates back.</p>
      </div>
    )
  }

  const q = filter.trim().toLowerCase()
  const rows = q
    ? students.filter((s) => s.name.toLowerCase().includes(q) || s.roll.toLowerCase().includes(q))
    : students

  return (
    <div>
      <div className="card">
        <div className="table-tools">
          <h3>Admin Portal — Update Marks</h3>
          <span className="tag">{admin.role}: {admin.name} ({admin.email})</span>
          <button className="btn ghost" onClick={logout}>Log out</button>
        </div>
        <p className="hint">
          Edit any mark below — totals, aggregate, rank and grade recalculate instantly across the whole dashboard.
          Blank = not entered. {editCount > 0
            ? `${editCount} local edit${editCount === 1 ? '' : 's'} saved in this browser.`
            : 'No local edits yet — showing sheet data.'}
        </p>
        <div className="table-tools">
          <input className="filter" placeholder="Search roll or name…" value={filter}
            onChange={(e) => setFilter(e.target.value)} />
          <button className="btn" onClick={exportCsv}>Export updated CSV</button>
          <button className="btn ghost" onClick={() => { resetEdits(); setMsg('Local edits cleared — back to sheet data.') }}>
            Reset to sheet data
          </button>
        </div>
        {msg && <p className="hint">{msg}</p>}
        <div className="table-scroll admin-scroll">
          <table className="tbl compact admin-tbl">
            <thead>
              <tr>
                <th className="sticky-col">Student</th>
                {EDIT_FIELDS.map((f) => <th key={f.key}>{f.label}<br /><small>/ {f.max}</small></th>)}
                <th>Aggregate /50</th><th>Final /50</th><th>Total /100</th><th>Grade</th><th>Rank</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.roll}>
                  <td className="td-name sticky-col">{s.name}<br /><small>{s.roll}</small></td>
                  {EDIT_FIELDS.map((f) => (
                    <td key={f.key}>
                      <MarkInput value={getField(s, f.key)} max={f.max}
                        onCommit={(v) => applyEdit(s.roll, f.key, v, f.label)} />
                    </td>
                  ))}
                  <td><b>{fmt(s.aggregate)}</b></td>
                  <td><b>{fmt(s.final)}</b></td>
                  <td><b>{fmt(s.total)}</b></td>
                  <td><span className="grade-pill">{s.grade}</span></td>
                  <td>#{s.rank}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="hint">
          Front-end only: edits persist in this browser (localStorage) and do NOT update the Google Sheet.
          Use “Export updated CSV” and paste the values back into the sheet to make them permanent for everyone.
        </p>
      </div>

      <div className="card">
        <h3>Change Log ({changeLog.length})</h3>
        {changeLog.length === 0
          ? <p className="hint">No changes yet. Edits you make will be listed here with who made them and when.</p>
          : (
            <div className="table-scroll">
              <table className="tbl mini">
                <thead><tr><th>When</th><th>By</th><th>Student</th><th>Field</th><th>Change</th></tr></thead>
                <tbody>
                  {changeLog.map((c, i) => (
                    <tr key={i}>
                      <td>{new Date(c.at).toLocaleString()}</td>
                      <td>{c.by}</td>
                      <td>{c.name} ({c.roll})</td>
                      <td>{c.field}</td>
                      <td>{String(c.from)} → {String(c.to)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </div>
  )
}

function MarkInput({ value, max, onCommit }) {
  const [text, setText] = useState(value == null ? '' : String(value))
  const [invalid, setInvalid] = useState(false)
  useEffect(() => { setText(value == null ? '' : String(value)) }, [value])

  function commit() {
    const t = text.trim()
    if (t === '') {
      if (value != null) onCommit(null)
      setInvalid(false); return
    }
    const v = Number(t)
    if (Number.isNaN(v) || v < 0 || v > max) {
      setInvalid(true)
      setText(value == null ? '' : String(value))
      return
    }
    setInvalid(false)
    if (v !== value) onCommit(v)
  }
  return (
    <input
      className={invalid ? 'mark-input invalid' : 'mark-input'}
      type="number" min="0" max={max} step="0.5" value={text}
      title={invalid ? `Enter a value between 0 and ${max}, or leave blank` : `Max ${max} — blank = not entered`}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
    />
  )
}
