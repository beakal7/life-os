export function easternDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
}
export function calendarMonth(month) {
  const [year,m]=month.split("-").map(Number);
  const offset=new Date(Date.UTC(year,m-1,1)).getUTCDay();
  const length=new Date(Date.UTC(year,m,0)).getUTCDate();
  return {offset,dates:Array.from({length},(_,i)=>month+"-"+String(i+1).padStart(2,"0"))};
}
export function faithStats(days, month, today) {
  const yearDays=days.filter(d=>d.date>="2027-01-01"&&d.date<="2027-12-31"&&d.date<=today);
  const completed=yearDays.filter(d=>d.psalms_count===30);
  const attended=yearDays.filter(d=>d.mahlet_status==="attended");
  return {completedDays:new Set(completed.map(d=>d.date)).size,monthComplete:new Set(completed.filter(d=>d.date.startsWith(month)).map(d=>d.date)).size,monthsMet:new Set(attended.map(d=>d.date.slice(0,7))).size,monthAttended:attended.some(d=>d.date.startsWith(month)),monthPlanned:days.some(d=>d.date.startsWith(month)&&d.mahlet_status==="planned")};
}
export function remainingMonths(today, deadline){
  if(deadline<today)return 0;
  const [y,m]=today.split("-").map(Number),[yy,mm]=deadline.split("-").map(Number);
  return (yy-y)*12+mm-m+1;
}
