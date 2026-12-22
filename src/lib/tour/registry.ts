import * as T from 'three';
import { surfaces, studioShadows } from './surfaces';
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
 uniform sampler2D art,ao,reflection,finishMap,shadeA,shadeB;
 uniform mat4 sunA,sunB;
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
 vec3 env(vec3 d,float level){
   return ready>0.?textureLod(room,d,level).rgb:mix(vec3(.09,.03,.021),vec3(.39,.26,.18),sat(d.y));
 }
 // Fixed Poisson offsets give stable soft shadow edges as the view rotates.
 float contact(sampler2D source, mat4 matrix, vec3 point, float radius) {
   vec3 q=(matrix*vec4(point,1.)).xyz*.5+.5;
   float sum=0.;
   const vec2 taps[9]=vec2[9](vec2(0.),vec2(.51,-.22),vec2(-.65,.22),vec2(-.3,-.48),
     vec2(.15,.55),vec2(.88,.4),vec2(-.62,.76),vec2(-.9,-.31),vec2(.32,-.88));
   for(int i=0;i<9;i++){
     float z=texture2D(source,q.xy+taps[i]*radius).r;
     sum+=smoothstep(.00045,.00165,q.z-z);
   }
   return sum/9.;
 }
 vec3 brushedNormal(vec3 n,vec2 slopes) {
   vec3 tangent=normalize(cross(n,abs(n.y)>.94?vec3(0.,0.,1.):vec3(0.,1.,0.)));
   return normalize(n+tangent*slopes.x+cross(n,tangent)*slopes.y);
 }
 float lobe(vec3 r,vec3 source,float exponent){return pow(max(0.,dot(r,normalize(source-p))),exponent);}
 float pool(vec2 pos,vec2 center,vec2 rad){vec2 q=(pos-center)/rad;return exp(-dot(q,q));}
 void main(){
   vec3 v=normalize(cameraPosition-p);
   vec3 n=normalize(N);if(dot(n,v)<0.)n=-n;
   // Object-space mapping keeps fibres and polish attached to curved surfaces.
   vec2 uv=p.xz+vec2(p.y*.77,p.y*.91);
   vec2 plane=abs(n.y)>.68?p.xz:(abs(n.x)>.71?p.zy:p.xy);
   #if defined(velvet) || defined(velour)
     uv=vec2(p.x-p.z*.72,p.y+p.z*.55+p.x*.18);
   #endif
   vec4 fibres=texture2D(finishMap,uv*1.72)-.5;
   float grain=texture2D(finishMap,uv*2.7).a-.5;
   #if defined(velvet) || defined(velour)
     n=brushedNormal(n,vec2(fibres.r,grain)*.12+fibres.ba*.057);
   #elif defined(brushed) || defined(metal)
     n=brushedNormal(n,vec2(fibres.a,fibres.r)*.033);
   #elif defined(wall)
     n=brushedNormal(n,fibres.ar*.059);
   #endif
   float facing=sat(dot(n,v)),fresnel=pow(1.-facing,3.);
   vec3 r=reflect(-v,n);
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
   float castA=0.,castB=0.;
   #if defined(velvet)||defined(wood)||defined(marble)||defined(lacquer)
     #ifdef marble
       float kernel=.0036;
     #else
       float kernel=.00135;
     #endif
     castA=contact(shadeA,sunA,p+n*.012,kernel);
     castB=contact(shadeB,sunB,p+n*.012,kernel);
   #endif
   float visibility=1.-.315*castA-.225*castB;
   col=base*direct*corners*occ;
   #if defined(wall)
     // Fine stipple lacquer over a softly mottled, warm red ground.
     vec4 finish=texture2D(finishMap,plane*.68);
     float pigment=.085*(finish.r-.5)+.058*(finish.b-.5)+.052*grain+.022*fibres.r;
     float wallWash=pool(p.xy,vec2(-.62,2.185),vec2(.43,.34))*nearZ;
     float centerWash=pool(p.xy,vec2(.22,1.31),vec2(1.63,.93))*nearZ;
     col=vec3(.403,.013,.046)+vec3(.128,.022,.041)*over;
     col+=vec3(.205,.021,.037)*centerWash;
     col+=vec3(.329,.042,.044)*beam+vec3(.39,.051,.041)*sconces;
     col+=vec3(.289,.257,.231)*(wallWash*.72+pow(sconces,3.)*.52+pow(beam,3.)*.23);
     col+=vec3(.24,.173,.155)*lobe(r,vec3(-1.11,2.59,-2.47),19.);
     col+=vec3(.23,.156,.121)*lobe(r,vec3(1.1,2.6,1.73),23.);
     col*=1.+pigment;
     col+=vec3(.052,.031,.043)*pigment;
     col*=corners*low*ceilFade;
     col*=1.-.52*nearZ*pool(vec2(abs(p.x),p.y),vec2(.79,.66),vec2(.58,.65))*step(p.z,0.);
     // Frame stand-off and a soft, directional falloff behind the pictures.
     vec2 gap=abs(vec2(pictureX+.013,p.y-1.68))-vec2(.224,.286);
     float border=length(max(gap,vec2(.0)));
     col*=1.-.56*exp(-border*26.)*nearZ*(1.-smoothstep(1.42,1.5,abs(p.x)));
     col*=1.-.38*sideLight*exp(-sq((p.y-.89)/.092));
   #elif defined(roof)
     col=base*(.72+.48*over+grain*.08)+vec3(.09,.055,.05)*nearZ+shine*.04;
   #elif defined(velvet) || defined(velour)
     // Velvet has dark face-on pile and a broad grazing lobe tinted by the yarn.
     vec2 warp=vec2(uv.x+fibres.b*.008,uv.y+fibres.r*.011);
     vec4 nap=texture2D(finishMap,warp*.95)-.5;
     float mottling=nap.r*.21+nap.b*.098+fibres.r*.19+grain*.21;
     vec3 keyH=normalize(key+v);
     vec3 fillH=normalize(fill+v);
     float pile=pow(sat(1.-sq(dot(n,keyH))),2.4)*(.12+keyCos);
     pile+=.63*pow(sat(1.-sq(dot(n,fillH))),2.7)*(.07+fillCos);
     float sheen=pow(1.-facing,2.4);
     vec3 napTint=mix(sqrt(base),vec3(.94,.92,.89),.18);
     col=base*(direct*.98+vec3(.045,.048,.066))*(.96+mottling);
     col+=napTint*(.234*pile+.36*sheen*(.36+keyCos+.64*fillCos))*(1.+nap.r*.6);
     col+=vec3(.038,.041,.047)*pow(keyCos,5.);
     #ifdef velvet
       if(p.z < -1.87 && base.b>base.r){
         float signX=sign(p.x-.05);
         vec2 local=p.xz-vec2(.05+signX*.805,-2.496);
         local=mat2(.994,-.11*signX,.11*signX,.994)*local;
         float wing=abs(local.x);
         float cushion=pool(vec2(local.x,p.y),vec2(0.,.572),vec2(.314,.198))*smoothstep(.06,.172,-local.y);
         float seat=pool(vec2(local.x,local.y),vec2(0.,-.032),vec2(.342,.19))*(1.-smoothstep(.465,.502,p.y));
         float seam=exp(-sq((p.y-.334)/.018))*.45+exp(-sq((p.y-.644)/.018))*smoothstep(.31,.36,wing)*.44;
         float arm=smoothstep(.204,.353,wing)*(1.-smoothstep(.294,.394,wing))*exp(-sq((p.y-.483)/.115));
         float rimLight=pool(p.xy,vec2(-.14,1.32),vec2(1.44,.52));
         col+=vec3(.064,.12,.145)*rimLight*(.3+.7*sat(n.y));
         col+=vec3(.016,.052,.082)*pool(local,vec2(.16,.29),vec2(.34,.24))*sat(n.y);
         col*=1.-.61*max(cushion,seat);
         col*=(1.-seam)*(1.-arm*.43);
       }
       if(p.z>.47 && p.y<.85)col*=.72+.28*smoothstep(.42,.88,p.y);
     #endif
     col*=occ*(.18+.82*visibility);
     col+=base*vec3(.072,.116,.113)*smoothstep(.69,1.24,p.y);
     #ifdef velour
       col*=.52+pool(vec2(p.z,p.y),vec2(p.z,1.45),vec2(1.,1.31))*.49;
       col+=vec3(.176,.028,.047)*pow(fillCos,3.);
       col*=.28+.89*smoothstep(.094,.26,dx);
       col*=low*ceilFade;
     #endif
   #elif defined(metal) || defined(brushed) || defined(mirror)
     float rough=2.62+fibres.r*.72;
     #ifdef brushed
       rough=4.43+fibres.r*.68;
     #endif
     #ifdef mirror
       rough=.13;
     #endif
     vec3 refl=env(r,rough);
     float strips=pow(abs(dot(r,normalize(vec3(.13,1.,.12)))),16.);
     float glint=exp(-sq((r.x+.46)/.043))*.4+exp(-sq((r.z-.52)/.052))*.22;
     col=base*(.147+.24*direct+.74*refl+strips*.21+glint*.47+.61*shine+grain*.022);
     col+=vec3(.225,.179,.116)*(fresnel+.4*shine);
     float satin=texture2D(finishMap,plane*vec2(.34,8.2)).r-.5;
     float goldLight=pool(p.xy,vec2(-.83,2.1),vec2(.78,.97))+.62*pool(p.xy,vec2(1.34,1.52),vec2(.69,1.44));
     col+=base*(.085+.15*goldLight+.105*satin+.08*fibres.b);
     col+=vec3(.62,.54,.39)*pow(sat(dot(r,normalize(vec3(.58,.42,.76)))),28.)*base.r;
     col*=.4+.6*occ;
     #ifdef brushed
       if(p.x>1.78 && p.z< -2.35 && p.z> -2.96 && p.y>.4 && p.y<1.8){
         col*=.8;col+=vec3(.22,.213,.185)*pow(sat(dot(n,normalize(vec3(-.6,.38,.9)))),4.);
       }
     #endif
     #ifdef mirror
       col=refl*.92+vec3(.075)+shine*1.65;
     #endif
   #elif defined(lacquer) || defined(wood)
     vec2 q=plane*vec2(.36,1.61);
     float wobble=texture2D(finishMap,q*.45).b-.5;
     q.y+=wobble*.054;
     vec4 woodData=texture2D(finishMap,q);
     float woodgrain=woodData.r*.55+woodData.b*.45-.5;
     float rings=sin((q.y+.015*woodgrain)*271.);
     float contrast=.31*woodgrain+.033*rings+.061*grain;
     col=base*(direct+.094+contrast)*occ;
     // Local occlusion from plates and the two napkin holders.
     if(abs(p.y-.785)<.003 && abs(p.x)<1.83 && abs(p.z-1.58)<.635){
       vec2 delta=vec2(mod(p.x,.604)-.302,abs(p.z-1.58)-.407);
       col*=.47+.53*smoothstep(.094,.193,length(delta));
       col*=1.-.7*pool(vec2(abs(p.x),p.z),vec2(.801,1.58),vec2(.135,.11));
       col+=vec3(.11,.123,.14)*pool(p.xz,vec2(.86,1.56),vec2(.8,.47));
     }
     col+=env(r,3.8+woodgrain*.7)*(.113+fresnel*.39)+vec3(.22,.19,.16)*shine;
     #ifdef wood
       col+=vec3(.23,.226,.21)*lobe(r,vec3(.59,2.59,1.63),31.)*sat(n.y);
     #endif
     col*=mix(visibility,1.,.26);
     #ifdef lacquer
       col+=vec3(.024,.022,.021)*(grain+.5);
     #endif
   #elif defined(glass)
     vec3 refl=env(r,.65);
     float rim=pow(1.-facing,1.55);
     float white=pow(max(0.,1.-abs(r.x+.47)),65.)+.9*pow(max(0.,1.-abs(r.z-.38)),53.);
     float opacity=clamp(.061+.64*rim+shine+.36*white+max(refl.g-.41,0.),0.,.99);
     gl_FragColor=vec4((refl*.91+.185+white*.6+shine)*vec3(.95,.97,1.),opacity);
     return;
   #elif defined(lamp)
     col=base*(1.08+.13*n.y+.09*abs(n.y)+.034*grain);
   #elif defined(printA) || defined(printB)
     col=texture2D(art,st).rgb*vec3(1.05,1.,.94);
     col+=env(r,1.)*.058;
   #elif defined(projection)
     col=texture2D(art,st).rgb;
     col=clamp((col-vec3(.42,.31,.29))*1.78+.22,0.,1.);
     col*=.98-.26*dot(st-.5,st-.5);
   #elif defined(marble)
     vec2 grid=p.xz/.63+vec2(4.5,5.);
     vec2 a=fract(grid);
     float seam=smoothstep(.0,.005,min(min(a.x,1.-a.x),min(a.y,1.-a.y)));
     float tile=mod(floor(grid.x)+floor(grid.y),2.);
     vec2 m=uv+hash(floor(grid))*31.;
     vec4 mineral=texture2D(finishMap,m*.52);
     float rock=mineral.b;
     float fault=mineral.g;
     vec4 detail=texture2D(finishMap,mat2(.91,.42,-.42,.91)*m*1.25);
     float vein=fault*(.46+.76*detail.r)+detail.g*.57*rock;
     vein+=texture2D(finishMap,m*1.6).g*.37*smoothstep(.37,.68,detail.b);
     vec3 stone=mix(vec3(.136,.129,.135),vec3(.87,.86,.852),tile);
     stone+=vec3(.124,.114,.11)*(rock-.5)+mix(.395,-.094,tile)*vein+grain*.052;
     stone*=.74+.26*seam;
     col=stone*(vec3(.71,.68,.67)+vec3(.24,.23,.21)*over);
     float spot=pool(p.xz,vec2(.122,-.92),vec2(1.48,1.31));
     col+=vec3(.168,.206,.23)*spot*(.65+.35*tile);
     col+=vec3(.36,.43,.48)*spot*lobe(r,vec3(0.,2.7,-.31),33.);
     vec4 mv=mirrorVP*vec4(p,1.);
     vec2 coord=mv.xy/max(mv.w,.0001)*.5+.5;
     vec3 glaze=vec3(.0);
     if(reflectOn>.5)glaze=textureLod(reflection,coord+vec2(rock-.5,grain*.22)*.012,2.1+mineral.r*1.23-1.49*fresnel).rgb;
     col=mix(col,glaze*vec3(1.,.93,.89),.115+.365*fresnel+.066*(1.-tile));
     col+=vec3(.48,.47,.45)*shine;
     col*=pow(shade,.74)*(.48+.52*smoothstep(.0,.55,edge))*mix(visibility,1.,.31);
   #endif
   // The doorway is shielded from the wall lamps by both returns.
   float recess=smoothstep(.0,.48,${barWall}-p.x);
   col*=1.-.49*recess;
   float lum=dot(col,vec3(.2126,.7152,.0722));
   col=mix(vec3(lum),col,.937);
   col=col*vec3(1.028,.998,.978)+vec3(.003,.004,.012)*(1.-sat(lum*2.));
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
  const map = surfaces(),
    shadow = studioShadows(compact);
  const common = {
    ...shadow.uniforms,
    finishMap: { value: map },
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
    shadow.bake(renderer, scene);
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
    map.dispose();
    shadow.dispose();
    cube.dispose();
    mirror.dispose();
    ao.dispose();
    bloom.dispose();
    images.forEach((t) => t.dispose());
  }
  return { get, shade, flare, bake, probe, reflect, dispose };
}
