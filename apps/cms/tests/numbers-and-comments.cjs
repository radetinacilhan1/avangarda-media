/* Offline regression checks. Run with node tests/numbers-and-comments.cjs. */
const assert = require("node:assert/strict");
const { displayFor, displayText, checkValue, validatePublished, publicDisplay, languages } = require("../src/number-display");
const { threadPage, cleanInput } = require("../src/comment-threads");
const test = (config, lang = "sr") => displayFor(config, lang);
const groups = [{ name: "Fejsbuk", value: "1.063.298" }, { name: "Tviter", value: "44.529" }];
const sum = { type: "sum", distinct: true, groups, unit: "objava" };
const share = { ...sum, type: "share" };
const compare = { type: "compare", unit: "°C", comparison: [{ name: "Pre", value: "11,0" }, { name: "Posle", value: "13,3" }] };
const record = { title: "Naslov", date: "2024-01-01", description: "Opis", source: "Izvor", sourceUrl: "https://example.org", value: "1.107.827 objava", numberDisplay: { sr: sum } };
assert.equal(test({ type: "auto" }), null);
assert.equal(test({ type: "ring", main: "90,1" }).remainder, "9,9%");
assert.equal(test({ type: "grid", main: "0" }).amount, 0);
assert.equal(test({ type: "grid", main: "100" }).amount, 100);
assert.equal(test({ type: "grid", main: "٩٠٫١" }, "ar").amount, 90.1);
assert.equal(test({ type: "number", main: "44.529" }).main, "44.529");
assert.equal(test({ type: "number", main: "44.529" }, "en").main, "44.529");
assert.equal(test({ type: "number", main: "−0,0001", unit: "K" }).main, "−0,0001");
assert.equal(test({ type: "number", main: "+4,30" }).main, "+4,30");
assert.equal(test(compare).main, "+2,3");
assert.equal(test({ ...compare, primary: "first" }).main, "11,0");
assert.equal(test({ ...compare, primary: "second" }).main, "13,3");
const pair = (a,b) => test({ ...compare, comparison: [{name:"Pre", value:a}, {name:"Posle", value:b}] });
assert.deepEqual(pair("-3", "2").rows.map(r => [r.start, r.width]), [[0,60],[60,40]]);
assert.deepEqual(pair("-1", "-4").rows.map(r => [r.start, r.width]), [[75,25],[0,100]]);
assert.deepEqual(pair("0","0").rows.map(r=>r.width),[0,0]);
assert.equal(pair("-3","-3").main,"0");
assert.equal(pair("0,3","0,1").main,"−0,2");
assert.equal(test(sum).main, "1.107.827");
assert.deepEqual(test(share).rows.map(r => r.share), ["96,0%","4,0%"]);
const shares = values => test({ ...share, groups: values.map((value,i)=>({name:String(i),value})) }).rows;
assert.deepEqual(shares(["1","1","1"]).map(r=>r.share),["33,4%","33,3%","33,3%"]);
assert.ok(shares(["1","999999999999999999"])[0].width < .000000001);
assert.equal(shares(["1","999999999999999999"])[0].share, "<0,1%");
assert.equal(shares(["0","1"])[0].share,"0,0%");
for (const lang of languages) {
  const display = test({ type: "number", main:"9007199254740993", prefix:"€", unit:"EUR" }, lang);
  assert.equal(display.main.replace(/\D/g,""),"9007199254740993");
  checkValue(display, lang, displayText(display));
}
for (const config of [
  { type: "bad" }, { type: "grid", main: "-1" }, { type: "ring", main: "100,01" },
  { type: "grid", main: "90.1" }, { type: "number", main: "1.23.456" },
  { type: "number", main: "1e3" }, { type: "number", main: "1,001", precision: 1 },
  { ...compare, unit:"%" }, { ...compare, comparison: [{...compare.comparison[0],unit:"K"},compare.comparison[1]] },
  { ...sum, distinct: false }, { ...sum, groups: groups.slice(1) }, { ...sum, groups: [groups[0],groups[0]] }
]) assert.throws(()=>test(config));
assert.throws(()=>shares(["-1","2"]));
assert.throws(()=>shares(["0","0"]));
assert.throws(()=>validatePublished({...record, value:"1.107.828 objava"}));
assert.throws(()=>validatePublished({...record, value:"1.107.827 komentara"}));
assert.throws(()=>validatePublished({...record, sourceUrl:"javascript:alert(1)"}));
assert.deepEqual(publicDisplay({...record,value:"nepoznato"}),{});
validatePublished(record);
assert.deepEqual(publicDisplay({...record,numberDisplay:{sr:{...sum,comparison:compare.comparison}}}),{sr:test(sum)});
console.log("PASS six numeric formats, eight locales, exact totals, signed comparison, shares, ambiguity, confirmation and safe projection");

const messages = [
  { id:1, content:"A", authorEmail:"private@example.org", ipHash:"private" },
  { id:2, content:"B", parent:{id:1} },
  { id:3, content:"C", parent:{id:2} },
  { id:4, content:"D", parent:{id:1} },
  { id:5, content:"E", parent:{id:404} },
];
const page1 = threadPage(messages,1,1);
assert.equal(page1.data[0].id,5);
assert.ok(page1.data[0].orphaned);
assert.equal(page1.data[0].parentId,null);
assert.equal(page1.meta.pagination.total,5);
assert.equal(page1.meta.pagination.pageCount,2);
const page2 = threadPage(messages,2,1);
assert.equal(JSON.stringify(page2).includes("private"),false);
assert.deepEqual(page2.data.map(r=>[r.id,r.parentId]),[[1,null],[2,1],[3,2],[4,1]]);
assert.equal(threadPage([{id:1,parent:2},{id:2,parent:1}],1,10).data.length,2);
assert.equal(threadPage(Array.from({length:12000},(_,i)=>({id:i+1,parent:i})),1,1).data.length,12000);
const input = {article:1, content:"Poruka", language:"ar", parent:11};
assert.deepEqual(cleanInput({...input,status:"rejected",reported:true}),{...input,status:"approved"});
for(const invalid of [{parent:-1},{language:"unknown"},{parent:"0e5"},{article:0},{content:" "},{website:"bot"},{authorEmail:"missing-domain"}]) {
  assert.equal(cleanInput({...input,...invalid}),null);
}
console.log("PASS thread pagination, removed parents, deep chains, historical cycles, privacy and invalid comments");
