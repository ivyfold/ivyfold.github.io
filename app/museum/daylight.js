import * as THREE from "three";

export const glazingShadow = `
    // A skewed projection of the overhead glazing. The frame casts a wider
    // shadow every five panes. The softer mask breaks up the pools of light.
    float daylight(vec2 point) {
      vec2 q = mat2(.89,-.52,.47,.95) * point;
      float mask = .36 + .39*cos(1.11*q.x+.28*q.y-.7)
                       + .31*sin(.81*q.y+.19*q.x+1.)
                       + .17*sin(.97*q.x-.31*q.y+.21);
      vec2 pane = q / vec2(.84, 1.16) + vec2(.27,.44);
      pane.y += .012*q.x*q.x;
      vec2 bar = abs(fract(pane+.5)-.5);
      float beam = abs(fract(pane.x*.2+.5)-.5)*5.;
      float openPane = smoothstep(.0,.073,min(bar.x,bar.y));
      return smoothstep(.35,.66,mask) * (.10+.90*openPane) * smoothstep(.03,.19,beam);
    }
`;

// A single sun projects across the whole floor. Nothing that casts a shadow
// moves, so capture the depth map once after cut-out leaf textures have loaded.
export function lightRotunda(scene, renderer, radius, compact) {
  scene.fog = new THREE.FogExp2("#a48f7c", .013);
  const sky = new THREE.HemisphereLight("#cedffb", "#c4895c", 1.03);
  const sun = new THREE.DirectionalLight("#fff0d5", 3.53);
  const extent = radius + 1;
  sun.position.set(-7,16,6).normalize().multiplyScalar(extent * 2);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  const resolution = Math.min(renderer.capabilities.maxTextureSize, compact ? 1024 : 2048);
  sun.shadow.mapSize.set(resolution,resolution);
  Object.assign(sun.shadow.camera, {
    left: -extent, right: extent, top: extent, bottom: -extent,
    near: .5, far: 3.2 * extent,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -.00018;
  sun.shadow.normalBias = .019;
  sun.shadow.radius = 1.7;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const fill = new THREE.DirectionalLight("#ffd49e", .64);
  fill.position.set(5,3,-7);
  scene.add(sky, sun, sun.target, fill);
  return sun;
}

export function shadowBooth(group) {
  group.traverse(part => {
    if (!part.isMesh || part.material.transparent) return;
    part.receiveShadow = !part.material.isMeshBasicMaterial;
    part.castShadow = part.receiveShadow || part.material.alphaTest > 0 || part.geometry.type === "BoxGeometry";
  });
}

// Render the optics only on a camera or asset update. A half-resolution pass
// uses the resolved depth buffer for contact shading, soft lamp bloom and
// sunlight through the dusty air. No second draw of the building is needed.
export function photographicView(renderer, camera, hdr, compact) {
  if (!hdr) {
    return { draw: scene => renderer.render(scene, camera), resize() {}, dispose() {} };
  }
  const gl = renderer.getContext();
  const supported = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES);
  const depthTexture = new THREE.DepthTexture(1, 1);
  const target = new THREE.WebGLRenderTarget(1,1,{
    depthTexture, type: THREE.HalfFloatType,
    samples: compact ? 0 : supported.find(n => n <= 4) ?? 0,
  });
  const veil = new THREE.WebGLRenderTarget(1,1,{ depthBuffer: false });
  const uniforms = {
    colorMap: { value: target.texture }, depthMap: { value: depthTexture },
    pixel: { value: new THREE.Vector2() },
    lens: { value: new THREE.Vector2() },
    bounds: { value: new THREE.Vector2(camera.near,camera.far) },
    observer: { value: camera.matrixWorld },
  };
  const vertexShader = `
    varying vec2 p;
    void main() {
      p = uv;
      gl_Position = vec4(position.xy,0.,1.);
    }`;
  const optics = new THREE.ShaderMaterial({
    uniforms, vertexShader, depthTest: false, depthWrite: false,
    fragmentShader: `
    uniform sampler2D colorMap, depthMap;
    uniform vec2 pixel, lens, bounds;
    uniform mat4 observer;
    varying vec2 p;
    vec3 viewPoint(vec2 uv) {
      float z = texture2D(depthMap,uv).r;
      float distanceToEye = bounds.x * bounds.y / mix(bounds.y,bounds.x,z);
      return vec3((uv*2.-1.)*lens,-1.) * distanceToEye;
    }
    // At silhouettes use the tangent on the side nearest the centre sample.
    vec3 tangentAt(vec3 c, vec2 d) {
      vec3 a = viewPoint(p+d)-c, b = c-viewPoint(p-d);
      return abs(a.z)<abs(b.z) ? a : b;
    }
    void main() {
      vec3 c = viewPoint(p);
      vec3 normal = normalize(cross(tangentAt(c,vec2(pixel.x,0.)),tangentAt(c,vec2(0.,pixel.y))));
      float occ = 0.;
      vec3 bloom = vec3(0.);
      vec2 v = vec2(.6,.8);
      float spread = clamp(.34 / (-c.z*lens.y),.006,.084);
      for (int i=0; i<14; i++) {
        float t = (float(i)+.85)/14.;
        vec2 axis = v*vec2(lens.y/lens.x,1.);
        vec3 delta = viewPoint(p+axis*(spread*t*t+pixel.y*1.5))-c;
        float d = max(length(delta),.0001);
        occ += max(0.,dot(normal,delta)/d-.115) * (1.-smoothstep(.05,.68,d));
        vec3 lamp = texture2D(colorMap,p+axis*t*t*.029).rgb;
        bloom += clamp(lamp-.725,0.,2.5);
        v = mat2(-.73737,.67549,-.67549,-.73737) * v;
      }

      // Integrate a few broad shafts below the roof. The shafts and their
      // intersections with the woodwork stay in world space when turning.
      vec3 start = observer[3].xyz;
      vec3 ray = mat3(observer)*c;
      float path = min(length(ray),30.);
      vec3 stepRay = normalize(ray)*(path/10.);
      float sun = 0.;
      for (int i=0; i<10; i++) {
        vec3 a = start + (float(i)+.5)*stepRay;
        vec2 q = a.xz + a.y*vec2(.4375,-.375);
        float beam = dot(q,vec2(.89,-.43));
        float band = 1.-smoothstep(.33,2.54,abs(beam-3.1));
        sun += band * (.58+.42*sin(beam*7.+.5)) * (1.-smoothstep(5.,12.,abs(q.y)));
      }
      vec3 haze = vec3(.92,.79,.63)*sun*path*.00065;
      gl_FragColor = vec4(bloom*.053+haze, clamp(1.-occ*.169,.44,1.));
    }`,
  });
  const finish = new THREE.ShaderMaterial({
    uniforms: { ...uniforms, veil: { value: veil.texture } },
    vertexShader, depthTest: false, depthWrite: false,
    fragmentShader: `
    uniform sampler2D veil, colorMap;
    uniform vec2 pixel;
    varying vec2 p;
    void main() {
      vec3 light = texture2D(colorMap,p).rgb;
      vec2 d = vec2(pixel.x,pixel.y)*2.1;
      vec4 scatter = texture2D(veil,p)*.44 +
        (texture2D(veil,p+d)+texture2D(veil,p-d)+texture2D(veil,p+vec2(-d.x,d.y))+
        texture2D(veil,p+vec2(d.x,-d.y)))*.14;
      vec3 rgb = light*scatter.a + scatter.rgb*.255;
      float luminance = dot(rgb,vec3(.2126,.7152,.0722));
      rgb = mix(vec3(luminance),rgb,.929);
      rgb *= mix(vec3(.94,.994,1.065),vec3(1.047,1.01,.97),smoothstep(.02,.53,luminance));
      // Soft shoulder for bright panes and brass, retaining neutral paper.
      rgb = max(rgb,vec3(0.));
      rgb = rgb*(2.1*rgb+.21)/(rgb*(1.88*rgb+.67)+.275);
      rgb += vec3(.0036,.0028,.0024);
      vec2 q = (p-.5)*2.;
      rgb *= 1.02-.115*dot(q,q);
      gl_FragColor = vec4(rgb,1.);
      #include <colorspace_fragment>
    }`,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2,2),optics);
  screen.frustumCulled = false;
  const ortho = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  return {
    resize() {
      const {x,y} = renderer.getDrawingBufferSize(new THREE.Vector2());
      target.setSize(x,y);
      veil.setSize(Math.ceil(x/2),Math.ceil(y/2));
      uniforms.pixel.value.set(1/x,1/y);
      const f = Math.tan(THREE.MathUtils.degToRad(camera.fov/2));
      uniforms.lens.value.set(f*camera.aspect,f);
    },
    draw(scene) {
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      screen.material = optics;
      renderer.setRenderTarget(veil);
      renderer.render(screen,ortho);
      screen.material = finish;
      renderer.setRenderTarget(null);
      renderer.render(screen,ortho);
    },
    dispose() {
      [target,veil,screen.geometry,optics,finish].forEach(item => item.dispose());
    },
  };
}
