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
    rows.push(...data.map(t=>({...t,space:1,date:t.date??'',who:relative(t.who,seat)})))
    if(data.length<500)return rows
  }
}
export async function writeTask(t:any,seat:number,remove=false){
  const {id,title,note,date,done,star,who,revision}=t
  const fields={title,note,date:date||null,done,star,who:relative(who,seat)}
  const table=db!.from('tandem_tasks')
  const query=revision ? (remove?table.delete():table.update(fields)).eq('id',id).eq('revision',revision)
    : table.insert({id,...fields})
  const {data,error}=await query.select('id')
  if(error)throw error
  return data.length===1
}
