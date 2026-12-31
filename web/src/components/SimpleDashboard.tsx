"use client";

import {useEffect, useState, type FormEvent} from "react";
import type {Session} from "@supabase/supabase-js";
import {getSupabase} from "@/lib/supabase/client";
import {calendarMonth, faithStats, remainingMonths, easternDate} from "@/lib/simple-dashboard.mjs";

type Debt = {name:string; balance:number|null; minimum:number|null; apr:number|null; due:string|null; note:string};
type Goal = {target:number; deadline:string; saved:number|null; note?:string};
type Payment = {date:string; amount:number; status:"posted"|"pending"};
type Briefing = {version:1; balanceDate:string; coverage:string; cash:number|null; investments:number|null; debts:Debt[]; goal:Goal|null; notes:string[]; loanPayments?:Payment[]};
type BriefingRow = {briefing_date:string; generated_at:string; payload:Briefing};
type Plan = {target:number; deadline:string; saved:number|null};
type FaithDay = {date:string; psalms_count:number; mahlet_status:"none"|"planned"|"attended"};
const money = (n:number|null|undefined) => typeof n==="number" && Number.isFinite(n) ? new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0}).format(n) : "Not confirmed";
const exact = (n:number|null|undefined) => typeof n==="number" && Number.isFinite(n) ? new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n) : "Not confirmed";
const dateLabel = (d:string) => new Date(d+"T12:00:00Z").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric",timeZone:"UTC"});
const START="2027-01-01", END="2027-12-31";
const emptyDay=(date:string):FaithDay=>({date,psalms_count:0,mahlet_status:"none"});

export function SimpleDashboard({session}:{session:Session}) {
  const [tab,setTab]=useState<"money"|"calendar">("money");
  return <div className="simple-os">
    <header className="simple-header"><div className="simple-brand">Life OS<span> / 2027</span></div>
      <nav aria-label="Dashboard navigation"><button aria-current={tab==="money"?"page":undefined} onClick={()=>setTab("money")}>Money</button><button aria-current={tab==="calendar"?"page":undefined} onClick={()=>setTab("calendar")}>Calendar</button></nav>
      <button className="simple-link" onClick={()=>void getSupabase().auth.signOut()}>Sign out</button>
    </header>
    <main className="simple-main">{tab==="money"?<Money userId={session.user.id}/>:<FaithCalendar userId={session.user.id}/>}</main>
  </div>;
}

function Money({userId}:{userId:string}) {
  const [row,setRow]=useState<BriefingRow|null>(null), [plan,setPlan]=useState<Plan|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(""),[refresh,setRefresh]=useState(0);
  const [editing,setEditing]=useState(false),[saving,setSaving]=useState(false),[draft,setDraft]=useState({target:"",saved:"",deadline:""}),[saveError,setSaveError]=useState("");
  useEffect(()=>{
    let active=true;setLoading(true);setError("");
    Promise.all([
      getSupabase().from("finance_briefings").select("briefing_date,generated_at,payload").eq("user_id",userId).order("briefing_date",{ascending:false}).limit(1).maybeSingle(),
      getSupabase().from("life_savings_plan").select("target,deadline,saved").eq("user_id",userId).maybeSingle()
    ]).then(([brief,goal])=>{
      if(!active)return;
      if(brief.error||goal.error)throw new Error("Couldn't load your dashboard.");
      setRow(brief.data?.payload?.version===1?brief.data as BriefingRow:null);
      setPlan(goal.data as Plan|null);setLoading(false);
    }).catch(()=>{if(active){setError("Couldn't load your dashboard. Your saved data is unchanged.");setLoading(false);}});
    return ()=>{active=false};
  },[userId,refresh]);
  const b=row?.payload, goal=plan??b?.goal??null;
  const openEditor=()=>{setDraft({target:String(goal?.target??""),saved:goal?.saved==null?"":String(goal.saved),deadline:goal?.deadline??""});setEditing(true);setSaveError("")};
  async function save(e:FormEvent){
    e.preventDefault();
    const target=Number(draft.target), saved=draft.saved.trim()===""?null:Number(draft.saved);
    if(!Number.isFinite(target)||target<=0||target>1e10||!draft.deadline||(saved!==null&&(!Number.isFinite(saved)||saved<0||saved>1e10))){setSaveError("Enter a valid goal, date and optional amount saved.");return;}
    setSaving(true);setSaveError("");
    const next={target,deadline:draft.deadline,saved};
    try{
      const {error}=await getSupabase().from("life_savings_plan").upsert({user_id:userId,...next,updated_at:new Date().toISOString()},{onConflict:"user_id"});
      if(error)throw error;
      setPlan(next);setEditing(false);
    }catch{setSaveError("Not saved. Try again.");}finally{setSaving(false);}
  }
  if(loading)return <div className="simple-card" role="status">Loading your money…</div>;
  if(error)return <div className="simple-card"><p role="alert">{error}</p><button className="simple-button" onClick={()=>setRefresh(n=>n+1)}>Retry</button></div>;
  const family=b?.debts.filter(d=>d.name.startsWith("Parent PLUS"))??[];
  const balance=family.length&&family.every(d=>d.balance!==null)?family.reduce((s,d)=>s+(d.balance??0),0):null;
  const minimum=family.length&&family.every(d=>d.minimum!==null)?family.reduce((s,d)=>s+(d.minimum??0),0):null;
  const loans=b?.debts.filter(d=>!d.name.startsWith("Parent PLUS")&&/student loan/i.test(d.name))??[];
  const month=easternDate().slice(0,7), payments=b?.loanPayments?.filter(p=>p.date.startsWith(month));
  const paid=payments?.filter(p=>p.status==="posted").reduce((a,p)=>a+p.amount,0);
  const pending=b?.loanPayments?.filter(p=>p.status==="pending").reduce((a,p)=>a+p.amount,0);
  const goalSaved=goal?.saved??null, target=goal?.target??null;
  const remaining=goalSaved!==null&&target!==null?Math.max(0,target-goalSaved):null;
  const months=goal?remainingMonths(easternDate(),goal.deadline):0;
  return <>
    <div className="simple-title"><div><p className="simple-eyebrow">FINANCES</p><h1>Make every dollar count.</h1></div><div className="simple-updated">{row?"Synced "+dateLabel(row.briefing_date):"Waiting for finance sync"} <button className="simple-link" onClick={()=>setRefresh(n=>n+1)}>↻</button></div></div>
    <section className="simple-card saving-card">
      <div className="simple-row"><div><p className="simple-eyebrow">SAVINGS GOAL</p><h2>{goal?money(goal.target):"Set your goal"}</h2><p>{goal?"By "+dateLabel(goal.deadline):"Choose a savings target."}</p></div><button className="simple-button" onClick={openEditor}>Edit savings</button></div>
      {goal&&<><div className="simple-progress" role="progressbar" aria-label="Savings progress" aria-valuemin={0} aria-valuemax={100} {...(goalSaved===null?{}:{"aria-valuenow":Math.min(100,Math.round(goalSaved/goal.target*100))})}><span style={{width:goalSaved===null?"0%":Math.min(100,goalSaved/goal.target*100)+"%"}}/></div>
      <div className="simple-stats"><div><label>Set aside</label><strong>{money(goalSaved)}</strong></div><div><label>Remaining</label><strong>{money(remaining)}</strong></div><div><label>Monthly pace</label><strong>{remaining!==null&&months>0?money(remaining/months):"—"}</strong></div></div>
      {goalSaved===null&&<p className="simple-hint">Enter the amount you have actually set aside. Linked balances are not automatically counted as savings.</p>}</>}
      {editing&&<form className="simple-form" onSubmit={save}><label>Target ($)<input type="number" min="1" max="10000000000" step="0.01" required value={draft.target} onChange={e=>setDraft({...draft,target:e.target.value})}/></label><label>Already set aside ($)<input type="number" min="0" max="10000000000" step="0.01" placeholder="Leave blank if unknown" value={draft.saved} onChange={e=>setDraft({...draft,saved:e.target.value})}/></label><label>Target date<input type="date" required value={draft.deadline} onChange={e=>setDraft({...draft,deadline:e.target.value})}/></label><div className="simple-row"><button className="simple-button solid" disabled={saving}>Save goal</button><button type="button" className="simple-link" disabled={saving} onClick={()=>setEditing(false)}>Cancel</button></div>{saveError&&<p role="alert">{saveError}</p>}</form>}
    </section>
    <section className="simple-card">
      <div className="simple-row"><div><p className="simple-eyebrow">STUDENT LOANS</p><h2>{money(balance)}</h2><p>Family Parent PLUS • last confirmed snapshot</p></div><div className="simple-tag">{minimum!==null?exact(minimum)+"/mo":"Minimum unknown"}</div></div>
      {family.length>0&&<p className="simple-hint">{family[0].due?"Last reported due date: "+dateLabel(family[0].due)+". ":""}Confirm current balance and payment status with the servicer.</p>}
      <div className="simple-stats two"><div><label>Posted bank payments this month</label><strong>{paid===undefined?"Not linked":exact(paid)}</strong></div><div><label>Pending bank payments</label><strong>{pending===undefined?"Not linked":exact(pending)}</strong></div></div>
      <p className="simple-hint">Bank debits do not establish servicer receipt or loan allocation.</p>{b?.loanPayments?.length? <details className="simple-details"><summary>Recent bank payments</summary><div className="simple-debt-list">{[...b.loanPayments].sort((a,c)=>c.date.localeCompare(a.date)).slice(0,12).map(p=><div key={p.date+p.status}><strong>{dateLabel(p.date)} · {exact(p.amount)}</strong><span>{p.status}</span></div>)}</div></details>:null}
      <details className="simple-details"><summary>Loan breakdown</summary><div className="simple-debt-list">{family.map(d=><div key={d.name}><strong>{d.apr}% · {money(d.balance)}</strong><span>{exact(d.minimum)}/mo</span><p>{d.note}</p></div>)}{loans.map(d=><div key={d.name}><strong>Your personal loans · {money(d.balance)}</strong><p>{d.note}</p></div>)}</div></details>
    </section>
    <section className="simple-card simple-balance"><div><label>Linked bank balance</label><strong>{money(b?.cash)}</strong></div><div><label>Linked investment balance</label><strong>{money(b?.investments)}</strong></div><details className="simple-details"><summary>Source and data dates</summary><p>{b?.balanceDate??"No data yet"}</p><p>{b?.coverage}</p>{b?.notes.filter(n=>/loan|checking|brokerage/i.test(n)).map((n,i)=><p key={i}>{n}</p>)}<a href="https://chatgpt.com/finances" target="_blank" rel="noreferrer">Open connected Finances</a></details></section>
  </>;
}

function FaithCalendar({userId}:{userId:string}){
  const today=easternDate();
  const [selected,setSelected]=useState(today<START?START:today>END?END:today);
  const [month,setMonth]=useState(selected.slice(0,7));
  const [days,setDays]=useState<Record<string,FaithDay>>({}),[ready,setReady]=useState(false),[error,setError]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0);
  useEffect(()=>{
    let active=true;setReady(false);setError("");
    Promise.resolve(getSupabase().from("life_dashboard_days").select("date,psalms_count,mahlet_status").eq("user_id",userId).gte("date",START).lte("date",END)).then(({data,error})=>{
      if(!active)return;if(error)throw error;
      setDays(Object.fromEntries((data??[]).map(d=>[d.date,d as FaithDay])));setReady(true);
    }).catch(()=>{if(active)setError("Couldn't load your calendar. Your records are unchanged.");});
    return ()=>{active=false};
  },[userId,refresh]);
  const current=days[selected]??emptyDay(selected);
  const stats=faithStats(Object.values(days),month,today);
  const {offset,dates}=calendarMonth(month);
  const label=new Date(month+"-01T12:00:00Z").toLocaleDateString("en-US",{month:"long",year:"numeric",timeZone:"UTC"});
  function move(delta:number){const m=new Date(month+"-01T12:00:00Z");m.setUTCMonth(m.getUTCMonth()+delta);const next=m.toISOString().slice(0,7);if(next<"2027-01"||next>"2027-12")return;setMonth(next);setSelected(next+"-01");setError("");}
  async function update(patch:Partial<FaithDay>){
    if(!ready||busy)return;
    const date=selected, next={...current,...patch,date};
    if(date>today&&(next.psalms_count>0||next.mahlet_status==="attended"))return;
    setBusy(true);setError("");
    try{
      const {error}=await getSupabase().from("life_dashboard_days").upsert({user_id:userId,...next,updated_at:new Date().toISOString()},{onConflict:"user_id,date"});
      if(error)throw error;
      setDays(prev=>({...prev,[date]:next}));
    }catch{setError("Not saved. Try again.");}finally{setBusy(false);}
  }
  return <>
    <div className="simple-title"><div><p className="simple-eyebrow">FAITH · 2027</p><h1>Stay consistent.</h1><p>30 Psalms every day. One Mahlet each month.</p></div></div>
    {ready&&<div className="simple-goal-grid"><section className="simple-card"><p className="simple-eyebrow">DAILY PSALMS</p><h2>{stats.completedDays}<span className="simple-denom"> / 365 days</span></h2><div className="simple-progress"><span style={{width:stats.completedDays/365*100+"%"}}/></div><p>{stats.monthComplete} / {dates.length} days this month</p></section><section className="simple-card"><p className="simple-eyebrow">MONTHLY MAHLET</p><h2>{stats.monthsMet}<span className="simple-denom"> / 12 months</span></h2><div className="simple-progress"><span style={{width:stats.monthsMet/12*100+"%"}}/></div><p>{stats.monthAttended?"Goal met this month":stats.monthPlanned?"Mahlet planned":"Choose a Mahlet date"}</p></section></div>}
    <section className="simple-card calendar-card"><div className="simple-row"><h2>{label}</h2><div className="calendar-arrows"><button aria-label="Previous month" disabled={month==="2027-01"} onClick={()=>move(-1)}>‹</button><button aria-label="Next month" disabled={month==="2027-12"} onClick={()=>move(1)}>›</button></div></div>
    {!ready?<p role="status">{error||"Loading calendar…"}</p>:<><div className="calendar-grid">{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><div className="calendar-weekday" key={d}>{d}</div>)}{Array.from({length:offset},(_,i)=><div key={"blank"+i}/>)}{dates.map(date=>{const d=days[date], complete=d?.psalms_count===30;return <button key={date} className={"calendar-day"+(selected===date?" selected":"")+(complete?" complete":"")+(date===today?" today":"")} aria-pressed={selected===date} aria-label={dateLabel(date)+(complete?", 30 Psalms completed":"")+(d?.mahlet_status==="attended"?", Mahlet attended":d?.mahlet_status==="planned"?", Mahlet planned":"")} onClick={()=>setSelected(date)}><span>{Number(date.slice(-2))}</span><i className={complete?"day-dot filled":d?.psalms_count?"day-dot partial":"day-dot"}/>{d?.mahlet_status!=="none"&&d?.mahlet_status&&<i aria-hidden="true" className={"mahlet-dot "+d.mahlet_status}/>}</button>})}</div><p className="calendar-legend"><span>● Psalms complete</span><span>◆ Mahlet attended</span><span>◇ Planned</span></p></>}
    {!ready&&error&&<button className="simple-button" onClick={()=>setRefresh(n=>n+1)}>Retry</button>}
    </section>
    {ready&&<section className="simple-card"><div className="simple-row"><h2>{dateLabel(selected)}</h2>{selected===today&&<span className="simple-tag">Today</span>}</div>
    <div className="faith-action"><div><strong>30 Psalms</strong><p>{current.psalms_count} of 30 {selected>today?"· upcoming":""}</p></div><div className="faith-count"><button className="simple-button" disabled={busy||selected>today||current.psalms_count===0} onClick={()=>void update({psalms_count:Math.max(0,current.psalms_count-10)})}>−10</button><button className="simple-button" disabled={busy||selected>today||current.psalms_count===30} onClick={()=>void update({psalms_count:Math.min(30,current.psalms_count+10)})}>+10</button><button className="simple-button solid" disabled={busy||selected>today||current.psalms_count===30} onClick={()=>void update({psalms_count:30})}>Done</button></div></div>
    <div className="faith-action"><div><strong>Mahlet</strong><p>{current.mahlet_status==="attended"?"Attended":current.mahlet_status==="planned"?"Planned":"Not planned"}</p></div><div className="faith-count"><button className="simple-button" disabled={busy||current.mahlet_status==="planned"} onClick={()=>void update({mahlet_status:"planned"})}>Plan</button><button className="simple-button solid" disabled={busy||selected>today||current.mahlet_status==="attended"} onClick={()=>void update({mahlet_status:"attended"})}>Attended</button>{current.mahlet_status!=="none"&&<button className="simple-link" disabled={busy} onClick={()=>void update({mahlet_status:"none"})}>Clear</button>}</div></div>
    {busy&&<p role="status">Saving…</p>}{error&&<p role="alert">{error}</p>}</section>}
  </>;
}
