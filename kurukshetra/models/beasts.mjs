import {forge,sin,cos,tau} from './beasts-forge.mjs'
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
    body.rotation.x=move*(elephant?.035*sin(beat*2):.098*sin(beat-.78))+(elephant?-.073:.043)*attack
    body.rotation.z=move*(elephant?.039:.015)*sin(beat)
    body.position.y=.012*sin(breath)+move*(elephant?.028*cos(beat*2):.036*cos(beat-2.46)-.033*cos(beat*2-1.433))
    body.position.z=attack*(elephant?.157:.079)-pivot*sin(body.rotation.x)
    sample.phase=phase
    sample.style=pose?.rankStyle??0
    sample.breath=breath+1.54*sample.style*(1-attack)
    sample.time=time
    sample.move=move
    sample.attack=attack
    for(const pose of motion)pose(sample)
  }
  root.userData.animate(0)
  return root
}
