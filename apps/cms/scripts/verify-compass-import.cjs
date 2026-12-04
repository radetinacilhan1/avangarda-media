"use strict";
const assert = require("node:assert/strict");
const {createHash} = require("node:crypto");
const entries = require("../data/legal-compass/conventions-forms.json");
const {plan, verifyPdf, run} = require("./import-compass-documents.cjs");

(async () => {
  const rows = [{id: 70, slug:"primer-postojeceg-zakona", title:"Postojeći zakon", type:"law", officialSourceUrl:"", publishedAt:"2026-11-01"}];
  const client = {
    checkSchema: async () => {}, list: async () => structuredClone(rows), inventory: async () => structuredClone(rows),
    one: async id => structuredClone(rows.find(x => x.id === id)),
    request: async (url,{method,body}) => {
      assert.equal(method,"POST");assert.equal(body.publishedAt,null);
      const row={...body,id:100+rows.length}; rows.push(row);return {id:row.id};
    }
  };
  const verify = async () => {};
  const original=structuredClone(rows[0]);
  assert.equal((await run(client,entries,{verify})).filter(x=>x.action==="create").length,6);
  assert.equal(rows.length,1);
  await assert.rejects(run(client,entries,{apply:true,verify:async e=>{if(e===entries.at(-1))throw Error("changed");}}),/changed/);
  assert.equal(rows.length,1,"Validate every new source before the first write");
  assert.equal((await run(client,entries,{apply:true,verify})).filter(x=>x.action==="draft").length,6);
  assert.equal((await run(client,entries,{apply:true,verify})).filter(x=>x.action==="skip").length,6);
  assert.deepEqual(rows[0],original);assert.equal(rows.length,7);
  assert.throws(()=>plan([entries[0]],[{...entries[0].data,slug:"drugi-slug"}]),/sličan/);
  const bytes=Buffer.from("%PDF-1.6\nsample\n%%EOF");
  const fixture={...entries[0],bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};
  await verifyPdf(fixture,async()=>new Response(bytes));
  await assert.rejects(verifyPdf({...fixture,sha256:"0".repeat(64)},async()=>new Response(bytes)),/promenjen/);
  console.log("Prošao probni uvoz: 6 nacrta, 0 objava, bez duplikata ili izmene starog zapisa; izmenjen izvor zaustavlja upis.");
})().catch(e=>{console.error(e.message);process.exitCode=1;});
