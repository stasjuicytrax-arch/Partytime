import * as T from 'three';
import { barWall, screenWall, centreX, width, bar } from './layout';
export type Finish =
  | 'matte'
  | 'velvet'
  | 'metal'
  | 'brushed'
  | 'lacquer'
  | 'velour'
  | 'glass'
  | 'marble'
  | 'wall'
  | 'roof'
  | 'projection'
  | 'printA'
  | 'printB'
  | 'lamp'
  | 'mirror'
  | 'wood';
const vertexShader = `
 attribute vec3 tint;
 varying vec3 p,N,albedo;
 varying vec2 st;
 void main(){
   p=position;N=normal;st=uv;albedo=tint;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`;
const fragmentShader = `
 varying vec3 p,N,albedo;
 varying vec2 st;
 uniform sampler2D art,ao,reflection;
 uniform samplerCube room;
 uniform mat4 mirrorVP;
 uniform float ready,reflectOn;
 float sat(float a){return clamp(a,0.,1.);}
 float sq(float x){return x*x;}
 float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float cloud(vec2 p){return noise(p)*.52+noise(p*2.7)*.29+noise(p*7.9)*.13+noise(p*21.)*.06;}
 vec3 env(vec3 d,float level){
   return ready>0.?textureLod(room,d,level).rgb:mix(vec3(.09,.03,.021),vec3(.39,.26,.18),sat(d.y));
 }
 float lobe(vec3 r,vec3 source,float exponent){return pow(max(0.,dot(r,normalize(source-p))),exponent);}
 float pool(vec2 pos,vec2 center,vec2 rad){vec2 q=(pos-center)/rad;return exp(-dot(q,q));}
 void main(){
   vec3 v=normalize(cameraPosition-p);
   vec3 n=normalize(N);if(dot(n,v)<0.)n=-n;
   float facing=sat(dot(n,v)),fresnel=pow(1.-facing,3.);
   vec3 r=reflect(-v,n);
   vec2 uv=p.xz+vec2(p.y*.77,p.y*.91);
   float grain=hash(floor(uv*760.))-.5;
   vec3 base=albedo;
   vec3 col=base;
   // Light fields correspond to the individual picture bars, sconces and tracks.
   float dz=3.15-abs(p.z),dx=min(${screenWall}-p.x,p.x-(${barWall}));
   float edge=min(dx,dz);
   float shade=texture2D(ao,(p.xz-vec2(${centreX},0.))/vec2(${width},6.3)+.5).r;
   float corners=.61+.39*smoothstep(0.,.78,max(dx,dz));
   float low=.48+.52*smoothstep(.0,.44,p.y);
   float ceilFade=1.-.6*smoothstep(2.21,2.85,p.y);
   float nearZ=exp(-abs(dz)*2.8);
   float pictureX=abs(abs(p.x)-.78)-.39;
   float y=2.07-p.y;
   float beam=nearZ*exp(-sq(pictureX/(.215+.48*max(y,0.)))-sq((y-.24)/.54))*smoothstep(-.075,.07,y);
   float sconces=nearZ*pool(vec2(abs(p.x),p.y),vec2(1.98,1.77),vec2(.37,.45));
   float sideLight=exp(-abs(p.x-(${barWall}))*2.8);
   sconces+=sideLight*pool(vec2(abs(p.z+(${bar.centre})),p.y),vec2(${bar.sconce},1.77),vec2(.41,.44));
   beam+=sideLight*pool(vec2(abs(p.z+(${bar.centre})),p.y),vec2(${bar.light},1.69),vec2(.6,.44))*smoothstep(-.05,.14,y);
   float over=pool(p.xz,vec2(0.,1.5),vec2(2.16,1.13))+.91*pool(p.xz,vec2(-.3,-1.92),vec2(1.48,1.07));
   vec3 key=normalize(vec3(-.72,2.69,-.38)-p);
   vec3 fill=normalize(vec3(1.37,2.59,1.35)-p);
   float keyCos=sat(dot(key,n)),fillCos=sat(dot(fill,n));
   vec3 direct=vec3(1.,.91,.80)*(.14+.34*keyCos+.24*fillCos+.36*over*sat(.55+n.y));
   direct+=vec3(1.,.71,.46)*(.92*beam+.99*sconces);
   direct+=vec3(.095,.022,.025)*(.6-.4*n.y);
   float occ=mix(shade,1.,smoothstep(.0,.62,p.y));
   float shine=lobe(r,vec3(-.72,2.68,-.38),110.)+lobe(r,vec3(1.37,2.68,1.35),95.)+
     lobe(r,vec3(-1.51,2.73,1.7),150.)+lobe(r,vec3(.42,2.73,-2.36),180.);
   col=base*direct*corners*occ;
   #if defined(wall)
     float plaster=.035*(noise(uv*36.)-.5)+.055*grain;
     col=base*(vec3(.53,.32,.4)+vec3(.29,.25,.19)*over+vec3(.62,.44,.28)*beam+vec3(.72,.49,.32)*sconces+plaster);
     col*=corners*low*ceilFade;
     col+=vec3(.132,.12,.126)*nearZ*pool(p.xy,vec2(-.43,2.25),vec2(.65,.47));
     col*=1.-.49*nearZ*pool(vec2(abs(p.x),p.y),vec2(.79,.66),vec2(.58,.65))*step(p.z,0.);
     col+=vec3(.36,.245,.18)*(pow(beam,2.)*.46+sconces*.58);
     col*=1.-.25*exp(-sq((p.y-1.11)/.028));
   #elif defined(roof)
     col=base*(.72+.48*over+grain*.08)+vec3(.09,.055,.05)*nearZ+shine*.04;
   #elif defined(velvet) || defined(velour)
     float nap=cloud(uv*11.)-.48;
     float sheen=pow(1.-facing,2.2);
     col=base*(direct*1.12+vec3(.08,.075,.09))*(.96+.28*nap+.084*grain);
     col+=sheen*(base*.32+vec3(.084,.075,.084))*(.34+keyCos+.66*fillCos);
     col+=pow(keyCos,5.)*vec3(.047,.036,.034);
     #ifdef velvet
       if(p.z < -1.87 && base.b>base.r){
         vec2 local=vec2(abs(p.x-.05)-.805,p.y);
         float contact=pool(local,vec2(0.,.56),vec2(.34,.21))*smoothstep(2.39,2.61,-p.z);
         float cushion=pool(vec2(local.x,p.z),vec2(0.,-2.51),vec2(.32,.23))*(1.-smoothstep(.46,.501,p.y));
         col*=1.-.47*max(contact,cushion);
         col+=vec3(.018,.056,.076)*pool(p.xy,vec2(.35,.91),vec2(1.34,.66))*max(n.y,0.);
       }
       if(p.z>.47)col*=.72+.28*smoothstep(.42,.88,p.y);
     #endif
     col*=occ;
     #ifdef velour
       col*=.53+pool(vec2(p.z,p.y),vec2(p.z,1.45),vec2(1.,1.31))*.49;
       col+=vec3(.115,.03,.039)*pow(fillCos,3.);
       col*=.55+.53*smoothstep(.088,.24,dx);
       col*=low*ceilFade;
     #endif
   #elif defined(metal) || defined(brushed) || defined(mirror)
     float rough=2.25;
     #ifdef brushed
       rough=3.45;
     #endif
     #ifdef mirror
       rough=.13;
     #endif
     vec3 refl=env(r,rough);
     float strips=pow(abs(dot(r,normalize(vec3(.13,1.,.12)))),16.);
     float glint=exp(-sq((r.x+.46)/.043))*.4+exp(-sq((r.z-.52)/.052))*.22;
     col=base*(.147+.24*direct+.74*refl+strips*.21+glint*.47+.61*shine+grain*.022);
     col+=vec3(.225,.179,.116)*(fresnel+.4*shine);
     col*=.4+.6*occ;
     #ifdef brushed
       if(p.x>1.78 && p.z< -2.35 && p.z> -2.96 && p.y>.4 && p.y<1.8){
         col+=vec3(.3,.293,.255)*pow(sat(dot(n,normalize(vec3(-.6,.38,.9)))),4.);
       }
     #endif
     #ifdef mirror
       col=refl*.92+vec3(.075)+shine*1.65;
     #endif
   #elif defined(lacquer) || defined(wood)
     float woodgrain=cloud(vec2(p.x*3.,p.z*104.))-.5;
     col=base*(direct+.11+woodgrain*.23)*occ;
     // Local occlusion from plates and the two napkin holders.
     if(abs(p.y-.785)<.003 && abs(p.x)<1.83 && abs(p.z-1.58)<.635){
       vec2 delta=vec2(mod(p.x,.604)-.302,abs(p.z-1.58)-.407);
       col*=.47+.53*smoothstep(.094,.193,length(delta));
       col*=1.-.7*pool(vec2(abs(p.x),p.z),vec2(.801,1.58),vec2(.135,.11));
       col+=vec3(.11,.123,.14)*pool(p.xz,vec2(.86,1.56),vec2(.8,.47));
     }
     col+=env(r,3.)*(.105+fresnel*.39)+vec3(.22,.19,.16)*shine;
     #ifdef lacquer
       col+=vec3(.024,.022,.021)*(grain+.5);
     #endif
   #elif defined(glass)
     vec3 refl=env(r,.65);
     float rim=pow(1.-facing,1.55);
     float white=pow(max(0.,1.-abs(r.x+.47)),65.)+.9*pow(max(0.,1.-abs(r.z-.38)),53.);
     float opacity=clamp(.115+.72*rim+shine+.45*white+max(refl.g-.41,0.),0.,.99);
     gl_FragColor=vec4((refl*.88+.32+white*.55+shine)*vec3(.95,.97,1.),opacity);
     return;
   #elif defined(lamp)
     col=base*(1.15+.09*n.y);
   #elif defined(printA) || defined(printB)
     col=texture2D(art,st).rgb*vec3(1.05,1.,.94);
     col+=env(r,1.)*.058;
   #elif defined(projection)
     col=texture2D(art,st).rgb;
     col=clamp((col-vec3(.42,.31,.29))*1.56+.31,0.,1.);
     col*=.98-.26*dot(st-.5,st-.5);
   #elif defined(marble)
     vec2 grid=p.xz/.63+vec2(4.5,5.);
     vec2 a=fract(grid);
     float seam=smoothstep(.0,.005,min(min(a.x,1.-a.x),min(a.y,1.-a.y)));
     float tile=mod(floor(grid.x)+floor(grid.y),2.);
     vec2 m=uv+hash(floor(grid))*31.;
     float rock=cloud(m*5.);
     float scratch=abs(cloud(m*2.65+rock*.43)-.5);
     float vein=pow(1.-sat(scratch),49.)*(.5+.5*noise(m*14.));
     vec3 stone=mix(vec3(.147,.136,.14),vec3(.83,.795,.752),tile);
     stone+=vec3(.12,.106,.091)*(rock-.5)+mix(.14,-.058,tile)*vein+grain*.033;
     stone*=.74+.26*seam;
     col=stone*(vec3(.71,.68,.67)+vec3(.24,.23,.21)*over);
     float spot=pool(p.xz,vec2(.122,-.92),vec2(1.48,1.31));
     col+=vec3(.168,.206,.23)*spot*(.65+.35*tile);
     col+=vec3(.36,.43,.48)*spot*lobe(r,vec3(0.,2.7,-.31),33.);
     vec4 mv=mirrorVP*vec4(p,1.);
     vec2 coord=mv.xy/max(mv.w,.0001)*.5+.5;
     vec3 glaze=vec3(.0);
     if(reflectOn>.5)glaze=textureLod(reflection,coord+vec2(rock-.5,grain*.22)*.012,2.8-1.7*fresnel).rgb;
     col=mix(col,glaze,.16+.32*fresnel);
     col+=vec3(.48,.47,.45)*shine;
     col*=shade*(.53+.47*smoothstep(.0,.54,edge));
   #endif
   // The doorway is shielded from the wall lamps by both returns.
   float recess=smoothstep(.0,.48,${barWall}-p.x);
   col*=1.-.49*recess;
   col=max(col,vec3(.0));
   // Soft shoulder on highlights, retaining deep velvet shadows.
   col=min(col,.8)+.26*(1.-exp(-max(col-.8,0.)*4.));
   gl_FragColor=vec4(col,1.);
 }`;

// Linear render targets here carry display-referred values in the same space
// as the authored swatches. No automatic tone mapping in intermediate passes.
export function materials(images: Map<number, T.Texture>, compact: boolean) {
  const n = 512,
    pixels = new Uint8Array(n * n).fill(255);
  const ao = new T.DataTexture(pixels, n, n, T.RedFormat);
  ao.magFilter = T.LinearFilter;
  ao.minFilter = T.LinearMipMapLinearFilter;
  ao.generateMipmaps = true;
  const shade = (x: number, z: number, rx: number, rz: number, s: number, a: number) => {
    const l = Math.max(rx, rz) * 1.6,
      c = Math.cos(a),
      q = Math.sin(a);
    for (
      let i = Math.max(0, Math.floor(((x - centreX - l) / width + 0.5) * n));
      i < Math.min(n, ((x - centreX + l) / width + 0.5) * n);
      i++
    )
      for (
        let j = Math.max(0, Math.floor(((z - l) / 6.3 + 0.5) * n));
        j < Math.min(n, ((z + l) / 6.3 + 0.5) * n);
        j++
      ) {
        const u = (i / n - 0.5) * width + centreX - x,
          v = (j / n - 0.5) * 6.3 - z;
        const d = ((c * u - q * v) / rx) ** 2 + ((q * u + c * v) / rz) ** 2;
        pixels[i + j * n] = Math.round(pixels[i + j * n] * (1 - s * Math.exp(-2.4 * d)));
      }
  };
  const cube = new T.WebGLCubeRenderTarget(compact ? 128 : 256, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const mirror = new T.WebGLRenderTarget(compact ? 384 : 768, compact ? 256 : 512, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const reflected = new T.PerspectiveCamera();
  const common = {
    room: { value: null as T.CubeTexture | null },
    ao: { value: ao },
    reflection: { value: null as T.Texture | null },
    ready: { value: 0 },
    reflectOn: { value: 0 },
    mirrorVP: { value: new T.Matrix4() },
  };
  const cache = new Map<string, T.ShaderMaterial>();
  function get(kind: Finish) {
    if (cache.has(kind)) return cache.get(kind)!;
    const art = images.get(kind === 'projection' ? 1 : kind === 'printA' ? 4 : 7);
    const m = new T.ShaderMaterial({
      defines: { [kind]: 1 },
      uniforms: { ...common, art: { value: art } },
      vertexShader,
      fragmentShader,
      side: T.DoubleSide,
      transparent: kind === 'glass',
      depthWrite: kind !== 'glass',
    });
    m.forceSinglePass = true;
    cache.set(kind, m);
    return m;
  }
  const glowSize = 96;
  const gradient = new Uint8Array(glowSize * glowSize * 4);
  for (let i = 0; i < glowSize ** 2; i++) {
    const d =
      (Math.hypot((i % glowSize) - glowSize * 0.5, Math.floor(i / glowSize) - glowSize * 0.5) / glowSize) * 2;
    gradient.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - d) ** 3)], i * 4);
  }
  const bloom = new T.DataTexture(gradient, glowSize, glowSize);
  bloom.magFilter = T.LinearFilter;
  bloom.needsUpdate = true;
  const flare = (s: number, c: number, opacity: number) => {
    const obj = new T.Sprite(
      new T.SpriteMaterial({
        map: bloom,
        color: c,
        opacity,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    obj.scale.set(s, s, 1);
    obj.renderOrder = 10;
    return obj;
  };
  function bake(scene: T.Scene, ground: T.Mesh) {
    ao.needsUpdate = true;
    ground.visible = true;
    scene.updateMatrixWorld(true);
  }
  function probe(renderer: T.WebGLRenderer, scene: T.Scene) {
    const c = new T.CubeCamera(0.04, 16, cube);
    c.position.set(0.13, 1.46, -0.57);
    c.update(renderer, scene);
    common.room.value = cube.texture;
    common.ready.value = 1;
  }
  function reflect(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    cam: T.PerspectiveCamera,
    floor: T.Mesh,
    enabled: boolean,
  ) {
    common.reflectOn.value = 0;
    if (!enabled) return;
    const p = cam.position.clone();
    p.y *= -1;
    const f = cam.getWorldDirection(new T.Vector3());
    f.y *= -1;
    reflected.position.copy(p);
    reflected.up.set(0, -1, 0);
    reflected.lookAt(p.add(f));
    reflected.projectionMatrix.copy(cam.projectionMatrix);
    reflected.updateMatrixWorld();
    common.mirrorVP.value.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse);
    floor.visible = false;
    common.reflection.value = null;
    renderer.setRenderTarget(mirror);
    renderer.render(scene, reflected);
    renderer.setRenderTarget(null);
    floor.visible = true;
    common.reflection.value = mirror.texture;
    common.reflectOn.value = 1;
  }
  function dispose() {
    cache.forEach((m) => m.dispose());
    cube.dispose();
    mirror.dispose();
    ao.dispose();
    bloom.dispose();
    images.forEach((t) => t.dispose());
  }
  return { get, shade, flare, bake, probe, reflect, dispose };
}
