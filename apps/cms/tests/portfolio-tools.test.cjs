const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chronological, getPeriod, portfolioKey, languages, planValues, filledRow, portfolioAccess } = require('../src/admin/portfolio-tools');
const allow = () => true;
const plan = (row, replace=false) => planValues(row, 'period', 'sr', replace, allow);
const ids = (rows, desc=true) => chronological(rows,getPeriod,desc).map(x=>x.id);
const entries = [
  {id:1,period:'2021–2024'}, {id:2,period:''}, {id:3,period:'2025 - '},
  {id:4,period:'2024–2026'}, {id:5,period:'2022–2026'}, {id:6,period:'Još nema datuma'},
];
test('rank by end date, then start, open periods first',()=>assert.deepEqual(ids(entries),[3,4,5,1,2,6]));
test('ascending, undated entries remain last',()=>assert.deepEqual(ids(entries,false),[1,5,4,3,2,6]));
test('identical periods keep source order and objects',()=>{
  const data=Object.freeze([{id:2,period:'2025'},{id:1,period:'2025'}]);
  const result=chronological(data,getPeriod);
  assert.equal(result[0],data[0]);assert.notEqual(result,data);
});
test('month names, ranges, numeric and ISO months',()=>{
  assert.deepEqual(portfolioKey('novembar 2025 – januar 2026'),{begin:202511,end:202601});
  assert.deepEqual(portfolioKey('09/2024 - 10/2025'),{begin:202409,end:202510});
  assert.equal(portfolioKey('2024-11-30').begin,202411);
});
test('Eastern digits and open localized periods',()=>{
  assert.equal(portfolioKey('٢٠٢٤ - الآن').end,999999);
  assert.equal(portfolioKey('۲۰۲۶').begin,202600);
  assert.equal(portfolioKey('2020–danas').end,999999);
});
test('same key for every public page language, prefer Serbian',()=>{
  assert.equal(getPeriod({period:'2024',period_en:'2026'}),'2024');
  assert.equal(getPeriod({period:' ',period_fr:'2023'}),'2023');
});
test('unrecognized year never becomes a fake date',()=>{
  assert.equal(portfolioKey('12345'),null);assert.equal(portfolioKey(undefined),null);
});
test('one original and exactly seven destinations',()=>{
  assert.equal(plan({period:'2026'}).length,7);
  assert.deepEqual(plan({period:'2026'}).map(x=>x.code),languages.slice(1));
});
test('fill only blank translations by default',()=>{
  const row={period:'2026',period_en:'2026',period_fr:'Décembre 2026',period_de:'   '};
  const changes=plan(row);
  assert.equal(changes.length,5);
  const filled=filledRow(row,changes);
  assert.equal(filled.period_fr,row.period_fr);assert.equal(filled.period_de,'2026');
});
test('replacement skips identical values and is idempotent',()=>{
  const row={period:'2026',period_en:'2026',period_fr:'2025'};
  const changes=plan(row,true);assert.equal(changes.length,6);
  assert.equal(plan(filledRow(row,changes),true).length,0);
});
test('empty or invalid source never wipes a field',()=>{
  for (const period of ['',null,undefined,'  ',{},[]]) assert.deepEqual(plan({period,period_en:'Hi'},true),[]);
});
test('copy into Serbian from another locale',()=>{
  const row={title_de:'Democracy101'};
  assert.equal(planValues(row,'title','de',false,k=>k==='title')[0].name,'title');
});
test('ignore disallowed and non-string destinations',()=>{
  const row={period:'2026',period_en:{rich:true}};
  const changes=planValues(row,'period','sr',true,k=>['period_en','period_de'].includes(k));
  assert.deepEqual(changes.map(x=>x.name),['period_de']);
});
test('copy respects native keys, IDs and unrelated properties',()=>{
  const row=Object.freeze({id:42,__temp_key__:'x',period:'2026',url:'https://example.org',title_en:'Project',year:'1999'});
  assert.deepEqual(filledRow(row,planValues(row,'period','sr',false,k=>k==='period_ar')),{...row,period_ar:'2026'});
  assert.equal(row.period_ar,undefined);
});
test('prevent cross-row paths',()=>{
  assert.deepEqual(planValues({},'skills.0.label','sr',true,allow),[]);
  assert.deepEqual(planValues({},'period','it',true,allow),[]);
});
test('preserve an existing translation until explicit replacement',()=>{
  const row={period:'2026',period_fr:'Décembre 2026'};
  assert.equal(plan(row).length,6);
  const filled=filledRow(row,plan(row));
  assert.deepEqual(plan(filled,true),[
    {code:'fr',name:'period_fr',old:'Décembre 2026',value:'2026'}
  ]);
});
test('respect partial read, write and create grants including display labels',()=>{
  const manager={
    readActionAllowedFields:['experience.period_fr','experience.period_en','role'],
    updateActionAllowedFields:['experience.period_en','experience.period_ar'],
    createActionAllowedFields:['experience','role']
  };
  const row={period:'hidden',period_fr:'2026'};
  const access=portfolioAccess(manager,'experience');
  assert.equal(access.readable('title'),false);
  assert.equal(getPeriod(row,access.readable),'2026');
  assert.deepEqual(planValues(row,'period','fr',true,access.writable).map(x=>x.name),['period_en']);
  assert.equal(portfolioAccess(manager,'profile').writable('role'),false);
  assert.equal(portfolioAccess({...manager,isCreatingEntry:true},'profile').writable('role'),true);
  assert.equal(portfolioAccess({...manager,isCreatingEntry:true},'experience').writable('period_ar'),true);
  assert.equal(portfolioAccess({},'experience').writable('period_en'),false);
});
test('field disabled by Content Manager layout stays disabled',()=>{
  const manager={isCreatingEntry:true,createActionAllowedFields:['experience','role'],
    layout:{attributes:{experience:{component:'people.portfolio-entry'}},metadatas:{role:{edit:{editable:false}}}},
    allLayoutData:{components:{'people.portfolio-entry':{metadatas:{period_en:{edit:{editable:false}}}}}}};
  assert.equal(portfolioAccess(manager,'profile').writable('role'),false);
  assert.equal(portfolioAccess(manager,'experience').writable('period_en'),false);
  assert.equal(portfolioAccess(manager,'experience').writable('period_de'),true);
});
