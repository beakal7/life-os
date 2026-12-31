import {test} from "node:test";
import assert from "node:assert/strict";
import {calendarMonth,faithStats,remainingMonths,easternDate} from "../src/lib/simple-dashboard.mjs";
test("2027 calendar has 365 dates with proper starts",()=> {
 let dates=[];for(let m=1;m<=12;m++)dates.push(...calendarMonth("2027-"+String(m).padStart(2,"0")).dates);
 assert.equal(dates.length,365);assert.equal(calendarMonth("2027-01").offset,5);assert.equal(dates[364],"2027-12-31");
});
test("planned Mahlet, partial Psalms and future completions do not count",()=>{
 const stats=faithStats([{date:"2027-01-01",psalms_count:30,mahlet_status:"attended"},{date:"2027-01-02",psalms_count:10,mahlet_status:"attended"},{date:"2027-01-15",psalms_count:0,mahlet_status:"planned"},{date:"2027-02-01",psalms_count:30,mahlet_status:"attended"}],"2027-01","2027-01-10");
 assert.deepEqual(stats,{completedDays:1,monthComplete:1,monthsMet:1,monthAttended:true,monthPlanned:true});
});
test("savings pace includes remaining contribution months",()=>{assert.equal(remainingMonths("2027-01-01","2029-12-31"),36);assert.equal(remainingMonths("2027-12-31","2027-01-01"),0)});
test("Eastern timezone avoids UTC rollover",()=>assert.equal(easternDate(new Date("2027-01-01T02:00:00Z")),"2026-12-31"));
