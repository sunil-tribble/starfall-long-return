// The condyle turns just in front of the ear and glides down the
// articular eminence. Use the same displacement for the incisors,
// chin, submental tissue and attached beard roots.
export function mandible(x,y,z,angle,weight) {
  const c=Math.cos(angle),s=Math.sin(angle),u=y-.322,v=z-.041;
  const slide=.37*(1-c);
  return [x,y+weight*(u*(c-1)-v*s-slide*.47),z+weight*(v*(c-1)+u*s+slide)];
}
