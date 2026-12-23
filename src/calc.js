export const COLS=['Quiz 1','Quiz 2','Quiz 3','Quiz 4 (ungraded)','Quiz 5','Quiz 6','Quiz 7','Assignment 1','Assignment 2','Assignment 3','Mid Q1','Mid Q2','Mid Q3','Mid Q4','Mid Q5','CEP presentation','Final Q1','Final Q2','Final Q3','Final Q4','Final Q5']
export const MAX=[10,15,15,15,15,10,null,50,30,null,6,6,6,6,6,7,10,10,10,10,10]
const sum=a=>a.reduce((x,y)=>x+(y||0),0), r=n=>Math.round(n*100)/100
export function calc(m){
 const q=[0,1,2,4].map(i=>(m[i]||0)/MAX[i])
 const quiz=r(3*(sum(q)-Math.min(...q))), asg=r(4*Math.max((m[7]||0)/50,(m[8]||0)/30))
 const mid=r(sum(m.slice(10,15))), cep=m[15]||0, fin=r(sum(m.slice(16,21)))
 return {quiz,asg,mid,cep,fin,total:r(quiz+asg+mid+cep+fin)}
}
export const PARTS=[['quiz','Quizzes',9],['asg','Assignments',4],['mid','Mid term',30],['cep','CEP',7],['fin','Final',50]]
