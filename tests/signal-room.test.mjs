import test from "node:test";
import assert from "node:assert/strict";
import { makeCloud, stride } from "../app/signal/point-cloud.js";
import { existsSync } from "node:fs";
import { galleryFor } from "../app/museum/museum.js";
import { detailScreens, readRoomLocation, roomPath } from "../app/signal/detail-model.js";

const goal = sign => Float32Array.from({length: 512*stride}, (_,i)=>
  i%4 === 3 ? .75 : sign*.4*Math.sin(i*.74));

test("Light particles disperse, settle at exact target, and can replay",()=>{
  const cloud=makeCloud(512);
  const leaf=goal(1);
  cloud.target(leaf);
  cloud.update(1);
  assert.deepEqual(cloud.current,leaf);
  cloud.target(leaf);
  cloud.update(.5);
  assert.notDeepEqual(cloud.current,leaf);
  assert.ok(cloud.current.every(Number.isFinite));
  cloud.update(1);
  assert.deepEqual(cloud.current,leaf);
});

test("Reversing a transition preserves visible positions and brightness",()=>{
  const cloud=makeCloud(512);
  const b=goal(-1);
  cloud.target(goal(1));
  cloud.update(.52);
  const half=cloud.current.slice();
  cloud.target(b);
  cloud.update(0);
  assert.deepEqual(cloud.current,half);
  cloud.update(.6);
  assert.notDeepEqual(cloud.current,half);
  assert.notDeepEqual(cloud.current,b);
  cloud.update(1.13);
  assert.deepEqual(cloud.current,b);
});

const profiles = {
  leafia: { slug:"leafia" },
  widgetgame: { slug:"widgetplay" },
  loadnote: { slug:"loadnote" },
  studyseed: { slug:"studyseed", previewStatus:"作成中" },
  yolkaboo: { slug:"yolkaboo" },
};

for (const lang of ["ja","en"]) {
  const rooms=galleryFor(lang,profiles);
  const read=path=>readRoomLocation(rooms,new URL(path,"https://example.org"));
  test(lang+" detail sections round-trip and preserve the app on return to the room",()=>{
    rooms.forEach(({slug,previewStatus},selected)=>{
      for(const view of [null,"overview","features","screens"]) {
        const path=roomPath(lang,slug,view);
        assert.ok(path.startsWith("/"+lang+"/"));
        assert.deepEqual(read(path),{selected,view:view && previewStatus ? "overview" : view});
      }
      assert.deepEqual(read("/"+lang+"/apps/"+slug+"#old"),{selected,view:"overview"});
    });
    assert.deepEqual(read("/"+lang+"/#exhibition-courtyard"),{selected:0,view:null});
  });

  test(lang+" screen viewer pairs captions with localized images and excludes unreleased previews",()=>{
    const shots = filenames => ({ screenshots:filenames.map(src=>({src,alt:src.split("/").at(-1)})) });
    for (const room of rooms) {
      const product=room.previewStatus ? null
        : room.slug==="leafia" ? shots(["plants","calendar","today-care","detail","statistics","records"]
            .map(file=>"/assets/leafia/interior/"+lang+"/"+file+".jpg"))
        : room.slug==="widgetplay" ? shots(["/assets/widgetplay/widget-guide.jpg"]) : shots([]);
      const screens=detailScreens(room,product,lang);
      const count=room.previewStatus ? 0 : ["leafia","widgetplay"].includes(room.slug) ? 6 : 5;
      assert.equal(screens.length,count);
      assert.equal(new Set(screens.map(item=>item.src)).size,count);
      for(const {src,alt,caption,description} of screens) {
        assert.ok(alt && caption && description);
        assert.ok(existsSync(new URL("../public"+src,import.meta.url)),src);
      }
      if(room.slug==="leafia") assert.ok(screens[0].src.endsWith("/"+lang+"/today-care.jpg"));
      if(room.slug==="loadnote") assert.ok(screens[0].src.includes("loadnote-"+lang+"-"));
    }
  });
}
