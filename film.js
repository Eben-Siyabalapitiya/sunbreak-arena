import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { FXAAShader } from "three/addons/shaders/FXAAShader.js";

// Short-radius depth obscurance and a wide highlight kernel share one pass.
export function createFilm(renderer, scene, camera) {
  const size = new T.Vector2();
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthTexture: new T.DepthTexture(1, 1),
  });
  const composer = new EffectComposer(renderer, target);
  composer.setPixelRatio(1);
  const grade = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      depthMap: { value: null },
      pixel: { value: new T.Vector2() },
      tint: { value: new T.Vector3() },
      nf: { value: new T.Vector2(camera.near, camera.far) },
    },
    vertexShader: FXAAShader.vertexShader,
    fragmentShader: `
 varying vec2 vUv;
 uniform sampler2D tDiffuse,depthMap;
 uniform vec2 pixel,nf;
 uniform vec3 tint;
 float depthAt(vec2 uv){return nf.x*nf.y/(nf.y-texture2D(depthMap,uv).r*(nf.y-nf.x));}
 void main(){
 vec3 c=texture2D(tDiffuse,vUv).rgb;
 float z=depthAt(vUv),ao=0.;
 vec3 glow=vec3(0.);
 vec2 off=vec2(1.,0.);
 for(int i=0;i<8;i++){
 off=mat2(.7071,.7071,-.7071,.7071)*off;
 float radius=clamp(75./z,2.,16.)*(.5+.5*mod(float(i),2.));
 float dz=z-depthAt(vUv+off*pixel*radius);
 ao+=smoothstep(.025,.19,dz)*(1.-smoothstep(.19,1.1,dz));
 glow+=max(texture2D(tDiffuse,vUv+off*pixel*(4.+float(i))).rgb-vec3(.83),vec3(0.));
 }
 vec2 q=vUv-.5;
 c=(c*(1.-.033*ao)+min(glow*.012,vec3(.13)))*tint*(1.-.36*dot(q,q));
 gl_FragColor=vec4(max(vec3(0.),c*1.035-.004),1.);
 gl_FragColor=sRGBTransferOETF(gl_FragColor);
 }`,
  });
  const aa = new ShaderPass(FXAAShader);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(grade);
  composer.addPass(aa);
  let w = 0,
    h = 0;
  return (id) => {
    renderer.getDrawingBufferSize(size);
    if (w !== size.x || h !== size.y) {
      w = size.x;
      h = size.y;
      composer.setSize(w, h);
      grade.uniforms.pixel.value.set(1 / w, 1 / h);
      aa.uniforms.resolution.value.set(1 / w, 1 / h);
    }
    grade.uniforms.depthMap.value = composer.readBuffer.depthTexture;
    grade.uniforms.tint.value.fromArray(
      [
        [1.045, 1, 0.94],
        [0.92, 0.995, 1.065],
        [0.946, 1.01, 1.04],
      ][id],
    );
    composer.render();
  };
}
