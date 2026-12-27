"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { estimatePayoff } from "@/lib/finance-payoff.mjs";

type Amount = number | null;
type Debt = { name: string; balance: Amount; statement: Amount; minimum: Amount; apr: Amount; due: string | null; note: string };
type Briefing = {
  version: 1; source: string; coverage: string; balanceDate: string; period: string;
  cash: Amount; investments: Amount; cardBalance: Amount; monthIncome: Amount;
  categorizedSpending: Amount; unknownInflows: Amount; excludedTransferOutflows: Amount;
  categories: { name: string; amount: number }[];
  subscriptions: { name: string; amount: number; frequency: string; next: string | null; source: string }[];
  debts: Debt[]; goal: { target: number; deadline: string; saved: Amount; note: string } | null;
  actions: string[]; notes: string[];
};
type Row = { briefing_date: string; generated_at: string; payload: Briefing };
const fmt = (n: Amount | undefined) => typeof n === "number" && Number.isFinite(n) ? n.toLocaleString("en-US", { style: "currency", currency: "USD" }) : "Not available";
const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,260px),1fr))", gap: 13 };
const muted = { fontSize: 12, color: "#b9adc7", lineHeight: 1.5 };

function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return <section className="card"><p style={muted}>{label}</p><div style={{fontSize: 26, fontWeight: 750, margin: "5px 0", color: "#efe7f8"}}>{value}</div><p style={muted}>{note}</p></section>;
}

function PayoffCalculator() {
  const [balance, setBalance] = useState("");
  const [rate, setRate] = useState("");
  const [payment, setPayment] = useState("");
  const [extra, setExtra] = useState("250");
  const ready = [balance,rate,payment,extra].every(v=>v.trim() !== "" && Number.isFinite(Number(v)) && Number(v)>=0) && Number(balance)>0 && Number(payment)>0 && Number(rate)<=100;
  const standard = ready ? estimatePayoff(Number(balance),Number(rate),Number(payment)) : null;
  const accelerated = ready ? estimatePayoff(Number(balance),Number(rate),Number(payment)+Number(extra)) : null;
  return <section className="card" style={{marginBottom:14}}>
    <h2>Payoff lab</h2><p style={muted}>Compare fixed monthly payments on one loan. Enter actual terms from your loan servicer; this is an estimate, not a payment instruction. No new borrowing, fees, rate changes or forgiveness are assumed.</p>
    <div style={{...grid, marginTop:12}}>
      {[
        ["Balance ($)",balance,setBalance],["APR (%)",rate,setRate],["Monthly minimum ($)",payment,setPayment],["Extra monthly ($)",extra,setExtra]
      ].map(([label, val, setter]) => <label key={String(label)} style={muted}>{String(label)}<input className="life-input" type="number" min="0" step="0.01" value={String(val)} onChange={e=>(setter as (x:string)=>void)(e.target.value)} style={{display:"block", width:"100%", marginTop:4}} /></label>)}
    </div>
    {ready && <div style={{...grid, marginTop:12}}>
      <Metric label="Fixed minimum" value={standard ? standard.months+" months" : "No payoff in model"} note={standard ? fmt(standard.interest)+" estimated interest" : "Payment may not cover interest or exceeds 50-year horizon"}/>
      <Metric label="With extra payment" value={accelerated ? accelerated.months+" months" : "No payoff in model"} note={accelerated ? fmt(accelerated.interest)+" estimated interest" : "Payment may not cover interest or exceeds 50-year horizon"}/>
      {standard && accelerated && <Metric label="Estimated interest avoided" value={fmt(Math.max(0,standard.interest-accelerated.interest))} note={Math.max(0,standard.months-accelerated.months)+" months sooner"}/>}
    </div>}
  </section>;
}

export function FinanceBriefing({ userId }: { userId: string }) {
  const [rows,setRows] = useState<Row[]>([]);
  const [selected,setSelected] = useState("");
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState(false);
  const [refresh,setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(false);
    async function load() {
      try {
        const {data,error} = await getSupabase().from("finance_briefings").select("briefing_date,generated_at,payload").eq("user_id",userId).order("briefing_date",{ascending:false}).limit(90);
        if (!active) return;
        if (error) throw error;
        const valid = (data ?? []).filter(row => row.payload?.version === 1) as Row[];
        setRows(valid); setSelected(valid[0]?.briefing_date ?? "");
      } catch { if(active) { setRows([]); setSelected(""); setError(true); } }
      finally { if(active) setLoading(false); }
    }
    void load(); return () => { active=false; };
  },[userId,refresh]);
  const row=rows.find(r=>r.briefing_date===selected);
  if (loading) return <section className="card" aria-live="polite">Loading your private financial briefing…</section>;
  if (error || !row) return <section className="card" style={{marginBottom:14}}><h2>Financial briefing</h2><p>{error ? "Unable to load the private briefing." : "No briefing has been saved yet."}</p><button className="btn-action" onClick={()=>setRefresh(n=>n+1)}>Retry</button></section>;
  const b=row.payload;
  const max=Math.max(1,...b.categories.map(c=>Math.abs(c.amount)));
  const monthlyFactors: Record<string,number> = {WEEKLY:52/12,BIWEEKLY:26/12,SEMI_MONTHLY:2,MONTHLY:1,ANNUALLY:1/12,QUARTERLY:1/3};
  const monthlyEstimate=b.subscriptions.every(s=>Object.prototype.hasOwnProperty.call(monthlyFactors,s.frequency)) ? b.subscriptions.reduce((sum,s)=>sum+s.amount*monthlyFactors[s.frequency],0) : null;
  return <div style={{marginBottom:24}}>
    <section className="card" style={{background:"linear-gradient(120deg,#241b34,#152d2d)",borderColor:"#41645e",marginBottom:14}}>
      <div style={{display:"flex", gap:8, flexWrap:"wrap", justifyContent:"space-between",alignItems:"center"}}>
        <div><p className="tag">PRIVATE · FINANCES</p><h2 style={{fontSize:26,marginTop:8}}>Your money, on purpose.</h2><p style={muted}>Daily briefing · {b.source} · generated {new Date(row.generated_at).toLocaleString()}</p></div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}><label style={muted}>Briefing date <select className="life-input" value={selected} onChange={e=>setSelected(e.target.value)}>{rows.map(r=><option key={r.briefing_date} value={r.briefing_date}>{r.briefing_date}</option>)}</select></label><button className="btn-ghost" onClick={()=>setRefresh(n=>n+1)}>Reload</button></div>
      </div>
      <p style={muted}>{b.coverage}</p>
      <h3 style={{marginTop:18}}>Today&apos;s three priorities</h3>
      <ol style={{paddingLeft:22,display:"grid",gap:9,marginTop:8}}>{b.actions.map((action,i)=><li key={i}>{action}</li>)}</ol>
    </section>
    <div style={{...grid,marginBottom:14}}>
      <Metric label="Bank cash snapshot" value={fmt(b.cash)} note={"Balance date: "+b.balanceDate+" · not safe-to-spend cash"}/>
      <Metric label="Linked investments" value={fmt(b.investments)} note={"Reported snapshot: "+b.balanceDate+" · not goal savings"}/>
      <Metric label="Connected card balance" value={fmt(b.cardBalance)} note={"Reported snapshot: "+b.balanceDate+" · not necessarily amount due"}/>
      <Metric label="Recorded payroll" value={fmt(b.monthIncome)} note={b.period+" · not a future income forecast"}/>
      <Metric label="Categorized net expenses" value={fmt(b.categorizedSpending)} note={b.period+" · based on stored expense categories; exclusions below"}/>
      <Metric label="Recurring monthly estimate" value={fmt(monthlyEstimate)} note="Detected bills/subscriptions, excludes card repayments and income"/>
    </div>
    <div style={{...grid,marginBottom:14}}>
      <section className="card"><h2>Where it went</h2><p style={muted}>{b.period} · posted non-transfer, non-income categories only</p>
        {b.categories.map(c=><div key={c.name} style={{marginTop:12}}><div style={{display:"flex",justifyContent:"space-between",gap:8,textTransform:"capitalize"}}><span>{c.name}</span><strong>{fmt(c.amount)}</strong></div><div style={{height:7,background:"#352b42",borderRadius:6,overflow:"hidden",marginTop:5}}><div style={{height:"100%",width:Math.min(100,Math.abs(c.amount)/max*100)+"%",background:"#a88adf"}}/></div></div>)}
        <p style={{...muted,marginTop:13}}>Separate transfer outflows: {fmt(b.excludedTransferOutflows)}. Unclassified/transfer inflows excluded from payroll: {fmt(b.unknownInflows)}.</p>
      </section>
      <section className="card"><h2>Goal &amp; runway</h2>{b.goal ? <><p style={{fontSize:28,fontWeight:750,color:"#a6e1c6"}}>{fmt(b.goal.target)}</p><p>Target: {b.goal.deadline}</p><p style={muted}>{b.goal.note}</p><p>Confirmed earmarked savings: <strong>{fmt(b.goal.saved)}</strong></p>{b.goal.saved!==null&&b.goal.target>0&&<meter min={0} max={b.goal.target} value={Math.max(0,Math.min(b.goal.target,b.goal.saved))} style={{width:"100%"}}/>}</>:<p>No confirmed savings goal saved yet.</p>}<p style={muted}>Safe-to-spend cash requires confirmed unpaid bills, cash availability and a reserve. This briefing does not assume unobserved commitments are zero.</p></section>
    </div>
    <section className="card" style={{marginBottom:14}}><h2>Debt control center</h2><div style={{overflowX:"auto"}}><table className="life-table"><thead><tr><th>Debt</th><th>Balance</th><th>Statement</th><th>Minimum</th><th>APR</th><th>Next due</th></tr></thead><tbody>{b.debts.map(d=><tr key={d.name}><td><strong>{d.name}</strong><div style={muted}>{d.note}</div></td><td>{fmt(d.balance)}</td><td>{fmt(d.statement)}</td><td>{fmt(d.minimum)}</td><td>{d.apr===null?"Unknown":d.apr+"%"}</td><td>{d.due??"Unknown"}</td></tr>)}</tbody></table></div></section>
    <PayoffCalculator/>
    <section className="card" style={{marginBottom:14}}><h2>Upcoming recurring charges</h2><p style={muted}>Detected recurring streams; amounts and next dates are estimates and not proof a bill is unpaid.</p><div style={{overflowX:"auto"}}><table className="life-table"><thead><tr><th>Bill / subscription</th><th>Avg. charge</th><th>Frequency</th><th>Expected</th><th>Source</th></tr></thead><tbody>{b.subscriptions.map((s,i)=><tr key={i}><td>{s.name}</td><td>{fmt(s.amount)}</td><td>{s.frequency.toLowerCase().replaceAll("_"," ")}</td><td>{s.next??"Unknown"}</td><td>{s.source}</td></tr>)}</tbody></table></div></section>
    <section className="card"><h2>Data quality</h2><ul style={{...muted,paddingLeft:19}}>{b.notes.map((n,i)=><li key={i}>{n}</li>)}</ul><p style={muted}>These are read-only snapshots. No bank credentials or raw transaction histories are stored in this website.</p></section>
  </div>;
}
