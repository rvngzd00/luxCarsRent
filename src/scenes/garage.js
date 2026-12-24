import * as T from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'

// One repeatable, tileable noise field for poured walls and the polished floor.
function aggregate() {
  const size = 512
  const pixels = new Uint8Array(size ** 2)
  let seed = 41
  for (let i = 0; i < pixels.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    pixels[i] = seed >>> 24
  }
  const map = new T.DataTexture(pixels, size, size, T.RedFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
const stone = `
  uniform sampler2D aggregate;
  varying vec3 world;
  float noiseAt(vec2 p) { return texture2D(aggregate,p).r - 0.5; }
  float grain(vec2 p) {
    return noiseAt(p*.004)*.20 + noiseAt(p*.018)*.16 + noiseAt(p*.063)*.11
      + noiseAt(p*.24)*.13 + noiseAt(p*.74)*.19;
  }
`
const worldVertex = `
  world = (modelMatrix * vec4(position,1.)).xyz;
`
export function buildGarage(scene, compact) {
  const map = aggregate()
  const shell = new T.Group()
  shell.rotation.y = 0.42
  scene.add(shell)
  const concrete = new T.ShaderMaterial({
    uniforms: { aggregate: { value: map } },
    vertexShader: `
      varying vec3 world;
      varying vec2 loc;
      void main() {
        ${worldVertex}
        loc = position.xy;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }
    `,
    fragmentShader: `${stone}
      varying vec2 loc;
      void main(){
        vec2 p = vec2(loc.x, world.y);
        float g = grain(p);
        vec2 seam = abs(mod(p,vec2(2.15,1.12))-vec2(1.075,.56));
        float joint = min(1.075-seam.x,.56-seam.y);
        float tie = length(seam-vec2(.88,.4));
        float detail = (.79+g + .06*noiseAt(floor(p/vec2(2.15,1.12))*.13))
            * mix(.38,1.,smoothstep(.0,.012,joint))
            * mix(.32,1.,smoothstep(.012,.023,tie));
        float beam = p.x - p.y*1.28;
        float window = smoothstep(-3.,-2.45,beam)*(1.-smoothstep(1.8,2.1,beam));
        float light = .028 + .162*window + .082*exp(-abs(beam)*.36);
        light *= smoothstep(-.4,1.8,p.y) * (1.-.86*smoothstep(2.65,3.54,p.y));
        light += .042 * exp(-p.y*4.);
        vec3 col=vec3(.76,.84,.91)*light*detail;
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const panel = new T.PlaneGeometry(19, 8)
  const beamGeo = new T.BoxGeometry()
  const trim = new T.MeshBasicMaterial({ color: 0x15181b })
  const bar = new T.MeshBasicMaterial({ color: new T.Color(3.7, 3.95, 4.2) })
  for (let i = 0; i < 4; i++) {
    const wall = new T.Group()
    wall.rotation.y = Math.PI * 0.5 * i
    shell.add(wall)
    const plane = new T.Mesh(panel, concrete)
    plane.position.set(0, 4, -7)
    wall.add(plane)
    function box(x, y, z, w, h, d, m) {
      const beam = new T.Mesh(beamGeo, m)
      beam.scale.set(w, h, d)
      beam.position.set(x, y, z)
      wall.add(beam)
    }
    box(0, 0.06, -6.95, 14, 0.12, 0.1, trim)
    box(0, 0.123, -6.9, 14, 0.012, 0.02, bar)
    for (const x of [-5.45, 5.45]) {
      box(x, 1.8, -6.72, 0.38, 3.6, 0.56, trim)
      box(x - Math.sign(x) * 0.2, 1.8, -6.54, 0.022, 3.6, 0.03, bar)
    }
    box(0, 3.65, -5.5, 14, 0.3, 3, trim)
    box(0, 3.48, -4.18, 8.32, 0.035, 0.08, bar)
  }
  const lid = new T.Mesh(new T.PlaneGeometry(14, 14), trim)
  lid.rotation.x = Math.PI / 2
  lid.position.y = 3.78
  shell.add(lid)
  const base = Reflector.ReflectorShader
  const floor = new Reflector(new T.PlaneGeometry(38, 38), {
    textureWidth: compact ? 320 : 640,
    textureHeight: compact ? 240 : 380,
    multisample: 0,
    shader: {
      ...base,
      vertexShader: 'varying vec3 world;\n' + base.vertexShader.replace('vUv =', worldVertex + 'vUv ='),
      fragmentShader: `${stone}
        uniform sampler2D tDiffuse;
        uniform float headlight;
        varying vec4 vUv;
        void main() {
          vec2 p=world.xz;
          float g=grain(p);
          float broad=exp(-length(p*vec2(.23,.18)));
          vec2 grid=abs(mod(p+1.6,3.2)-1.6);
          float joint=smoothstep(.002,.012,min(grid.x,grid.y));
          vec2 uv=vUv.xy/vUv.w;
          uv.y += g*.039;
          vec3 mirror=vec3(0.);
          for(int i=-2; i<=2; i++){
            mirror+=texture2D(tDiffuse,uv+vec2(.001,.006)*float(i)).rgb*.2;
          }
          vec3 diffuse=vec3(.060,.068,.078)*(.25+broad)*(.88+g*1.8);
          float pool = smoothstep(2.1,3.8,p.y) * exp(-abs(p.y-3.8)*.58)
            * exp(-pow(abs(abs(p.x)-.77)*1.5,2.));
          diffuse += headlight*pool*vec3(.07,.105,.15);
          vec3 col=(diffuse + min(mirror, vec3(1.5))*(.115+g*.18))*(.76+.24*joint);
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    },
  })
  floor.material.uniforms.aggregate = { value: map }
  const headlight = (floor.material.uniforms.headlight = { value: 1 })
  floor.rotation.x = -Math.PI * 0.5
  floor.position.y = -0.012
  scene.add(floor)
  return {
    headlight,
    dispose() {
      map.dispose()
      floor.getRenderTarget().dispose()
    },
  }
}
