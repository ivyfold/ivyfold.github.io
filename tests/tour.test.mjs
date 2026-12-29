import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { galleryFor } from "../app/museum/museum.js";
import { detailScreens } from "../app/signal/detail-model.js";
import { createTour, showcaseScreens } from "../app/signal/tour.js";

const file=src=>new URL("../public"+src,import.meta.url);
const near=(x,y,eps=1e-8)=>assert.ok(Math.abs(x-y)<eps,x+" ≠ "+y);
const order={leafia:[5,0,3,1],widgetplay:[0,6,2,1],loadnote:[4,0,1,2],yolkaboo:[3,0,1,4]};
const extras={widgetplay:[6,"guessing.jpg"],loadnote:[5,"edit.png"]};
const clips=[
  ["leafia",1,"watering",1.05,[[.43,.821,.372],[2.10,.811,.127]]],
  ["widgetplay",1,"guessing",.9,[[.633,.5,.914],[1.9,.147,.793],[2.93,.493,.793],[3.93,.669,.793],[4.967,.5,.914]]],
  ["loadnote",1,"sets",.82,[[1.83,.5,.449],[2.73,.5,.449]]],
  ["loadnote",2,"copy",.86,[[1.47,.316,.803],[2.80,.684,.570]]],
];

for(const lang of ["ja","en"]) {
  const ja=lang==="ja";
  const pending=ja?"詳細は公開時にお知らせします。":"Details will be shared at launch.";
  const rooms=galleryFor(lang,{
    leafia:{slug:"leafia"}, widgetgame:{slug:"widgetplay"}, loadnote:{slug:"loadnote"},
    yolkaboo:{slug:"yolkaboo"}, studyseed:{slug:"studyseed",previewStatus:ja?"作成中":"In development"},
  });
  const localized=ja?/[ぁ-んァ-ン一-龯]/:/^[^ぁ-んァ-ン一-龯]+$/;

  for(const room of rooms) {
    const {slug}=room;
    const {chapters,starts,total,frame}=createTour(room,lang,pending);
    test(lang+" "+slug+" keeps the localized gallery intact and resolves tour screens",()=>{
      const files=slug==="leafia" ? ["plants","calendar","today-care","detail","statistics","records"]
        .map(name=>"/assets/leafia/interior/"+lang+"/"+name+".jpg")
        : slug==="widgetplay" ? ["/assets/widgetplay/widget-guide.jpg"] : [];
      const product=room.previewStatus ? null : {screenshots:files.map(src=>({src,alt:src}))};
      const base=detailScreens(room,product,lang);
      const expected=base.map(s=>s.src);
      const screens=showcaseScreens(room,base,lang);
      if(extras[slug]) {
        const [index,name]=extras[slug];
        assert.equal(expected.length,index);
        expected.push("/assets/signal/"+name);
        const {alt,caption,description}=screens[index];
        for(const text of [alt,caption,description]) assert.match(text,localized);
      }
      assert.deepEqual(screens.map(s=>s.src),expected);
      for(const {src,alt,caption,description} of screens) {
        assert.ok(alt && caption && description && statSync(file(src)).size>0,src);
      }
      if(slug==="studyseed") {
        assert.deepEqual(screens,[]);
        assert.deepEqual(showcaseScreens(room,[{src:"private.png"}],lang),[]);
        assert.deepEqual(chapters,[{seconds:12,cues:[[0,pending]]}]);
        return;
      }
      assert.deepEqual(chapters.map(c=>c.screen),order[slug]);
      for(const chapter of chapters) assert.ok(screens[chapter.screen]);
    });

    test(lang+" "+slug+" switches chapters and captions at their exact boundaries",()=>{
      assert.deepEqual(frame(-1),frame(0));
      assert.deepEqual(frame(total+1),frame(total));
      for(const t of [0,total]) {
        near(frame(t).scan,0);
        near(frame(t).build,0);
      }
      chapters.forEach(({seconds,cues,film},i)=>{
        const start=starts[i],edge=frame(start);
        near(start+seconds,starts[i+1]??total);
        assert.equal(edge.index,i);
        assert.equal(edge.scan,0);
        if(i) {
          const before=frame(start-1e-6);
          assert.equal(before.index,i-1);
          for(const key of ["angle","lift","scale","build","scan"]) near(before[key],edge[key],.001);
        }
        if(!film) assert.equal(frame(start+seconds/2).clipTime,null);
        assert.equal(cues[0][0],0);
        cues.forEach(([at,caption],j)=>{
          assert.match(caption,localized);
          assert.equal(frame(start+at).cue,caption);
          if(j) assert.equal(frame(start+at-.001).cue,cues[j-1][1]);
        });
      });
    });
  }

  for(const [slug,index,name,lead,taps] of clips) {
    test(lang+" "+name+" tracks the recording and its tap windows after seeking",()=>{
      const {starts,frame}=createTour(rooms.find(r=>r.slug===slug),lang,pending);
      const at=starts[index]+lead,part=frame(at).part;
      assert.equal(part.film,"/assets/signal/"+name+".mp4");
      assert.deepEqual(part.taps,taps);
      if(name==="copy") assert.equal(part.poster,"/assets/signal/copy.jpg");
      if(part.poster) assert.ok(statSync(file(part.poster)).size>0);
      // The four single-track MP4s use version 0 media headers, with duration in track ticks.
      const mp4=readFileSync(file(part.film)),mdhd=mp4.indexOf("mdhd");
      assert.ok(mdhd>0 && mp4[mdhd+4]===0);
      const length=mp4.readUInt32BE(mdhd+20)/mp4.readUInt32BE(mdhd+16);
      near(part.length,length);
      assert.equal(frame(at-.001).inFilm,false);
      assert.equal(frame(at).inFilm,true);
      assert.equal(frame(at+length-.001).inFilm,true);
      assert.equal(frame(at+length).inFilm,false);
      near(frame(at+length+.1).clipTime,length);
      near(frame(at+.25).clipTime,.25);
      for(const [offset,x,y] of taps) {
        const t=at+offset;
        assert.equal(frame(t-.181).tap,undefined);
        near(frame(t-.18).tap.progress,0);
        const tap=frame(t).tap;
        assert.deepEqual([tap.x,tap.y],[x,y]);
        near(tap.progress,.18/.68);
        assert.equal(frame(t+.50).tap,undefined);
      }
    });
  }
}
