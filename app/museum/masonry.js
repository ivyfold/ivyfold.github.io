import * as THREE from "three";
import { glazingShadow } from "./daylight.js";
import { BAY_WIDTH } from "./gallery-path.js";

// Stone has the same scale on a curved soffit, a turned capital and a long
// wall. Project in building space so the grain continues around corners.
export function limestone(map, plan) {
  map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
  const stone = new THREE.MeshBasicMaterial({ map });
  stone.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      drumRadius: { value: plan.radius },
      drumSector: { value: 2*Math.PI / plan.walls.length },
      bayWidth: { value: BAY_WIDTH },
    });
    const varyings = "varying vec3 place; varying vec3 faceNormal;\n";
    shader.vertexShader = varyings + shader.vertexShader.replace("#include <begin_vertex>", `
      #include <begin_vertex>
      vec4 site = vec4(position,1.);
      vec3 direction = normal;
      #ifdef USE_INSTANCING
        site = instanceMatrix * site;
        direction = mat3(instanceMatrix) * direction;
      #endif
      place = (modelMatrix * site).xyz;
      faceNormal = inverseTransformDirection(normalMatrix * direction, viewMatrix);
    `);
    shader.fragmentShader = varyings + `
      uniform float drumRadius, drumSector, bayWidth;
      ${glazingShadow}
    ` + shader.fragmentShader.replace("#include <map_fragment>", `
      vec3 n = normalize(faceNormal);
      vec3 w = n*n;
      w *= w;
      w /= max(.01, w.x+w.y+w.z);
      vec3 p = place*.66;
      vec3 grain = texture2D(map,p.zy).rgb*w.x + texture2D(map,p.xz).rgb*w.y
                 + texture2D(map,p.xy).rgb*w.z;
      vec3 cut = grain * vec3(1.82,2.04,2.41);
      float fleck = texture2D(map, vec2(place.x+.47*place.z,place.y-.57*place.z)*2.31).r;
      cut *= clamp(.97+1.1*(fleck-.168),.65,1.24);

      // Resolve the nearest bay in the polygon, including the projecting
      // pilasters. Pools of warm light belong to the fittings, not the view.
      vec2 ground = vec2(place.x,-place.z);
      float a = atan(ground.x, ground.y);
      float local = mod(a+.5*drumSector,drumSector)-.5*drumSector;
      float x = abs(sin(local))*length(ground);
      float z = drumRadius - cos(local)*length(ground);
      float y = place.y;
      float joint = abs(x - bayWidth/6.);
      float corner = bayWidth*.5-x;
      vec3 sun = normalize(vec3(-7.,16.,6.));
      vec2 projected = ground - vec2(sun.x,-sun.z)*y/sun.y;
      float level = smoothstep(3.81,4.44,y);
      float sky = max(0.,dot(n,sun));
      float reveal = smoothstep(-1.21,.36,z);
      float cornice = abs(y-3.9);
      float ao = (.49+.51*smoothstep(0.,.53,cornice))*(.28+.72*smoothstep(.015,.45,y));
      ao *= .75+.25*smoothstep(.0,.88,min(corner,joint)+.68*z);
      float light = daylight(projected)*sky*smoothstep(.02,.42,cornice);
      vec3 skyFill = mix(vec3(.26,.21,.17),vec3(.63,.67,.73),.5+.5*n.y);
      float rib = sin(7.0*a+y*.67);
      float sunPatch = smoothstep(.22,.87,rib+cos(12.*a-y*.52)*.72);
      float strut = abs(fract(.66*y + .58*dot(ground,vec2(.79,.61)))-.5);
      float rim = sunPatch * smoothstep(.017,.13,strut)*sky*reveal;
      vec3 ambient = skyFill*(.57+.21*level+.39*sky)*(.51+.49*reveal);
      vec3 direct = vec3(2.92,2.53,2.01)*
        (light*reveal*(.48+.79*level) + rim*(.13+.67*level));
      vec3 lampDist = vec3(joint,y-5.84,z-.68);
      vec3 postDist = vec3(corner,y-4.66,z-.92);
      vec3 lowDist = vec3(joint,y-2.67,z-.73);
      float lamps = .74/(.29+dot(lampDist,lampDist)) + 1.3/(.3+dot(postDist,postDist))
                  + .61/(.31+dot(lowDist,lowDist));
      vec3 tungsten = vec3(1.,.59,.26)*lamps*(.62+.38*reveal);
      diffuseColor.rgb = cut * (ambient+direct+tungsten)*ao;
    `);
  };
  return stone;
}

// Profile points are ordered from the outer face down the inner reveal.
// Split adjacent voussoirs with an inset bed joint and chamfer both arrises.
export function archivolt(rx, ry, spring, count, profile, joint = 0) {
  const pos = [], uv = [], cells = []; // Keep sharp edges between the carved faces.
  function point(t, step) {
    const [r,z] = step;
    return [(rx+r)*Math.cos(t), spring+(ry+r)*Math.sin(t), z];
  }
  function face(a,b,c,d) {
    const i = pos.length/3;
    pos.push(...a,...b,...c,...d);
    uv.push(0,0,1,0,1,1,0,1);
    cells.push(i,i+1,i+2,i,i+2,i+3);
  }
  for (let i=0; i<count; ++i) {
    const a = Math.PI*i/count + joint, b = Math.PI*(i+1)/count - joint;
    const outer = profile.map(p => point(a,p));
    const inner = profile.map(p => point(b,p));
    for (let j=1; j<profile.length; ++j) {
      face(outer[j-1],inner[j-1],inner[j],outer[j]);
      if (!joint) continue;
      const backA = k => [outer[k][0],outer[k][1],-.07];
      const backB = k => [inner[k][0],inner[k][1],-.07];
      face(outer[j-1],outer[j],backA(j),backA(j-1));
      face(inner[j],inner[j-1],backB(j-1),backB(j));
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  geom.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  geom.setIndex(cells);
  geom.computeVertexNormals();
  return geom;
}
