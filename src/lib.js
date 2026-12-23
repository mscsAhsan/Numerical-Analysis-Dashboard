export const MAX = {
  quiz1: 10, quiz2: 15, quiz3: 15, quiz4: 15, quiz5: 15, quiz6: 10,
  assignment1: 50, assignment2: 30, midQ: 6, midTotal: 30, cep: 7,
  finalQ: 10, aggregate: 50, final: 50, quizWeight: 9, assignmentWeight: 4, total: 100,
}

// Letter grading scale (total / 100)
export const GRADE_SCALE = [
  [90, 'A+'], [85, 'A'], [80, 'B+'], [75, 'B'], [70, 'C+'],
  [65, 'C'], [60, 'D+'], [50, 'D'], [0, 'F'],
]
export function gradeOf(total) {
  if (total == null || Number.isNaN(total)) return '—'
  for (const [min, g] of GRADE_SCALE) if (total >= min) return g
  return 'F'
}

export const pct = (v, max) => (v == null || max == null ? null : (v / max) * 100)
export const fmt = (v, d = 2) => (v == null || Number.isNaN(v) ? '—' : Number(v).toFixed(d))
export const fmt0 = (v) => (v == null || Number.isNaN(v) ? '—' : String(Math.round(v)))

export function enrich(students) {
  const sorted = [...students].sort((a, b) => (b.total ?? -1) - (a.total ?? -1))
  const rankByRoll = {}
  sorted.forEach((s, i) => { rankByRoll[s.roll] = i + 1 })
  return students.map((s) => ({
    ...s,
    grade: gradeOf(s.total),
    rank: rankByRoll[s.roll],
    percentile: students.length > 1
      ? Math.round(((students.length - rankByRoll[s.roll]) / (students.length - 1)) * 100)
      : 100,
  }))
}

export function averages(students) {
  const avg = (fn) => {
    const vals = students.map(fn).filter((v) => v != null)
    return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
  }
  return {
    aggregate: avg((s) => s.aggregate),
    total: avg((s) => s.total),
    final: avg((s) => s.final),
    mid: avg((s) => s.midTotal),
    cep: avg((s) => s.cep),
    quizWeight: avg((s) => s.quizWeight),
    assignmentWeight: avg((s) => s.assignmentWeight),
    quiz1: avg((s) => pct(s.quiz1, MAX.quiz1)),
    quiz2: avg((s) => pct(s.quiz2, MAX.quiz2)),
    quiz3: avg((s) => pct(s.quiz3, MAX.quiz3)),
    quiz4: avg((s) => pct(s.quiz4, MAX.quiz4)),
    quiz6: avg((s) => pct(s.quiz6, MAX.quiz6)),
    quiz5: avg((s) => pct(s.quiz5, MAX.quiz5)),
    assignment1: avg((s) => pct(s.assignment1, MAX.assignment1)),
    assignment2: avg((s) => pct(s.assignment2, MAX.assignment2)),
  }
}

export function componentPercents(s) {
  return [
    { name: 'Quizzes', value: pct(s.quizWeight, MAX.quizWeight) },
    { name: 'Assignments', value: pct(s.assignmentWeight, MAX.assignmentWeight) },
    { name: 'Mid', value: pct(s.midTotal, MAX.midTotal) },
    { name: 'CEP', value: pct(s.cep, MAX.cep) },
    { name: 'Final', value: pct(s.final, MAX.final) },
  ]
}

export function parseCsvStudents(text) {
  const rows = []
  let row = [], cur = '', inQ = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQ) {
      if (c === '"' && text[i + 1] === '"') { cur += '"'; i++ }
      else if (c === '"') inQ = false
      else cur += c
    } else if (c === '"') inQ = true
    else if (c === ',') { row.push(cur); cur = '' }
    else if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = '' }
    else if (c !== '\r') cur += c
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row) }
  const num = (x) => {
    const v = parseFloat(String(x ?? '').trim())
    return Number.isNaN(v) ? null : v
  }
  const out = []
  for (const r of rows) {
    const roll = String(r[2] ?? '').trim()
    if (!/^BSEE\d+/i.test(roll)) continue
    const g = (i) => num(r[i])
    out.push({
      sr: g(0), name: String(r[1] ?? '').trim(), roll,
      quiz1: g(3), quiz2: g(4), quiz3: g(5), quiz4: g(6), quiz5: g(7), quiz6: g(8),
      assignment1: g(10), assignment2: g(11),
      midQ: [g(13), g(14), g(15), g(16), g(17)],
      midTotal: g(18), cep: g(19),
      finalQ: [g(20), g(21), g(22), g(23), g(24)],
      aggregate: g(25), final: g(26), quizWeight: g(27), assignmentWeight: g(28), total: g(29),
    })
  }
  return out
}

export function toCsv(students) {
  const head = ['Sr.#','Student Name','Enrollment ID','Quiz 1 /10','Quiz 2 /15','Quiz 3 /15','Quiz 4 (Ungraded) /15','Quiz 5 /15','Assignment 1 /50','Assignment 2 /30','Mid Total /30','CEP /7','Pre-Finals Aggregate /50','Final /50','Quizzes 9%','Assignments 4%','Total /100','Grade','Rank']
  const esc = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`
  const lines = students.map((s) => [
    s.sr, s.name, s.roll, s.quiz1, s.quiz2, s.quiz3, s.quiz4, s.quiz5,
    s.assignment1, s.assignment2, s.midTotal, s.cep, s.aggregate, s.final,
    s.quizWeight, s.assignmentWeight, s.total, gradeOf(s.total), s.rank,
  ].map(esc).join(','))
  return [head.map(esc).join(','), ...lines].join('\n')
}

// ---- Admin editing: recompute derived values from raw component marks ----
export const EDIT_FIELDS = [
  { key: 'quiz1', label: 'Quiz 1', max: 10 },
  { key: 'quiz2', label: 'Quiz 2', max: 15 },
  { key: 'quiz3', label: 'Quiz 3', max: 15 },
  { key: 'quiz4', label: 'Quiz 4 (ungraded)', max: 15 },
  { key: 'quiz5', label: 'Quiz 5', max: 15 },
  { key: 'quiz6', label: 'Quiz 6', max: 10 },
  { key: 'assignment1', label: 'Assignment 1', max: 50 },
  { key: 'assignment2', label: 'Assignment 2', max: 30 },
  { key: 'midQ0', label: 'Mid Q1', max: 6 },
  { key: 'midQ1', label: 'Mid Q2', max: 6 },
  { key: 'midQ2', label: 'Mid Q3', max: 6 },
  { key: 'midQ3', label: 'Mid Q4', max: 6 },
  { key: 'midQ4', label: 'Mid Q5', max: 6 },
  { key: 'cep', label: 'CEP', max: 7 },
  { key: 'finalQ0', label: 'Final Q1', max: 10 },
  { key: 'finalQ1', label: 'Final Q2', max: 10 },
  { key: 'finalQ2', label: 'Final Q3', max: 10 },
  { key: 'finalQ3', label: 'Final Q4', max: 10 },
  { key: 'finalQ4', label: 'Final Q5', max: 10 },
]

export function getField(s, key) {
  if (key.startsWith('midQ')) return s.midQ[Number(key.slice(4))]
  if (key.startsWith('finalQ')) return s.finalQ[Number(key.slice(6))]
  return s[key]
}

export function setField(s, key, value) {
  const out = { ...s, midQ: [...s.midQ], finalQ: [...s.finalQ] }
  if (key.startsWith('midQ')) out.midQ[Number(key.slice(4))] = value
  else if (key.startsWith('finalQ')) out.finalQ[Number(key.slice(6))] = value
  else out[key] = value
  return out
}

export function computeDerived(s) {
  const quizPcts = [
    [s.quiz1, MAX.quiz1], [s.quiz2, MAX.quiz2],
    [s.quiz3, MAX.quiz3], [s.quiz5, MAX.quiz5],
  ].filter(([v]) => v != null).map(([v, m]) => v / m).sort((a, b) => b - a).slice(0, 3)
  const quizWeight = quizPcts.reduce((a, p) => a + p * 3, 0)
  const assignmentWeight = (s.assignment1 == null && s.assignment2 == null)
    ? 0
    : Math.max((s.assignment1 ?? 0) / MAX.assignment1, (s.assignment2 ?? 0) / MAX.assignment2) * 4
  const midEntered = s.midQ.some((v) => v != null)
  const midTotal = midEntered
    ? s.midQ.reduce((a, v) => a + (v ?? 0), 0)
    : s.midTotal
  const aggregate = quizWeight + assignmentWeight + (midTotal ?? 0) + (s.cep ?? 0)
  const final = s.finalQ.some((v) => v != null)
    ? s.finalQ.reduce((a, v) => a + (v ?? 0), 0)
    : null
  const total = aggregate + (final ?? 0)
  return { ...s, quizWeight, assignmentWeight, midTotal, aggregate, final, total }
}

export function toFullCsv(students) {
  const head = ['Sr.#','Student Name','Enrollment ID','Quiz 1 /10','Quiz 2 /15','Quiz 3 /15','Quiz 4 (Ungraded) /15','Quiz 5 /15','Quiz 6 /10','Assignment 1 /50','Assignment 2 /30','Mid Q1 /6','Mid Q2 /6','Mid Q3 /6','Mid Q4 /6','Mid Q5 /6','Mid Total /30','CEP /7','Final Q1 /10','Final Q2 /10','Final Q3 /10','Final Q4 /10','Final Q5 /10','Pre-Finals Aggregate /50','Final /50','Quizzes 9%','Assignments 4%','Total /100','Grade','Rank']
  const esc = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`
  const r2 = (v) => (v == null ? '' : Math.round(v * 100) / 100)
  const lines = students.map((s) => [
    s.sr, s.name, s.roll, s.quiz1, s.quiz2, s.quiz3, s.quiz4, s.quiz5, s.quiz6,
    s.assignment1, s.assignment2, ...s.midQ, r2(s.midTotal), s.cep, ...s.finalQ,
    r2(s.aggregate), r2(s.final), r2(s.quizWeight), r2(s.assignmentWeight), r2(s.total), gradeOf(s.total), s.rank,
  ].map(esc).join(','))
  return [head.map(esc).join(','), ...lines].join('\n')
}
