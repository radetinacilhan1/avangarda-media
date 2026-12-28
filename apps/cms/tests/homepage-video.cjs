"use strict";
const assert = require("node:assert/strict");
const { firstVideo, watchUrl, projectHomepageVideo, homepageFeed } = require("../src/homepage-video");
const first = "https://www.youtube.com/watch?v=A0B1C2D3E4f";
const second = "https://www.youtube.com/watch?v=_2z_AMhaLb3";
for (const url of ["https://m.youtube.com/watch?v=A0B1C2D3E4f", "https://youtu.be/A0B1C2D3E4f", "https://youtube.com/shorts/A0B1C2D3E4f", "https://www.youtube-nocookie.com/embed/A0B1C2D3E4f"]) {
  assert.equal(watchUrl(url), first);
  assert.equal(firstVideo('@[video](' + url + ' "Test") ' + second), first);
}
for (const url of ["javascript:alert(1)", first+"_", "https://youtube.com/@channel?v=A0B1C2D3E4f",
  "https://youtube.com.evil.test/watch?v=A0B1C2D3E4f", "https://yt.test/?u="+first, "https://youtu.be/12345", "https://youtube.com/watch?list=abcdef"]) assert.equal(firstVideo(url), null);
assert.equal(firstVideo('<a href="'+first+'&amp;t=1h2m3s">A</a>'), first+"&t=3723");
assert.equal(firstVideo("[Snimak]("+first+"&start=15)"), first+"&t=15");
assert.equal(firstVideo("<code>"+second+"</code> "+first), first);
assert.equal(firstVideo("~~~\n"+second+"\n~~~\n"+first), first);
assert.equal(firstVideo("no clips"), null);
const record={content:first+" "+second,content_de:second,content_fr:"sans vidéo",id:1};
assert.deepEqual(projectHomepageVideo(record).homepageVideo.de,second);
assert.deepEqual(projectHomepageVideo(record).homepageVideo.en,first);
assert.deepEqual(projectHomepageVideo(record).homepageVideo.fr,null);
assert.equal(projectHomepageVideo({...record,videoEmbedUrl:second}).homepageVideo.sr,second);
assert.equal(projectHomepageVideo({...record,hideHomepageVideo:true,videoEmbedUrl:second}).homepageVideo.sr,null);
assert.equal(projectHomepageVideo({...record,content:""}).homepageVideo.sr,null);
const req={fields:["videoEmbedUrl","signalText","title_de"],pagination:{pageSize:"12"}};
const feed=homepageFeed(req);
assert(feed.query.fields.includes("content_de"));
assert(!feed.query.fields.includes("content_en"));
assert.deepEqual(feed.project(record),{id:1,homepageVideo:{sr:first,de:second}});
assert.equal(homepageFeed({...req,fields:[...req.fields,"content"]}),null);
assert.equal(homepageFeed({...req,pagination:{pageSize:"15"}}),null);
assert(!req.fields.includes("content"));
assert(record.content);
console.log("CMS homepage videos passed: normalized URLs, ordered selection, translation fallback, omission, opt-out, compact response.");
