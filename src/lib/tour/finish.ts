import * as T from 'three';

// Contact shade and light diffusion in one pass. Distances are reconstructed
// in view space so a wall far away does not darken a foreground silhouette.
export function lens(compact: boolean) {
  const size = new T.Vector2();
  const buffer = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    samples: compact ? 2 : 4,
    generateMipmaps: true,
    minFilter: T.LinearMipMapLinearFilter,
  });
  const scene = new T.Scene();
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const plane = new T.PlaneGeometry(2, 2);
  const uniforms = {
    colour: { value: buffer.texture },
    depthMap: { value: buffer.depthTexture },
    inverseProjection: { value: new T.Matrix4() },
    pixel: { value: new T.Vector2() },
    amount: { value: 1 },
    lod: { value: 1 },
  };
  const shader = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    defines: { SAMPLES: compact ? 8 : 16 },
    vertexShader: `
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D colour,depthMap;
      uniform mat4 inverseProjection;
      uniform vec2 pixel;
      uniform float amount,lod;
      vec3 viewPoint(vec2 uv) {
        float depth=texture2D(depthMap,uv).r;
        vec4 v=inverseProjection*vec4(uv*2.-1.,depth*2.-1.,1.);
        return v.xyz/v.w;
      }
      float occlusion(){
        vec3 p=viewPoint(coord);
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        if(-p.z>22.)return 0.;
        float units=max(.00001,-p.z*inverseProjection[1][1]*2.*pixel.y);
        // Rotate the sampling spiral per pixel to break up stepped bands.
        float angle=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec2 axis=vec2(cos(angle),sin(angle));
        float ao=0.;
        for(int i=0;i<SAMPLES;i++){
          float t=(float(i)+.5)/float(SAMPLES);
          float extent=.014+.23*t*t;
          vec2 pos=coord+axis*pixel*clamp(extent/units,1.3,54.);
          vec3 d=viewPoint((floor(pos/pixel)+.5)*pixel)-p;
          float d2=dot(d,d);
          float cosTheta=(dot(d,n)-.0018)*inversesqrt(d2+.000002);
          ao+=max(0.,cosTheta-.065)*(1.-smoothstep(.0,.125,d2));
          axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
        }
        return min(.45,ao*2.0/float(SAMPLES));
      }
      vec3 lights(float level){
        vec3 c=textureLod(colour,coord,level).rgb;
        return c*smoothstep(.4,.96,dot(c,vec3(.29,.57,.14)));
      }
      void main(){
        vec3 c=textureLod(colour,coord,0.).rgb;
        float ao=occlusion();
        c*=1.-ao*amount*vec3(.84,.9,1.);
        vec3 halation=lights(lod+1.9)*.145+lights(lod+3.45)*.24+lights(lod+4.8)*.21;
        c+=halation*(1.-c)*vec3(1.,.945,.862);
        c+=.05*(c-textureLod(colour,coord,1.2).rgb);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const mesh = new T.Mesh(plane, shader);
  mesh.frustumCulled = false;
  scene.add(mesh);
  function draw(renderer: T.WebGLRenderer, model: T.Scene, camera: T.PerspectiveCamera, overview: number) {
    renderer.getDrawingBufferSize(size);
    buffer.setSize(size.x, size.y);
    uniforms.pixel.value.set(1 / size.x, 1 / size.y);
    uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse);
    uniforms.lod.value = Math.log2(Math.max(0.75, size.y / 720));
    uniforms.amount.value = 0.91 - 0.48 * overview;
    renderer.setRenderTarget(buffer);
    renderer.render(model, camera);
    renderer.setRenderTarget(null);
    renderer.render(scene, screen);
  }
  return {
    draw,
    dispose() {
      plane.dispose();
      shader.dispose();
      buffer.dispose();
    },
  };
}
