import { deckBands, deckColors, deckPaint, markings, markSurface } from './markings.mjs';
import { rollPanels } from './plate-normals.mjs';
import { suitRig } from './infantry-motion.mjs';

// A shared uniform rather than a per-material value: the weather director can
// ease this one number between dry tactical play and a close-up storm without
// recompiling the roster.  Keep the default completely dry for clean maps.
export const rain = { value: 0 };

// Linear reflectance, metalness, roughness. Coated plates are dielectric even
// when the metal beneath the damaged coating is highly reflective.
const finishes = {
  Graphite: [[0.034, 0.038, 0.044], 0.085, 0.722],
  Armor: [[0.197, 0.214, 0.236], 0.84, 0.468],
  Enamel: [[0.627, 0.694, 0.744], 0, 0.472],
  Ivory: [[0.73, 0.747, 0.74], 0, 0.496],
  Copper: [[0.627, 0.328, 0.138], 0.88, 0.462],
  Canopy: [[0.009, 0.029, 0.049], 0.35, 0.182],
  Glazing: [[0.009, 0.041, 0.053], 0.23, 0.176],
};
// Recessed service bays use satin architectural cladding instead of
// polished mobile armor. The finish keeps ribbing legible under an overhang.
const cladding = {
  Graphite: [[0.039, 0.049, 0.061], 0.36, 0.478],
  Armor: [[0.139, 0.161, 0.181], 0.49, 0.553],
};
// The infantry foundry groups flexible sleeves, joint bellows and gloves
// in Graphite. The load-bearing titanium is left exposed around each cuff.
const suit = {
  Graphite: [[0.028, 0.032, 0.046], 0, 0.934],
  Armor: [[0.157, 0.139, 0.115], 0.823, 0.676],
  Enamel: [[0.658, 0.695, 0.76], 0, 0.548],
};

// Pearl bone, lacquer and dark tendon keep a common set of attachment
// slots with human ceramic, titanium and flexible undersuit.
const carapace = {
  Armor: [[0.174, 0.114, 0.077], 0.745, 0.592],
  Graphite: [[0.052, 0.019, 0.024], 0, 0.781],
  Copper: [[0.497, 0.19, 0.078], 0.51, 0.414],
  Ivory: [[0.61, 0.404, 0.241], 0, 0.506],
  Enamel: [[0.567, 0.361, 0.216], 0, 0.529],
  Canopy: [[0.068, 0.005, 0.012], 0.26, 0.159],
  Glazing: [[0.102, 0.014, 0.024], 0.32, 0.168],
};

// Project each gaiter onto its own hinge axis before the pose or LOD
// changes. Keep the two transverse coordinates instead of an angle, so
// triangles crossing the seam interpolate across it in the short direction.
function tailor(geometry, anchors, kind) {
  const { Vector3, BufferAttribute } = globalThis.THREE;
  const { position, _gaitbone } = geometry.attributes;
  const span = StarfallRoster.lengths[kind];
  const { joints } = suitRig(anchors, kind, span);
  const frames = [];
  for (const bone of [1, 2, 5, 6, 9, 11]) {
    const origin = joints[bone - 1];
    const axis = joints[bone].clone().sub(origin).normalize();
    const across = new Vector3(1, 0, 0).projectOnPlane(axis).normalize();
    const forward = new Vector3().crossVectors(axis, across);
    if (bone === 1 || bone === 2 || bone === 9) across.negate();
    frames[bone] = { origin, axis, across, forward };
  }
  const cut = new BufferAttribute(new Int16Array(position.count * 4), 4, true);
  const point = new Vector3();
  for (let i = 0; i < position.count; i++) {
    const bone = _gaitbone.getX(i);
    const frame = frames[bone];
    if (frame) {
      point.fromBufferAttribute(position, i).divideScalar(span).sub(frame.origin);
      cut.setXYZW(i, point.dot(frame.axis), point.dot(frame.across), point.dot(frame.forward), 1);
    } else if (bone === 0 || bone === 10 || bone === 12) {
      // Torso gussets and gloves have a fine plain weave. Soles, return
      // struts and the helmet gasket remain graphite, including at the knee.
      cut.setW(i, 0.5);
    }
  }
  geometry.setAttribute('suitCut', cut);
}

// Bind-space centers match the roof panels and drive axes in bases.py.
// The sheltered roof stays clean while grit collects downwind of the fans.
const roof = `
  if(proximity>.05){
    bool vented=team.r>team.b;
    vec2 deck=abs(p.xz);
    float aisle=1.-smoothstep(.012,.048,abs(p.z-.317));
    aisle*=1.-smoothstep(.16,.21,deck.x);
    if(vented){
      aisle=max(aisle,(1.-smoothstep(.018,.057,abs(deck.x-.392)))*(1.-smoothstep(.104,.164,deck.y)));
      vec2 fan=p.xz-sign(p.xz)*vec2(.3648,.365);
      float lip=p.z>0.?.1831:.2988;
      float trail=1.-smoothstep(.025,.148,length(fan*vec2(1.,.74)+vec2(.044,.051)));
      float outer=1.-smoothstep(.058,.131,length(fan)+mottling*.136);
      float heat=.87+.12*sign(fan.x-p.x)+.09*sign(p.z);
      float dirt=(.67*outer+.4*trail)*heat*(1.-smoothstep(.013,.092,abs(p.y-lip)));
      soot=max(soot,clamp(dirt*(.75+2.*mottling),0.,.86)*proximity);
    }
    float traffic=aisle*smoothstep(.144,.181,p.y)*max(face.y,0.)*proximity;
    chip=max(chip,traffic*smoothstep(-.023,.16,mottling)*.41);
    mottling*=mix(1.,.47+.43*aisle,proximity);
  }
`;

export function plate(m, detail, team, kind, geometry) {
  const worn = geometry.hasAttribute('_edgewear');
  const painted = m.name === 'Team';
  const glass = m.name === 'Canopy' || m.name === 'Glazing';
  const ceramic = m.name === 'Enamel' || m.name === 'Ivory';
  const blue = team.b > team.r;
  if (m.name === 'Glow' || m.name === 'Plasma') {
    m.color.setRGB(0.09, 0.12, 0.15);
    m.emissive.setRGB(...(blue ? [0.012, 0.828, 1] : [1, 0.042, 0.102]));
    m.emissiveIntensity = m.name === 'Plasma' ? 2.35 : 1.72;
    m.metalness = 0.21;
    m.roughness = 0.33;
    return m;
  }
  const infantry = !!m.userData.infantryRig;
  const building = kind === 6 || kind === 10;
  const coatings = !blue ? carapace : infantry ? suit : building ? cladding : finishes;
  const graphite = m.name === 'Graphite';
  const finish = painted
    ? [blue ? [0.057, 0.106, 0.375] : [0.359, 0.022, 0.022], 0, 0.604]
    : coatings[m.name] ?? finishes[m.name];
  if (!finish) return m;
  const glazed = painted || ceramic;
  const textile = infantry && graphite;
  const sealed = glass && !m.transparent && !infantry && !building;
  if (glazed || glass || (infantry && m.name === 'Armor')) rollPanels(geometry.attributes);
  const [rgb, metal, rough] = finish;
  m.color.setRGB(...rgb);
  m.emissive.setScalar(0);
  m.metalness = metal;
  m.roughness = rough;
  if (glass) m.envMapIntensity = 1.52;
  // The standard and physical chunks share Three's direct light loop. Enable
  // only the lobe this batch needs. Three includes defines in its program key.
  if (glazed) m.defines.USE_CLEARCOAT = 1;
  if (textile) {
    m.defines.USE_SHEEN = 1;
    tailor(geometry, m.userData.infantryRig, kind);
  }
  // Keep both factions on the same shader. A living shell has no
  // stencils, so its loop exits with a zero count and no texture reads.
  const stamps = markings(kind, m.name, blue) ?? (markings(kind, m.name, !blue) ? [] : null);
  const tracked = kind === 3 || kind === 8;
  const deck = tracked && (glazed || m.name === 'Armor');
  if (deck) m.defines.FLEET_DECK = 1;
  // Three keys programs by defines. Resolve immutable livery and chassis
  // properties once so opaque metals never compile the glass and cloth paths.
  Object.assign(m.defines, {
    FINISH_KIND: (painted ? 1 : glass ? 2 + Number(sealed) : 0).toFixed(1),
    FABRIC_KIND: (textile ? 2 : Number(graphite && !building)).toFixed(1),
    SUIT_PLATE: Number(infantry).toFixed(1),
    TRACK_LINE: (tracked ? 0.186 : kind === 0 ? 0.149 : 0).toFixed(3),
  });
  m.customProgramCacheKey = () => 'foundry-' + Number(worn) + Number(!!stamps) + Number(kind === 6);
  m.onBeforeCompile = (sh) => {
    if (glazed) {
      // Keep the boot and shin plates pale under a broken layer of powder.
      // Pack its two distance weights and the toe pigment with the coat flag.
      const gaiter = infantry && ceramic;
      const powder = gaiter ? 0.45 : 1;
      sh.uniforms.coating = {
        value: new globalThis.THREE.Vector4(Number(ceramic), 0.42 * powder, 0.58 * powder, gaiter ? 1.36 : 0.79),
      };
      sh.uniforms.clearcoat = { value: ceramic ? 0.194 : 0.112 };
      sh.uniforms.clearcoatRoughness = { value: ceramic ? 0.421 : 0.472 };
    }
    if (textile) {
      sh.uniforms.sheenColor = { value: new globalThis.THREE.Color(...(blue ? [0.246, 0.155, 0.117] : [0.27, 0.056, 0.041])) };
      sh.uniforms.sheenRoughness = { value: 0.813 };
    }
    if (deck) {
      sh.uniforms.deckBands = { value: deckBands };
      sh.uniforms.deckColors = { value: deckColors[blue ? 0 : 1] };
      sh.uniforms.lightDeck = { value: Number(kind === 3) };
    }
    sh.uniforms.plating = { value: detail };
    sh.uniforms.team = { value: team };
    sh.uniforms.span = { value: StarfallRoster.lengths[kind] };
    sh.uniforms.weatherRain = rain;
    // Airframes pick up far less mineral dust than running gear. Keep strike
    // damage in the independent, live wear channel on every chassis.
    sh.uniforms.deposit = { value: kind === 9 ? 0.04 : kind === 2 ? 0.19 : building ? 0.42 : infantry ? 0.55 : 0.66 };
    sh.vertexShader =
      (textile ? 'attribute vec4 suitCut; varying vec4 tailoring;\n' : '') +
      (worn ? 'attribute float _edgewear; varying float exposure;\n' : '') +
      'attribute vec4 surfaceState; varying vec4 finishState; varying vec3 hull; varying vec3 face;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nhull=position; face=normal; finishState=surfaceState;' +
          (textile ? ' tailoring=suitCut;' : '') +
          (worn ? ' exposure=_edgewear;' : ''),
      );
    sh.fragmentShader =
      `
      #ifdef FLEET_DECK
        uniform vec4 deckBands[${deckBands.length / 4}];
        uniform vec3 deckColors[${deckColors[0].length / 3}];
        uniform float lightDeck;
      #endif
      varying vec4 finishState;
      varying vec3 hull;
      varying vec3 face;
      uniform sampler2D plating;
      uniform vec3 team;
      uniform float span, weatherRain, deposit;
      const float skin=FINISH_KIND, weave=FABRIC_KIND;
      const float suitPlate=SUIT_PLATE, trackHeight=TRACK_LINE;
      #ifdef USE_CLEARCOAT
        uniform vec4 coating;
      #else
        const vec4 coating=vec4(0.,.42,.58,.79);
      #endif
      ${textile ? 'varying vec4 tailoring;' : ''}
      ${worn ? 'varying float exposure;' : ''}
      ` +
      sh.fragmentShader
        .replace(
          '#include <lights_physical_pars_fragment>',
          `
          #include <lights_physical_pars_fragment>
          #if defined(USE_SHEEN) || defined(USE_CLEARCOAT)
            float scatterWidth;
          #endif
          void lightShell(IncidentLight lamp, GeometricContext geo, PhysicalMaterial surface,
                          inout ReflectedLight light) {
            // The effect light pool stays bound between flashes. Three has
            // already applied distance attenuation and shadows at this point.
            if(lamp.color==vec3(0.)) return;
            RE_Direct_Physical(lamp,geo,surface,light);
            #if defined(USE_SHEEN) || defined(USE_CLEARCOAT)
              // Redistribute Lambert across the terminator. The squared
              // divisor conserves flux on the sun-facing side.
              float cosine=dot(geo.normal,lamp.direction);
              float wrapped=max(cosine+scatterWidth,0.)/pow2(1.+scatterWidth);
              light.directDiffuse+=(wrapped-max(cosine,0.))*lamp.color*BRDF_Lambert(surface.diffuseColor);
            #endif
          }
          #undef RE_Direct
          #define RE_Direct lightShell
          `,
        )
        .replace(
          '#include <map_fragment>',
          `
          vec3 p=hull/span;
          float roll=finishState.x;
          float loss=finishState.y;
          vec3 footprint=fwidth(p);
          float pixelSpan=length(footprint);
          float proximity=1.-smoothstep(.002,.014,pixelSpan);
          // View depth keeps the whole livery on one scale. A UV derivative
          // would brighten grazing panels as the camera rounds a corner.
          float command=smoothstep(2.8,10.,vViewPosition.z/span);
          float cavity=1.;
          #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
            // Baked contact is grayscale, except where it multiplies a
            // colored stripe. Its strongest channel preserves that signal.
            cavity=max(.06,max3(vColor.rgb));
          #endif
          vec3 a=abs(face);
          a*=a; a*=a; a*=a;
          a/=max(dot(a,vec3(1.)),.0001);
          // All three axes see the same physical grain size. The hash stays
          // fixed on a unit even after it changes batch or the viewer seeks.
          vec3 xyz=hull*(1.16/sqrt(span)) + vec3(.42,.38,.61) + (roll-.5)*vec3(.72,.31,.95);
          vec3 tex=texture2D(plating,xyz.zy).rgb*a.x+
                   texture2D(plating,xyz.xz).rgb*a.y+
                   texture2D(plating,xyz.xy).rgb*a.z;
          float mottling=tex.r-.52;
          float glass=${glazed || textile ? '0.' : 'step(1.5,skin)'};
          float knit=${textile ? '1.' : '0.'};
          float fabric=0., fiber=0., ribHeight=0.;
          #ifdef USE_SHEEN
            float sleeve=step(.75,tailoring.w);
            float gusset=(1.-smoothstep(.77,.849,p.y))*(1.-smoothstep(.104,.151,abs(p.z)));
            fabric=step(.25,tailoring.w)*mix(gusset,1.,sleeve);
            diffuseColor.rgb=mix(vec3(.022,.026,.031),diffuseColor.rgb,fabric);
            // Filter in the unwrapped garment's physical dimensions. Keep
            // derivatives outside the close-up branch so the knit survives
            // edge-on triangles without a flashing line at the angle wrap.
            vec3 cutWidth=fwidth(tailoring.xyz);
            if(proximity>0. && fabric>0.){
              float along=mix(p.y+.17*p.x,tailoring.x,sleeve);
              vec2 radial=tailoring.yz;
              float radius=max(.009,length(radial));
              float turn=atan(radial.x,radial.y+.00001)/PI2;
              float side=mix(p.x+.82*p.z,turn*.216,sleeve);
              vec2 width=mix(vec2(pixelSpan),vec2(cutWidth.x,.0344*length(cutWidth.yz)/radius),sleeve);
              float crease=.61*sin(91.*along+2.*PI2*turn)+.39*cos(151.*along-PI2*turn);
              if (team.r>team.b) {
                // Tension fibers follow each limb. Rib spacing changes
                // around the joint rather than following a textile grid.
                float bands=sin(124.*along+1.71*crease);
                float tendon=sin(216.*side+1.42*crease)*proximity;
                ribHeight=fabric*(1.08*bands+.63*tendon);
                fiber=ribHeight*.64;
                diffuseColor.rgb*=1.+.24*ribHeight;
                diffuseColor.rgb+=vec3(.043,.005,.009)*smoothstep(.55,1.,bands);
              } else {
                float course=along*93.+.56*crease;
                float wale=side*(24./.216);
                vec2 resolved=1.-smoothstep(vec2(.21),vec2(.53),width*vec2(93.,111.));
                // Alternate over and under the crossing yarn. The tighter
                // piping at the outer seam stays visible between rows of stitches.
                float loop=cos(PI2*course)*resolved.x;
                float twill=cos(PI2*(wale+.5*course))*resolved.y;
                float fold=cos(PI2*(along*29.+.208*crease))*proximity;
                float seamDist=abs(radial.y+.38*radial.x-.0018*crease);
                float tape=sleeve*(1.-smoothstep(.0031,.0056+width.y,seamDist))*proximity;
                float cord=tape*(1.-smoothstep(.0005,.0022+.5*width.y,abs(seamDist-.0025)));
                // Darken only the pinch of each fold. Sand-colored thread
                // crosses the darker binding without tinting the whole sleeve.
                ribHeight=fabric*(.41*loop+.45*twill+.93*fold+1.21*cord);
                fiber=ribHeight+fabric*(1.3*mottling+.19*crease)*proximity;
                diffuseColor.rgb*=max(.28,1.+.309*fiber-.44*tape-.28*pow2(min(0.,fold)));
                diffuseColor.rgb+=vec3(.129,.085,.045)*cord*(.78+.61*loop);
              }
            }
          #elif !defined(USE_CLEARCOAT)
            if(weave>.5 && pixelSpan<.0038) {
              vec2 uv=a.y>max(a.x,a.z) ? p.xz : (a.z>a.x ? p.xy : p.zy);
              vec2 ply=mat2(.76,.65,-.65,.76)*uv*143.;
              vec2 thread=cos(PI2*ply);
              float over=.5+.5*sin(.25*PI2*(ply.x+ply.y));
              fiber=mix(thread.x,thread.y,over)*(1.-smoothstep(.001,.0036,pixelSpan));
              diffuseColor.rgb*=1.+.19*fiber;
            }
          #endif
          float wear=${worn ? 'exposure' : '0.'};
          // Suit shells have a lower baked abrasion allowance than hulls.
          // Separate a broad turned edge from the broken strip of bare alloy.
          float edgeWear=smoothstep(.016,mix(.412,.171,suitPlate),wear);
          float brush=0., scratch=0.;
          #if !defined(USE_SHEEN) && !defined(USE_CLEARCOAT)
          vec2 mill=vec2(.43*xyz.x-.37*xyz.z,xyz.y*5.1+xyz.x*.81+xyz.z*1.65);
          #if defined(texture2DGradEXT) || defined(GL_EXT_shader_texture_lod)
            vec2 millDX=dFdx(mill),millDY=dFdy(mill);
          #endif
          if(metalness>.4 && proximity>0.) {
            // Rolled stock has long parallel marks. A second, stretched
            // sample gives their length, with the original grain breaking
            // up the ends. Mip filtering carries the mean to tactical zoom.
            #if defined(texture2DGradEXT) || defined(GL_EXT_shader_texture_lod)
              vec3 grooves=texture2DGradEXT(plating,mill,millDX,millDY).rgb;
            #else
              vec3 grooves=texture2D(plating,mill).rgb;
            #endif
            brush=(grooves.g-.46)*proximity*.89;
            scratch=smoothstep(.063,.137,grooves.r-.52-.49*brush)*
                    smoothstep(-.024,.076,mottling)*proximity;
          }
          #endif
          // Scratches in the packed map expose a positive fleck of pigment
          // over a depressed groove. Separate them from broad cloudy stains.
          float score=smoothstep(.081,.188,mottling+.49-tex.b);
          // The fine stain has opposite signs in the two packed channels.
          // Keep enough of it to break up wide, exposed stretches of enamel.
          float shellCoat=coating.x;
          float upperShell=suitPlate*shellCoat*(1.-command)*smoothstep(.32,.62,p.y);
          float fracture=.98*mottling+.21*(tex.g-.46)+.46*brush+.072*edgeWear+.082*loss;
          // Chest and shoulder panels shed broad stains first. Sharp cuts
          // still expose the same alloy, even across a clean panel.
          float bare=edgeWear*max(smoothstep(.081,.173,fracture-.027*upperShell),score);
          // At command zoom a bevel occupies a fraction of a pixel, but
          // the long polished return around a panel is still visible.
          float burnish=edgeWear*(1.-bare)*(1.-knit)*mix(.42,1.,proximity);
          float chip=clamp(bare*(1.+loss*.59)+scratch*(.21+.57*edgeWear)+score*.247,0.,1.)*
                     proximity*(1.-glass)*(1.-knit)*mix(.35,1.,max(loss,deposit));
          float polish=max(glass,shellCoat);
          // Heat fades after the strike. The carbon stain and exposed rim
          // stay in bind space, even through a turn, seek or LOD switch.
          float soot=0., ember=0., gouge=0.;
          if (loss>0.) {
            vec2 spot=fract(roll*vec2(3.73,7.39))-.5;
            vec2 uv=mix(p.xz,p.xy+vec2(.17*p.z,.24*p.z-.642),suitPlate);
            vec2 breach=vec2(.081*sign(spot.x)+.127*spot.x,mix(.43*spot.y,.123+.098*spot.y,suitPlate));
            vec2 cut=uv-breach, nick=uv+.82*breach;
            float slant=sign(spot.x)*(.42+.5*spot.y);
            float r1=length(vec2(cut.x+slant*cut.y,.52*cut.y));
            float r2=length(vec2(nick.x-.51*nick.y,.67*nick.y));
            // Grow each wound in place. Reuse mip-filtered alloy grain
            // to break the lip, widening only the filter at command zoom.
            float grain=.24*mottling+.08*(tex.g-.46);
            float d=min(r1-.026-.028*loss,r2+.13-.18*smoothstep(.26,.86,loss))+grain;
            float aa=min(.023,.47*pixelSpan);
            float seal=smoothstep(0.,.13,loss);
            float rim=1.-smoothstep(.001,.012+aa,abs(d));
            gouge=seal*(1.-smoothstep(-.013-aa,.004+aa,d))*(1.-glass)*(1.-knit);
            soot=seal*(1.-smoothstep(.006,.084+.046*loss,d))*(1.-.69*rim)*(1.-gouge);
            chip=max(chip,max(gouge,seal*rim*(1.-glass)*(1.-knit)));
            // The replay feed stores squared cooling. Keep a dim throw
            // around the cut once its molten center is only a pixel wide.
            float hot=sqrt(finishState.z);
            float fringe=command*.19*(1.-smoothstep(.014,.085,d));
            ember=hot*(.18+.82*seal)*(.35+.65*(1.-knit)*(1.-glass))*
              (1.+fringe-smoothstep(-.028-aa,.017+aa,d))*(.19+1.73*tex.g);
          }
          // Splash breaks up the lower panels. Keep its tide line locked to
          // the bind pose, with a dry fringe above the denser grit.
          float grit=smoothstep(-.35,.66,(tex.g-.46)*2.6-5.7*mottling);
          float seam=pow2(1.-cavity);
          float dust=(1.-smoothstep(.012,.158,p.y))*(.085+.218*roll);
          // In service, fine dust travels beyond the heavy splash band.
          // A loose, broken edge follows the cloth, building up along cuffs,
          // knee guards and the return folds of the skirt.
          float welt=.16+.109*roll+.12*grit+.42*mottling;
          float powder=(1.-smoothstep(welt-.112,welt+.067,p.y))*(.17+.31*grit+.28*seam);
          dust+=powder*(coating.y+coating.z*proximity)*(1.-.71*edgeWear);
          dust+=proximity*grit*(.41*(1.-smoothstep(.021,.18,p.y+.22*mottling-.075*grit))+
            .24*seam*(1.-knit));
          // Packed grit sits in the wheel recesses. Finer spray reaches
          // above the skirt, but the moving tread polishes exposed corners.
          float millOil=0., rubbed=0.;
          #ifndef USE_SHEEN
          if(trackHeight>0. && glass==0.){
            // Dust washes down broad faces in runs, then gathers below
            // horizontal joints. Give wheels a narrow oiled contact band.
            float belt=abs(p.x)/max(.001,trackHeight);
            vec2 runUV=vec2((p.z+.46*p.x)*3.7,.63*p.y-.29*p.x)+vec2(roll,roll*.57);
            vec2 runMap=texture2D(plating,runUV).rg;
            float run=smoothstep(.27,.69,.67*runMap.g+.33*runMap.r+.094*roll-.04);
            float skirt=1.-smoothstep(.48,1.46,(p.y+.195*mottling-.075*run)/max(.001,trackHeight));
            float flank=smoothstep(.54,1.,belt)*(1.-max(0.,face.y));
            millOil=skirt*flank*(.19+.81*run)*(.43+.57*seam);
            rubbed=(1.-seam)*edgeWear*(.34+.66*run)*(1.-knit);
            dust+=.26*run*(1.-rubbed)*smoothstep(.05,.55,face.y);
            float packed=skirt*(.29+.71*grit)*(.11+.79*seam+.26*abs(face.x));
            dust+=packed*(1.-.85*edgeWear)*(.43+.57*proximity);
          }
          #endif
          // Loose grit hangs in the weave and tread recesses. Most slides
          // off the convex, glazed faces, leaving a darker trace at the lip.
          dust=min(.91,dust)*(1.-glass)*(1.-.57*weatherRain)*(1.-.29*shellCoat*cavity);
          // The laminated vehicle roof collects residue at the frame. Use
          // the same filtered scores as the surrounding plate for scuffs.
          float canopy=0.;
          if(glass>.5 && skin>2.5){
            canopy=1.-command;
            dust=canopy*(.036*grit+.48*seam*(.32+.68*grit)+.15*score)*(1.-.57*weatherRain);
          }
          ${kind === 6 ? roof : ''}
          dust*=deposit;
          // Skip drop synthesis entirely in dry weather. The film persists
          // at distance, but subpixel beads and their normals fade together.
          float wetness=0., bead=0., rainBead=0.;
          if(weatherRain>0.){
            float upward=smoothstep(-.18,.72,face.y);
            float runoff=0.;
            if(proximity>0.) {
              vec2 wetUV=a.y>max(a.x,a.z) ? p.xz : (a.z>a.x ? p.xy : p.zy);
              wetUV=wetUV*92.+vec2(roll*17.3,-p.y*31.);
              vec2 cell=floor(wetUV);
              vec2 wetHash=fract(sin(vec2(dot(cell,vec2(127.1,311.7)),
                dot(cell,vec2(269.5,183.3))))*43758.5453);
              vec2 wetLocal=fract(wetUV)-(.24+.52*wetHash);
              float radius=mix(.075,.19,wetHash.x);
              bead=1.-smoothstep(radius,radius+.052,length(wetLocal));
              runoff=(1.-upward)*(1.-smoothstep(.08,.43,abs(wetLocal.x)))*
                (1.-smoothstep(.10,.48,wetHash.y))*proximity;
              float macro=1.-smoothstep(.00091,.0029,pixelSpan);
              rainBead=weatherRain*bead*macro*mix(.34,1.,upward);
            }
            wetness=weatherRain*(.13+.63*upward+.12*runoff)+rainBead*.24;
          }
          // An earlier crossing leaves an irregular tide line. Wet mud
          // darkens first, then the water breaks up on the higher plates.
          float load=finishState.w, film=0.;
          if(load>0.){
            float waterline=mix(.036,.239,load)+.14*mottling+.038*grit;
            film=load*(1.-smoothstep(waterline-.049,waterline+.029,p.y));
            wetness=max(wetness,film*.94);
            dust*=1.-film*(.62-.43*seam);
          }
          #ifdef USE_CLEARCOAT
          if(skin==1.){
            // Recover squad color at tactical zoom, keeping the close view
            // grounded in the less saturated baked enamel.
            // Lift the cyan component of the blue livery above the reflected
            // sky in a squall. The dormant dry pigment still reads as navy.
            vec3 stripe=team+vec3(.009,.094,0.)*team.b*weatherRain;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.039)+stripe*.83,command*.93);
            totalEmissiveRadiance+=stripe*(.189+.123*weatherRain)*command*cavity;
          }else
          #endif
          {
            // A cool or warm cast on the upper shell separates opposing
            // squads when their narrow stripes shrink below a pixel.
            diffuseColor.rgb*=1.+(team-vec3(.64))*command*(.16+.23*shellCoat);
            // The crown and shoulders are the last readable patches of
            // enamel at command scale, especially in building shadows.
            float upper=command*smoothstep(.42,.84,p.y);
            float crown=upper*shellCoat;
            diffuseColor.rgb+=(vec3(.233)+team*.34)*crown;
            totalEmissiveRadiance+=(vec3(.048)+team*.145)*crown*cavity;
            // The pale knee, shin and heel are separate moving shapes.
            // Preserve them against the apron without lifting the soles
            // or the dark gap that separates the two legs mid-stride.
            float stride=command*suitPlate*shellCoat*(1.-smoothstep(.35,.56,p.y));
            totalEmissiveRadiance+=(vec3(.076)+team*.049)*stride*cavity;
            // The return rails run down the back of each suit. At distance
            // the surrounding titanium picks up their unresolved team stripe.
            float rail=upper*suitPlate*step(.7,metalness)*(1.-smoothstep(-.14,-.063,p.z));
            diffuseColor.rgb+=team*.42*rail;
            totalEmissiveRadiance+=team*.156*rail*cavity;
          }
          ${deck ? deckPaint : ''}
          diffuseColor.rgb*=mix(.95,1.05,roll)*clamp(1.+mix(.63,.21,max(polish,knit))*mottling,.57,1.49);
          diffuseColor.rgb*=1.-shellCoat*proximity*grit*(.134-.063*upperShell+.59*seam);
          diffuseColor.rgb*=mix(coating.w,1.,smoothstep(.01,.24,p.y));
          diffuseColor.rgb*=1.+burnish*mix(.18,-.045,shellCoat);
          float etch=0.;
          #ifdef USE_CLEARCOAT
          // Bind-space detail moves with each rigid plate. Fade it before
          // one pixel spans a seam, including on edge-on passing armor.
          float closeDetail=1.-smoothstep(.0029,.008,pixelSpan);
          if(closeDetail>0.){
            vec2 uv=a.y>max(a.x,a.z) ? p.xz : (a.z>a.x ? p.xy : p.zy);
            uv.x=abs(uv.x);
            if(team.b>team.r) {
              // Staggered inspection hatches with clipped corners, pin
              // seats and paired witness marks cut into the satin layer.
              vec2 cell=uv*vec2(5.3,7.8);
              cell.x+=.43*floor(cell.y);
              vec2 q=abs(fract(cell)-.5);
              float gap=max(max(q.x-.496,q.y-.492),dot(q,vec2(.8,1.))-.811);
              float aa=clamp(pixelSpan*3.5,.004,.046);
              float seam=1.-smoothstep(.003,.006+aa,abs(gap));
              float lip=1.-smoothstep(.002,.006+aa,abs(gap+.025));
              float socket=1.-smoothstep(.01,.016+aa,length(q-vec2(.413,.391)));
              float indexLine=(1.-smoothstep(.006,.012+aa,abs(q.y-.445)))*
                              (1.-smoothstep(.03,.044,abs(q.x-.296)));
              etch=closeDetail*(.31*lip-.46*seam-.69*socket-.48*indexLine);
              diffuseColor.rgb*=max(.25,1.+etch);
            }else{
              // Curved growth bands and lengthwise mineral striations.
              // Warm ridges turn to translucent red at the edge of a scute.
              float rib=uv.y+.22*uv.x+.021*sin(uv.x*21.+p.z*6.)+.017*mottling;
              float growth=fract(14.*rib);
              float groove=1.-smoothstep(.006,.048+pixelSpan*11.,abs(growth-.17));
              float edge=1.-smoothstep(.01,.15,abs(growth-.29));
              float striae=sin(390.*uv.x+33.*rib+4.*mottling)*(1.-smoothstep(.001,.004,pixelSpan));
              etch=closeDetail*(.14*edge-.44*groove+.07*striae);
              diffuseColor.rgb*=max(vec3(.22),1.+etch*vec3(.71,1.,1.26));
            }
          }
          #endif
          // A dark primer surrounds the exposed core of a chip. Carbon
          // laminates fray to a pale, matte fiber instead of bare metal.
          float carbon=step(.5,weave)-knit;
          // Keep broken primer visible on bevels after the chips themselves
          // are too small to resolve. Use filtered pigment, never a pixel hash.
          float primer=edgeWear*(1.-glass)*(1.-knit)*(.24+.61*grit)*(.94-.51*command);
          diffuseColor.rgb*=1.-primer*mix(.24,.81-.25*upperShell,polish);
          float core=smoothstep(.21,.69,chip);
          vec3 substrate=mix(vec3(.462,.429,.387),vec3(.508,.466,.381),max(shellCoat,step(.5,skin)));
          vec3 undercoat=mix(vec3(.041,.032,.025),substrate,core);
          diffuseColor.rgb*=1.+brush*metalness*1.14+scratch*.25;
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(undercoat,vec3(.124,.126,.12),carbon),smoothstep(.035,.57,chip));
          vec3 sediment=mix(vec3(.1,.078,.059),vec3(.192,.147,.104),grit);
          diffuseColor.rgb=mix(diffuseColor.rgb,sediment,dust*mix(.68,.77,polish));
          diffuseColor.rgb*=1.-.68*millOil;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.379,.354,.312),.63*rubbed);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.019,.016,.014),soot);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.042,.047,.056),gouge);
          // Wet fibers absorb more light and retain a broad sheen. Hard
          // surfaces collect a glossy film above the pigment and stencil.
          diffuseColor.rgb*=1.-wetness*mix(.14,.46,fabric);
          float inkCoverage=0.;
          totalEmissiveRadiance*=(1.-soot)*(1.-chip);
        `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          // Geometric contact comes from the vertex color pass. Let sunlight
          // reach into the recesses and restore the full occlusion on bounce.
          diffuseColor.rgb*=inversesqrt(cavity);
          roughnessFactor-=.078*fiber+.18*film+.21*millOil+.13*rubbed;
          // Slow changes in the coating and fine buffing marks share a
          // filtered mask. Keep the variation in the lobe rather than tint.
          float buff=clamp(3.85*(tex.g-.46)-1.7*mottling,-.64,.82)*proximity;
          roughnessFactor+=buff*mix(.178,.055,max(glass,knit))+.37*metalness*brush+.33*soot+.32*dust;
          roughnessFactor+=canopy*(.087+.11*score);
          roughnessFactor-=.137*etch;
          roughnessFactor+=.104*(1.-cavity)-.094*burnish+chip*mix(-.146,.17,carbon)-.093*scratch;
          roughnessFactor=mix(roughnessFactor,.412,gouge);
          roughnessFactor=mix(roughnessFactor,.562,inkCoverage);
          // Preserve a broad lobe when a bevel is smaller than one pixel.
          // Three also folds the geometric normal variance into roughness.
          // Warm satin and polished joints retain different lobes even at
          // tactical range. Subpixel features pick up the broader floor.
          float satin=.45*shellCoat+.28*knit+.18*seam;
          roughnessFactor+=command*(.185*satin-.028*metalness);
          float floorRough=mix(.41+.183*satin-.103*film,mix(.256-.084*wetness,.105,glass),proximity);
          roughnessFactor=clamp(roughnessFactor*(1.-wetness*(.53-.37*knit)),floorRough,.96);
        `,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `
          #include <metalnessmap_fragment>
          #ifdef FLEET_DECK
            metalnessFactor*=1.-painted;
          #endif
          metalnessFactor=mix(metalnessFactor,.89*(1.-carbon),max(core,rubbed))*
            (1.-soot*.87)*(1.-dust)*(1.-inkCoverage)*(1.-.48*millOil);
          metalnessFactor=mix(metalnessFactor,.84*(1.-carbon),gouge);
        `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
          #include <normal_fragment_maps>
          {
            vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
            float k=.00059*proximity*(1.-polish*.64)*(1.-glass);
            // Fold the torn lip into the alloy height before differentiating.
            // This keeps the dent and rolled edge on the same normal pass.
            float profile=(tex.b-.49)*k-.0014*proximity*gouge+.00068*ribHeight
                         +.00073*brush*metalness-.00042*chip-.00017*scratch+.00087*etch;
            // Differentiate before branching. Even when the local profile
            // vanishes, a neighbor's torn lip can still tilt the normal.
            vec2 relief=vec2(dFdx(profile),dFdy(profile));
            vec2 droplets=vec2(dFdx(bead),dFdy(bead));
            if(relief!=vec2(0.) || rainBead>0.){
              vec3 crossY=cross(dy,normal), crossX=cross(normal,dx);
              float det=dot(dx,crossY);
              vec3 slope=relief.x*crossY+relief.y*crossX;
              slope+=(droplets.x*crossY+droplets.y*crossX)*(.00066*rainBead);
              slope=slope*sqrt(span)/max(abs(det),1e-10);
              roughnessFactor+=min(.095,2.4*dot(slope,slope))*(1.-knit);
              normal-=sign(det)*slope;
            }
            normal=normalize(normal);
          }
        `,
        )
        .replace(
          '#include <lights_physical_fragment>',
          `
          #include <lights_physical_fragment>
          float clean=(1.-soot)*(1.-chip)*(1.-dust);
          #if defined(USE_SHEEN) || defined(USE_CLEARCOAT)
            scatterWidth=(.14*shellCoat+.21*fabric)*clean*(1.-inkCoverage);
          #endif
          #ifdef USE_SHEEN
            // The broad return comes from the nap. Water mats these fibers
            // together and shifts the remaining reflection into the film.
            material.sheenColor*=fabric*clean*(.72+.28*proximity+.17*fiber)*(1.-.71*wetness);
            material.specularColor*=1.-fabric*(.72-.56*wetness);
          #endif
          #ifdef USE_CLEARCOAT
            // Pigment scatters under the glaze. Stencil ink interrupts the
            // outer lobe, but a layer of rain bridges over both surfaces.
            material.clearcoat*=clean*(1.-rubbed)*(1.-.84*inkCoverage*(1.-wetness));
            material.clearcoatRoughness=clamp(material.clearcoatRoughness+
              .104*buff+.147*seam-.046*burnish-.119*wetness,mix(.441,.22-.087*wetness,proximity),1.);
            material.clearcoatF0=vec3(.035);
            material.specularColor*=1.-.65*material.clearcoat;
            clearcoatNormal=normalize(mix(geometryNormal,normal,.48+.52*wetness));
          #endif
          `,
        )
        .replace(
          '#include <lights_fragment_begin>',
          `
          // The key is the only shadow caster. Reuse its filtered visibility
          // for the sky fill, without a second trip through the shadow map.
          float sunlit=1.;
          #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS == 1 && NUM_SPOT_LIGHT_SHADOWS == 0
            #define getShadow(a,b,c,d,e) (sunlit=getShadow(a,b,c,d,e))
          #endif
          #include <lights_fragment_begin>
          #undef getShadow
          `,
        )
        .replace(
          '#include <lights_fragment_maps>',
          `
          vec3 ray=geometry.viewDir;
          vec3 w=inverseTransformDirection(reflect(-ray,normal),viewMatrix);
          vec3 probeTint=vec3(1.);
          #if NUM_HEMI_LIGHTS > 0
            // The directional probe retains its contrast as the hemisphere
            // changes color. Legacy Three light uniforms include a pi factor.
            vec3 air=hemisphereLights[0].skyColor*RECIPROCAL_PI;
            vec3 land=hemisphereLights[0].groundColor*RECIPROCAL_PI;
            vec3 reflected=mix(land*vec3(3.2,3.48,3.72),air*vec3(2.44,1.98,1.71),smoothstep(-.28,.23,w.y));
            probeTint=mix(vec3(1.),min(vec3(1.42),reflected),.69);
          #endif
          #if NUM_HEMI_LIGHTS > 0 && defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
            // The hemisphere already integrates the live sky and ground.
            // Let Three distribute that energy between diffuse and multiple
            // scattering. Only the directional reflection needs the probe.
            iblIrradiance=irradiance;
            irradiance=vec3(0.);
            radiance=getIBLRadiance(ray,geometry.normal,material.roughness)*probeTint;
            #ifdef USE_CLEARCOAT
              clearcoatRadiance=getIBLRadiance(ray,clearcoatNormal,material.clearcoatRoughness)*probeTint;
            #endif
          #else
            #include <lights_fragment_maps>
          #endif
          `,
        )
        .replace(
          '#include <aomap_fragment>',
          `
          #include <aomap_fragment>
          // The open sky falls away beneath overlapping plates. Reflections
          // retain the brighter patches of sky visible from a recess.
          float shelter=mix(1.,smoothstep(.015,.41,p.y),max(proximity,.62*step(.01,trackHeight)));
          reflectedLight.indirectDiffuse*=sqrt(cavity)*mix(.66,1.,shelter);
          float grazing=1.-saturate(dot(ray,normal));
          // Pale pigment scatters inside the glaze. Keep a softer terminator
          // on intact ceramic while the exposed metal underneath stays hard.
          float porcelain=shellCoat*(1.-.74*command)*clean*(1.-inkCoverage);
          reflectedLight.directDiffuse*=1.-.19*porcelain;
          // The longest paths through the milky coating scatter blue at
          // grazing angles. Keep the return tied to the actual sky light.
          vec3 scatter=mix(vec3(.29,.24,.21),vec3(.38,.46,.65),pow2(grazing));
          // Light caught in the pale suit lining separates the moving
          // knee and shoulder caps in shade. Exposed brass stays dark.
          reflectedLight.indirectDiffuse*=1.+(scatter+.255*suitPlate)*porcelain;
          #ifdef USE_CLEARCOAT
            // The pearl layer compresses the sun-facing shoulder without
            // dulling the grazing glints reflected off the top film.
            reflectedLight.directDiffuse/=1.+.42*porcelain*max3(reflectedLight.directDiffuse);
          #endif
          // Under cover, darken the cool bounce and the long-range pigment
          // compensation together. Fresh impacts supply their own light.
          float cover=1.-sunlit;
          reflectedLight.indirectDiffuse*=1.-.41*cover;
          totalEmissiveRadiance*=1.-.68*cover;
          totalEmissiveRadiance+=vec3(3.4,.035+.68*ember,.006+.056*ember)*ember;
          float ambientVisibility=mix(.09,1.,cavity)*mix(.72,1.,max(shelter,metalnessFactor));
          ambientVisibility*=1.-.34*cover;
          // Occlude the narrow solar lobe inside a recessed joint too.
          // Broad reflected sky still reaches the rolled lip above it.
          reflectedLight.directSpecular*=mix(.37,1.,cavity);
          reflectedLight.indirectSpecular*=ambientVisibility;
          #ifdef USE_SHEEN
            sheenSpecular*=ambientVisibility;
            reflectedLight.indirectDiffuse*=1.+fabric*(.27+.58*grazing)*(1.-wetness);
          #endif
          // A moving solar reflection can shrink below a pixel. Limit its
          // peak in linear space while preserving the hue across the lobe.
          float shoulder=mix(2.78,1.47,proximity)+.72*shellCoat+.26*suitPlate;
          reflectedLight.directSpecular/=1.+shoulder*max(0.,max3(reflectedLight.directSpecular)-.25*proximity);
          #ifdef USE_CLEARCOAT
            clearcoatSpecular*=ambientVisibility/(1.+1.31*shoulder*max(0.,max3(clearcoatSpecular)-.16*proximity));
          #endif
          `,
        )
        .replace(
          '#include <output_fragment>',
          `
          float edge=pow3(grazing);
          // Pale sky returns on the rolled rim. Chitin carries a plum
          // specular edge while human glaze reflects a cooler sky.
          #ifdef USE_CLEARCOAT
          vec3 rim=team.b>team.r ? vec3(.108,.178,.31) : vec3(.21,.062,.109);
          outgoingLight+=rim*pow2(grazing)*cavity*clean*(1.-command*.77);
          #endif
          outgoingLight+=edge*clean*cavity*team*.141*command*(1.-.63*cover);
          #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
            if(glass>.5){
              // The second surface of a curved visor returns a displaced,
              // tinted image of the same world. Transparent cabs keep the
              // dashboard visible behind a much fainter laminate.
              vec3 inner=normalize(w+vec3(0.,.046+.09*grazing,0.));
              float blur=clamp(.066+.65*geometryRoughness+.25*(1.-proximity)+.113*canopy+.22*dust,.066,.52);
              vec3 reflection=textureCubeUV(envMap,inner,blur).rgb*probeTint;
              // The thin dichroic film shifts from cobalt to cyan or ruby
              // to amber at oblique angles. Retain a clear center on cabs.
              float shift=smoothstep(.06,.71,grazing);
              vec3 tint=team.b>team.r ? mix(vec3(.012,.119,.33),vec3(.016,.368,.34),shift)
                                     : mix(vec3(.389,.048,.017),vec3(.48,.252,.025),shift);
              tint=mix(vec3(.016,.047,.064),tint,smoothstep(.72,1.,opacity));
              // Smoked laminate attenuates the colored return beneath the
              // outer reflection. Leave visors and transparent cabs alone.
              tint=mix(tint,vec3(.027,.052,.072),.68*canopy);
              outgoingLight+=(tint*(reflection+.062)+edge*reflection*.23)*(1.-.68*soot)*(1.-dust);
            }
          #endif
          #include <output_fragment>
        `,
        );
    if (stamps) markSurface(sh, stamps);
  };
  return m;
}
// A small reflection probe shared by all vehicle materials. No render-target
// captures per frame, and the sun directions stay fixed while the camera orbits.
export function skyProbe(renderer, studio = false) {
  const T = globalThis.THREE;
  const sky = new T.Scene();
  sky.add(
    new T.Mesh(
      new T.SphereGeometry(10, 24, 12),
      new T.ShaderMaterial({
        side: T.BackSide,
        uniforms: { studio: { value: studio } },
        vertexShader:
          'varying vec3 dir; void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 dir;uniform bool studio;
      void main(){
        vec3 n=normalize(dir);
        vec3 c;
        if(studio){
          // Skylights and strip softboxes give glass a coherent reflected
          // space and emphasize small changes of angle across a bevel.
          vec2 roof=n.xz/max(n.y,.001);
          c=mix(vec3(.009,.014,.023),vec3(.076,.103,.143),smoothstep(-.14,.05,n.y));
          c+=vec3(2.,2.64,3.3)*step(.04,n.y)*step(abs(roof.x+.47),.256)*step(abs(roof.y),1.46);
          c+=vec3(6.2,6.4,6.8)*step(.04,n.y)*step(abs(roof.y-.29),.053)*step(abs(roof.x),1.62);
          c+=vec3(2.9,1.65,.95)*step(.04,n.y)*step(abs(roof.x-1.64),.13)*step(abs(roof.y),1.);
          c+=vec3(1.6,2.47,3.7)*step(.13,n.y)*step(n.y,.16);
          c+=vec3(1.,1.25,1.42)*smoothstep(.12,.64,n.y)*step(.982,cos(atan(n.x,n.z)*12.));
        }else{
          // Match Verdant's sun and amber scattering. The direct light
          // supplies the solar disc, leaving a broad corona in the probe.
          float mu=max(0.,dot(n,normalize(vec3(-34.,22.,-14.))));
          float haze=exp(-max(0.,n.y)*4.4);
          vec3 air=mix(vec3(.083,.164,.299),vec3(.78,.898,1.06),haze);
          air+=vec3(1.,.743,.478)*(1.26*pow(mu,7.)+3.7*pow(mu,69.));
          // Vary the gap between the cloud bank and the ridge. PMREM
          // filters this silhouette once for every level of roughness.
          float az=atan(n.z,n.x);
          float ridge=.073+.057*sin(4.*az+.6)+.025*cos(11.*az)+.018*sin(23.*az);
          float bank=.38-.115*sin(3.*az)-.053*cos(8.*az+.8)-.026*sin(17.*az);
          float cloud=n.y-bank;
          air+=vec3(1.02,1.08,1.15)*smoothstep(-.076,.024,cloud)*(1.-smoothstep(.12,.26,cloud))*
            (.51+.49*pow(mu,3.));
          // A low arc of open sky between the ridge and cloud base, and
          // its broken reflection from the inlets below the horizon.
          float opening=1.-smoothstep(.33,.539,bank);
          air+=vec3(1.26,1.39,1.5)*(1.-smoothstep(.148,.32,n.y))*opening;
          vec3 earth=mix(vec3(.091,.072,.053),vec3(.026,.039,.045),smoothstep(-.62,-.14,n.y));
          earth+=vec3(.21,.341,.392)*(1.-smoothstep(.023,.114,abs(n.y+.153)))*opening;
          float path=n.y+.283+.095*sin(az*5.);
          earth+=vec3(.32,.218,.132)*(1.-smoothstep(.01,.086,abs(path)))*(1.-opening);
          // Break the underside of the cloud bank into warm lit scallops
          // and blue shadow so curved glazing reflects a changing skyline.
          float rim=cloud+.022*sin(az*31.)+.016*cos(az*77.);
          air+=vec3(.59,.497,.358)*(1.-smoothstep(.008,.063,abs(rim)))*smoothstep(.1,.5,mu);
          // Vertical cuts in the bright horizon resolve only on the visor
          // and polished trim, merging into a broad value on satin paint.
          float block=az*(21./3.14159265);
          float tower=.14+.095*sin(3.*floor(block))+.062*cos(floor(block)*11.);
          ridge=max(ridge,tower*step(.23,fract(block)));
          c=mix(earth,air,smoothstep(ridge-.009,ridge+.009,n.y));
        }
        gl_FragColor=vec4(c,1.);
      }`,
      }),
    ),
  );
  const gen = new T.PMREMGenerator(renderer);
  const env = gen.fromScene(sky, 0, 0.1, 32);
  gen.dispose();
  sky.children[0].material.dispose();
  sky.children[0].geometry.dispose();
  return env.texture;
}
