import * as THREE from "three";
import { mesh, panel } from "./architecture.js";
import { ferns } from "./greenhouse.js";
import { shadowBooth } from "./daylight.js";

// Bronze standards mark the threshold. Viewed edge-on from inside the
// gallery, the arms, opaline shades and planted urns are separate solids.
export function foyerLights(parent, m, standards) {
  const profile = points => new THREE.LatheGeometry(points.map(([r,y]) => new THREE.Vector2(r,y)), 24);
  const foot = profile([[.49,0],[.50,.057],[.492,.08],[.431,.12],[.422,.166],[.343,.195],
    [.284,.302],[.269,.352],[.311,.384],[.35,.411],[.498,.529],[.512,.779],[.509,.848],
    [.545,.872],[.543,.91],[.462,.922],[.426,.797],[0,.798]]);
  const shaft = profile([[.257,.8],[.237,1.067],[.211,1.137],[.172,1.164],[.162,1.27],[.181,1.33],
    [.143,1.365],[.118,1.5],[.115,2.77],[.168,2.836],[.08,2.973],[.066,3.432],
    [.174,3.575],[.172,3.61],[.08,3.642],[.08,3.777]]);
  const cup = profile([[.043,-.297],[.061,-.25],[.047,-.221],[.108,-.155],[.149,-.12],[.142,-.087]]);
  const apex = profile([[.138,.091],[.147,.115],[.102,.139],[.086,.183],[.047,.202],[.053,.251],[0,.345]]);
  const globe = new THREE.SphereGeometry(.171,20,14);
  const brass = m.gilt;
  const glass = new THREE.MeshBasicMaterial({ color: new THREE.Color(4.08,2.26,.83) });
  // The vertical ribs in each shade catch alternating bands of light.
  const p = globe.attributes.position;
  const color = new THREE.BufferAttribute(new Float32Array(p.count*3),3);
  for (let i=0; i<p.count; ++i) {
    const h = p.getY(i)/.171;
    const q = (.92 - .61*h*h) * (i%2 ? .84 : 1.05);
    color.setXYZ(i,1.22*q,q,q*q);
  }
  globe.setAttribute("color",color);
  glass.vertexColors = true;
  const basketWire = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(.322,.395,0), new THREE.Vector3(.523,.561,0), new THREE.Vector3(.527,.839,0),
  ]),6,.014,5);
  for (const { x,z } of standards) {
    const stand = new THREE.Group();
    stand.position.set(x,0,z);
    parent.add(stand);
    panel(stand,m.shade,0,.013,0,2.35,2.35).rotation.x = -Math.PI/2;
    mesh(stand,foot,m.iron,0,0,0);
    mesh(stand,shaft,m.iron,0,0,0);
    for (const [r,y,h] of [[.482,.087,.019],[.422,.164,.027],[.35,.418,.013],[.517,.814,.017],
      [.546,.91,.025],[.185,1.326,.022],[.128,1.526,.053],[.131,2.708,.048],[.161,2.826,.034],[.178,3.617,.03]]) {
      mesh(stand,new THREE.CylinderGeometry(r,r,h,24),brass,0,y,0);
    }
    for (let i=0;i<24;i++) {
      const azimuth = i*Math.PI/12;
      mesh(stand,basketWire,brass,0,0,0).rotation.y = azimuth;
      if (i%2===0) {
        mesh(stand,new THREE.CylinderGeometry(.009,.013,1.21,5),brass,
          Math.sin(azimuth)*.116,2.11,Math.cos(azimuth)*.116);
      }
    }
    ferns(stand)(0,.939,0,1.47,43);
    function lantern(holder,offset,y) {
      mesh(holder,cup,brass,offset,y,0);
      mesh(holder,globe,glass,offset,y,0).scale.y = 1.14;
      mesh(holder,apex,brass,offset,y,0);
      const light = new THREE.Sprite(new THREE.SpriteMaterial({
        map:m.halo.map, transparent:true, blending:THREE.AdditiveBlending,
        opacity:.69, depthWrite:false,
      }));
      light.position.set(offset,y,0);
      light.scale.setScalar(1.92);
      holder.add(light);
    }
    lantern(stand,0,4.035);
    for (let i=0; i<4; ++i) {
      const arm = new THREE.Group();
      arm.rotation.y = i*Math.PI/2 - Math.sign(x)*.15;
      stand.add(arm);
      const sweep = [[0,2.884],[.235,2.953],[.394,3.119],[.542,3.145],[.59,3.251],[.56,3.324]];
      const curl = [[.069,3.41],[.228,3.196],[.413,3.109],[.489,3.012],
        [.431,2.95],[.364,2.981],[.387,3.02]];
      for (const line of [sweep,curl]) {
        const path = new THREE.CatmullRomCurve3(line.map(([u,h]) => new THREE.Vector3(u,h,0)));
        mesh(arm,new THREE.TubeGeometry(path,20,line === sweep ? .034 : .019,6),brass,0,0,0);
      }
      lantern(arm,.56,3.577);
    }
    shadowBooth(stand);
  }
}
