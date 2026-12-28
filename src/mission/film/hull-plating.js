// Bay Six uses a single, mipmapped sheet of pressed plates. Its channels
// describe reflectance, height and the state of the coating. Recesses stay
// dark on the shadow side, and the rolled lips catch the key during a bank.
import { paint, seeded } from './workshop.js';

const T = globalThis.THREE;
const finishes = new WeakMap();

function plateSheet() {
  const random = seeded(613);
  const sheet = paint(1024, 1024, (g, width, height) => {
    const rect = (color, x, y, w, h) => {
      g.fillStyle = color;
      g.fillRect(x, y, w, h);
    };
    const recess = '#2f1939',
      lip = '#dbcad7',
      oxide = '#513425';
    rect(recess, 0, 0, width, height);
    // Vary sheet gauge, length and splice positions across each row.
    for (let y = 0; y < height;) {
      const h = Math.min(height - y, 32 + 16 * Math.floor(5 * random()));
      for (let x = 0; x < width;) {
        const w = Math.min(width - x, 56 + Math.floor(random() * 142));
        const value = Math.floor(112 + 84 * random());
        const gauge = Math.floor(97 + 59 * random());
        const panel = 'rgb(' + value + ',' + gauge + ',' + Math.floor(78 + 93 * random()) + ')';
        rect(lip, x + 2, y + 2, w - 3, h - 3);
        rect(panel, x + 3, y + 3, w - 5, h - 5);
        // Stagger bolt heads. A few bleed dark oxide into the joint.
        for (let i = 8; i < w - 5; i += 16) {
          const v = y + (i % 32 === 8 ? 7 : h - 7);
          rect(random() > 0.24 ? recess : oxide, x + i, v, 2, 2);
          if (random() > 0.75) rect('#6a5a3d', x + i + 1, v + 2, 1, 3 + random() * 8);
        }
        if (w > 72 && h >= 48 && random() > 0.56) {
          const u = x + 8 + Math.floor(random() * (w - 62)),
            v = y + 13;
          const a = 25 + Math.floor(random() * 21);
          rect(recess, u, v, a + 3, 22);
          rect('#9ba8bb', u + 2, v + 2, a, 19);
          if (random() > 0.45) {
            for (let k = 0; k < 4; k++) rect('#48464c', u + 6, v + 5 + k * 4, a - 8, 2);
          } else {
            rect('#6d6b4b', u + 3, v + 4, 4, 12);
            rect(lip, u + a - 8, v + 14, 6, 3);
          }
        }
        if (w > 64 && random() > 0.66) {
          rect('#e798ad', x + w - 26, y + h - 10, 14, 3);
          rect('#e798ad', x + w - 33, y + h - 10, 4, 3);
        }
        x += w;
      }
      y += h;
    }
    // Scores left by grapples cross seams and wear through the primer.
    for (let i = 0; i < 780; i++) {
      const u = random() * width,
        v = random() * height;
      g.beginPath();
      g.moveTo(u, v);
      g.lineTo(u + 3 + random() * 46, v + (random() - 0.5) * 12);
      g.strokeStyle = random() > 0.43 ? '#d19cfc' : oxide;
      g.lineWidth = 0.4 + random() * 1.8;
      g.stroke();
    }
  });
  sheet.encoding = T.LinearEncoding;
  sheet.wrapS = sheet.wrapT = T.RepeatWrapping;
  return sheet;
}

const plating = `
  // Local projections keep size and registration through the roll and on
  // the curved thruster casings. Mips filter the rivets in the wide shots.
  vec3 p = hullPosition;
  vec3 n = abs(normalize(hullNormal));
  vec3 axis = pow(n,vec3(6.));
  axis /= dot(axis,vec3(1.));
  vec3 tile = p * platePitch;
  vec3 plate = texture2D(map,tile.zy + .37).rgb * axis.x
             + texture2D(map,tile.zx + .63).rgb * axis.y
             + texture2D(map,tile.xy).rgb * axis.z;
  vec2 uv = tile.xy + tile.z*vec2(-.77,.48);
  vec3 scaleNoise = texture2D(patina,uv*2.3).rgb;
  vec3 grain = texture2D(patina,uv*6.8+.04*scaleNoise.rg).rgb;
  vec3 brush = texture2D(patina,uv*vec2(1.41,17.)+.02*grain.rg).rgb;
  float edge = clamp(3.8*(1.-max(n.x,max(n.y,n.z))),0.,1.);
  float join = 1.-smoothstep(.18,.42,plate.g);
  float pits = .43*grain.g+.28*scaleNoise.r+.29*grain.b+.135*edge+.18*plate.b;
  float chip = max(smoothstep(.674,.755,pits),smoothstep(.74,.89,plate.b));
  float dust = smoothstep(.45,.73,.73*scaleNoise.r+.27*brush.g);
  float baseMetal = hullFinish.y;
  vec3 pigment = diffuseColor.rgb;
  float smoke = dust*.53;
  if (capital) {
    // Burnt propellant fans aft of the three launch wells. The old rescue
    // chevron survives on two shutters, next to a bare replacement plate.
    float launch = p.z+.73;
    float radius = length(vec2(abs(p.x)-.287,mod(launch+.107,.214)-.107));
    float blast = (1.-smoothstep(.082,.158,radius+.045*(grain.r-.5)))
      * step(-.14,launch)*step(launch,.57)*smoothstep(.07,.21,p.y);
    float exhaust = smoothstep(.91,1.37,p.z)*(1.-smoothstep(.14,.29,abs(p.y)));
    smoke += (.46+.55*brush.g)*(blast+.68*exhaust);
    // Burnt and salvaged shutters break the rhythm along both flanks.
    float stripe = p.z+.42*p.y;
    if (abs(p.x)>.38 && abs(p.x)<.63 && p.y>.054 && p.y<.215 && pigment.r>.2) {
      if (stripe>.02 && stripe<.18) pigment=vec3(.37,.066,.023);
      if (stripe>.195 && stripe<.212) pigment=vec3(.55,.34,.112);
      if (p.z>.61 && p.z<.73) pigment=vec3(.081,.109,.119);
      smoke+=.54*smoothstep(.53,.77,scaleNoise.r+.12*brush.g);
      if (p.z<-.22 && p.z>-.35) pigment*=vec3(.49,.51,.46);
    }
  }
  smoke = min(.9,smoke);
  // The tips of the bevels expose a thin line of metal, with oxide
  // underneath in patches where the coating failed earlier.
  vec3 exposed = mix(vec3(.058,.032,.018),vec3(.33,.36,.36),smoothstep(.31,.71,brush.r));
  vec3 albedo = mix(pigment,exposed,chip*.89);
  albedo *= (.11+1.26*plate.r)*(.53+.52*grain.r+.35*brush.g+.26*(scaleNoise.r-.5));
  albedo *= 1.-.57*join;
  albedo *= mix(vec3(1.),vec3(.132,.095,.072),smoke);
  diffuseColor.rgb = mix(albedo,pigment,hullFinish.x);
  float metalnessFactor = mix(.8*baseMetal,.86,chip)*(1.-.86*smoke);
  float roughnessFactor = clamp(.55-.18*baseMetal+.18*smoke+.16*join
                         +.41*(.5-brush.r)+.27*(.5-plate.b)-.09*chip,.24,.86);
`;

function surface(stage, pitch, capital, map) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, envMap: stage.probe, envMapIntensity: 0.79, map });
  mat.customProgramCacheKey = () => 'bay-hull';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.platePitch = { value: pitch };
    shader.uniforms.capital = { value: capital };
    shader.uniforms.patina = stage.field.fx.stream.hot.mesh.material.uniforms.turbulence;
    const attrs = 'varying vec2 hullFinish; varying vec3 hullPosition, hullNormal;\n';
    shader.vertexShader =
      attrs +
      'attribute vec2 finish;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nhullPosition=position; hullNormal=normal; hullFinish=finish;',
      );
    shader.fragmentShader =
      attrs +
      'uniform float platePitch; uniform bool capital; uniform sampler2D patina;\n' +
      shader.fragmentShader
        .replace('#include <map_fragment>', '')
        .replace('#include <roughnessmap_fragment>', plating)
        .replace('#include <metalnessmap_fragment>', '')
        .replace(
          '#include <normal_fragment_maps>',
          `
          // Bump is in hull units, independent of camera distance and the
          // actor's uniform scale. Filtered height avoids twinkling seams.
          float relief = (.0014*plate.g+.00032*grain.g-.0004*chip)/platePitch;
          vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
          vec3 tx=cross(dy,normal),ty=cross(normal,dx);
          float area = dot(dx,tx);
          vec3 slope = dFdx(relief)*tx+dFdy(relief)*ty;
          float scale = length(dx)/max(1.e-6,length(dFdx(p)));
          normal=normalize(normal-scale*sign(area)*slope/max(1.e-9,abs(area)));
        `,
        )
        .replace(
          '#include <output_fragment>',
          `
          // A narrow reflected limb breaks up broad metal faces as
          // they roll. Widen the reflection on rough and distant plates.
          vec3 eye=normalize(vViewPosition);
          vec3 ref=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          float limb=ref.y+.62+.17*ref.x;
          float band=.019+.12*roughnessFactor+min(.26,fwidth(limb));
          float sky=.055/band*exp(-limb*limb/(band*band));
          float fresnel=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
          outgoingLight+=sky*vec3(.29,.63,.95)*(.082+.32*metalnessFactor+.41*fresnel);
          outgoingLight=mix(outgoingLight,3.3*diffuseColor.rgb,hullFinish.x);
          #include <output_fragment>
        `,
        );
  };
  return mat;
}

// Share the plate sheet within one cinema. Its scene traversal releases
// the material maps when the player returns to the campaign.
export function shipyard(stage, kind) {
  if (!finishes.has(stage)) {
    const map = plateSheet();
    finishes.set(stage, {
      quay: surface(stage, 0.32, false, map),
      tender: surface(stage, 1.76, false, map),
      breakwater: surface(stage, 1.12, true, map),
    });
  }
  return { ...stage, skin: finishes.get(stage)[kind] };
}
