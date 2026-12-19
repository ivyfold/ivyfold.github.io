import * as THREE from "three";
import { box, inscription, panel, unlit, walnut } from "./architecture.js";
import { appOverview } from "./museum.js";
import { greenhouse } from "./greenhouse.js";
import { playArcade } from "./playArcade.js";
import { readingRoom } from "./readingRoom.js";
import { training } from "./training.js";
import { circuit } from "./circuit.js";

// The cabinet and the prints share a registration point with the partitions.
// Expose the rear as another exhibit rather than a blank surface in the aisle.
function partition(group, m, booth, wall, icon, scenery, central) {
  const back = new THREE.Group();
  back.position.set(wall.x, 0, wall.z);
  back.rotation.y = Math.PI - wall.turn;
  group.add(back);
  const width = wall.width;
  const surface = .282;
  const height = wall.height;
  box(back, m.wood, 0, height/2, .116, width, height, .318);
  const count = Math.ceil(width / 1.65);
  const step = width/count;
  for (let i=0; i<count; ++i) {
    const x = step*(i+.5-count/2);
    walnut(back,m,x,.365,surface,step-.032,.62);
    walnut(back,m,x,1.86,surface,step-.032,2.27);
  }
  for (const y of [.07,.695,3.035]) box(back,m.gilt,0,y,.291,width,.027,.042);
  if (width > 4 || !central) {
    const n = central ? 2 : 1;
    const w = Math.min(1.62,width/2-.12);
    for (let i=0; i<n; ++i) {
      const x = central ? (i*2-1)*(width/2-w/2-.13) : 0;
      panel(back,scenery,x,1.86,.303,w,2.23,[i ? .016 : .225,.196,.188,.482]);
    }
  }
  if (!central) return;
  box(back,m.gilt,0,2,.298,1.35,1.35,.03);
  const plaque = panel(back,unlit(icon),0,2,.32,1.298,1.298);
  const caption = panel(back,inscription(booth.room.name,true),0,1.016,.32,2.02,.344);
  if (!booth.room.previewStatus) plaque.userData.target = caption.userData.target = appOverview(booth.room);
}

const designs = { leafia: greenhouse, widgetgame: playArcade, loadnote: training, studyseed: readingRoom, yolkaboo: circuit };

export function pavilion(group, m, booth, texture, scenery) {
  const icon = texture(booth.room.entranceIcon);
  booth.layout.walls.forEach((wall,i) => partition(group,m,booth,wall,icon,scenery,i === 0));
  designs[booth.room.id]?.(group,m,booth,texture);
}
