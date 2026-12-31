// Cuts for the two halves of each breastplate and the crown of its arm guard.
// The span is measured from the deltoid centre, the flare above the crown.
// A deep point interlocks with shorter abdominal plates below it.
const patterns={
  P02:['ridge',.543,-.092,.345], K02:['barb',.686,-.024,.449],
  P03:['wing',.497,-.099,.518],  K03:['barb',.54,-.051,.381],
  P05:['shell',.48,-.177,.301],  K05:['ridge',.617,-.082,.52],
  P08:['petal',.43,-.148,.416],  K08:['barb',.479,.04,.556],
  P14:['hide',.614,-.086,.294],  K14:['hide',.641,-.046,.517],
  P15:['wing',.672,.018,.413],   K15:['ridge',.516,-.072,.332],
  P16:['petal',.598,-.066,.491], K16:['barb',.731,.131,.429],
  P18:['barb',.495,.038,.557],   K18:['shell',.517,-.106,.294],
  P19:['hide',.728,.018,.278],   K19:['hide',.622,-.021,.413],
  P20:['petal',.563,-.077,.386], K20:['wing',.662,.027,.406],
  P21:['wing',.591,-.046,.501],  K21:['shell',.56,-.108,.625],
  P22:['hide',.576,-.095,.354],  K22:['hide',.698,.024,.311],
  P23:['barb',.671,.09,.424],    K23:['ridge',.559,.005,.387],
  P24:['petal',.507,-.056,.42],  K24:['barb',.614,.103,.553],
  P25:['wing',.675,.054,.463],   K25:['barb',.536,-.062,.486],
};

export function pattern({id}){
  const [cut,span,flare,point]=patterns[id];
  return {cut,span,flare,point};
}
