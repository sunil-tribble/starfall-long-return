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
  const ridge=d-.486-.031*sin(9*a)-.018*cos(16*a-.8)-.011*sin(39*a);
  const outer=smooth((ridge+.019)*19);
  const angle=a+.012*sin(21*r+5*a)+.004*cos(17*a-32*r)+.003*sin(31*a+47*r);
  const spoke=.109*sin(47*angle+9*outer)+.084*cos(109*angle+.31)
    +.053*sin(209*angle-.8)+.037*cos(313*angle+1.5)
    +.075*cos(15*a+.73*sin(r*22))+.051*cos(a*77-4.12*outer);
  const crypt=bell(ridge-.101,.083)*smooth(.4+.77*cos(27*angle-.6));
  const fleck=bell(ridge-.041,.121)*smooth(2.13*cos(16*angle)+cos(9*angle)-1.78);
  const rings=.069*bell(d-.732,.016)+.087*bell(d-.811,.017)+.065*bell(d-.866,.022);
  const collar=bell(ridge,.024)*(.71+.29*cos(74*angle));
  const stroma=.752+spoke+.165*collar-.208*crypt+.122*fleck
    -rings*smooth(.53+.77*cos(6*a+.41))+.064*sin(a*3);
  const limbus=1-.628*smooth((d-.797)/.164);
  const pigment=stroma*limbus*(.739+.17*smooth((r-.39)/.325));
  const gold=.346*collar+.192*fleck+.12*(1-outer);
  const blend=smooth((r-.949+.006*cos(21*a)+.006*sin(37*a))/.145);
  const pupil=smooth((r-.337-.002*sin(36*a))/.033);
  const fibers=pupil*(1-blend);
  bytes[i]=bytes[i]*blend+5*(1-blend)+fibers*(111*pigment+12+24*gold);
  bytes[i+1]=bytes[i+1]*blend+4*(1-blend)+fibers*(61*pigment+14+18*gold);
  bytes[i+2]=bytes[i+2]*blend+5*(1-blend)+fibers*(34*pigment+12+6*gold);
}

function build(){
  const width=1024,height=512,bytes=new Uint8ClampedArray(width*height*4);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=(i+.5-width*.5)/128,y=(j+.5-height*.5)/128;
    const k=(j*width+i)*4,r=hypot(x,y);
    // A few tapering branches approach the limbus from the canthi.
    // The red tint between them diffuses more widely than the vessels.
    if(r>.931){
      const edge=clamp((abs(x)-.97)/1.34);
      const wave=sin(7*x)+.278*cos(24*x+4*y)+.162*sin(43*x)+.088*sin(69*x);
      const branch=.134*wave+.18*sin(x*5.73)-.101*y;
      const capillary=edge*(bell(y+branch,.007+.009*edge)
        +.79*bell(y-.329-.41*branch,.013)+.77*bell(y+.346-.17*sin(3*x)-.052*wave,.011)
        +.57*bell(y+branch+.451*(x-1.648),.009));
      const haze=.86*edge+.37*edge*sin(x*5.1+y*8.1)+.11*wave;
      const value=1-.197*edge-.079*abs(y)-.072*bell(r-1.065,.063);
      bytes[k]=147*value-5*capillary;
      bytes[k+1]=141*value-20*haze-51*capillary;
      bytes[k+2]=136*value-25*haze-54*capillary;
    }
    if(r<1.12)iris(bytes,k,r,x,y);
    bytes[k+3]=255;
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
