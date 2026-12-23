import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar,
  PieChart, Pie, Cell, Legend,
  LineChart, Line, ScatterChart, Scatter, ZAxis, ReferenceLine, AreaChart, Area,
} from 'recharts'
import baked from './data/students.json'
import { MAX, pct, fmt, enrich, averages, componentPercents, parseCsvStudents, toCsv, computeDerived, EDIT_FIELDS, getField, setField, toFullCsv } from './lib.js'

const THEMES = [
  { name: 'Cobalt', accent: '#2B3FD6', accent2: '#4C63F5', dark: '#8C9BFF' },
  { name: 'Emerald', accent: '#067A5B', accent2: '#0FA77C', dark: '#3DD9AC' },
  { name: 'Violet', accent: '#6236C9', accent2: '#8257E6', dark: '#B79BFF' },
  { name: 'Crimson', accent: '#B5204F', accent2: '#DB3A6C', dark: '#FF86AB' },
  { name: 'Amber', accent: '#98590A', accent2: '#C67A0C', dark: '#FFC25C' },
  { name: 'Slate', accent: '#33425C', accent2: '#566987', dark: '#A7B8D6' },
]
const PIE_COLORS = ['#0FA77C', '#2FA8C9', '#4C63F5', '#8257E6', '#E9A23B', '#E4577A']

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

const ICONS = {
  overview: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  students: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-3.9 3.1-6 7-6s7 2.1 7 6M17 4.5a4 4 0 0 1 0 7M22 21c0-3-1.7-5-4.5-5.6',
  compare: 'M8 3v18M8 6H4m4 4H4m12-7v18m0-15h4m-4 4h4M4 6l2-3 2 3M16 6l2-3 2 3',
  admin: 'M12 3l8 3v6c0 4.5-3.4 7.7-8 9-4.6-1.3-8-4.5-8-9V6zM9 12l2 2 4-4',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-3.9 3.1-6 7-6s7 2.1 7 6M17 4.5a4 4 0 0 1 0 7M22 21c0-3-1.7-5-4.5-5.6',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 5H4a4 4 0 0 0 4 4M16 5h4a4 4 0 0 1-4 4M12 13v4M8 21h8M12 17l-2 4h4z',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 13a1 1 0 1 0 0-2 1 1 0 0 0 0 2z',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5',
  pen: 'M17 3a2.8 2.8 0 1 1 4 4L8 20l-5 1 1-5z',
  award: 'M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM9 14l-2 7 5-3 5 3-2-7',
}
function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name] || ICONS.overview} />
    </svg>
  )
}
function Spark({ data }) {
  if (!data || data.length < 2) return null
  const max = Math.max(...data, 1)
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${30 - (v / max) * 26}`).join(' ')
  return (
    <svg className="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={pts} fill="none" stroke="var(--accent2)" strokeWidth="2.5"
        strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}
function StatCard({ label, value, sub, icon, spark }) {
  return (
    <div className="card stat">
      <div className="stat-top">
        <div className="stat-label">{label}</div>
        {icon && <span className="stat-icon"><Icon name={icon} size={17} /></span>}
      </div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
      {spark && <Spark data={spark} />}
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
    document.documentElement.style.setProperty('--accent', dark ? t.dark : t.accent)
    document.documentElement.style.setProperty('--accent2', dark ? t.dark : t.accent2)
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
    ['overview', 'Overview', 'overview'], ['students', 'Students', 'students'],
    ['compare', 'Compare', 'compare'], ['admin', 'Admin', 'admin'], ['settings', 'Settings', 'settings'],
  ]
  const viewTitle = { overview: 'Class Overview', students: 'Students', student: 'Student Detail', compare: 'Compare Students', admin: 'Admin Portal', settings: 'Settings' }[view]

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
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-badge">NA</div>
          <div>
            <div className="brand-title">Numerical Analysis</div>
            <div className="brand-sub">MT241T · BSEE 2025 · ITU Lahore</div>
          </div>
        </div>
        <nav className="side-nav">
          {nav.map(([k, label, icon]) => (
            <button key={k} className={view === k || (k === 'students' && view === 'student') ? 'side-link active' : 'side-link'}
              onClick={() => setView(k)}>
              <Icon name={icon} size={19} /><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="side-card">
          <div className="side-card-title">Marking Scheme</div>
          <div className="scheme-row"><span>Final</span><b>50</b></div>
          <div className="scheme-row"><span>Mid</span><b>30</b></div>
          <div className="scheme-row"><span>Quiz best-3</span><b>9</b></div>
          <div className="scheme-row"><span>CEP</span><b>7</b></div>
          <div className="scheme-row"><span>Assignment best-1</span><b>4</b></div>
          <div className="scheme-row total"><span>Total</span><b>100</b></div>
        </div>
        <div className="side-foot">
          <div>{source}</div>
          <div>{students.length} students · Instructor: Dr Aqeel Ur Rehman</div>
        </div>
      </aside>

      <div className="main-wrap">
      <header className="topbar">
        <div className="topbar-title">
          <div className="brand-badge mini">NA</div>
          <div>
            <div className="page-title">{viewTitle}</div>
            <div className="page-sub">Numerical Analysis · MT241T · BSEE 2025</div>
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
  const bands = useMemo(() => [
    { name: '90–100', lo: 90, hi: 101 },
    { name: '80–90', lo: 80, hi: 90 },
    { name: '70–80', lo: 70, hi: 80 },
    { name: '60–70', lo: 60, hi: 70 },
    { name: '50–60', lo: 50, hi: 60 },
    { name: 'Below 50', lo: -Infinity, hi: 50 },
  ].map((b) => ({
    name: b.name,
    value: students.filter((s) => s.total != null && s.total >= b.lo && s.total < b.hi).length,
  })).filter((b) => b.value > 0), [students])
  const quizTrend = [
    { name: 'Quiz 1', avg: avg.quiz1 }, { name: 'Quiz 2', avg: avg.quiz2 },
    { name: 'Quiz 3', avg: avg.quiz3 }, { name: 'Quiz 4*', avg: avg.quiz4 },
    { name: 'Quiz 5', avg: avg.quiz5 }, { name: 'Quiz 6', avg: avg.quiz6 },
  ].filter((q) => q.avg != null)
  const scatter = students
    .filter((s) => s.midTotal != null && s.final != null)
    .map((s) => ({ x: s.midTotal, y: s.final, name: s.name, roll: s.roll, total: s.total }))
  const eightyPlus = students.filter((s) => s.total >= 80).length
  const passed = students.filter((s) => s.total >= 50).length
  const histSpark = hist.map((h) => h.count)

  return (
    <div>
      <ClassCurve list={byTotal} avg={avg.total} passed={passed} eightyPlus={eightyPlus} openStudent={openStudent} />

      <div className="grid stats">
        <StatCard icon="users" label="Students" value={students.length} sub="BSEE 2025" />
        <StatCard icon="chart" label="Class Average Total" value={`${fmt(avg.total)} / 100`} sub="Aggregate + Final" spark={histSpark} />
        <StatCard icon="trophy" label="Highest" value={`${fmt(top[0]?.total)} / 100`} sub={top[0] ? `${top[0].name} (${top[0].roll})` : ''} />
        <StatCard icon="target" label="Lowest" value={`${fmt(bottom[0]?.total)} / 100`} sub={bottom[0] ? `${bottom[0].name} (${bottom[0].roll})` : ''} />
        <StatCard icon="book" label="Average Aggregate" value={`${fmt(avg.aggregate)} / 50`} sub="Pre-finals" spark={quizTrend.map((q) => q.avg)} />
        <StatCard icon="pen" label="Average Final" value={`${fmt(avg.final)} / 50`} sub={`${students.filter((s) => s.final != null).length} finals entered`} />
        <StatCard icon="chart" label="Average Mid" value={`${fmt(avg.mid)} / 30`} sub={`${fmt(pct(avg.mid, 30), 0)}%`} />
        <StatCard icon="award" label="Average Quiz (9%)" value={`${fmt(avg.quizWeight)} / 9`} sub="Best 3 of Quiz 1, 2, 3, 5" spark={quizTrend.map((q) => q.avg)} />
      </div>

      <div className="grid two">
        <div className="card">
          <h3>Total Marks Distribution</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={hist}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="range" interval={0} angle={-35} textAnchor="end" height={52} tick={{ fontSize: 10, fill: 'var(--muted)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <Tooltip />
              <Bar dataKey="count" name="Students" fill="var(--accent2)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h3>Marks Bands (Total / 100)</h3>
          <ResponsiveContainer width="100%" height={285}>
            <PieChart margin={{ top: 16, right: 24, bottom: 4, left: 24 }}>
              <Pie data={bands} dataKey="value" nameKey="name" innerRadius={46} outerRadius={76} paddingAngle={2} label>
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
            <XAxis dataKey="name" interval={0} angle={-28} textAnchor="end" height={54} tick={{ fontSize: 10, fill: 'var(--muted)' }} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
            <Tooltip formatter={(v) => [`${fmt(v, 1)}%`, 'Class average']} />
            <Bar dataKey="avg" name="Class average %" fill="var(--accent)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid two">
        <div className="card">
          <h3>Quiz Performance Trend (class average %)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={quizTrend} margin={{ top: 8, right: 18, bottom: 4, left: 0 }}>
              <defs>
                <linearGradient id="quizFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent2)" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="var(--accent2)" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" interval={0} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <Tooltip formatter={(v) => [`${fmt(v, 1)}%`, 'Class average']} />
              <Area type="monotone" dataKey="avg" name="Class average %" stroke="var(--accent2)"
                strokeWidth={2.5} fill="url(#quizFill)" dot={{ r: 3.5 }} />
            </AreaChart>
          </ResponsiveContainer>
          <p className="hint">* Quiz 4 is ungraded — shown for trend only, not counted in the best-3.</p>
        </div>
        <div className="card">
          <h3>Mid vs Final (each dot = one student)</h3>
          <ResponsiveContainer width="100%" height={250}>
            <ScatterChart margin={{ top: 8, right: 14, bottom: 4, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis type="number" dataKey="x" name="Mid" domain={[0, 30]}
                label={{ value: 'Mid / 30', position: 'insideBottom', offset: -2, fill: 'var(--muted)', fontSize: 11 }}
                tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <YAxis type="number" dataKey="y" name="Final" domain={[0, 50]}
                tick={{ fontSize: 11, fill: 'var(--muted)' }} />
              <ZAxis range={[70, 70]} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }}
                formatter={(v, name) => [fmt(v), name]}
                labelFormatter={() => ''}
                content={({ active, payload }) => active && payload?.length ? (
                  <div className="chart-tip">
                    <b>{payload[0].payload.name}</b> ({payload[0].payload.roll})<br />
                    Mid {fmt(payload[0].payload.x)} / 30 · Final {fmt(payload[0].payload.y)} / 50<br />
                    Total {fmt(payload[0].payload.total)} / 100
                  </div>
                ) : null} />
              <Scatter data={scatter} fill="var(--accent2)" fillOpacity={0.75} />
            </ScatterChart>
          </ResponsiveContainer>
          <p className="hint">{scatter.length} students with both Mid and Final entered.</p>
        </div>
      </div>

      <div className="grid two">
        <Leaderboard title="Top 10" list={top} openStudent={openStudent} medals />
        <Leaderboard title="Bottom 10" list={bottom} openStudent={openStudent} />
      </div>
    </div>
  )
}

function ClassCurve({ list, avg, passed, eightyPlus, openStudent }) {
  const [hover, setHover] = useState(null)
  const curve = [...list].reverse()
  const tone = (t) => (t >= 80 ? 'hi' : t >= 50 ? 'mid' : 'lo')
  return (
    <section className="curve" aria-label="Class curve">
      <div className="curve-head">
        <div>
          <div className="curve-num">{fmt(avg)}</div>
          <div className="curve-cap">class average out of 100</div>
        </div>
        <div className="curve-read" aria-live="polite">
          {hover ? (
            <><b>{hover.name}</b><span>{hover.roll}, rank {hover.rank}, {fmt(hover.total)} marks</span></>
          ) : (
            <><b>The whole class, lowest to highest</b><span>Point at a bar to read it. Select it to open the student.</span></>
          )}
        </div>
      </div>
      <div className="curve-plot" onMouseLeave={() => setHover(null)}>
        {avg != null && <div className="curve-avg" style={{ bottom: `${avg}%` }}><span>average</span></div>}
        {curve.map((s) => (
          <button key={s.roll} className={`curve-bar ${tone(s.total)}`}
            style={{ height: `${Math.max(1.5, s.total ?? 0)}%` }}
            aria-label={`${s.name}, ${fmt(s.total)} out of 100`}
            onMouseEnter={() => setHover(s)} onFocus={() => setHover(s)}
            onClick={() => openStudent(s.roll)} />
        ))}
      </div>
      <div className="curve-legend">
        <span><i className="hi" />{eightyPlus} at 80 or above</span>
        <span><i className="mid" />{passed - eightyPlus} from 50 to 80</span>
        <span><i className="lo" />{list.length - passed} below 50</span>
      </div>
    </section>
  )
}

function Leaderboard({ title, list, openStudent, medals }) {
  return (
    <div className="card">
      <h3>{title}</h3>
      <div className="leader">
        {list.map((s, i) => (
          <button key={s.roll} className="leader-row" onClick={() => openStudent(s.roll)}>
            <span className={medals && i < 3 ? `rank medal m${i + 1}` : 'rank'}>{medals && i < 3 ? i + 1 : `#${s.rank}`}</span>
            <span className="leader-name">{s.name}<small>{s.roll}</small></span>
            <Bar01 value={s.total} />
            <span className="leader-score"><b>{fmt(s.total)}</b></span>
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
    ['final', 'Final /50'], ['total', 'Total /100'],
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
              <XAxis dataKey="name" interval={0} angle={-28} textAnchor="end" height={54} tick={{ fontSize: 10, fill: 'var(--muted)' }} />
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
          <h3>Total Projection</h3>
          <p className="hint">Slide the expected final marks to see the projected total.</p>
          <div className="slider-row">
            <input type="range" min="0" max="50" step="0.5" value={expectedFinal}
              onChange={(e) => setExpectedFinal(e.target.value)} />
            <b>{fmt(Number(expectedFinal), 1)} / 50</b>
          </div>
          <div className="projection">
            Projected total: <b>{fmt(projected)} / 100</b>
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
                    <td>{target}</td>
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
    ['Total / 100', a.total, b.total],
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
              <XAxis dataKey="name" interval={0} angle={-28} textAnchor="end" height={54} tick={{ fontSize: 10, fill: 'var(--muted)' }} />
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
          <div className="table-scroll">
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
                style={{ background: t.accent2 }}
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
          Edit any mark below — totals, aggregate and rank recalculate instantly across the whole dashboard.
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
                <th>Aggregate /50</th><th>Final /50</th><th>Total /100</th><th>Rank</th>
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
