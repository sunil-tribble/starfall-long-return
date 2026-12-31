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
  const stroma=.588+.61*spoke+.185*collar-.298*crypt+.186*fleck-.19*pocket+.079*tissue
    -rings*smooth(.53+.77*cos(6*a+.41))+.044*sin(a*3);
  const limbus=1-.588*smooth((d-.756)/.218);
  const pigment=stroma*limbus*(.624+.368*smooth((r-.357)/.237));
  const gold=.437*collar+.282*fleck+.15*(1-outer)+.155*smooth(tissue-.51);
  const blend=smooth((r-.914+.006*cos(21*a)+.005*sin(37*a))/.194);
  const pupil=smooth((r-.318-.005*sin(36*a)-.008*cos(11*a))/.076);
  const fibers=pupil*(1-blend);
  bytes[i]=bytes[i]*blend+6*(1-blend)+fibers*(108*pigment+11+29*gold);
  bytes[i+1]=bytes[i+1]*blend+4*(1-blend)+fibers*(57*pigment+11+21*gold);
  bytes[i+2]=bytes[i+2]*blend+5*(1-blend)+fibers*(24*pigment+11+9*gold);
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
    if(r>.901){
      const edge=clamp((abs(x)-.97)/1.04);
      const wave=sin(7*x)+.278*cos(24*x+4*y)+.162*sin(43*x)+.088*sin(69*x);
      const branch=.134*wave+.18*sin(x*5.73)-.101*y;
      const capillary=Math.sqrt(edge)*(.64+.26*cos(4*x+6*y))*(bell(y+branch,.007+.009*edge)
        +.79*bell(y-.329-.41*branch,.013)+.77*bell(y+.346-.17*sin(3*x)-.052*wave,.011)
        +.57*bell(y+branch+.451*(x-1.648),.009));
      const haze=.92*edge+.39*edge*sin(x*5.1+y*8.1)+.113*wave;
      const value=1-.151*edge-.041*abs(y)-.171*bell(r-1.054,.159);
      bytes[k]=198*value-10*capillary;
      bytes[k+1]=193*value-22*haze-72*capillary;
      bytes[k+2]=192*value-29*haze-82*capillary;
    }
    if(r<1.12)iris(bytes,k,r,x,y);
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
