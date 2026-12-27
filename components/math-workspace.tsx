'use client'

import { useMemo, useState } from 'react'
import { Activity, Calculator, ChartNoAxesCombined, Sigma } from 'lucide-react'

type Operation = 'differentiate' | 'integrate' | 'solve' | 'simplify' | 'graph' | 'fit'
type MathResponse = {
  type?: string
  error?: string
  expression?: string
  latex?: string
  operation?: string
  points?: Array<[number, number | null]>
  working?: string[]
  solutions?: string[]
  r_squared?: number
  degree?: number
  numeric?: number
  note?: string
  [key: string]: unknown
}

const labels: Record<Operation, string> = {
  differentiate: 'Differentiate',
  integrate: 'Integrate',
  solve: 'Solve equation',
  simplify: 'Simplify',
  graph: 'Plot graph',
  fit: 'Fit equation to points',
}

function Plot({ points }: { points: Array<[number, number | null]> }) {
  const valid = points.filter((point): point is [number, number] => point[1] !== null && Number.isFinite(point[1]))
  const bounds = useMemo(() => {
    if (!valid.length) return null
    const xs = valid.map(point => point[0])
    const ys = valid.map(point => point[1])
    const xMin = Math.min(...xs), xMax = Math.max(...xs)
    let yMin = Math.min(...ys), yMax = Math.max(...ys)
    if (yMin === yMax) { yMin -= 1; yMax += 1 }
    const pad = (yMax - yMin) * .08
    return { xMin, xMax, yMin: yMin - pad, yMax: yMax + pad }
  }, [valid])
  if (!bounds) return <div className="math-empty-plot">No finite samples in this range.</div>
  const x = (value: number) => 44 + ((value - bounds.xMin) / (bounds.xMax - bounds.xMin)) * 720
  const y = (value: number) => 18 + ((bounds.yMax - value) / (bounds.yMax - bounds.yMin)) * 300
  let path = ''
  let drawing = false
  for (const [px, py] of points) {
    if (py === null || !Number.isFinite(py)) { drawing = false; continue }
    path += `${drawing ? 'L' : 'M'} ${x(px).toFixed(2)} ${y(py).toFixed(2)} `
    drawing = true
  }
  const axisX = bounds.xMin <= 0 && bounds.xMax >= 0 ? x(0) : null
  const axisY = bounds.yMin <= 0 && bounds.yMax >= 0 ? y(0) : null
  return <div className="math-plot-wrap">
    <svg viewBox="0 0 800 350" role="img" aria-label="Function graph">
      <defs><pattern id="math-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="1"/></pattern></defs>
      <rect x="44" y="18" width="720" height="300" fill="url(#math-grid)"/>
      {axisX !== null && <line x1={axisX} x2={axisX} y1="18" y2="318" stroke="rgba(220,220,220,.55)" strokeWidth="1.2"/>}
      {axisY !== null && <line x1="44" x2="764" y1={axisY} y2={axisY} stroke="rgba(220,220,220,.55)" strokeWidth="1.2"/>}
      <path d={path} fill="none" stroke="#c5b79d" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>
      <text x="44" y="340" fill="#8b9197" fontSize="11">{bounds.xMin.toFixed(2)}</text>
      <text x="764" y="340" fill="#8b9197" fontSize="11" textAnchor="end">{bounds.xMax.toFixed(2)}</text>
      <text x="38" y="24" fill="#8b9197" fontSize="11" textAnchor="end">{bounds.yMax.toFixed(2)}</text>
      <text x="38" y="318" fill="#8b9197" fontSize="11" textAnchor="end">{bounds.yMin.toFixed(2)}</text>
    </svg>
    <div className="math-plot-foot"><span>{valid.length} finite samples</span><span>Numerical plot · CPU</span></div>
  </div>
}

export function MathWorkspace() {
  const [operation, setOperation] = useState<Operation>('graph')
  const [expression, setExpression] = useState('x^2 - 4')
  const [variable, setVariable] = useState('x')
  const [xMin, setXMin] = useState('-5')
  const [xMax, setXMax] = useState('5')
  const [degree, setDegree] = useState('1')
  const [pointsText, setPointsText] = useState('[[0, 1], [1, 3], [2, 5]]')
  const [result, setResult] = useState<MathResponse | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async () => {
    if (busy || (operation !== 'fit' && !expression.trim())) return
    setBusy(true); setError(''); setResult(null)
    try {
      let payload: Record<string, unknown> = { expression: expression.trim(), variable }
      if (operation === 'solve') payload = { equation: expression.trim(), variable }
      if (operation === 'graph') payload = { expression: expression.trim().replace(/^y\s*=\s*/i, ''), x_min: Number(xMin), x_max: Number(xMax), samples: 301 }
      if (operation === 'fit') {
        let points: unknown
        try { points = JSON.parse(pointsText) } catch { throw new Error('Enter coordinate data as JSON, e.g. [[0,1],[1,3],[2,5]].') }
        payload = { points, degree: Number(degree) }
      }
      const response = await fetch('/api/friday/math', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation, payload }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'Mathematics request failed.')
      setResult(data as MathResponse)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Mathematics request failed.')
    } finally { setBusy(false) }
  }

  const needsExpression = operation !== 'fit'
  return <div className="view-stack math-workspace">
    <div className="page-heading"><div><p className="eyebrow">DETERMINISTIC SYMBOLIC ENGINE</p><h1>Mathematics <em>& analysis.</em></h1><p>Derive, solve, simplify, fit equations and plot functions without a model call.</p></div><div className="math-heading-mark"><Sigma size={27}/></div></div>
    <div className="math-layout">
      <section className="glass-panel math-controls">
        <div className="section-head"><div><p className="eyebrow">OPERATION</p><h2>Choose a method</h2></div><Calculator size={19}/></div>
        <div className="math-operation-grid">{(Object.keys(labels) as Operation[]).map(key=><button key={key} className={'math-operation '+(operation===key?'math-operation-active':'')} onClick={()=>{setOperation(key);setResult(null);setError('')}}>{key==='graph'?<ChartNoAxesCombined size={15}/>:<Sigma size={15}/>}<span>{labels[key]}</span></button>)}</div>
        {needsExpression&&<label className="math-field"><span>{operation==='solve'?'Equation':'Expression'}</span><input value={expression} onChange={event=>setExpression(event.target.value)} placeholder={operation==='solve'?'x^2 - 5*x + 6 = 0':'e.g. x^3 + 2*x^2 - 5*x'}/></label>}
        {(operation==='differentiate'||operation==='integrate'||operation==='solve')&&<label className="math-field"><span>Variable</span><input value={variable} onChange={event=>setVariable(event.target.value)} maxLength={1}/></label>}
        {operation==='graph'&&<div className="math-range-fields"><label className="math-field"><span>X minimum</span><input type="number" value={xMin} onChange={event=>setXMin(event.target.value)}/></label><label className="math-field"><span>X maximum</span><input type="number" value={xMax} onChange={event=>setXMax(event.target.value)}/></label></div>}
        {operation==='fit'&&<><label className="math-field"><span>Coordinate pairs (JSON)</span><textarea value={pointsText} onChange={event=>setPointsText(event.target.value)} rows={4}/></label><label className="math-field"><span>Polynomial degree (1–3)</span><select value={degree} onChange={event=>setDegree(event.target.value)}><option value="1">Linear</option><option value="2">Quadratic</option><option value="3">Cubic</option></select></label></>}
        <button className="math-run-button" onClick={()=>void run()} disabled={busy||!needsExpression&&!pointsText.trim()}>{busy?<Activity size={15} className="spin"/>:<Calculator size={15}/>} {busy?'Calculating…':'Run calculation'}</button>
        {error&&<p className="math-error">{error}</p>}
        <p className="math-safety-note">Input is parsed through a restricted expression grammar. Arbitrary Python is never executed.</p>
      </section>
      <section className="glass-panel math-results">
        <div className="section-head"><div><p className="eyebrow">RESULT & WORKING</p><h2>Analysis output</h2></div><span className="math-engine-tag">SYMPY ENGINE</span></div>
        {!result&&!error&&<div className="math-placeholder"><Sigma size={35}/><p>Choose an operation and run it to see the result here.</p></div>}
        {result&&<>
          {operation==='graph'&&Array.isArray(result.points)&&<Plot points={result.points as Array<[number,number|null]>}/>}
          {typeof result.expression==='string'&&<div className="math-answer"><span>{operation==='graph'?'FUNCTION':'RESULT'}</span><strong>{operation==='graph'?'y = ':''}{result.expression}</strong>{typeof result.latex==='string'&&<small>{result.latex}</small>}</div>}
          {Array.isArray(result.solutions)&&<div className="math-answer"><span>SOLUTIONS</span><strong>{result.solutions.length?result.solutions.join('  ·  '):'No solutions found'}</strong></div>}
          {typeof result.r_squared==='number'&&<div className="math-stat-row"><div><span>R²</span><strong>{result.r_squared.toFixed(5)}</strong></div><div><span>DEGREE</span><strong>{String(result.degree)}</strong></div></div>}
          {typeof result.numeric==='number'&&<div className="math-answer"><span>NUMERICAL VALUE</span><strong>{result.numeric}</strong></div>}
          {Array.isArray(result.working)&&<div className="math-working"><span>WORKING</span>{result.working.map((line,index)=><p key={index}><i>{String(index+1).padStart(2,'0')}</i>{line}</p>)}</div>}
          {typeof result.note==='string'&&<p className="math-safety-note">{result.note}</p>}
        </>}
      </section>
    </div>
  </div>
}
