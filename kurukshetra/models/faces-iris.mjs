// The two eyes and the entire roster share one mipmapped source. Its
// center holds a 256-pixel iris. The white extends far enough on both
// sides for the eye to track a close adversary at a three-quarter angle.
const T=globalThis.THREE;
const {sin,cos,atan2,hypot,exp,abs,min,max}=Math;
const clamp=t=>max(0,min(1,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const bell=(x,width)=>exp(-((x/width)**2));
let atlas;

// Vary the spacing and width of the strands on either side of the
// collarette. In the outer zone, contraction furrows cross those strands.
function iris(bytes,i,r,x,y){
  const a=atan2(y,x);
  const d=r-.013*sin(29*a)-.009*sin(14*a)-.006*cos(53*a+r*32);
  const ridge=d-.526-.047*sin(9*a)-.019*cos(16*a-.8)-.017*sin(39*a);
  const outer=smooth((ridge+.019)*19);
  const angle=a+.014*sin(18*r+5*a)+.005*cos(17*a-32*r)+.003*sin(31*a+47*r);
  const spoke=.109*sin(47*angle+9*outer)+.084*cos(109*angle+.31)
    +.053*sin(209*angle-.8)+.037*cos(313*angle+1.5)
    +.075*cos(15*a+.73*sin(r*22))+.051*cos(a*77-4.12*outer);
  const crypt=bell(ridge-.101,.083)*smooth(.4+.77*cos(27*angle-.6));
  const fleck=bell(ridge-.041,.121)*smooth(2.13*cos(16*angle)+cos(9*angle)-1.78);
  const rings=.069*bell(d-.732,.016)+.087*bell(d-.811,.017)+.065*bell(d-.866,.022);
  const collar=bell(ridge,.029)*(.64+.36*cos(74*angle));
  // Pockets of dense melanin interrupt the radial bundles. Their
  // margins have flecks of warm pigment, most visible opposite the key.
  const tissue=sin(18*x+3*cos(12*y))+.69*sin(32*y-2*cos(42*x))+.54*sin(79*x+57*y);
  const pocket=smooth((tissue-1.24)*1.56)*smooth((d-.41)*13);
  // Broad bundles survive mip filtering in battle. In close-up they
  // split into individual fibres with different pigment densities.
  const fan=cos(11*angle+.42*cos(7*a))+.62*sin(24*angle+2.37*r);
  const stroma=.582+.56*spoke+.221*collar-.249*crypt+.198*fleck-.184*pocket+.064*tissue
    -rings*smooth(.53+.77*cos(6*a+.41))+.033*sin(a*3)+.077*fan;
  const limbus=1-.499*smooth((d-.766)/.215);
  const pigment=stroma*limbus*(.53+.472*smooth((r-.337)/.224));
  const gold=.434*collar+.306*fleck+.14*(1-outer)+.167*smooth(tissue-.51);
  const blend=smooth((r-.877+.007*cos(21*a)+.005*sin(37*a)+.006*fan)/.256);
  const pupil=smooth((r-.297-.005*sin(36*a)-.008*cos(11*a))/.068);
  const fibers=pupil*(1-blend);
  bytes[i]=bytes[i]*blend+6*(1-blend)+fibers*(108*pigment+11+29*gold);
  bytes[i+1]=bytes[i+1]*blend+4*(1-blend)+fibers*(61*pigment+11+22*gold);
  bytes[i+2]=bytes[i+2]*blend+5*(1-blend)+fibers*(31*pigment+10+11*gold);
  // Store the tissue coverage alongside its colour. Pupil contraction
  // and mip filtering must move the pigment and transmitted light together.
  bytes[i+3]=255*fibers;
}

function build(){
  const width=1024,height=512,bytes=new Uint8ClampedArray(width*height*4);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=(i+.5-width*.5)/128,y=(j+.5-height*.5)/128;
    const k=(j*width+i)*4,r=hypot(x,y);
    // A few tapering branches approach the limbus from the canthi.
    // The red tint between them diffuses more widely than the vessels.
    if(r>.856){
      const edge=clamp((abs(x)-.97)/1.04);
      const wave=sin(7*x)+.278*cos(24*x+4*y)+.162*sin(43*x)+.088*sin(69*x);
      const branch=.134*wave+.18*sin(x*5.73)-.101*y;
      // The fork loses colour before the main vessel. Vary depth along
      // each branch to break up its silhouette beneath the conjunctiva.
      const depth=.57+.19*cos(4*x+6*y)+.094*sin(26*x-19*y);
      const capillary=Math.sqrt(edge)*depth*(bell(y+branch,.006+.007*edge)
        +.72*bell(y-.329-.41*branch,.012)+.68*bell(y+.346-.17*sin(3*x)-.052*wave,.01)
        +.59*bell(y+branch+.451*(x-1.648),.008)*bell(x-1.598,.341));
      const haze=.92*edge+.39*edge*sin(x*5.1+y*8.1)+.113*wave;
      const value=1-.176*edge-.044*abs(y)-.212*bell(r-1.064,.201);
      bytes[k]=199*value-11*capillary;
      bytes[k+1]=194*value-21*haze-58*capillary;
      bytes[k+2]=190*value-26*haze-64*capillary;
    }
    if(r<1.16)iris(bytes,k,r,x,y);
  }
  const map=new T.DataTexture(new Uint8Array(bytes.buffer),width,height);
  map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.encoding=T.sRGBEncoding;
  return map;
}

export function irisTexture(){
  atlas??=build();
  // Only the UV transform is animated independently on each actor.
  const texture=atlas.clone();
  texture.needsUpdate=true;
  return texture;
}
