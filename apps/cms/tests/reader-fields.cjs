const assert=require("node:assert/strict");
const {validateData,registerReaderFields,readerConfiguration}=require("../src/reader-fields");
const {removePrivateEditorialFields:sanitize}=require("../src/middlewares/private-editorial-fields");
const registered={};
registerReaderFields({customFields:{register:({name,type})=>registered[name]=type}});
assert.deepEqual(registered,{"ai-disclosure":"json","editorial-emphasis":"json","initial-style":"string"});
for(const file of ["article","gallery","signal","editorial-signal"]) {
  const schema=require("../src/api/"+file+"/content-types/"+file+"/schema.json");
  assert.equal(schema.attributes.aiData.customField,"global::ai-disclosure");
}
assert.equal(require("../src/components/shared/article-image-credit.json").attributes.aiData.customField,"global::ai-disclosure");
const prepare=aiData=>{const data={aiData};validateData({params:{data}});return data;};
const yes=prepare({status:"yes",purposes:["alt","alt"],notes:{sr:"  Provereno.  ",other:"should not leak"},private:"hidden"});
assert.equal(yes.aiData.notes.sr,"Provereno.");
assert.deepEqual(yes.aiData.purposes,["alt"]);
assert.throws(()=>prepare({status:"yes",purposes:[]}),/namenu/);
assert.throws(()=>prepare({status:"yes",purposes:["other"]}),/namenu/);
assert.throws(()=>validateData({params:{data:{initialStyle:"other"}}}),/inicijala/);
const off=prepare({...yes.aiData,status:"no"});
assert.deepEqual(off.aiData,{status:"no"});
const obj=sanitize({images:[{},yes,off],aiData:{status:"no",notes:{sr:"hidden"}},editorNote:"hidden"});
assert.deepEqual(obj.images[1],yes);
assert.doesNotMatch(JSON.stringify(obj),/hidden|should not leak/);
const emphasis={sr:{text:"Isto Isto",ranges:[{start:5,end:9,kind:"both"}]}};
assert.deepEqual(sanitize({text:"Isto Isto",emphasis}).emphasis,emphasis);
assert.deepEqual(sanitize({text:"Promenjeno",emphasis}).emphasis,{});
const layout=readerConfiguration({metadatas:{},layouts:{edit:[[{name:"content"}],[{name:"aiData"}]]}},
  {attributes:{aiData:{}}},["content",["aiData","AI"]]);
assert.equal(layout.layouts.edit.flat().filter(x=>x.name==="aiData").length,1);
console.log("PASS AI scope, reversal, privacy, initial and editorial marks.");
