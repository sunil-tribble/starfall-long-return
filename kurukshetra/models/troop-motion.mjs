import {cos,pi,sin} from './armor-forge.mjs';

// Ranks share the field clock. attack is 1 on contact and decays to zero
// over the next six ticks. Keep the curves stateless so the live model and
// the instanced palette agree when the camera moves through the ranks.
export function troopMotion(F,body,hip,chest,head,right,left){
  const {type,id,K,high,shade}=F;
  const R=right.hand,L=left.hand;
  const melee=type===2||shade,medic=type===5;
  const handed=K?-1:1;
  return (time,phase,move,attack,seed,prepare=0,style=0)=>{
    const clock=time*(1.956+.263*sin(5.64*seed)+.054*type);
    // In the marching atlas only the gait is periodic. Weight breathing
    // out of that loop before the last frame meets its first sample.
    const cycle=move>.15&&!high;
    const breath=cycle?.24*sin(phase):sin(clock)-.144*sin(2*clock);
    const shift=cycle?.34*sin(phase+.219*type):sin(.645*clock+.219*type);
    const rest=(1-move)*(1-attack);
    const lift=move*sin(phase-.383),drive=move*cos(phase);
    const after=sin(pi*attack),firm=attack**3;
    const follow=after*attack*1.54;
    const force=(melee?.32:medic?.127:-.109)*attack;
    const scan=high?sin(clock*.852+seed*2.14)**7:0;
    const watch=rest*(1-prepare)*(medic?.346:melee?.295:.114)*scan;
    // Transfer weight to the planted boot before the other heel rises.
    const rock=.142*shift*rest-(K?.244:.208)*drive;
    const catchStep=drive*drive*(1-attack);
    const load=move*(1-attack);
    const open=(shade?.37:.416)*prepare;
    body.position.x=rock+(melee?.143:.046)*attack-.14*prepare;
    body.position.z=force-.236*prepare+.043*breath+.164*load;
    body.position.y+=.078*breath-.159*follow-.225*prepare-.178*move-.114*catchStep;
    hip.rotation.x=.039*breath+.062*move+.111*attack;
    hip.rotation.y+=.069*shift+.141*lift+.19*force-.257*prepare;
    hip.rotation.z=-.058*drive+.053*shift*rest-.056*attack;
    chest.rotation.x+=.051*breath+.18*move+.241*force-.141*prepare+.048*catchStep;
    chest.rotation.y+=.098*shift*rest+.128*lift+.07*watch-open;
    chest.rotation.z+=.046*drive-.067*rock+.078*follow+.09*prepare;
    // Follow the chest with the neck while the face stays close to
    // level. The second nod absorbs heel strike on either foot.
    head.rotation.x+=-.043*breath+.022*drive-.062*prepare+.09*follow-.074*watch+.056*load-.057*catchStep;
    head.rotation.y+=watch-.038*lift+.038*sin(clock*1.583)-.079*attack;
    head.rotation.z+=-.027*drive+.031*shift+.085*watch-.07*follow;
    // Each carry has a different center of gravity. Ease all of them
    // into one release so the projectile socket stays on the same mark.
    const carryWeight=(1-attack)**2*(1-prepare);
    const settle=carryWeight*(1-.58*move);
    const weight=(style===1?-.156:style===2?.084:style===3?.215:0)*settle;
    body.position.x+=weight;
    body.position.y-=Math.abs(weight)*.554;
    hip.rotation.y-=weight*.29;
    hip.rotation.z+=weight*.37;
    chest.rotation.y+=weight*.79;
    chest.rotation.z+=weight*.26;
    head.rotation.y-=weight*.5;
    head.rotation.x+=weight*.34;
    const braced=style==='brace';
    if(type===3){
      // Both archers keep their sight line steady as they run. Solve the
      // draw thumb and stock against the moving jaw before arm IK.
      chest.rotation.x-=.163*move+.045*catchStep+(K?.176:0)*firm+(K?0:.084)*attack;
      if(!K)chest.rotation.y-=.216*attack;
      head.position.set(0,2.781,.154).applyQuaternion(chest.quaternion);
    }
    if(id==='P03'){
      // Raise the bow from a low travelling guard. The drawing fingers
      // pass the ear after the loose, then fall forward to catch the cord.
      const carry=move*(1-attack);
      L.position.set(-.327+.159*lift,2.676+.049*breath-.861*carry+.187*prepare+.136*attack-.31*after,
        3.498-.746*carry-.153*after+.113*attack);
      R.position.set(-.523+.109*lift-.18*attack,2.883-.617*carry+.057*prepare+.047*breath-.211*after,
        .294+.849*carry-.11*prepare-.682*attack+1.007*after);
      L.rotation.set(-.053+.35*carry-.06*firm+.161*follow,-.021+.126*lift,.136+.288*carry-.148*attack-.168*follow);
      R.rotation.set(.137-.274*attack,-.112-.178*follow,.927+.389*attack-.319*after);
      if(style&&!braced){
        // Change cant at the grip while keeping the nock against the
        // drawing thumb. The independent bow solver closes both strings.
        const low=style===1?.86:style===2?.39:1.17;
        L.position.y-=low*settle;
        L.position.z-=.37*low*settle;
        R.position.y-=.68*low*settle;
        R.position.z+=.45*low*settle;
        L.rotation.z+=(style===1?-.54:style===2?.38:.73)*carryWeight;
        L.rotation.x+=.12*low*carryWeight;
      }
      const offset=Math.min(0,head.position.x-.519-R.position.x);
      R.position.x+=offset;
      L.position.x+=.71*offset;
      head.rotation.y+=.119+.075*attack;
    }else if(id==='K03'){
      // The butt kicks back into the shoulder before the muzzle rises.
      const aim=1-.59*move;
      R.position.set(-.428+.096*lift-.026*firm,1.844+.224*aim+.074*breath+.242*prepare+.161*follow,
        1.032+.052*lift-.302*firm-.118*follow);
      R.rotation.set(-.104+.267*move-.187*follow+.062*prepare,-.013+.086*lift-.057*firm,
        -.034+.124*lift+.093*after);
      if(style&&!braced){
        // The forward support hand follows the stock in crossbow().
        const drop=(style===1?.57:style===2?.21:.89)*settle;
        R.position.y-=drop;
        R.position.z+=.18*drop;
        R.rotation.x+=.53*drop;
        R.rotation.y+=(style===1?.31:style===2?-.17:.14)*carryWeight;
        R.rotation.z-=.25*drop;
      }
      R.position.y=Math.min(R.position.y,head.position.y-.702);
      R.position.x=Math.min(R.position.x,head.position.x-.273);
      head.rotation.z+=.084*aim;
      head.rotation.y+=.082;
    }else if(medic){
      // The two palms lead in succession, bringing the seals together
      // for the blessing and opening the fingers as the wave departs.
      const turn=handed*sin(clock*.74);
      const prayer=prepare+.629*after;
      const width=1.229-.687*prayer;
      const high=1.504+.142*breath+.289*prayer;
      R.position.set(-width-.125*turn-.216*attack,high+.246*turn+.729*attack,1.632+.332*lift+.516*attack);
      L.position.set(width-.146*turn+.261*attack,high-.246*turn-.237+.613*follow,1.621-.276*lift+.426*attack);
      R.rotation.set(-.178+.153*turn+.247*attack,.383-.178*attack,-.124*prayer-.187*follow);
      L.rotation.set(-.176-.158*turn+.195*follow,-.372+.218*attack,.183*prayer+.147*attack);
      right.flex?.(.41+.188*turn+.398*attack);
      left.flex?.(.41-.177*turn+.359*follow);
      chest.rotation.y-=.267*attack+.134*turn;
    }else if(id==='K08'){
      // A reverse low cut with the left blade. The right dagger guards
      // the throat and drops to the hip once the other hand recovers.
      chest.rotation.y+=.508-.916*attack-.366*follow+.714*prepare;
      chest.rotation.z+=.129*attack-.133*follow;
      hip.rotation.y+=.37-.493*attack+.344*prepare;
      head.rotation.y+=.087-.124*attack;
      body.position.x+=.141*attack-.077*follow;
      L.position.set(1.87-.93*attack-.533*follow+.295*prepare,1.023+.879*attack+.547*follow+.875*prepare,
        1.553+1.488*attack+.474*follow-.81*prepare-.486*lift);
      L.rotation.set(2.116-.866*attack-.677*follow-2.49*prepare,.191-.477*attack,-.091+.11*lift+.461*follow);
      R.position.set(-1.671-.237*attack-.458*follow,1.419-.514*attack+.437*prepare+.116*breath,
        1.827-.813*attack+.403*lift+.197*prepare);
      R.rotation.set(1.069+.677*attack+.511*follow,-.367+.592*attack,-.341+.195*attack-.146*lift);
    }else{
      // A high cut crosses the line of the body. The short curved blades
      // stay below the shield rim and the off hand counters the first cut.
      const guard=id==='P02';
      const reach=attack+.319*follow;
      const sweep=(shade?.679:.821)*follow;
      const height=shade?.797:.51;
      R.position.set(-(shade?1.957:1.773)+.756*attack+sweep-.269*prepare,
        height+.089*breath+.442*move+1.237*attack-.277*follow+(shade?1.117:2.548)*prepare,
        (shade?1.35:1.008)+.54*lift+1.603*reach-.451*prepare);
      R.rotation.set((shade?2.237:K?2.158:2.31)-1.007*attack+.704*follow-.422*move-2.854*prepare,
        -.431+.65*attack+.197*after+.12*drive-.213*prepare,(K?.551:.311)+.174*lift-.28*attack-.597*follow+.41*prepare);
      if(guard){
        L.position.set(1.416+.224*attack-.11*prepare,1.263+.102*breath+.139*move+.41*prepare-.226*follow,
          1.411-.274*lift+.463*prepare-.339*attack);
        L.rotation.set(-.166+.151*attack+.034*shift,.207+.246*attack-.149*prepare,-.164-.151*lift+.22*after);
      }else{
        L.position.set(1.764+.342*attack-.94*follow,(shade?1.317:.571)-.093*breath+.2*move+.842*after+.515*attack,
          (shade?1.733:.879)-.573*lift+.629*attack+1.033*follow);
        L.rotation.set((shade?.968:2.358)-.553*attack-.721*follow+.336*prepare,.314-.643*follow,-.441-.201*lift+.241*attack+.38*follow);
      }
      chest.rotation.y+=.214*follow+.198*attack;
      if(id==='K02'){
        // Present one sword across the flanks while the other drops
        // from overhead. Let the wrists lead the heavier cleavers.
        L.position.y+=.662-.457*attack+.462*prepare;
        L.position.z-=.377*attack+.244*prepare;
        L.rotation.x-=.548-.079*move+.373*prepare;
        L.rotation.z+=.411*attack+.193*follow;
        R.rotation.x-=.213*attack+.123*shift;
        R.position.y+=.288*attack-.29*follow;
        chest.rotation.y-=.133+.197*open;
      }
      if(style&&!braced){
        // High guard, sword at the hip and a forward ward. The wrist
        // turns the complete weapon and the arm IK follows its grip.
        const brace=style===1;
        const side=style===2;
        const raised=carryWeight*(1-.22*move);
        const drift=.094*sin(phase+.43)*move+.105*breath*rest;
        R.position.x-=(brace?.12:side?.26:.07)*raised;
        R.position.y+=((brace?1.26:side?.38:.91)+drift)*raised;
        R.position.z+=((brace?.26:side?-.49:.7)+.27*lift)*raised;
        R.rotation.x+=((brace?-1.96:side?.39:-1.12)+drift)*raised;
        R.rotation.z+=(K?-.33:-.12)*raised;
        R.rotation.y+=(side?.42:.16)*raised;
        if(guard){
          L.position.x-=(brace?.46:side?-.17:.21)*raised;
          L.position.y+=(brace?.59:side?-.34:.26)*raised;
          L.position.z+=(brace?.44:side?-.29:.7)*raised;
          L.rotation.y+=(brace?-.18:side?.49:.15)*raised;
          L.rotation.x-=(side?.14:-.09)*raised;
          L.rotation.z+=(side?.48:brace?.24:-.15)*raised;
        }else{
          L.position.y+=(side?.83:brace?-.47:.18)*raised;
          L.position.z+=(side?.53:-.36)*raised;
          L.rotation.x+=(side?-1.3:brace?.61:-.32)*raised;
          L.rotation.z+=(side?.18:-.13)*raised;
        }
      }
      // A loaded arm leads with the elbow. The blade and shield then
      // travel opposite the advancing leg and lag the changes of stride.
      const sweepArm=move*carryWeight*sin(phase-.35);
      R.position.z+=.38*sweepArm;
      R.position.y+=.27*catchStep;
      R.rotation.x-=.31*sweepArm+.12*catchStep;
      R.rotation.z-=.155*load;
      L.position.z-=(guard?.139:.311)*sweepArm;
      L.rotation.x+=(guard?.096:.232)*sweepArm;
      if(guard){
        L.position.y+=.212*load;
        L.position.x-=.152*load;
      }
      head.rotation.y-=.094*follow;
    }
    if(braced){
      // Keep the boots and weapon attachments intact. Only the upper
      // body is sampled when an incoming strike interrupts a stride.
      body.position.y-=.31;
      body.position.z-=.083;
      chest.rotation.x+=.179;
      head.rotation.x+=.156;
      if(id==='P02'){
        L.position.set(.364,2.123,2.039);
        L.rotation.set(-.142,.017,.184);
        R.position.set(-1.731,.858,.82);
        R.rotation.set(.212,-.417,.166);
      }else if(id==='K02'){
        R.position.set(-.97,1.839,1.915);
        L.position.set(1.123,1.411,1.618);
        R.rotation.set(.178,-.224,-.79);
        L.rotation.set(.236,.032,.871);
      }else{
        // Archers turn the shoulder into the blow and duck behind
        // their bow. Keep the bracing hand on the crossbow stock.
        chest.rotation.y-=.213;
        head.rotation.y-=.128;
        if(K){ R.position.y-=.27;R.rotation.x+=.24; }
        else{ L.rotation.z-=.56;R.position.y-=.371; }
      }
    }
  };
}

export function march(F,s,foot,front,phase,move,attack,prepare,style=0){
  const swing=s*sin(phase),air=Math.max(0,s*cos(phase));
  // Keep the planted boot moving back at nearly ground speed. Only the
  // swinging leg lifts its heel. Contact stays at .25 and .75 of a cycle.
  const travel=air>0?swing*(1+.218*air*air)-.093*air*air:Math.asin(swing)*2/pi;
  const melee=F.shade||F.type===2;
  const advance=(1-move)*(melee?.479:.113);
  const push=s>0?advance*attack:-advance*.188*prepare;
  const follow=sin(pi*attack);
  // Forward phase comes from the odometer. A slow advance still takes
  // a near-full step, with a lower knee and more time in support.
  const stride=F.shade?1.407*move:(F.K?1.944:1.814)*(1-(1-move)**3);
  const plant=(1-move)*(1-attack)*(style===1?.21:style===2?-.27:style===3?.11:0);
  const spread=(F.shade?1.245:F.archer?1.137:.669)*(1-move)+plant;
  // Combine the step with the lunge before lifting either heel. If the
  // soldier attacks mid-stride, the opposite boot must still carry weight.
  const balance=move*s*cos(phase)+advance*.202*s*(follow-prepare);
  const lift=Math.max(0,balance)*(.946-.254*swing);
  const ankle=lift*(.47-.587*swing);
  foot.position.set(s*((F.shade?1.076:F.archer?.768:.94)-move*.256+.043*follow),
    .314+lift,spread*s+stride*travel+push);
  foot.position.x+=s*plant*.48;
  foot.rotation.set(ankle,.162*s+(F.archer&&s<0?-.931:.163*s)*(1-move)-.117*lift,0);
  front.set(s*((F.archer?.83:.594)*(1-.621*move)+.176*air),0,1);
}
