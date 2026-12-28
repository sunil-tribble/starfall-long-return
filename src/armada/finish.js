// Local coordinates keep strata fixed in the stone as the object turns.
// Filtering by screen derivatives keeps fine splits from sparkling at range.
export const surface = `
varying vec3 vQuarry;
float rockHash(vec3 p) {
  p=fract(p*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float grainAt(vec3 p){
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(mix(rockHash(i),rockHash(i+vec3(1,0,0)),f.x),
    mix(rockHash(i+vec3(0,1,0)),rockHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(rockHash(i+vec3(0,0,1)),rockHash(i+vec3(1,0,1)),f.x),
    mix(rockHash(i+vec3(0,1,1)),rockHash(i+vec3(1)),f.x),f.y),f.z);
}
`;
export const flint = `
  vec3 p=vQuarry;
  float footprint=length(fwidth(p));
  float macro=grainAt(p*15.7), ridge=grainAt(p*48.+.74*macro), cut=grainAt(p*145.);
  float grit=(grainAt(p*453.)-.5)*(1.-smoothstep(.001,.007,footprint));
  float speck=(grainAt(p*1183.)-.5)*(1.-smoothstep(.00035,.0025,footprint));
  // Oruun stone is a dense fired composite, not noisy painted concrete.
  // Broad lamination reads at play distance; the fine inclusions only wake
  // up when a camera earns the close view.
  float g=.14*(macro-.5)+.21*(ridge-.5)+.31*(cut-.5)+.53*grit+.64*speck;
  float band=dot(p,vec3(15.,26.,-4.4))+macro*.9+ridge*.28+cut*.19;
  float seam=abs(fract(band)-.5);
  float q=1.-smoothstep(.001,.024,footprint);
  float fault=(1.-smoothstep(.005,.028+footprint*6.,seam))*q*smoothstep(.36,.71,ridge);
  diffuseColor.rgb*=clamp(1.+g*q-fault*.49,.48,1.62);
  diffuseColor.rgb+=vec3(.016,.014,.013)*smoothstep(.31,.61,g)*q;
  roughnessFactor=clamp(roughnessFactor+.09+q*(g*.34+.05)+fault*.075,.36,.94);
  float slope=(.51*ridge+.57*cut+.29*grit+.18*speck-.12*fault);
  vec2 d=vec2(dFdx(slope),dFdy(slope));
  normal=normalize(normal+vec3(-d*.29*q,0.));
`;
export const prism = `
  float face=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
  vec3 p=vQuarry;
  // Keep the Fold's film to a restrained mineral interference, rather than
  // an RGB rainbow. The color lives on glancing facets, leaving the mass
  // dark, legible and architectural in a battle read.
  float film=dot(p,vec3(3.7,6.9,1.8))+.43*grainAt(10.*p)+.11*grainAt(45.*p)+face*.49;
  float phase=.5+.5*cos(6.2831853*film);
  vec3 mineral=mix(vec3(.25,.42,.58),vec3(.89,.62,.24),smoothstep(.29,.74,phase));
  float rim=pow(1.-face,3.4);
  diffuseColor.rgb*=mix(vec3(.84,.87,.91),vec3(1.035,1.018,.98),.34*phase);
  diffuseColor.rgb+=mineral*rim*.072;
  roughnessFactor=clamp(roughnessFactor+.035+.065*(1.-phase),.2,.9);
  totalEmissiveRadiance+=mineral*rim*rim*.028;
`;
// The troughs retain soot and rust. Abrasion exposes bright metal on the
// actual plate boundaries, with separate filtering for chips and pitting.
export const enamel = `
  vec3 p=vQuarry;
  float pixel=length(fwidth(p));
  float q=1.-smoothstep(.002,.012,pixel);
  float fine=1.-smoothstep(.00065,.0036,pixel);
  float soot=grainAt(p*14.);
  float scale=grainAt(p*47.+soot*2.);
  float pit=grainAt(p*232.+scale);
  vec3 cell=p*692.;
  float grit=grainAt(cell);
  float run=grainAt(p*vec3(256.,22.,241.)+soot);
  float scar=grainAt(p*vec3(57.,615.,430.)+pit*.45);
  float grain=(pit-.5)*q+(grit-.5)*fine;
  float grime=smoothstep(.58,.86,.43*soot+.32*scale+.25*run+.16*grain);
  float d=min(vPlate.x,min(vPlate.y,vPlate.z));
  float radius=.00006+.00155*smoothstep(.31,.8,pit*.5+grit*.35+scale*.15);
  float edge=(1.-smoothstep(.0,radius+.33*pixel,d))*q;
  float scratch=smoothstep(.79,.925,scar+.13*(scale-.5))*fine;
  float steel=clamp(edge*(.2+.8*pit)+scratch*.18,0.,1.);
  vec3 pigment=diffuseColor.rgb*(.84+.39*(scale-.5)+.27*grain+.1*(run-.5));
  pigment=mix(pigment,pigment*vec3(.49,.27,.21)+vec3(.011,.003,.0005),grime*.67);
  diffuseColor.rgb=mix(pigment,vec3(.32,.312,.284),steel);
  roughnessFactor=clamp(roughnessFactor+.16*grain+.21*grime+.07*(run-.5)-.19*steel,.2,.94);
  metalnessFactor=mix(metalnessFactor*(1.-grime*.51),.84,steel);
  vec3 du=dFdx(cell),dv=dFdy(cell);
  // Once the pore relief is filtered out, four more noise reads cannot
  // affect the normal. Derivatives must still be computed before branching.
  if(fine>0.){
    du*=.25/max(.001,length(du));dv*=.25/max(.001,length(dv));
    vec2 slope=vec2(grainAt(cell+du)-grainAt(cell-du),grainAt(cell+dv)-grainAt(cell-dv));
    normal=normalize(normal-vec3(slope,0.)*(.16+.19*grime)*fine);
  }
`;
export function finish(material, code, scale, tissueScale = 0) {
  if (!code) return;
  material.customProgramCacheKey = () => 'quarry-' + code + '-' + tissueScale;
  material.onBeforeCompile = (sh) => {
    sh.uniforms.quarryScale = { value: scale };
    sh.vertexShader =
      (code === 3 ? 'attribute vec3 plate; varying vec3 vPlate;\n' : '') +
      'uniform float quarryScale; varying vec3 vQuarry;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n' +
          (code === 3
            ? 'vQuarry=(modelMatrix*vec4(position,1.)).xyz;vPlate=plate;'
            : 'vQuarry=position*quarryScale;'),
      );
    sh.fragmentShader =
      (code === 3 ? 'varying vec3 vPlate;\n' : '') +
      surface +
      sh.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n{' +
          (code === 1
            ? flint
            : code === 2
              ? prism
              : code === 3
                ? enamel
                : code === 5
                  ? dermis
                  : 'float tissue=' + (tissueScale / 5).toFixed(1) + ';' + sinew) +
          '}',
      );
  };
}
export function mineral(mesh) {
  const name = mesh.name.split(' ').at(-1);
  if (['stone', 'slate', 'jet', 'ash', 'shade', 'rim'].includes(name)) return 1;
  if (
    ['pearl', 'foil', 'opal', 'lens', 'crystal', 'petal', 'sail', 'film', 'halo', 'glass', 'field'].includes(
      name,
    )
  )
    return 2;
  if (['flesh', 'shell'].includes(name)) return 5;
  return 0;
}
// Preserve the wet specular on eyes and gums. Hide traps color in narrow
// transverse folds, while exposed bone has a much drier, finer grain.
export function tissue(mesh) {
  if (['blood', 'eye', 'hole', 'spark', 'coal', 'night', 'womb'].includes(mesh.name)) return 0;
  return ['tooth', 'spine', 'bone', 'shell', 'scales', 'talon'].includes(mesh.name) ? 2 : 5;
}

export const sinew = `
  vec3 p=vQuarry;
  float ff=length(fwidth(p));
  float show=1.-smoothstep(.0016,.011,ff);
  float crease=grainAt(p*21.);
  float flesh=grainAt(p*65.+crease*.7);
  vec3 cell=vec3(dot(p,vec3(.68,.58,.44)),dot(p,vec3(-.67,.73,.09)),dot(p,vec3(-.26,-.36,.89)))*362.;
  float pore=grainAt(cell)-.5;
  float silk=(grainAt(p*815.)-.5)*(1.-smoothstep(.002,.006,ff));
  float veins=grainAt(p*vec3(75.,146.,27.)+crease*2.);
  float cuts=1.-smoothstep(0.,.067,abs(veins-.39));
  float fibers=grainAt(p*vec3(148.,329.,62.)+vec3(2.*flesh,1.8*veins,crease));
  float wrinkle=1.-smoothstep(.03,.17,abs(fibers-.52));
  float ridge=wrinkle*(.065+.16*flesh)*tissue;
  float relief=show*(.33*(flesh-.5)+.39*pore+.18*silk-.21*cuts+ridge);
  // Hard scutes and bone dry into a chalkier, scarred coat; the soft
  // interiors retain a narrower wet return. This prevents the whole Clade
  // from reading as one uniformly glossy rubber suit.
  float shell=1.-smoothstep(.52,.72,tissue);
  float scar=smoothstep(.69,.9,veins+.18*(flesh-.5));
  diffuseColor.rgb*=clamp(.95+.28*crease+relief*1.62-.06*tissue-.09*shell,.34,1.62);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.063,.009,.004),cuts*show*(.19+.12*tissue));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.178,.102,.066),scar*show*(.08+.18*shell));
  roughnessFactor=clamp(roughnessFactor+relief*.37+.13*(flesh-.48)-ridge*show+.15*shell,.19,.94);
  // Differentiate the height field per sample. Screen derivatives of the
  // microstructure would leave highlights shared across 2x2 pixel quads.
  vec3 du=dFdx(cell),dv=dFdy(cell);
  if(show>0.){
    du*=.34/max(.001,length(du));
    dv*=.34/max(.001,length(dv));
    vec2 slope=vec2(grainAt(cell+du)-grainAt(cell-du),grainAt(cell+dv)-grainAt(cell-dv));
    normal=normalize(normal-vec3(slope,0.)*(.235+.122*tissue)*show);
  }
`;

export const dermis = `
  float furrow=grainAt(vQuarry*vec3(190.,52.,207.));
  float grit=grainAt(vQuarry*460.)-.5;
  float scale=1.-smoothstep(.001,.010,length(fwidth(vQuarry)));
  diffuseColor.rgb*=1.+(.25*(furrow-.5)+.39*grit)*scale;
  normal=normalize(normal-vec3(dFdx(grit),dFdy(grit),0.)*.094*scale);
`;
