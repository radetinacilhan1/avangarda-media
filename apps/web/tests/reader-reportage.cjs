"use strict";
// Run offline. Drive the actual detail route, parser, formatter and components
// with synthetic responses. No Strapi, file export, publication or CMS mutation.
const { strict: assert } = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const { parseDocument, DomUtils } = require("htmlparser2");
const { load } = require("../scripts/photo-fixture.cjs");
const source = path.join(__dirname, "../src");
const render = element => renderToStaticMarkup(element);
const element = React.createElement;
const calls = [];
let response;
const mocks = {
  react: { ...React, cache: fn => fn },
  "next/navigation": { notFound() { throw Error("missing"); } },
  "@/components/site-header": { SiteHeader: () => null },
  "@/components/site-footer": { SiteFooter: () => null },
  "@/components/article-view-tracker": { ArticleViewTracker: () => null },
  "@/components/article-comments": { ArticleComments: props => element("div", { id:"comments" }, props.slug + " " + String(props.closed)) },
  "@/lib/signals": { fetchSignalsForAnalysisArticle: async () => [] },
  "@/components/signal-block": { SignalBlock: () => null },
  "@/lib/runtime-content": { isDemoContentEnabled: () => false },
};
const url = "https://example.org/";
const story = id => ({ id, slug:"s"+id, title:"Story "+id, publishedAt:"2025-02-01", section:"interview" });
mocks["@/lib/strapi"] = {
  ...load("@/lib/strapi"),
  async strapiGet(query) {
    calls.push(query);
    if (query.includes("filters[slug]")) return response;
    if (query.includes("filters[authors]")) return { data:[1,2,3,4,5,6,7].map(story) };
    if (query.includes("filters[$or]")) return { data:[1,2,3,4].map(story) };
    throw Error(query);
  },
};
function compile(name) {
  const fileName = path.join(source, name);
  const code = ts.transpileModule(fs.readFileSync(fileName, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    fileName,
  }).outputText;
  const mod = { exports:{} };
  const resolve = id => {
    if (mocks[id]) return mocks[id];
    if (id.endsWith(".css")) return new Proxy({}, { get(_,key) { return key === "__esModule" ? false : key; } });
    if (id.startsWith(".")) id = "@/" + path.relative(source,path.resolve(path.dirname(fileName), id)).split(path.sep).join("/");
    if (id.startsWith("@/")) {
      mocks[id] = {};
      return mocks[id] = compile(id.slice(2)+(id.includes("/components/")?".tsx":".ts"));
    }
    return load(id);
  };
  new Function("require","module","exports",code)(resolve,mod,mod.exports);
  return mod.exports;
}
const page = compile("app/(legacy)/a/[slug]/page.tsx").default;
const { MarkedText, AiDisclosure } = mocks["@/components/editorial-details"];
const { getRichTextHtml } = load("@/lib/richtext");
const { getImageCreditDisplay, normalizeImageCredits } = load("@/lib/image-credits");
const { normalizeGalleryCollection } = load("@/lib/galleries");
const visit = lang => page({ params:{ slug:"s1" }, searchParams:{ lang } });
const ai = { status:"yes", purposes:["alt"], notes:{ sr:"Opis je proveren.", en:"Caption checked." } };
const legacy = [
  ["h2", "## Old", "Old"],
  ["blockquote", "> Legacy", "Legacy"],
  ["p", "Život **počinje** ovde.", "Život počinje ovde."],
  ["p", "[Link](/archive)", "Link"],
];
const blocks = language => [
  ["figure", "![A]("+url+"a.jpg)", null, "img", url+"a.jpg"],
  ["h2", '<h2 id="context">Context</h2>', "Context"],
  ["blockquote", "> First quotation", "First quotation"],
  ["p", '„[Članak](#context)“ je **ovde**.', '„Članak“ je ovde.'],
  ["ul", "- One\n- Two", "OneTwo"],
  ["blockquote", '> „Second <mark data-tone="both">quotation</mark>“\n> \n> More\n>\n> <cite>Guest • [Source]('+url+'source)</cite>', '„Second quotation“MoreGuest • Source'],
  ["table","|Year|Count|\n|---|---|\n|2025|10|","YearCount202510"],
  ["figure",'@[video](https://youtu.be/abcdefghijk "Film")',"Film","iframe","https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=0&controls=1&rel=0"],
  ["p",'<audio controls src="'+url+'audio.mp3"></audio>',"","audio",url+"audio.mp3"],
  ["p",'[Inline CTA](/archive)',"Inline CTA"],
  ...Array.from({length:50},(_,i)=>["p",language+" #"+i,language+" #"+i]),
  ["p",language+" LAST",language+" LAST"],
];
const text = node => DomUtils.textContent(node).replace(/[\n\r]/g,"").trim();
const find = (node,name) => DomUtils.findOne(e=>e.name===name,[node]);
function matchBody(out, expected, lang) {
  const doc = parseDocument(out);
  const flow = DomUtils.getElementById("article-flow", doc.children);
  const [prose, cta] = flow.children.filter(e=>e.type==="tag");
  const rendered = prose.children.filter(e=>e.type==="tag");
  assert.equal(rendered.length,expected.length);
  expected.forEach(([tag,_,value,media,src],i)=>{
    const node = rendered[i], key = "/article-flow/prose/"+i;
    assert.equal(node.name,tag,key);
    if (value!=null) assert.equal(text(node),value,key);
    if (media) assert.equal(find(node,media).attribs.src,src,key);
  });
  assert.equal(find(cta,"a").attribs.href,url+"report.pdf#page=6");
  assert.equal(text(cta),lang==="en"?"Get report":"Izveštaj");
  assert.equal((out.match(/reader-initial/g)||[]).length,1);
  assert(!out.includes("Most read")&&!out.includes("Najčitanije"));
  assert(out.includes('id="comments">s1 true'));
  assert(!out.includes("NOT-PUBLIC"));
  return rendered;
}
(async()=>{
  const record = {
    ...story(1), content:blocks("sr").map(b=>b[1]).join("\n\n"), content_en:blocks("en").map(b=>b[1]).join("\n\n"),
    title_en:"Story", initialStyle:"first", commentsClosed:true, aiData:ai, editorNote:"NOT-PUBLIC",
    authors:[{ id:1, name:"Ana", slug:"ana", email:"NOT-PUBLIC" }, { id:2, name:"Niko", slug:"niko" }],
    topics:[{id:4,slug:"topic-4",name:"Ekologija"}],
    locations:Array.from({length:5},(_,i)=>({id:i+1,slug:"city"+i,name:"City "+i,latitude:43+i,longitude:20})),
    tags:[{id:1,name:"Jedan & dva"}],
    cta:{ label:"Izveštaj", label_en:"Get report", url:url+"report.pdf#page=6" },
    relatedArticles:[story(1),{...story(2),title:"Chosen"},story(2),{...story(9),title:"NOT-PUBLIC",publishedAt:null}],
    documents:[{id:7,title:"File",pdfFile:{url:url+"file.pdf",mime:"application/pdf"}}],
  };
  for (const lang of ["sr","en"]) {
    response = { data:[record] };
    const out=render(await visit(lang));
    const rows=matchBody(out,blocks(lang),lang);
    assert.equal(rows[1].attribs.id,"context");
    assert.equal(find(rows[3],"a").attribs.href,"#context");
    assert.equal(find(rows[5],"mark").attribs["data-tone"],"both");
    assert.equal(find(rows[5],"a").attribs.href,url+"source");
    assert.equal(find(rows[9],"a").attribs.href,"/"+lang+"/archive");
    assert(out.includes("slug=s1&amp;document=7"));
    const tagHref = DomUtils.findOne(e=>e.attribs.rel==="tag",parseDocument(out).children).attribs.href;
    const tagUrl = new URL(tagHref,url);
    assert.equal(tagUrl.pathname,"/"+lang+"/search");
    assert.equal(tagUrl.searchParams.get("q"),"Jedan & dva");
    assert.equal(tagUrl.hash,"#results");
    assert(out.includes("/"+lang+"/topic/topic-4"));
    assert(out.includes("/"+lang+"/author/niko"));
    for (let i=0; i<5; i++) assert(out.includes("/"+lang+"/mapa?location=city"+i));
    for (let id=2;id<=7;id++) assert.equal(out.split('href="/'+lang+'/a/s'+id+'"').length,2);
    assert(out.includes("Chosen")&&!out.includes("Story 2"));
    assert(out.includes(ai.notes[lang]));
  }
  response={data:[{...record,content:legacy.map(b=>b[1]).join("\n\n"),initialStyle:undefined}]};
  matchBody(render(await visit("sr")),legacy,"sr");
  assert(calls[0].includes("filters[publishedAt][$notNull]") && !calls[0].includes("&fields["));
  assert(!calls.some(url=>url.includes("viewCount")));
  response={data:[]}; await assert.rejects(visit("sr"),/missing/);
  response=null; await assert.rejects(visit("sr"),/unavailable/);
  const initial = (source,mode="first")=>getRichTextHtml(source,{initialStyle:mode});
  for(const word of ["Čovek","Đorđe","Њена","2025","Ελλάδα","e\u0301"]) {
    const html=initial("> Quote\n\n- List\n\n## Heading\n\n**"+word+"**\n\nAgain");
    assert(html.includes('<p class="reader-initial"><strong>'+word+'</strong>'));
  }
  assert.equal((initial("A\n\n## Heading\n\nB","sections").match(/reader-initial/g)||[]).length,2);
  assert(!initial("A","off").includes("reader-initial")); assert(!initial("القراءة").includes("reader-initial"));
  const images=[1,2,3].map(id=>({id,image:{id,url:url+id+".jpg"},aiData:id===2?ai:null}));
  const photos=getRichTextHtml("Story",{lang:"en",bodyImages:images});
  assert.equal(photos.split("Caption checked.").length,2);
  assert(photos.indexOf("2.jpg")<photos.indexOf("Caption checked.") && photos.indexOf("Caption checked.")<photos.indexOf("3.jpg"));
  const gallery = normalizeGalleryCollection([{ id:3,title:"Gallery",slug:"gallery",images }],"en")[0];
  assert.deepEqual(gallery.images.map(image=>!!image.credit?.aiData),[false,true,false]);
  for(const value of [null,{...ai,status:"no"},{status:"yes",purposes:[]}]) assert.equal(render(element(AiDisclosure,{lang:"en",value})),"");
  const marks={sr:{text:"Isto Isto",ranges:[{start:5,end:9,kind:"line"}]}};
  assert.equal(render(element(MarkedText,{lang:"sr",text:"Isto Isto",marks})),'Isto <span class="line">Isto</span>');
  assert.equal(render(element(MarkedText,{lang:"sr",text:"Izmena",marks})),"Izmena");
  const [marker, published] = normalizeImageCredits([
    {creditType:"external",sourceName:"ABC",license:"Rights status unverified",copyrightNotice:"Copyright holder and reproduction rights to be verified"},
    {creditType:"external",sourceName:"ABC",authorName:"Luka",license:"CC BY",copyrightNotice:"© Luka"},
  ],"sr");
  assert.equal(getImageCreditDisplay(marker,"sr").plainText,"Izvor: ABC");
  assert.match(getImageCreditDisplay(published,"sr").plainText,/Luka \/ ABC, CC BY, © Luka/);
  console.log("PASS full route, 61 ordered blocks in SR + EN, legacy, anchors, media, CTA, recs, tags, documents, AI and error states.");
})().catch(error=>{console.error(error);process.exitCode=1;});
