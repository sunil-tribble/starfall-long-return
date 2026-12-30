import {cos,pi,sides} from './armor-forge.mjs';

// Pattern edges in head lengths. A higher fabric weight damps short waves
// and slows the travel of the folds without changing the cast timing.
const rounded=(v,s,p)=>.23*Math.abs(v-.5)+.048*cos(8*v+p);
const spear=v=>.79*Math.abs(v-.5);
const fork=v=>.59*(1-Math.abs(2*v-1))**3+.068*cos(6*pi*v);
const petals=v=>.131*(1+cos(6*pi*v))+.2*Math.abs(v-.5);
const slant=(v,s)=>.43*(.5+s*(v-.5))+.089*cos(6*pi*v);
const cuts={
  P13:[rounded,.94],P14:[rounded,1.07],P15:[rounded,1.12],P16:[slant,.86],
  K13:[rounded,1.05],K14:[rounded,1.15],K15:[rounded,1.17],K16:[fork,.89,true],
  P18:[fork,.91],P19:[spear,1.27,true],P20:[petals,.93],P21:[spear,.99],
  P22:[fork,.91],P23:[spear,.95],P24:[petals,.87],P25:[rounded,1.21],
  K18:[slant,1.17],K19:[slant,1.1,true],K20:[fork,1.08],K21:[spear,1.14],
  K22:[slant,1.23],K23:[spear,.99],K24:[fork,.95],K25:[petals,1.09],
};
export function cut(id){
  const [hemline,weight,torn=false]=cuts[id];
  return {hemline,weight,torn};
}

// A tab covers the front of the girdle. Skirts tuck behind the faulds.
// Shoulder and sash cuts specify side, width, drop, train, outward sweep,
// then optional contrasting silk and the phase of the pleats.
export function dress({id,mid},{tab,skirts,shoulder,sash,face,lining}){
  switch(id){
    case 'P13':
      tab(.97,1.93,lining);skirts(.91,1.67,lining);
      shoulder(-1,1.438,3.02,3.51,2.834);
      if(mid)shoulder(-1,.617,2.06,3.12,2.163,face,2.74);
      sash(1,1.18,1.86,2.44,2.016);
      if(mid)sash(-1,.826,1.468,2.673,2.542,face,1.96);
      break;
    case 'P14':
      tab(1.14,1.81,lining);skirts(1.31,1.61,lining);
      shoulder(-1,1.19,3.44,2.57,1.12);
      sash(-1,1.29,1.83,2.44,1.87);
      if(mid)sash(1,1.29,2.17,1.57,.67,lining);
      break;
    case 'P15':
      tab(1.16,2.47);skirts(1.16,2.18,lining);
      for(const s of sides)shoulder(s,2.16,5.22,2.16+.19*s,.38);
      if(mid)sash(-1,1.27,2.83,1.22,.05,lining);
      break;
    case 'P16':
      tab(1.18,2.38);skirts(1.41,2.28);
      shoulder(-1,.89,2.05,3.49,1.83);
      shoulder(1,.96,2.52,3.36,1.29);
      sash(-1,1.22,2.54,2.67,.66,lining);
      if(mid)sash(1,1.29,1.82,2.54,1.76);
      break;
    case 'K13':
      tab(1.08,2.07);skirts(1.06,1.88,lining);
      shoulder(-1,1.89,4.75,2.81,1.06);
      if(mid)shoulder(-1,.72,3.16,3.17,1.76,lining,2.38);
      sash(1,1.192,2.128,2.62,2.07);
      if(mid)sash(-1,1.064,1.684,2.785,2.221,face,2.702);
      break;
    case 'K14':
      tab(1.16,2.14);skirts(1.37,2.32);
      shoulder(-1,2.09,4.94,2.23,.84);
      sash(1,1.47,2.73,1.55,.91);
      if(mid)sash(-1,1.12,2.51,1.54,.61,lining);
      break;
    case 'K15':
      tab(1.17,2.13);skirts(1.12,2.08,lining);
      shoulder(-1,2.08,5.13,2.76,.77);
      shoulder(1,1.88,4.97,2.03,.57);
      break;
    case 'K16':
      tab(.86,2.18);skirts(.97,2.04,lining);
      shoulder(-1,.92,3.13,3.08,1.46);
      if(mid)shoulder(-1,.42,2.16,3.34,1.77,lining,1.71);
      sash(1,1.03,2.46,2.15,1.39);
      sash(-1,.71,2.28,2.47,.93);
      break;
    case 'P18': // The young prince's short forked racing pennants.
      tab(.89,1.75);skirts(.95,1.34,lining);
      shoulder(-1,.86,1.73,3.29,1.62,lining);
      if(mid)shoulder(-1,.43,1.14,3.06,1.12,face,.84);
      sash(1,1.01,1.81,1.9,1.34);
      break;
    case 'P19': // Broad ragged hide falling from a single shoulder.
      tab(1.18,1.83);skirts(1.47,1.76,lining);
      shoulder(-1,2.69,4.31,2.69,1.09);
      sash(1,1.34,2.11,1.72,1.22,lining);
      if(mid)sash(-1,.88,2.46,1.19,.64);
      break;
    case 'P20':
      tab(.86,2.09);skirts(.94,1.65,lining);
      for(const s of sides)shoulder(s,1.16,2.61+.31*s,2.79,1.12,lining);
      sash(1,.9,2.42,2.12,.63);
      break;
    case 'P21':
      tab(.91,2.27);skirts(.92,1.99,lining);
      shoulder(-1,1.42,4.71,1.67,.61);
      if(mid)shoulder(-1,.66,3.19,2.03,1.16,lining,1.42);
      sash(1,1.01,2.64,1.98,1.46,lining);
      break;
    case 'P22':
      tab(.99,1.94,lining);skirts(1.22,1.56,lining);
      shoulder(-1,1.2,2.19,3.13,1.42);
      sash(1,.82,1.77,2.39,1.68);
      if(mid)sash(1,.66,2.39,2.27,1.14,lining,-1.61);
      break;
    case 'P23':
      tab(1.13,2.11);skirts(1.26,1.92,lining);
      shoulder(-1,1.88,4.74,2.45,1.06);
      shoulder(1,.79,2.56,2.71,1.14);
      if(mid)sash(-1,1.14,2.19,2.28,.68,lining);
      break;
    case 'P24':
      tab(.95,2.32);skirts(1.23,2.14,lining);
      shoulder(-1,.74,1.84,3.36,1.48);
      shoulder(1,1.19,3.31,2.54,1.24,lining);
      sash(-1,1.15,2.42,1.99,1.21);
      if(mid)sash(1,.67,2.77,2.09,.61);
      break;
    case 'P25':
      tab(1.22,2.49);skirts(1.44,2.31,lining);
      for(const s of sides)shoulder(s,2.18,5.26,1.94,.46);
      break;
    case 'K18':
      tab(1.14,2.28);skirts(1.31,2.22);
      shoulder(-1,2.1,5.04,1.59,.72);
      sash(1,1.31,2.25,1.82,.94,lining);
      break;
    case 'K19':
      tab(1.07,1.67);skirts(1.29,1.75,lining);
      shoulder(-1,1.18,2.59,2.86,1.17);
      sash(1,.86,2.24,2.16,1.21);
      if(mid)sash(-1,.97,2.18,2.37,1.17,lining);
      break;
    case 'K20':
      tab(1.1,2.19);skirts(1.25,1.98,lining);
      for(const s of sides)shoulder(s,1.15,3.93,2.44,1.01);
      sash(-1,1.23,2.49,1.68,.49,lining);
      break;
    case 'K21':
      tab(.81,2.51,lining);skirts(1.12,2.29);
      shoulder(-1,1.95,4.86,1.49,.69);
      shoulder(1,1.1,3.85,1.98,.86,lining);
      if(mid)sash(1,.74,1.77,2.17,1.19);
      break;
    case 'K22':
      tab(1.29,1.91);skirts(1.38,1.71,lining);
      shoulder(-1,2.08,3.36,2.73,.89);
      sash(1,1.58,2.37,1.94,1.38);
      break;
    case 'K23':
      tab(.9,2.11);skirts(.97,1.88,lining);
      shoulder(-1,1.04,3.47,2.74,1.25);
      sash(1,.98,2.41,1.76,1.07,lining);
      if(mid)sash(-1,.61,2.28,1.56,.91);
      break;
    case 'K24':
      tab(1.07,2.21);skirts(1.06,1.85,lining);
      shoulder(-1,1.61,3.44,2.6,1.34);
      if(mid)shoulder(-1,.54,2.16,3.17,1.84,lining,1.97);
      sash(1,.92,2.63,2.31,1.21);
      break;
    case 'K25':
      tab(1.14,2.04);skirts(1.33,1.72,lining);
      shoulder(-1,1.46,4.71,2.56,1.06,lining);
      sash(1,1.41,2.42,1.74,.96);
      if(mid)sash(-1,.76,1.87,2.28,1.61);
      break;
  }
}
