import * as T from './three.module.js';
let seed = 87321;
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const pick = (a) => a[Math.floor(rand() * a.length)];
export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d');
}
export function paint(p, x, y, w, h, color) {
  p.fillStyle = color;
  p.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
}
export function texture(p) {
  const tex = new T.CanvasTexture(p.canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = T.NearestFilter;
  tex.anisotropy = 4;
  return tex;
}
export const road = (d) => 0.52 * Math.sin(d * 0.21) - 0.28 * Math.sin(d * 0.37);
export const shore = (d) => -12 + 3 * Math.sin(0.18 * d) + 1.4 * Math.cos(0.31 * d);
export function pathDistance(x, d) {
  const segment = (ax, ay, bx, by) => {
    const a = bx - ax,
      b = by - ay,
      k = Math.max(0, Math.min(1, ((x - ax) * a + (d - ay) * b) / (a * a + b * b)));
    return Math.hypot(x - ax - k * a, d - ay - k * b);
  };
  return Math.min(
    segment(0, 35.8, -10.35, 34),
    segment(-10.35, 34, -13.36, 29),
    segment(-13.36, 29, -13.15, 25.9),
    segment(-13.15, 25.9, -9.11, 19),
    segment(-9.11, 19, -0.1, 19),
  );
}
const fieldCode = `
uniform float t;
float gust(vec2 p){
 float f=sin(p.x*.54+p.y*.24-t*1.85+sin(p.y*.45+t*.36));
 return smoothstep(-.65,.95,f)*(.68+.32*sin(t*.86-p.x*.24));
}
float sunlight(vec2 p){
 float cloudShade=sin(p.x*.181-t*.34+p.y*.11)+.58*sin(p.x*.31-p.y*.2-t*.61)+.34*cos(p.y*.3+p.x*.09-t*.17);
 return smoothstep(-1.12,.55,cloudShade);
}
vec3 atmosphere(vec3 c, float d){
 return mix(c,vec3(.74,.83,.58),.96*smoothstep(15.,82.,d));
}`;
function shader(u, vertexShader, fragmentShader, opts = {}) {
  return new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, ...opts });
}
function panorama(scene, u) {
  const sky = new T.Mesh(
    new T.SphereGeometry(176, 56, 24),
    shader(
      u,
      `
 varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
      `
 varying vec3 ray;
 uniform sampler2D cloud;
 uniform float t;
 void main(){
 vec3 r=normalize(ray);
 float a=atan(r.x,-r.z);
 float h=asin(r.y);
 float v=clamp((h-.012)*1.98,0.,1.);
 float x=.51+a*.63661977-t*.0049;
 float seam=abs(fract(x)-.5);
 float alt=clamp(v*.84+.18+.07*sin(8.*x+v*3.),0.,1.);
 vec3 col=mix(texture2D(cloud,vec2(x,v)).rgb,texture2D(cloud,vec2(x+.43,alt)).rgb,smoothstep(.266,.499,seam));
 col=mix(col,vec3(.26,.65,.79),smoothstep(.4,.73,h));
 float q=floor(a*510.)/510.;
 float ridge=.043+.018*sin(q*7.)+.012*cos(q*17.)+.006*sin(q*39.)+.003*sin(q*118.)+.0013*cos(q*331.);
 float lower=.027+.016*cos(q*10.)+.009*sin(q*22.)+.002*sin(q*119.);
 float layer=floor(h*540.)/540.;
 float slope=sin(q*36.+layer*52.)*.5+cos(q*126.+layer*80.)*.16;
 float trees=.012*sin(q*23.)+.004*sin(q*167.)+.002*cos(q*535.);
 float scrub=step(.39,fract(sin(floor(q*352.)*3.+floor(h*330.))*427.2));
 float fold=floor((slope+.32*cos(q*68.-layer*136.)+.15*scrub)*4.)*.25;
 if(h<ridge) col=mix(vec3(.73,.86,.62),vec3(.46,.73,.63),smoothstep(.0,.08,h))+.053*fold;
 if(h<lower) col=mix(vec3(.75,.84,.55),vec3(.37,.62,.47),smoothstep(-.02,.06,h))+.079*fold;
 if(h<.012+trees*.65)col=mix(vec3(.54,.71,.4),vec3(.68,.8,.5),.38+.18*scrub+slope*.5);
 if(h<.004) col=mix(vec3(.72,.84,.53),vec3(.61,.78,.52),smoothstep(-.022,.004,h))+.017*scrub;
 gl_FragColor=vec4(col,1.);
 }`,
      { side: T.BackSide, depthWrite: false },
    ),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -5;
  scene.add(sky);
}
function turf() {
  const p = canvas(1024, 1024);
  paint(p, 0, 0, 1024, 1024, '#a9af50');
  for (let i = 0; i < 25000; i++) {
    let x = rand() * 1024,
      y = rand() * 1024;
    const k =
      Math.sin(x / 99 + y / 62) +
      0.75 * Math.cos(y / 22 - x / 52) +
      0.52 * Math.sin(y / 10 + x / 18) +
      rand() * 0.7;
    const colors =
      k < -0.55
        ? ['#758942', '#7f9744', '#83964b']
        : k < 0.65
          ? ['#9ea344', '#9faa46', '#94a349']
          : ['#b8b44d', '#c5be53', '#cfca60'];
    paint(p, x, y, rand() * 22 + 2, rand() * 7 + 1, pick(colors));
  }
  for (let i = 0; i < 41000; i++)
    paint(
      p,
      rand() * 1024,
      rand() * 1024,
      1 + rand() * 7,
      1 + rand() * 2,
      pick(['#374d2d4f', '#ffdf7066', '#ffffa340']),
    );
  const m = new T.CanvasTexture(p.canvas);
  m.wrapS = m.wrapT = T.RepeatWrapping;
  m.magFilter = T.NearestFilter;
  return m;
}
function earth(scene, u) {
  u.land = { value: turf() };
  // Register ground shadows to the surveyed footprint, independent of the view.
  const shade = canvas(1536, 1536);
  shade.scale(32, 32);
  shade.translate(24, 0);
  function cast(x, y, w, h, opacity) {
    shade.fillStyle = 'rgba(0,0,0,' + opacity + ')';
    shade.beginPath();
    shade.moveTo(x - w, y);
    shade.lineTo(x + w, y);
    shade.lineTo(x + w + h * 0.93, y - h * 0.43);
    shade.lineTo(x - w + h * 0.93, y - h * 0.43);
    shade.fill();
  }
  cast(2.35, 39.4, 4.53, 3.28, 0.91);
  cast(3.22, 8.45, 0.09, 1.5, 0.82);
  cast(4.53, 7.85, 1.28, 0.95, 0.8);
  cast(-4.6, 14, 0.063, 3.72, 0.86);
  for (const [a, b, width] of [
    [-12.96, 34, 1.96],
    [-15.48, 29, 1.88],
    [-14.91, 25.9, 1.5],
    [-11.22, 19, 1.6],
  ]) {
    shade.fillStyle = 'rgba(0,0,0,.55)';
    shade.fillRect(a, b - width * 0.5 - 0.13, b === 34 ? 3.83 : b === 19 ? 2.9 : 3.16, width + 0.22);
  }
  for (const [a, b, width] of [
    [-16.55, 29, 0.16],
    [-12.45, 19, 0.13],
    [-12.76, 34, 0.28],
  ])
    cast(a, b, width, 1.65, 0.67);
  const mask = new T.CanvasTexture(shade.canvas);
  mask.flipY = false;
  mask.magFilter = T.NearestFilter;
  u.castMap = { value: mask };
  const geo = new T.PlaneGeometry(180, 180);
  geo.rotateX(-Math.PI / 2);
  const mat = shader(
    u,
    `
 varying vec3 wp;
 void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
    fieldCode +
      `
 varying vec3 wp;
 uniform sampler2D land,castMap;
 float track(vec2 p,vec2 a,vec2 b){
  vec2 q=p-a,dir=b-a;
  return length(q-dir*clamp(dot(q,dir)/dot(dir,dir),0.,1.));
 }
 float grit(vec2 p){
  vec3 k=fract(vec3(p.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);
 }
 void main(){
  vec2 p=vec2(wp.x,-wp.z);
  // Resolve wave bands in world space. At a grazing angle one pixel
  // covers many crests, even at modest camera distances.
  vec2 span=fwidth(p);
  float footprint=span.y+.23*span.x;
  float detail=1.-smoothstep(.035,.24,footprint);
  float broad=1.-smoothstep(.13,.67,footprint);
  float d=distance(cameraPosition,wp);
  vec2 pixel=floor(p*vec2(24.,35.));
  vec2 q=floor(p*22.)/22.;
  float chips=grit(pixel);
  float sun=sunlight(p);
  vec3 c=texture2D(land,p/56.).rgb;
  float grassLight=gust(p);
  c=mix(c*vec3(.78,.87,.9),vec3(.27,.39,.28),.23)*(.92+.12*grassLight);
  float lane=abs(q.x-.52*sin(q.y*.21)+.28*sin(q.y*.37));
  float bank=q.x+12.-3.*sin(.18*q.y)-1.4*cos(.31*q.y);
  float stripe=abs(lane-.83);
  float scatter=grit(floor(pixel*.4));
  float ribbon=.1*sin(q.y*1.7)+.04*sin(q.y*5.)+.055*cos(q.y*3.);
  float edge=lane+chips*.1+scatter*.1+ribbon;
  float footpath=min(track(q,vec2(0.,35.8),vec2(-10.35,34.)),track(q,vec2(-10.35,34.),vec2(-13.36,29.)));
  footpath=min(footpath,track(q,vec2(-13.36,29.),vec2(-13.15,25.9)));
  footpath=min(footpath,track(q,vec2(-13.15,25.9),vec2(-9.11,19.)));
  footpath=min(footpath,track(q,vec2(-9.11,19.),vec2(-.1,19.)));
  float worn=1.-smoothstep(.38,1.07,footpath+.08*chips+.13*scatter);
  float clay=.5+.25*sin(q.x*3.-q.y*.6)+.25*sin(q.y*2.6+q.x*1.9);
  float dust=floor((clay+.14*scatter)*5.)*.2;
  c=mix(c,mix(vec3(.53,.49,.34),vec3(.86,.76,.51),dust)*(.94+chips*.08),worn);
  bool yard=p.y>37.3+scatter*.4 && p.y<46. && p.x> -2.9 && p.x<7.6;
  if(edge<1.81||yard){
   float rut=1.-smoothstep(.07,.25,abs(stripe+.42*ribbon)+.043*scatter);
   vec3 gravel=mix(vec3(.57,.53,.38),vec3(.92,.835,.59),.28+.36*dust+.11*scatter+.09*chips+.17*rut);
   if(chips>.981)gravel*=.72;
   if(scatter>.967&&chips<.48)gravel*=1.08;
   if(yard)gravel*=.84;
   c=mix(c,gravel,yard?1.:1.-smoothstep(1.46,1.84,edge));
  }
  if(bank<.36&&bank> -6.7)c*=vec3(.7,.83,.88);
  float wet=sin(q.y*.9+2.)*.62+sin(q.y*1.45)*.53+.14*scatter;
  bool pool=lane<1.32 && abs(q.x-.76*cos(q.y*.338)+.17*sin(q.y*4.))<.56*(wet-.43)+.095*chips && q.y<36.;
  if((bank<0.&&bank> -6.)||pool){
   vec2 water=mix(p,q,.5*detail);
   float wave=sin(water.y*17.+water.x*1.35-t*2.2+sin(water.x*6.-t*1.2)+1.36*sin(water.x*2.2+water.y*5.3));
   float light=detail*smoothstep(.6,1.,wave)*smoothstep(.08,.87,sin(water.x*6.3+water.y*8.6-t*1.2));
   c=mix(vec3(.27,.61,.59),vec3(.63,.86,.75),smoothstep(0.,1.7,min(-bank,bank+6.)));
   if(pool)c=mix(vec3(.59,.62,.48),vec3(.76,.86,.74),clamp(.54*wet+.24*wave+.16*chips,0.,1.));
   float glint=sin(water.y*8.5+sin(water.x*2.+t*.91)*.83-t*1.35);
   float softness=.12+min(1.,footprint*4.);
   float ripple=broad*smoothstep(.68-softness,.68+softness,glint)*smoothstep(.27,.83,sin(water.x*4.+water.y*3.-t*.9));
   if(!pool){
    float shoal=min(-bank,bank+6.);
    c=mix(vec3(.16,.39,.36),c,smoothstep(-.1,.67,shoal+wave*.11*detail));
    c+=vec3(.066,.06,.015)*sin(p.x*1.8+p.y*.8+.18*wave*detail);
    float pathOfLight=smoothstep(.04,.81,sin(p.y*.82+.39*p.x)+.2*wave*detail);
    c+=vec3(.33,.31,.22)*(ripple+.12*(1.-broad))*(.13+.87*pathOfLight)*(.36+.64*sun);
    light*=.25+.56*pathOfLight;
    c+=vec3(.19,.25,.17)*broad*(1.-smoothstep(.02,.15,shoal))*smoothstep(.1,.7,glint);
   }else c=mix(c,vec3(.51,.8,.77),.25+.44*ripple);
   c+=vec3(.26,.23,.2)*light;
  }
  float shade=texture2D(castMap,(p+vec2(24.,0.))/48.).a;
  if(bank>=0.&&lane>1.5&&!yard){
   float clump=grit(floor(p*vec2(3.,5.)));
   c=mix(c,c*vec3(.67,.77,.82),smoothstep(.68,.98,clump+.19*scatter)*.58);
  }
  c*=mix(vec3(.62,.72,.82),vec3(1.05,1.02,.99),sun);
  c=mix(c,c*vec3(.34,.44,.59)+vec3(.015,.04,.066),shade);
  // A low viewing angle reflects more sky. Looking down reveals submerged marks.
  float transmission=(bank<0.&&bank> -6.)?.56*smoothstep(.06,.42,cameraPosition.y/d):0.;
  gl_FragColor=vec4(atmosphere(c,d),1.-transmission);
 }`,
    { transparent: true },
  );
  const bed = new T.Mesh(geo, new T.MeshBasicMaterial({ color: '#287974' }));
  bed.position.set(0, -1.22, -20);
  scene.add(bed);
  const mesh = new T.Mesh(geo, mat);
  mesh.renderOrder = -1;
  mesh.position.z = -20;
  scene.add(mesh);
}
function blades() {
  const p = canvas(384, 64);
  for (let j = 0; j < 8; j++) {
    const x = j * 48,
      flower = j === 3 || j === 7;
    const base = pick(['#35472f', '#495635', '#464f2b', '#3e553b']);
    for (let i = 0; i < 32; i++) {
      const a = rand() * 32 + 7,
        tip = Math.max(3, Math.min(44, a + (a - 21) * 0.24 + rand() * 10 - 3));
      const b =
        flower && i % 9 === 0
          ? 47 + rand() * 12
          : (20 + rand() * 33) * (1 - 0.017 * Math.abs(a - 23)) + (j % 3) * 2;
      const green = pick(['#7e8839', '#8b953d', '#a6a543', '#6b7f3c', '#acaa45']);
      const gold = pick(['#d3b74c', '#d2c555', '#e4ca5e', '#b4bc54']);
      for (let l = 0; l < b; l += 1) {
        const f = l / b,
          xx = x + a + (tip - a) * f * f;
        paint(
          p,
          xx,
          63 - l,
          f > 0.94 ? 1 : f > 0.74 ? 2 : 3,
          1,
          f < 0.22 ? base : f < 0.69 ? green : gold,
        );
      }
      if (flower && i % 9 === 0) {
        paint(p, x + tip - 2, 63 - b, 5, 2, '#d28928');
        paint(p, x + tip - 1, 61 - b, 4, 3, j === 7 ? '#fef7cf' : '#ffcb36');
      } else if (i % 6 === 0 && b > 27) paint(p, x + tip, 61 - b, 2, 3, '#ffe492');
    }
  }
  const tex = new T.CanvasTexture(p.canvas);
  tex.magFilter = T.NearestFilter;
  return tex;
}
function meadow(scene, u) {
  const base = new T.PlaneGeometry(1, 1, 1, 2),
    geo = new T.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute('position', base.attributes.position);
  geo.setAttribute('uv', base.attributes.uv);
  const points = [],
    tints = [];
  for (let i = 0; i < 32500; i++) {
    const d = rand() * 84 - 20,
      x = (rand() - 0.5) * (i < 16000 ? 30 : 92);
    const gap = Math.abs(x - road(d)),
      bank = x - shore(d);
    if (gap < 1.52 + rand() * 0.24 || (bank < 0 && bank > -6) || (d > 37 && d < 46 && x > -3 && x < 7.7))
      continue;
    if (x < 0 && d > 17 && d < 37 && bank >= 0) {
      if (pathDistance(x, d) < 0.72 + rand() * 0.24) continue;
      if (
        (Math.abs(d - 34) < 1.23 && x < -9) ||
        (Math.abs(d - 29) < 1.14 && x < -12) ||
        (Math.abs(d - 25.9) < 1 && x < -12) ||
        (Math.abs(d - 19) < 1.05 && x < -8.3)
      )
        continue;
    }
    const patch = 0.5 + 0.26 * Math.sin(x * 0.54 + d * 0.36) + 0.24 * Math.sin(d * 1.48 - x * 0.6);
    const h = (0.23 + rand() ** 2 * 0.43) * (0.81 + 0.54 * patch) * (gap < 2.1 ? 0.81 : 1);
    const apron = Math.hypot((x - 3.57) * 1.48, d - 38.15);
    const mow = 0.1 + 0.9 * T.MathUtils.smoothstep(apron + rand() * 0.62, 2.5, 4.66);
    points.push(x, h * mow, -d, rand());
    tints.push(
      patch * 0.72 + rand() * 0.28,
      rand() > 0.984 - 0.12 * patch ** 3 ? (rand() > 0.55 ? 3 : 7) : pick([0, 1, 2, 4, 5, 6]),
    );
  }
  geo.setAttribute('root', new T.InstancedBufferAttribute(new Float32Array(points), 4));
  geo.setAttribute('tint', new T.InstancedBufferAttribute(new Float32Array(tints), 2));
  geo.instanceCount = points.length / 4;
  u.blades = { value: blades() };
  const mat = shader(
    u,
    fieldCode +
      `
 uniform vec2 visitor;
 attribute vec4 root;attribute vec2 tint;
 varying vec2 coords;varying vec3 shade;varying float depth;
 void main(){
  vec3 p=vec3(root.x,0.,root.z);
  vec2 q=vec2(p.x,-p.z);
  float h=root.y,a=uv.y;
  depth=distance(p,cameraPosition);
  float wind=gust(q);
  vec2 side=vec2(viewMatrix[0].x,viewMatrix[2].x);
  vec2 offset=p.xz-visitor;
  float proximity=1.-smoothstep(.18,1.24,length(offset));
  float bend=.04+.42*wind+.16*sin(t*3.6-q.x*1.97+q.y+root.w*6.);
  vec2 lean=vec2(bend,bend*.23)+proximity*normalize(offset+.001)*.82;
  p.xz+=side*position.x*h*(.84+root.w*.29)+lean*a*a*h;
  p.y+=a*h*(1.-min(.7,.36*dot(lean,lean)));
  coords=vec2((tint.y+uv.x)/8.,uv.y);
  shade=mix(vec3(.52,.69,.84),vec3(1.07,1.04,.98),sunlight(q))*(.79+tint.x*.32+.14*wind)*mix(vec3(.72,.8,.87),vec3(1.22,1.15,1.),a);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    `
 uniform sampler2D blades;varying vec2 coords;varying vec3 shade;varying float depth;
 void main(){
  vec4 tex=texture2D(blades,coords);
  if(tex.a<.12)discard;
  // Mip levels mix transparent black into the tips. Restore the leaf
  // pigment and keep coverage separate from the color.
  vec3 color=min(tex.rgb/max(tex.a,.32),vec3(1.))*shade;
  color=mix(color,vec3(.57,.63,.31)*shade,.18*(1.-smoothstep(1.,6.,depth)));
  vec3 farGrass=vec3(.67,.69,.32)*shade;
  color=mix(color,farGrass,.71*smoothstep(6.,29.,depth));
  float coverage=smoothstep(.12,.64,tex.a)*(.32+.68*smoothstep(0.,.15,coords.y));
  gl_FragColor=vec4(mix(color,vec3(.74,.83,.58),.94*smoothstep(9.,53.,depth)),coverage);
 }`,
    { side: T.DoubleSide, alphaToCoverage: true },
  );
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
}
export function fieldWorld(scene, cloud) {
  cloud.wrapS = T.MirroredRepeatWrapping;
  const u = { t: { value: 0 }, cloud: { value: cloud }, visitor: { value: new T.Vector2() } };
  panorama(scene, u);
  earth(scene, u);
  meadow(scene, u);
  return (time, x, d) => {
    u.t.value = time;
    u.visitor.value.set(x, -d);
  };
}
