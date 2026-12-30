// Each naval station specifies length, crown, beam, draught and the rake
// of the keel. The cross sections run from the dorsal ridge to the belly.
// A panel can cross a chine without leaving the parent shell.
export function keels(tools) {
  const {curve, grid, pair, plate, stripe, hull, blade, rod, lotus,
    fastener, radiator, turbine, lod, light, mid, high, gold, gilt, copper,
    iron, deep, steel, white, pearl, navy, blue, black, red, garnet,
    glass, glow, fire, violet, trim, main, armor, lamp} = tools
  const {sin,cos,PI} = Math
  function shell(stations, profile, color, rounded=false) {
    const station=curve(stations), section=curve(profile,rounded)
    const side=(u,v,h=0)=>{
      const [z,y,w,d,rake]=station(u)
      const [x,k]=section(v)
      // Parallel layers meet at the centreline even on very raked bows.
      return [x*(w+h),y-k*d+h*(1-2*k),z+k*rake]
    }
    const ns=stations.length-1, m=profile.length-1
    pair(()=>{
      // The caps and skins must share identical samples at both ends
      // or a rounded bow will show slivers of background in profile.
      const n=ns*lod(1,2,4), rows=rounded ? m*lod(1,2,3) : m
      if(rounded)grid(color,n,rows,(u,v)=>side(u,v))
      else for(let i=0;i<m;i++)grid(color,n,1,(u,v)=>side(u,(i+v)/m))
      for(const end of [0,1])grid(color,1,rows,(u,v)=>{
        const [x,y,z]=side(end,v)
        return [u*x,y,z]
      },!!end)
    })
    return side
  }

  // Cut stepped scales with a shared interlocking outline and a recessed
  // service channel below the row. Rivets and inset pinstripes are local
  // to the scale, so they stay seated when the hull proportions change.
  function scales(s,a,b,top,bottom,num,color,depth,lean=.033,edge=gold) {
    const span=(b-a)/num
    for(let i=0;i<num;i++){
      const u=a+i*span, q=u+span*.979
      const patch=(t,v,h=0)=>s(u+t*(q-u)+lean*v,top+v*(bottom-top),h)
      const panel=plate(patch,[[0,.018,.795],[.3,.003,.944],[.884,.006,.994],[1,.179,.956]],
        color,depth,edge,.055,high?3:1,lod(1,2,5))
      if(!high)continue
      stripe(panel,.092,.934,.849,.871,copper,.005,9)
      stripe(panel,.119,.866,.876,.909,gilt,.006,9)
      for(const x of [.126,.855])fastener(panel,x,.146,.006,.014)
    }
  }

  // Emboss a continuous tapering gold arabesque. Rails are sampled in
  // shell coordinates rather than projected from a single camera.
  function scroll(s,u,v,w,h) {
    if(!high)return
    for(const side of [-1,1])for(let k=0;k<3;k++){
      const f=(t,r)=>{
        const angle=(.28+1.49*t)*PI, radius=(.91-.669*t)
        const x=.101+.281*k+.129*radius*cos(angle)
        const y=.45+.381*radius*sin(angle)+r*.031*(1-.48*t)
        return s(u+w*x,v+h*side*y,.016)
      }
      grid(gilt,17,1,(t,r)=>f(t,r))
      grid(gold,9,2,(t,r)=>s(u+w*(.064+.284*k+.249*t),
        v+h*side*(.1+t*.295+.078*(2*r-1)*sin(PI*t)),.014+.015*(1-Math.abs(2*r-1))))
    }
  }

  function fighter() {
    // The forebody tapers straight into the hooked bill. Swept cheek
    // guards leave the eye lenses in shadow below the gold orbital rim.
    const bow=light?[
      [-4.27,.35,.078,.16,.09],[-3.21,.614,1.076,.994,.13],[-1.83,.913,1.28,1.516,.21],
      [-.38,1.081,1.594,1.982,.08],[.682,1.023,1.497,2.032,-.14],[1.903,.908,1.157,1.707,-.194],
      [2.686,.721,.867,1.296,-.213],[3.399,.461,.629,.922,-.196],[3.898,.202,.44,.743,-.106],
      [4.328,-.152,.239,.598,-.117],[4.581,-.686,.092,.399,-.091],[4.62,-1.389,.007,.018,0]
    ]:[
      [-4.37,.402,.076,.192,.22],[-3.19,.701,1.133,1.126,.13],[-1.724,.798,1.524,1.39,.04],
      [-.28,.967,1.882,1.842,-.135],[.846,.923,1.735,1.889,-.193],[1.834,.815,1.291,1.711,-.387],
      [2.835,.573,.918,1.302,-.312],[3.45,.381,.631,1.016,-.296],[3.976,.126,.469,.787,-.153],
      [4.446,-.193,.281,.72,-.136],[4.715,-.691,.138,.461,-.094],[4.887,-1.332,.011,.023,0]
    ]
    const f=shell(bow,[[0,0],[.46,.067],[.84,.221],[1,.415],[.927,.646],[.657,.866],[.262,.967],[0,1]],deep,true)
    const canopy=hull(light?[
      [.116,.926,.288,.186],[.814,.953,.736,.494],[1.723,.892,.818,.606],[2.313,.773,.74,.59],
      [2.84,.629,.584,.448],[3.286,.459,.319,.257],[3.572,.393,.03,.021]
    ]:[
      [-.087,.87,.176,.097],[.721,.838,.692,.411],[1.516,.746,.818,.639],[2.28,.65,.731,.521],
      [2.849,.582,.504,.331],[3.19,.449,.267,.196],[3.401,.388,.014,.03]
    ],glass,light?.94:.762,lod(8,20,44),lod(1,2,5))
    const spine=hull([[-4.286,.338,.084,.083],[-3.133,.636,.564,.193],[-1.48,.877,.563,.241],
      [-.208,1.018,.613,.271],[.871,1.098,.466,.238]],armor,.747)
    if(mid)for(const t of [.018,.351,.619,.859]){
      stripe(canopy,t,t+.023,-.284,.284,iron,.026,2,high?28:10)
      if(high)stripe(canopy,t+.002,t+.008,-.259,.259,steel,.033,1,28)
    }
    pair(()=>{
      const hood=plate(f,[[.014,0,.472],[.186,.029,.609],[.331,.047,.471],[.437,.194,.507],
        [.592,.213,.388],[.712,.121,.406],[.778,.026,.213]],armor,.082,trim,.042,lod(1,2,6),lod(2,4,8))
      const face=plate(f,[[.313,.106,.285],[.403,.144,.423],[.509,.191,.346],[.567,.194,.389],
        [.639,.154,.317],[.68,.087,.311],[.739,.04,.157]],main,.133,gold,.047,lod(1,2,5),lod(2,4,7))
      plate(f,[[.155,.492,.939],[.307,.394,.962],[.443,.458,.941],[.553,.512,.874],
        [.671,.578,.84],[.724,.527,.777]],iron,.033,steel,.068,lod(1,2,4),lod(2,3,7))
      const snout=plate(f,[[.623,.087,.153],[.688,.009,.319],[.744,.003,.463],
        [.84,.002,.477],[.928,.002,.467],[.998,.002,.342]],light?gold:copper,.066,gold,.034,lod(1,2,5),lod(2,4,9))
      stripe(f,.693,.996,-.016,.016,gilt,.079,lod(4,10,28))
      plate(f,[[.948,.008,.271],[.985,.001,.448],[1,.001,.491]],
        light?gold:copper,.024,false,.021,lod(1,2,4),lod(1,3,5))
      plate(f,[[.661,.554,.657],[.743,.52,.813],[.847,.533,.9],[.922,.481,.67]],
        light?copper:iron,.031,trim,.049,lod(1,2,5),lod(1,3,5))
      const socket=plate(f,[[.498,.264,.271],[.543,.258,.482],[.59,.277,.517],[.661,.339,.486],[.72,.417,.43]],
        deep,.124,trim,.064,lod(1,2,6),lod(2,3,5))
      if(light){
        const iris=plate(socket,[[.113,.19,.224],[.329,.276,.53],[.516,.327,.532],[.91,.402,.423]],
          glow,.028,false,.02,lod(1,3,4),3)
        if(mid)stripe(iris,.189,.871,.389,.557,fire,.007,10)
      }else{
        for(let j=0;j<6;j++){
          const x=.145+.126*j
          plate(socket,[[x,.22,.23],[x+.041,.163,.746],[x+.065,.702,.789]],glow,.021,false,0,1,2)
        }
        plate(f,[[.545,.003,.083],[.603,.002,.189],[.687,.003,.294],[.764,.004,.172],[.801,.004,.027]],
          red,.112,gold,.044,lod(1,3,5),lod(2,4,6))
      }
      const jaw=plate(f,[[.37,.422,.506],[.464,.4,.693],[.527,.453,.688],[.59,.436,.608],
        [.663,.476,.599],[.735,.481,.513]],main,.133,copper,.071,lod(1,2,5),lod(1,3,7))
      if(!mid)return
      const visor=plate(f,[[.414,.199,.245],[.493,.196,.286],[.531,.208,.304],[.584,.21,.28],[.628,.164,.314],
        [.694,.219,.369]],light?gold:red,.166,gilt,.07,high?6:2,4)
      plate(spine,[[.03,.01,.166],[.229,.022,.336],[.58,.021,.328],[.79,.027,.196],[.987,.102,.257]],
        main,.058,gold,.064,high?4:2,5)
      stripe(canopy,.011,.911,.188,.263,iron,.032,high?26:10,3)
      stripe(canopy,.036,.904,.185,.201,gold,.049,high?26:10)
      stripe(canopy,.046,.892,.027,.033,steel,.009,high?22:9)
      if(!high)return
      for(const u of [.097,.229,.369,.589,.749,.866]){
        stripe(face,u,u+.006,.04,.968,iron,.006,1,9)
        for(const v of [.109,.882])fastener(face,u+.024,v,.014,.019)
      }
      for(const u of [.048,.241,.628,.841]){
        stripe(snout,u,u+.005,.059,.973,copper,.007,1,8)
        stripe(snout,u+.007,u+.012,.069,.953,gilt,.008,1,8)
      }
      const nares=plate(snout,[[.251,.271,.28],[.337,.15,.433],[.499,.268,.296]],deep,.019,gilt,.089,6,5)
      for(let j=0;j<6;j++)stripe(nares,.177+j*.109,.202+j*.109,.27,.748,copper,.009,1,4)
      for(const v of [.069,.846])stripe(visor,.04,.937,v,v+.057,copper,.006,18)
      scroll(jaw,.128,.5,.693,.346)
      if(!light)scroll(face,.227,.5,.469,.372)
      scales(f,.083,.282,.192,.519,4,light?blue:red,.123,.061)
      scales(f,.119,.538,.651,.907,6,armor,.071,.031,copper)
      radiator(hood,.32,.441,.102,.219,.083,9)
      radiator(spine,.321,.112,.304,.166,.112,12)
      radiator(jaw,.147,.167,.197,.646,.039,8)
      for(let i=0;i<18;i++)fastener(canopy,.114+i*.042,.227,.044,.013)
      // Each wing root overhangs a pair of recessed, blue-lit compressors.
      turbine([1.306,-.403,1.331],.277)
      turbine([1.913,.048,.859],.163)
    })
  }

  function ark() {
    const s=shell([
      [-3.631,.279,1.469,1.249,-.064],[-2.898,.408,1.864,1.696,.102],[-1.757,.456,2.227,1.947,.191],
      [-.648,.461,2.287,2.111,.312],[.582,.409,2.03,2.018,.168],[1.485,.39,1.568,1.687,-.095],
      [2.315,.428,1.041,1.482,-.371],[2.872,.155,.669,.995,-.587],[3.003,-.183,.403,.437,-.408]
    ],[[0,0],[.58,.009],[.811,.056],[.978,.216],[1,.432],[.927,.607],[.722,.823],[.451,.967],[0,1]],navy,true)
    pair(()=>{
      // Armour is layered from the keel upwards. Each long vane leaves
      // a tapered slit revealing the cyan light of the shielding rails.
      plate(s,[[.027,.006,.444],[.231,.051,.409],[.428,.086,.422],[.639,.141,.38],[.831,.087,.319],[.985,.094,.217]],
        pearl,.047,gold,.04,lod(1,2,6),lod(2,4,8))
      const rail=plate(s,[[.008,.351,.491],[.247,.267,.362],[.467,.304,.493],[.619,.173,.453],
        [.754,.243,.438],[.836,.096,.29],[.961,.16,.296]],white,.103,gold,.073,lod(1,2,5),lod(1,4,8))
      plate(s,[[.013,.635,.792],[.319,.549,.746],[.438,.578,.777],[.628,.531,.721],
        [.798,.389,.593],[.921,.357,.393]],white,.097,trim,.081,lod(1,2,5),lod(1,3,6))
      plate(s,[[.127,.78,.791],[.398,.739,.893],[.599,.772,.914],[.824,.524,.781],[.99,.312,.517]],pearl,.066,gold,.061,lod(1,2,5),lod(1,3,6))
      for(let j=0;j<4;j++){
        const u=.02+.179*j,v=.467-.014*j
        const slot=plate(s,[[u,v+.062,v+.127],[u+.079,v,v+.114],[u+.181,v-.037,v+.042]],
          deep,.068,steel,.043,high?5:1,mid?3:1)
        if(mid){
          stripe(slot,.109,.843,.376,.601,glow,.019,9)
          if(high)for(let i=0;i<8;i++) {
            const t=.103+.114*i
            stripe(slot,t,t+.021,.126,.936,steel,.024,1,3)
            stripe(slot,t+.035,t+.063,.416,.535,fire,.027,1)
          }
        }
      }
      if(!mid)return
      const pauldron=plate(s,[[.269,.369,.391],[.418,.201,.382],[.569,.148,.418],[.721,.166,.318],[.779,.204,.224]],
        pearl,.171,gold,.067,high?5:2,5)
      lotus(pauldron,.572,.51,.207,.319,.024)
      scales(s,.119,.646,.679,.791,5,white,.141,.109)
      if(!high)return
      for(let j=0;j<7;j++){
        const u=.073+j*.134
        stripe(rail,u,u+.005,.061,.957,steel,.009,1,7)
        stripe(rail,u+.007,u+.012,.081,.951,gilt,.009,1,7)
        for(const v of [.156,.882])fastener(rail,u+.026,v,.014,.021)
      }
      for(let j=0;j<3;j++){
        const u=.163+j*.181
        radiator(s,u,.795,.129,.073,.124,7)
      }
      scroll(rail,.11,.584,.413,.261)
      for(let i=0;i<12;i++){
        const t=i/12
        const [x,y,z]=s(.081+t*.639,.196,.061)
        rod([x,y,z],[x,y+.14,z],.016,trim,.022)
        const q=s(.081+(i+1)/12*.639,.196,.061)
        rod([x,y+.14,z],[q[0],q[1]+.14,q[2]],.016,gilt)
      }
    })
  }

  function naga() {
    // A low hexagonal fortress, flared out around the three induction
    // cells. The outer ledges are armoured blast deflectors.
    const s=shell([
      [-3.802,.22,1.534,1.362,.159],[-3.487,.412,2.734,1.641,.213],[-2.364,.631,3.003,1.967,.347],
      [-.911,.648,3.178,2.138,.331],[.19,.642,3.062,2.043,.189],[1.201,.438,2.877,1.84,-.117],
      [2.053,.263,2.354,1.437,-.318],[2.631,.137,1.377,1.185,-.379],[2.943,.047,.544,.966,-.351]
    ],[[0,0],[.572,.01],[.777,.054],[.941,.181],[1,.391],[.986,.573],[.809,.703],[.7,.851],[.381,.981],[0,1]],iron)
    pair(()=>{
      plate(s,[[.013,.027,.43],[.31,.004,.357],[.628,.016,.373],[.889,.023,.299],[.997,.001,.284]],
        black,.035,copper,.037,lod(1,2,6),lod(2,4,7))
      plate(s,[[.024,.264,.393],[.218,.196,.349],[.642,.226,.383],[.827,.197,.369],[.99,.261,.412]],
        garnet,.084,gold,.087,lod(1,2,5),lod(1,3,5))
      plate(s,[[.008,.412,.582],[.253,.433,.567],[.689,.41,.567],[.984,.392,.602]],
        black,.077,trim,.078,lod(1,2,5),lod(1,3,5))
      plate(s,[[.071,.676,.851],[.308,.618,.817],[.583,.636,.829],[.793,.661,.812],[.951,.646,.746]],
        black,.049,copper,.061,lod(1,2,4),lod(1,2,4))
      stripe(s,.057,.955,.478,.514,lamp,.113,lod(6,12,32))
      if(!mid)return
      scales(s,.066,.819,.281,.412,6,red,.131,.042,copper)
      for(let j=0;j<(high?29:16);j++){
        const u=.056+j*(high?.031:.056)
        stripe(s,u,u+(high?.012:.021),.443,.559,iron,.133,1,2)
        if(high) {
          stripe(s,u+.001,u+.006,.444,.573,copper,.139,1,2)
          stripe(s,u+.014,u+.019,.499,.514,glow,.119,1)
          stripe(s,u+.012,u+.019,.599,.667,steel,.061,1,2)
        }
      }
      if(high){
        scales(s,.111,.677,.651,.851,6,steel,.073,.021,copper)
        for(let j=0;j<4;j++)radiator(s,.105+j*.179,.591,.114,.091,.091,6,violet)
        for(const v of [.197,.397,.589])stripe(s,.082,.947,v,v+.012,gilt,.151,26)
        scroll(s,.721,.256,.203,.093)
      }
    })
  }

  function temple() {
    // Two hard chines separated by a sunken machinery gallery. The deck
    // narrows into a swept royal prow well ahead of the forward lift cells.
    const s=shell([
      [-4.523,.174,1.807,1.237,.319],[-3.724,.218,2.604,1.562,.286],[-2.389,.217,2.986,1.916,.324],
      [-1.07,.222,3.071,1.989,.174],[.409,.204,2.941,1.991,-.032],[1.897,.239,2.533,1.963,-.194],
      [2.819,.311,1.984,1.886,-.439],[3.912,.472,.982,1.458,-.737],[4.711,.588,.069,1.096,-.881]
    ],[[0,0],[.539,0],[.907,.001],[.944,.119],[1,.232],[.923,.459],[.843,.583],[.754,.621],[.656,.838],[.494,1],[0,1]],navy)
    pair(()=>{
      // The raised bow deck, central walkway and outer bulwarks all
      // terminate at the same stem. The central lotus faces broadside.
      plate(s,[[0,0,.309],[.221,0,.312],[.509,0,.31],[.796,0,.31],[1,0,.287]],white,.022,trim,.039,lod(1,3,6),lod(2,4,7))
      const awning=plate(s,[[.604,.006,.076],[.689,.002,.162],[.812,.002,.181],[.987,.002,.191]],
        blue,.056,gold,.092,lod(1,3,6),lod(2,3,7))
      const wall=plate(s,[[.012,.202,.424],[.237,.204,.431],[.489,.207,.427],[.786,.204,.436],[1,.204,.432]],
        pearl,.066,gold,.052,lod(1,3,7),lod(2,4,7))
      for(let j=0;j<4;j++){
        const u=.022+.243*j
        const fascia=plate(s,[[u,.298,.376],[u+.061,.264,.376],[u+.197,.264,.376],[u+.237,.273,.316]],
          blue,.094,gold,.093,lod(1,2,5),lod(1,3,5))
        if(mid)for(let i=0;i<6;i++) {
          const t=.247+.109*i
          stripe(fascia,t,t+.049,.279,.442,gilt,.013,2)
          if(high)stripe(fascia,t,t+.078,.521,.569,lamp,.016,2)
        }
      }
      plate(s,[[.002,.399,.54],[.159,.399,.509],[.264,.399,.569],[.311,.399,.61],[.426,.399,.601],[.526,.399,.524]],
        white,.118,gold,.061,lod(1,2,5),lod(2,3,6))
      const ram=plate(s,[[.447,.418,.481],[.567,.399,.614],[.678,.399,.58],[.767,.399,.651],
        [.841,.399,.63],[.973,.399,.561],[1,.399,.49]],pearl,.117,trim,.048,lod(1,3,6),lod(2,5,8))
      lotus(ram,.483,.439,.179,.396,.035)
      plate(s,[[.037,.661,.797],[.171,.621,.737],[.33,.714,.884],[.49,.656,.836],
        [.573,.713,.868],[.724,.681,.805],[.831,.713,.881],[.978,.615,.766]],
        white,.091,gold,.093,lod(1,2,5),lod(1,3,6))
      // A swept keel fin carries lift thrust into the outer chine.
      const strake=(u,v,h=0)=>{
        const [x,y,z]=s(.112+.456*u,.559+.273*v,.159+h)
        const reach=sin(PI*u)**2 * v**2
        return [x+.217*reach,y-1.031*reach,z-.761*reach]
      }
      plate(strake,[[.013,.068,.154],[.224,.002,.504],[.491,.002,.996],[.687,.062,.469],[.974,.19,.213]],
        pearl,.061,gold,.067,lod(1,2,5),lod(2,4,7))
      if(!mid)return
      for(let i=0;i<13;i++){
        const u=.043+.069*i
        stripe(wall,u,u+.004,.065,.977,copper,.014,1,6)
        stripe(s,u,u+.013,.509,.694,steel,.098,1,3)
        stripe(s,u+.021,u+.051,.619,.646,glow,.051,2)
      }
      if(!high)return
      for(const u of [.189,.37,.601,.766,.891]){
        stripe(ram,u,u+.004,.042,.931,copper,.011,1,7)
        stripe(ram,u+.005,u+.01,.058,.921,gilt,.013,1,7)
        for(const v of [.088,.847])fastener(ram,u+.029,v,.017,.019)
      }
      scroll(awning,.086,.486,.709,.359)
      for(let k=0;k<16;k++){
        const u=.045+.054*k,a=s(u,.192,.048),b=s(u+.054,.192,.048)
        rod(a,[a[0],a[1]+.131,a[2]],.027,gold,.019,6)
        rod([a[0],a[1]+.124,a[2]],[b[0],b[1]+.124,b[2]],.017,gilt,.017,6)
        if(k%2)fastener(s,u,.177,.067,.037)
      }
      for(const u of [.062,.344,.557,.741])radiator(s,u,.582,.096,.117,.114,8)
      for(const v of [.039,.166])stripe(s,.043,.934,v,v+.008,gold,.061,22)
    })
  }

  function eclipse() {
    // A diamantine upper keel and a knife-edge ventral keel enclose the
    // emitter. Wide pauldrons connect the hot chamber to each wing hinge.
    const s=shell([
      [-3.716,.266,.52,.741,.061],[-3.112,.641,1.552,1.462,.166],[-2.274,.893,2.103,1.82,.137],
      [-1.101,1.193,2.197,2.133,.176],[.07,1.256,1.951,2.351,.117],[1.189,1.183,1.636,2.312,.053],
      [2.228,1.038,1.21,2.079,.029],[2.668,.826,.906,1.853,.063]
    ],[[0,0],[.309,.071],[.723,.198],[.918,.347],[1,.458],[.879,.641],[.599,.838],[.23,.934],[0,1]],iron)
    pair(()=>{
      const brow=plate(s,[[.018,.002,.139],[.286,.002,.291],[.491,.008,.379],[.709,.001,.334],
        [.867,.002,.366],[.994,.002,.428]],black,.084,copper,.036,lod(1,2,6),lod(2,5,9))
      const mantle=plate(s,[[.073,.212,.309],[.275,.144,.413],[.403,.193,.453],[.557,.126,.328],
        [.719,.208,.411],[.853,.165,.295],[.942,.277,.331]],red,.129,gold,.049,lod(1,2,5),lod(2,4,7))
      plate(s,[[.018,.531,.811],[.313,.472,.829],[.63,.589,.838],[.774,.557,.743],
        [.882,.569,.924],[.992,.521,.873]],black,.062,steel,.044,lod(1,2,4),lod(1,3,6))
      const fluke=blade([[.39,.955,2.02,.822,.172,.401],[.67,.836,1.829,.794,.206,.369],
        [1.327,.65,1.076,.729,.173,.336],[2.05,.532,.406,.347,.108,.243],[2.97,.42,-.42,.012,.013,.254]],black,trim)
      plate(fluke,[[.044,.027,.639],[.246,.054,.343],[.506,.053,.704],[.764,.161,.451],[.917,.071,.121]],
        garnet,.044,copper,.053,lod(1,2,5),lod(2,4,6))
      if(!mid)return
      plate(s,[[.054,.032,.052],[.397,.016,.126],[.697,.022,.17],[.965,.011,.119]],
        black,.136,trim,.069,high?7:2,6)
      scales(s,.18,.86,.391,.562,7,black,.116,.113,copper)
      if(high) {
        for(const u of [.144,.311,.482,.62,.704,.826,.92]){
          stripe(brow,u,u+.007,.019,.939,steel,.018,1,7)
          stripe(brow,u+.009,u+.011,.056,.91,gold,.021,1,7)
          for(const v of [.114,.876])fastener(brow,u+.034,v,.021,.019)
        }
        radiator(mantle,.213,.153,.233,.413,.031,12)
        radiator(mantle,.583,.311,.172,.42,.033,9)
        scroll(fluke,.286,.43,.461,.171)
        stripe(s,.223,.992,.007,.011,gilt,.146,22)
      }
    })
  }
  return {fighter,ark,naga,temple,eclipse}
}
