import {calc,PARTS,COLS} from '../src/calc.js'
const URL_=process.env.KV_REST_API_URL||process.env.UPSTASH_REDIS_REST_URL
const TOKEN=process.env.KV_REST_API_TOKEN||process.env.UPSTASH_REDIS_REST_TOKEN
async function redis(...cmd){
 const r=await fetch(URL_,{method:'POST',headers:{Authorization:`Bearer ${TOKEN}`},body:JSON.stringify(cmd)})
 const j=await r.json(); if(j.error) throw Error(j.error); return j.result
}
const avg=a=>a.length?Math.round(a.reduce((x,y)=>x+y,0)/a.length*100)/100:0
export default async function handler(req,res){
 try{
  if(req.method!=='POST') return res.status(405).end()
  const {action,roll,email,password,students}=req.body||{}
  const all=JSON.parse(await redis('GET','marks')||'[]')
  if(action==='student'){
   const s=all.find(x=>x.id===String(roll).trim().toUpperCase())
   if(!s) return res.status(404).json({error:'No student found with that roll number.'})
   const c=all.map(x=>calc(x.m)), me=calc(s.m), totals=c.map(x=>x.total)
   return res.json({student:s,stats:{count:all.length,totals,rank:totals.filter(t=>t>me.total).length+1,
    avg:avg(totals),top:Math.max(...totals),
    parts:Object.fromEntries(PARTS.map(([k])=>[k,avg(c.map(x=>x[k]))])),
    cols:COLS.map((_,i)=>avg(all.map(x=>x.m[i]).filter(v=>v!=null)))}})
  }
  const ip=String(req.headers['x-forwarded-for']||'').split(',')[0], key='fail:'+ip
  if(+(await redis('GET',key))>=8) return res.status(429).json({error:'Too many attempts. Try again in 15 minutes.'})
  const emails=(process.env.ADMIN_EMAILS||'').toLowerCase().split(',').map(e=>e.trim())
  if(!process.env.ADMIN_PASSWORD||password!==process.env.ADMIN_PASSWORD||!emails.includes(String(email).trim().toLowerCase())){
   await redis('INCR',key); await redis('EXPIRE',key,900)
   return res.status(401).json({error:'Wrong email or password.'})
  }
  if(action==='save'){
   if(!Array.isArray(students)||!students.every(s=>s.id&&Array.isArray(s.m))) return res.status(400).json({error:'Invalid data.'})
   await redis('SET','marks',JSON.stringify(students)); return res.json({ok:true})
  }
  res.json({students:all})
 }catch(e){res.status(500).json({error:'Server error. Check that the Redis database is connected.'})}
}
