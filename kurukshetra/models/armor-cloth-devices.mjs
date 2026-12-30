import {tau,pi,sin,cos,sides} from './armor-forge.mjs';

// All the heraldry uses the same four stitch types as the selvedges. The
// relief pass takes exactly the same paths as the colored silk pass.
export function embroidered(c,device,{disc,leaf,blossom,stroke,gilt,thread,band,enamel}){
  function fill(path,color){
    c.fillStyle=color;c.fill(new Path2D(path));
  }
  function mirror(draw){
    for(const s of sides){c.save();c.scale(s,1);draw();c.restore()}
  }
  function stars(count,r,outer){
    for(let i=0;i<count;i++){
      const a=tau*i/count;
      leaf(r*sin(a),-r*cos(a),a,i%2?outer*.61:outer,outer*.18,i%2?gilt:thread);
    }
  }
  switch(device){
    case 'conch':
      fill('M-17 -167 Q10 -139 73 -97 C171 -31 99 71 44 82 Q12 96 6 146 L-36 154 Q-27 85 -77 55 C-143 15 -132 -94 -65 -119 Q-41 -133 -17 -167Z',gilt);
      stroke('M-76 -63 C-111 19 -12 78 44 5 C88 -62 -53 -96 -43 -17 Q-38 12 -10 1',band,12);
      for(let i=0;i<4;i++){
        c.save();c.translate(-8,72+19*i);c.scale(1-i*.16,1);
        stroke('M-43 -13 Q-27 8 40 -5',thread,8);c.restore();
      }
      disc(-10,-5,13,thread);
      break;
    case 'spokes':
      disc(0,0,128,gilt,9);disc(0,0,142,thread,3);
      stars(24,19,104);
      for(let i=0;i<12;i++){
        const a=tau*i/12;
        disc(143*sin(a),143*cos(a),8,gilt);
      }
      disc(0,0,53,band);blossom(0,0,49,10);
      break;
    case 'tusk':
    case 'bull':
    case 'tiger':
    case 'wolf':{
      // The mask's eyes, fangs, and cheek tufts echo the forged guard.
      const tiger=device==='tiger',bull=device==='bull',tusk=device==='tusk';
      mirror(()=>{
        if(bull)fill('M41 -56 C106 -56 176 -83 164 -175 Q131 -95 48 -103Z',thread);
        else if(tusk)fill('M41 64 Q111 7 91 -102 Q174 -20 92 102 Z',thread);
        else fill('M42 -98 Q93 -117 130 -162 L105 -29 Z',gilt);
        stroke('M0 -96 L47 -107 L104 -56 L68 29 L42 81 L0 136',gilt,9);
        fill('M8 -26 L84 -59 L51 -20 L27 -14 Z',thread);
        disc(42,-29,8,enamel);
        if(!bull)fill('M9 44 L41 54 L29 102 Z',thread);
        for(let i=0;i<3;i++){
          leaf(60,30+i*24,1.25+.36*i,81-18*i,15,i===1?thread:gilt);
          if(tiger)leaf(12,-44-19*i,.91,42-7*i,8);
        }
      });
      leaf(0,-25,0,101,17,thread);
      fill('M-32 14 L0 5 L32 14 L0 41Z',gilt);
      break;
    }
    case 'wing':
      mirror(()=>{
        for(let i=0;i<7;i++){
          const a=.43+i*.184;
          leaf(12+i*9,-68+i*22,a,148-i*10,20,i%2?thread:gilt);
          leaf(17+i*9,-68+i*22,a,107-i*10,5,band);
        }
      });
      leaf(0,114,0,216,36,thread);
      leaf(0,78,0,154,22,enamel);
      blossom(0,-6,32,8);
      break;
    case 'horse':
      disc(0,-21,142,gilt,4);
      fill('M-90 98 Q-125 -57 -61 -97 L-66 -163 L-19 -126 L34 -132 L51 -73 L128 3 L107 43 L39 21 L5 -19 Q24 46 82 98 Z',gilt);
      for(let i=0;i<5;i++)leaf(-47,-91+37*i,-1.86-.06*i,108-9*i,16,thread);
      disc(31,-71,12,band);disc(34,-73,4,thread);
      stroke('M-45 -100 L65 29 M95 -21 L70 36 M73 34 Q-16 95 -42 11',band,7);
      disc(72,33,9,thread);
      break;
    case 'star':
      for(const r of [56,96,135])disc(0,-4,r,gilt,3);
      stars(16,17,148);
      disc(0,-4,43,band);blossom(0,-4,40,8);
      for(let i=0;i<8;i++){
        const a=(i+.5)*pi/4;disc(135*sin(a),-4+135*cos(a),10,thread);
      }
      break;
    case 'fire':
      fill('M-11 140 Q-156 93 -105 -82 Q-93 -8 -63 4 Q-77 -129 33 -191 C-8 -90 98 -86 69 16 Q116 -9 117 -85 Q171 97 -11 140Z',gilt);
      fill('M0 121 Q-77 92 -49 24 L-23 45 Q-27 -19 3 -71 Q98 67 0 121Z',thread);
      leaf(0,115,.05,92,21,band);
      break;
    case 'plume':
      for(let i=-4;i<=4;i++){
        const a=.265*i;
        c.save();c.translate(0,38);c.rotate(a);
        leaf(0,0,0,210,27,gilt);leaf(0,-27,0,174,21,enamel);
        disc(0,-162,14,band);disc(2,-169,6,thread);
        c.restore();
      }
      blossom(0,50,73,16);
      break;
    case 'swan':
      stroke('M-88 -104 C-71 -173 54 -141 11 -51 Q-56 83 83 37',gilt,26);
      leaf(-76,-119,-2.06,62,9,thread);disc(-66,-122,7,band);
      fill('M-111 54 Q-55 2 9 46 Q89 74 146 -13 Q88 157 -111 54Z',gilt);
      for(let i=0;i<5;i++)leaf(5,41,1.28-.15*i,152-i*13,16,thread);
      stroke('M-128 103 Q-32 83 56 107 T139 112',thread,5);
      break;
    case 'beads':
      for(let i=-12;i<=12;i++){
        const a=.215*i;
        disc(115*sin(a),133*cos(a)-44,11,band);
        disc(115*sin(a)+2,133*cos(a)-48,7,gilt);
      }
      leaf(0,53,0,186,37,band);leaf(0,21,0,119,22,gilt);
      blossom(0,99,37,10);
      break;
    case 'dice':
      for(const s of sides){
        c.save();c.translate(57*s,62*s);c.rotate(-.42*s);
        fill('M-72 -72H72V72H-72Z',gilt);
        fill('M-61 -61H61V61H-61Z',band);
        for(const x of sides)for(const y of sides)disc(x*36,y*36,14,thread);
        if(s>0)disc(0,0,14,thread);
        c.restore();
      }
      break;
    case 'arrow':
      for(let i=-1;i<=1;i++){
        c.save();c.rotate(i*.73);
        stroke('M0 137 V-133',gilt,9);
        fill('M-37 -77 L0 -168 L37 -77 L0 -97 Z',thread);
        for(const s of sides)for(let j=0;j<3;j++)leaf(0,59+j*21,2.46*s,48,11,gilt);
        c.restore();
      }
      blossom(0,0,43,8);
      break;
    case 'scorpion':
      mirror(()=>{
        fill('M28 -16 Q96 -114 65 -161 Q158 -102 104 -49 Q156 -65 156 -117 C195 -24 94 -14 28 16 Z',gilt);
        for(let j=0;j<3;j++){
          c.save();c.translate(0,j*32);stroke('M23 -35 Q96 -34 117 13',thread,8);c.restore();
        }
      });
      for(let i=-2;i<=3;i++)disc(0,22*i,31-3*i,i%2?gilt:thread);
      stroke('M0 67 C-10 158 -178 123 -132 27',gilt,14);
      leaf(-137,46,.44,47,12,thread);
      break;
    case 'cobra':
      mirror(()=>{
        fill('M0 -122 C148 -189 182 -39 19 44 C98 -71 77 -110 0 -122Z',thread);
        for(let i=0;i<4;i++)leaf(32+8*i,-76+14*i,.91,116-21*i,9,gilt);
        leaf(8,-60,.71,79,19,thread);
        disc(22,-87,6,band);
      });
      stroke('M0 -53 Q-13 12 51 41 C133 101 -78 167 -128 76 Q-75 85 27 77',gilt,16);
      break;
  }
}
