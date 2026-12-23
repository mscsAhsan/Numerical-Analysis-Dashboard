import {useState,useEffect} from 'react'
import {COLS,MAX,PARTS,calc} from './calc'
const api=async body=>{const r=await fetch('/api/marks',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json().catch(()=>({error:'Server not reachable.'}));if(!r.ok||j.error)throw Error(j.error||'Request failed.');return j}
const ACCENTS=['#5eead4','#a78bfa','#fbbf24','#fb7185','#60a5fa']
const load=()=>{try{return JSON.parse(localStorage.getItem('prefs'))||{}}catch{return {}}}

const Bar=({label,value,max,avg})=><div className="bar"><div><span>{label}</span><b>{value??'–'}{max&&` / ${max}`}</b></div><div className="track"><i style={{width:`${Math.min(100,(value||0)/(max||1)*100)}%`}}/>{avg!=null&&max&&<em style={{left:`${Math.min(100,avg/max*100)}%`}} title={'Class average '+avg}/>}</div></div>

function Student({prefs}){
 const [roll,setRoll]=useState(''),[data,setData]=useState(),[msg,setMsg]=useState('')
 const search=async e=>{e.preventDefault();setMsg('Searching…');try{setData(await api({action:'student',roll}));setMsg('')}catch(x){setData();setMsg(x.message)}}
 const s=data?.student,st=data?.stats,c=s&&calc(s.m)
 const bins=Array(10).fill(0);st?.totals.forEach(t=>bins[Math.min(9,Math.floor(t/10))]++)
 return <>
  <form className="search glass" onSubmit={search}><input value={roll} onChange={e=>setRoll(e.target.value)} placeholder="Roll number, e.g. BSEE25001" aria-label="Roll number" required/><button>Show marks</button></form>
  <p role="status">{msg}</p>
  {s&&<>
   <section className="glass hero">
    <div className="ring" style={{'--p':c.total}}><span><b>{c.total}</b>out of 100</span></div>
    <div><h2>{s.name}</h2><p>{s.id}</p>
     <div className="stats">{[['Rank',`${st.rank} of ${st.count}`],['Class average',st.avg],['Highest',st.top],['Ahead of',Math.round(st.totals.filter(t=>t<c.total).length/st.count*100)+'% of class']].map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
     <button className="ghost noprint" onClick={()=>print()}>Save as PDF</button></div>
   </section>
   <div className="grid">
    <section className="glass"><h3>Score by part</h3>{PARTS.map(([k,l,m])=><Bar key={k} label={l} value={c[k]} max={m} avg={prefs.avg?st.parts[k]:null}/>)}</section>
    {prefs.chart&&<section className="glass"><h3>Class score spread</h3><div className="hist">{bins.map((n,i)=><div key={i} className={Math.min(9,Math.floor(c.total/10))===i?'me':''}><small>{n}</small><i style={{height:`${n/Math.max(...bins)*100}%`}}/><small>{i*10}</small></div>)}</div><p>The highlighted column is your score range.</p></section>}
    {prefs.detail&&<section className="glass wide"><h3>Every assessment</h3><div className="grid">{COLS.map((l,i)=>(MAX[i]&&<Bar key={l} label={l} value={s.m[i]} max={MAX[i]} avg={prefs.avg?st.cols[i]:null}/>))}</div></section>}
   </div></>}
 </>
}

function Admin(){
 const [auth,setAuth]=useState({email:'',password:''}),[list,setList]=useState(),[sel,setSel]=useState(),[q,setQ]=useState(''),[msg,setMsg]=useState(''),[dirty,setDirty]=useState(false)
 useEffect(()=>{const w=e=>{if(dirty)e.preventDefault()};addEventListener('beforeunload',w);return()=>removeEventListener('beforeunload',w)},[dirty])
 const run=async f=>{try{await f()}catch(x){setMsg(x.message)}}
 const login=e=>{e.preventDefault();run(async()=>{setList((await api({...auth,action:'all'})).students);setMsg('')})}
 const change=l=>{setList(l);setDirty(true);setMsg('Unsaved changes')}
 const save=()=>run(async()=>{setMsg('Saving…');await api({...auth,action:'save',students:list});setDirty(false);setMsg('Saved')})
 const importFile=e=>run(async()=>{const f=e.target.files[0];if(!f)return;const d=JSON.parse(await f.text());if(!Array.isArray(d))throw Error('Choose marks-import.json.');change(d);setSel()})
 const csv=()=>{const rows=[['Roll','Name',...COLS,'Total'],...list.map(s=>[s.id,s.name,...s.m.map(v=>v??''),calc(s.m).total])];const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join()).join('\n')]));a.download='marks.csv';a.click()}
 const add=()=>{const id=prompt('New roll number')?.trim().toUpperCase();if(!id||list.some(s=>s.id===id))return;change([...list,{id,name:'New student',m:Array(21).fill(null)}]);setSel(id)}
 const edit=patch=>change(list.map(s=>s.id===sel?{...s,...patch}:s))
 if(!list)return <form className="glass login" onSubmit={login}><h2>Instructor sign in</h2>{['email','password'].map(k=><input key={k} type={k} placeholder={k==='email'?'Email':'Password'} required value={auth[k]} onChange={e=>setAuth({...auth,[k]:e.target.value})}/>)}<button>Sign in</button><p role="alert">{msg}</p></form>
 const s=list.find(x=>x.id===sel)
 return <>
  <section className="glass tools"><button onClick={save} disabled={!dirty}>Save changes</button><button className="ghost" onClick={add}>Add student</button><label className="ghost btn">Import marks<input type="file" accept=".json" hidden onChange={importFile}/></label><button className="ghost" onClick={csv}>Download CSV</button><span role="status">{msg}</span></section>
  <div className="admin">
   <section className="glass"><input placeholder="Find name or roll number" value={q} onChange={e=>setQ(e.target.value)}/><div className="list">{list.filter(x=>(x.id+x.name).toLowerCase().includes(q.toLowerCase())).map(x=><button key={x.id} className={x.id===sel?'row on':'row'} onClick={()=>setSel(x.id)}><span>{x.name}<small>{x.id}</small></span><b>{calc(x.m).total}</b></button>)}</div></section>
   <section className="glass">{s?<><input value={s.name} aria-label="Name" onChange={e=>edit({name:e.target.value})}/><h3>{s.id}: total {calc(s.m).total}</h3><div className="fields">{COLS.map((l,i)=><label key={l}>{l}{MAX[i]&&` (/${MAX[i]})`}<input type="number" inputMode="decimal" min="0" max={MAX[i]??undefined} step="0.25" value={s.m[i]??''} onChange={e=>{const v=e.target.value===''?null:Math.max(0,Math.min(+e.target.value,MAX[i]??1000));edit({m:s.m.map((o,j)=>j===i?v:o)})}}/></label>)}</div><button className="ghost" onClick={()=>{if(confirm('Delete this student?')){change(list.filter(x=>x.id!==sel));setSel()}}}>Delete student</button></>:<p>{list.length?'Select a student to edit marks.':'No marks yet. Choose Import marks, then Save changes.'}</p>}</section>
  </div></>
}

export default function App(){
 const [tab,setTab]=useState('student'),[open,setOpen]=useState(false)
 const [prefs,setPrefs]=useState({accent:ACCENTS[0],light:false,chart:true,detail:true,avg:true,...load()})
 useEffect(()=>{document.body.className=prefs.light?'light':'';document.body.style.setProperty('--a',prefs.accent);try{localStorage.setItem('prefs',JSON.stringify(prefs))}catch{}},[prefs])
 const set=p=>setPrefs({...prefs,...p})
 return <main>
  <header><div><h1>Numerical Analysis</h1><p>Dr. Aqeel ur Rehman</p></div><nav>{[['student','Student'],['admin','Instructor']].map(([k,l])=><button key={k} className={tab===k?'':'ghost'} onClick={()=>setTab(k)}>{l}</button>)}<button className="ghost" onClick={()=>setOpen(!open)}>Customize</button></nav></header>
  {open&&<section className="glass tools">{ACCENTS.map(a=><button key={a} aria-label={'Accent '+a} className="dot" style={{background:a,outline:prefs.accent===a?'2px solid':0}} onClick={()=>set({accent:a})}/>)}{[['light','Light mode'],['chart','Score spread'],['detail','All assessments'],['avg','Class average marker']].map(([k,l])=><label key={k}><input type="checkbox" checked={prefs[k]} onChange={e=>set({[k]:e.target.checked})}/> {l}</label>)}</section>}
  <div hidden={tab!=='student'}><Student prefs={prefs}/></div>
  <div hidden={tab!=='admin'}><Admin/></div>
 </main>
}
