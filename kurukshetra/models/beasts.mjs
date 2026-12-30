import {forge,sin,cos,tau,PI,max} from './beasts-forge.mjs'
import {legs} from './beasts-stride.mjs'
import {cavalry} from './beasts-cavalry.mjs'
import {howdah} from './beasts-elephants.mjs'

const names={P04:'Matsya Lance',K04:'Trigarta Spur',P09:'Airavata',K09:'Iron Gaja'}
export function build(id,detail=2){
  const elephant=id.endsWith('09')
  const k=forge(id,detail), {root,body,motion}=k
  root.name=names[id]
  legs(k,elephant)
  if(elephant)howdah(k)
  else cavalry(k)
  const sample={}
  root.userData.animate=(time,move=0,attack=0,seed=0,cast=0,pose)=>{
    const phase=time*(elephant?.852:1.648)+seed
    const beat=tau*phase, breath=time*(elephant?1.52:2.03)+tau*seed
    const pivot=elephant?1.963:1.37
    const recoil=max(pose?.hit??0,pose?.shock??0),brace=max(pose?.prepare??0,sin(PI*attack)*(1-attack))
    const load=move*(elephant?.027*cos(beat*2-.37)-.048:.052*cos(beat-2.46)-.024*cos(beat*2-1.433)-.079)
    // Roll around the chest. The hips travel across the planted feet in
    // an elephant's walk and the rider settles before driving the lance.
    const settle=(1-move)*(attack+.52*brace)
    const sway=move*(elephant?.062*sin(beat-.439):.019*sin(beat+.737))-(elephant?.117:.062)*settle
    body.rotation.x=move*(elephant?.035*sin(beat*2):.098*sin(beat-.78))+(elephant?-.073:.043)*attack
      +brace*(elephant?.056:-.061)-.049*recoil
    body.rotation.z=move*(elephant?.036:.025)*sin(beat)+.018*recoil+(elephant?.035:.044)*settle
    body.position.x=pivot*sin(body.rotation.z)+sway
    body.position.y=(elephant?.049:.099)+.012*sin(breath)+load-.051*brace-.039*recoil
    body.position.z=attack*(elephant?.157:.079)-pivot*sin(body.rotation.x)-.076*brace-.094*recoil
    sample.phase=phase
    sample.style=pose?.rankStyle??0
    sample.breath=breath+1.54*sample.style*(1-attack)
    sample.time=time
    sample.move=move
    sample.attack=attack
    sample.cast=cast
    sample.recoil=recoil
    sample.brace=brace
    sample.input=pose
    for(const animate of motion)animate(sample)
  }
  root.userData.animate(0)
  return root
}
