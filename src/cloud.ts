import {createClient} from '@supabase/supabase-js'
import {project,key} from './settings'

export const db = project && key ? createClient(project,key,{
  auth:{storageKey:'tandem.auth',storage:window.sessionStorage,persistSession:true,detectSessionInUrl:false}
}) : null

export function relative(who:number,seat:number){
  return seat===1 && who!==2 ? 1-who : who
}
export async function readTasks(seat:number){
  const rows=[]
  for(let start=0;;start+=500){
    const {data,error}=await db!.from('tandem_tasks').select('*').order('id').range(start,start+499)
    if(error) throw error
    rows.push(...data.map(t=>({...t,date:t.date??'',who:t.space===1?relative(t.who,seat):0})))
    if(data.length<500)return rows
  }
}
function fieldsFor(t,seat:number){
  const {title,note,date,done,star,who,space}=t
  return {title,note,date:date||null,done,star,space,who:space===1?relative(who,seat):seat}
}

export async function startTasks(account:string,seat:number,examples:any[]){
  const key='tandem.private.'+account
  const previous=localStorage.getItem(key+'.uploaded')?null:JSON.parse(localStorage.getItem(key)??'null')
  // Only send built-in examples to the shared seed function, never private titles or notes.
  const seeds=examples.flatMap(t=>{
    const old=previous?.find(item=>item.id===t.id)
    if(previous&&!old&&t.space!==1)return []
    return [fieldsFor(old?{...t,date:old.date,done:old.done,star:old.star}:t,seat)]
  })
  const {error}=await db!.rpc('tandem_start',{examples:seeds})
  if(error)throw error
  if(previous){
    await importTasks(previous,seat)
    localStorage.setItem(key+'.uploaded','yes')
  }
}

export async function importTasks(tasks:any[],seat:number){
  const rows=tasks.filter(t=>!t.id.startsWith('demo')).map(t=>({
    id:t.id,...fieldsFor({...t,space:t.space===2?2:0},seat)
  }))
  if(!rows.length)return
  const {error}=await db!.from('tandem_tasks').upsert(rows,{onConflict:'id',ignoreDuplicates:true})
  if(error)throw error
}

export async function clearSamples(){
  const {error}=await db!.from('tandem_tasks').delete().eq('sample',true)
  if(error)throw error
}

export async function writeTask(t:any,seat:number,remove=false){
  const {id,revision}=t
  const fields={...fieldsFor(t,seat),sample:!!t.sample}
  const table=db!.from('tandem_tasks')
  const query=revision ? (remove?table.delete():table.update(fields)).eq('id',id).eq('revision',revision)
    : table.insert({id,...fields})
  const {data,error}=await query.select('id')
  if(error)throw error
  return data.length===1
}
