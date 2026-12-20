const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
require('../weekly-path.js');
const {calendar,weekRows,dateKey}=WeeklyModel;

test('calendar stays on Sundays by default and follows a chosen first day across years',()=>{
  assert.equal(calendar(null,new Date(2026,11,24)).start,'2026-12-20');
  assert.equal(calendar('bad date',new Date(2026,11,24)).day,4);
  assert.equal(calendar('2026-02-30',new Date(2026,11,24)).start,'2026-12-20');
  const w=calendar('2026-12-30',new Date(2027,0,5));
  assert.equal(w.day,6);
  assert.deepEqual(w.dates.map(dateKey),['2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-04','2027-01-05']);
  assert.equal(calendar(w.start,new Date(2027,0,6)).day,0);
  assert.equal(calendar(w.start,new Date(2026,11,24)).day,0);
  assert.equal(calendar(w.start,new Date(2026,11,24)).start,w.start);
});

test('completed practice stays on its actual local date, including the last minute',()=>{
  const w=calendar('2027-03-10',new Date(2027,2,14,22));
  const rows=[9,10,16,17].map(day=>({at:+new Date(2027,2,day,23,59)}));
  assert.deepEqual(weekRows(rows,w.dates),rows.slice(1,3));
  assert.equal(w.day,4);
  assert.equal(calendar('2027-03-10',new Date(2027,2,17,0,1)).start,'2027-03-17');
});

test('timed sessions agree with a shifted week, including the two one-hour sessions',()=>{
  const ctx={WeeklyPractice:{schedule:date=>calendar('2026-12-23',date)}};
  vm.runInNewContext(fs.readFileSync('daily-practice.js','utf8'),ctx);
  for(let day=0;day<7;day++){
    const plan=ctx.DailyCurriculum.schedule(new Date(2026,11,23+day));
    assert.equal(plan.day,day);
    assert.equal(plan.level,[1,2,2,3,3,3,4][day]);
    assert.equal(plan.targetSeconds,day===6?3600:1800);
  }
});
