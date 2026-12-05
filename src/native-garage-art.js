// VI: original mount-specific silhouettes, SI metres, Y-up, -Z forward.
// No gameplay catalogue, unlock data or collider changes.
export const EXTRA_ART_IDS=Object.freeze(['cruiser','cloud','hover','trike','shuttle','sword','owl','chair','fish','horse','broom','carpet','toilet','banana','eagle','cart','bath']);
export const ART_POSTURES=Object.freeze({sport:'seated',cruiser:'seated',cloud:'seated',hover:'seated',trike:'seated',shuttle:'cockpit',sword:'standing',owl:'hanging',duck:'cockpit',dragon:'cockpit',chair:'cockpit',fish:'standing',horse:'cockpit',broom:'cockpit',carpet:'standing',toilet:'cockpit',banana:'cockpit',eagle:'hanging',cart:'standing',bath:'cockpit'});
// Shape recipes are authored independently of runtime geometry. Helpers are injected
// by sculpt(), avoiding an engine dependency or circular import.
export function appendGarageArt(id,h){
 const {root,joint,ball,shell,limb,add,tire,tier,qaxis,rider,evolved}=h;
 const rx=a=>qaxis([1,0,0],a),ry=a=>qaxis([0,1,0],a),rz=a=>qaxis([0,0,1],a);
 const capsule=(name,p,a,b,rad,mat)=>limb(name,p,a,b,rad,rad,mat);
 const ell=(name,p,x,y,z,a,b,c,mat,q)=>ball(name,p,[x,y,z],[a,b,c],mat,q);
 // Main loft with authored station silhouettes, not recolored shared bike.
 const body=(name,p,y,length,width,height,mat,shape=0)=>shell(name,p,[0,y,0],[[-length,0,.03,0,0],[-length*.75,0,shape*.09,width*.67,height*.72],[-length*.20,0,shape*.04,width,height],[length*.34,0,-shape*.06,width*.96,height*.87],[length*.78,0,shape*.08,width*.60,height*.60],[length,0,.07,0,0]],mat);
 const refined=(name,p,y,length,width,height,mat,shape=0)=>shell(name,p,[0,y,0],[[-length,0,.04,0,0],[-length*.83,0,.07+shape*.04,width*.45,height*.52],[-length*.59,0,.04+shape*.05,width*.85,height*.86],[-length*.22,0,shape*.02,width,height],[length*.20,0,-shape*.035,width*.98,height*.95],[length*.56,0,shape*.025,width*.86,height*.78],[length*.83,0,.06,width*.49,height*.48],[length,0,.09,0,0]],mat);
 const shapeBody=(...args)=>evolved?refined(...args):body(...args);
 const wheel=(name,p,x,y,z,R=.31,r=.07)=>{const w=joint(name+'-axle',p,[x,y,z],'wheel');add(name+'-tread',w,[0,0,0],tire(R,r,tier),'tire');ell(name+'-hub',w,0,0,0,r*1.3,R*.82,R*.82,'alloy');return w;};
 const grips=(p,y,z=-.54)=>{capsule('handlebar',p,[-.43,y,z],[.43,y,z],.034,'alloy');for(const side of [-1,1])ell('grip'+side,p,side*.405,y,z,.09,.045,.045,'ink');};
 const seated=(p,y,animal=false)=>{rider(p,y,animal);grips(p,y+.25);};
 const standing=(p,deck)=>rider(p,deck+.99,false,true,'standing');
 const hanging=(p,seat)=>rider(p,seat,false,true,'hanging');
 const float=()=>{const p=joint('levitation',root,[0,0,0],'float');if(evolved){const profiles={cloud:[.065,2.8],sword:[.030,3.8],broom:[.042,3.6],carpet:[.052,2.5]};if(profiles[id]){const [amplitude,frequency]=profiles[id];h.nodes[p].evolutionFloat={amplitude,frequency};}}return p;};
 if(id==='cruiser'){
  shapeBody('long-teardrop-tank',root,.93,.86,.36,.25,'violet',1);shapeBody('rear-fender',root,.76,1.19,.26,.13,'ink');
  if(evolved)shell('v-twin-block',root,[0,.60,-.04],[[-.33,0,0,0,0],[-.21,0,.02,.24,.22],[0,0,.06,.28,.27],[.20,0,.02,.24,.23],[.34,0,0,0,0]],'alloy');else ell('v-twin-block',root,0,.60,-.04,.26,.22,.31,'alloy');wheel('front',root,0,.40,-1.03,.31,.09);wheel('rear',root,0,.43,.98,.32,.11);
  for(const side of [-1,1]){capsule('raked-fork'+side,root,[side*.18,.40,-1.03],[side*.25,1.13,-.54],.052,'alloy');capsule('chrome-exhaust'+side,root,[side*.32,.42,-.23],[side*.33,.49,1.10],.073,'alloy');}
  ell('low-saddle',root,0,.92,.32,evolved?.30:.27,.08,.40,'ink');ell('rear-round-lamp',root,0,.87,1.12,evolved?.19:.13,.085,.06,'scarlet');seated(root,.99);
 }else if(id==='cloud'){
  const p=float();if(evolved)shell('sculpted-cloud',p,[0,.46,0],[[-1.23,0,.07,0,0],[-1.0,0,.02,.39,.24],[-.63,0,.02,.67,.33],[-.2,0,0,.77,.34],[.28,0,.015,.72,.32],[.73,0,.045,.53,.27],[1.12,0,.13,0,0]],'ivory');else body('sculpted-cloud',p,.43,1.15,.76,.34,'ivory',1);
  for(let i=0;i<5;i++){const x=Math.sin(i*1.35)*.45,y=.53+Math.sin(i*2)*.1,z=-.69+i*.33;if(evolved)shell('cloud-curl-'+i,p,[x,y,z],[[-.40,0,.02,0,0],[-.27,0,.03,.22,.19],[-.03,0,.06,.34,.27],[.21,0,.09,.29,.21],[.41,0,.13,0,0]],'ivory');else ell('cloud-curl-'+i,p,x,y,z,.29,.24,.34,'ivory');}
  shell('golden-cloud-tail',p,[0,.49,.65],evolved?[[0,0,0,0,0],[.18,0,.06,.42,.20],[.42,.06,.12,.33,.17],[.68,.22,.21,.21,.12],[.99,.38,.32,0,0]]:[[0,0,0,0,0],[.25,0,.08,.40,.19],[.53,.17,.18,.26,.15],[.91,.31,.24,0,0]],'amber');
  ell('cloud-seat',p,0,.79,.17,evolved?.35:.32,.07,.35,'gold');seated(p,.87,true);
 }else if(id==='hover'){
  const p=float();shapeBody('hover-fuselage',p,.65,1.15,.31,.25,'visor',1);shapeBody('hover-tail-spine',p,.88,1.05,.18,.12,'alloy');
  for(const side of [-1,1]){shapeBody('maglev-pod'+side,p,.34,1.03,.18,.13,'violet'); /* offset separate rigid pod */ const n=h.nodes.at(-1);n.at[0]=side*.56;ell('rear-emitter'+side,p,side*.56,.36,.93,evolved?.18:.13,.13,.10,'mint');}
  ell('hover-seat',p,0,.90,.21,.26,.07,.33,'ink');seated(p,.98);
 }else if(id==='trike'){
  shapeBody('three-wheel-shell',root,.60,1.07,.52,.22,'mint',1);wheel('front',root,0,.35,-.87,.27,.08);
  for(const side of [-1,1]){wheel('rear'+side,root,side*.62,.33,.70,.24,.09);capsule('rear-axle'+side,root,[0,.33,.70],[side*.62,.33,.70],.055,'alloy');}
  ell('wide-seat',root,0,.84,.32,evolved?.40:.35,.08,.35,'ink');ell('rear-lamp',root,0,.72,1.02,evolved?.39:.30,.08,.06,'gold');seated(root,.93);
 }else if(id==='shuttle'){
  const p=float();shapeBody('dart-fuselage',p,.66,1.38,.57,.27,'alloy',-1);shapeBody('cockpit-canopy',p,.90,.64,.36,.18,'visor');
  for(const side of [-1,1]){shell('swept-wing'+side,p,[side*.55,.57,.15],evolved?[[-.72,0,0,0,0],[-.46,side*.12,.015,.35,.06],[-.10,side*.20,.025,.58,.10],[.26,side*.36,.025,.50,.08],[.65,side*.54,.045,.25,.055],[.94,side*.66,.07,0,0]]:[[-.55,0,0,0,0],[-.30,side*.14,0,.49,.09],[.32,side*.29,0,.43,.08],[.85,side*.42,.02,0,0]],'scarlet');ell('thruster'+side,p,side*.45,.62,1.12,evolved?.25:.22,.19,.26,'carbon');}
  ell('cockpit-seat',p,0,.91,.20,.31,.07,.33,'ink');seated(p,.99,true);
 }else if(id==='sword'){
  const p=float();shell('tempered-blade',p,[0,.36,0],evolved?[[-1.78,0,.015,0,0],[-1.44,0,.012,.16,.045],[-1.02,0,0,.32,.065],[-.40,0,0,.37,.065],[.25,0,0,.36,.062],[.75,0,.025,.26,.05],[.99,0,.04,0,0]]:[[-1.60,0,0,0,0],[-1.12,0,0,.20,.052],[-.30,0,0,.24,.052],[.68,0,0,.19,.05],[.92,0,0,0,0]],evolved?'jade':'alloy');
  if(evolved)shell('jade-guard',p,[0,.39,.94],[[-.18,0,0,0,0],[-.09,0,.025,.42,.07],[0,0,.05,.56,.10],[.09,0,.02,.44,.07],[.18,0,0,0,0]],'amber');else ell('jade-guard',p,0,.38,.94,.49,.085,.13,'jade');capsule('bound-hilt',p,[0,.39,.95],[0,.39,1.48],.10,'ink');ell('gold-pommel',p,0,.39,1.49,evolved?.17:.15,.11,.13,'amber');
  ell('standing-footplate',p,0,.43,.05,evolved?.52:.43,.055,.46,'carbon');standing(p,.49);
 }else if(id==='owl'||id==='eagle'){
  const owl=id==='owl',p=joint('bird-flight',root,[0,0,0],'float'),mat=evolved?(owl?'violet':'gold'):(owl?'carbon':'gold');
  if(evolved){h.nodes[p].evolutionFloat={amplitude:owl?.052:.035,frequency:owl?3.1:2.2};shell('aerial-body',p,[0,2.54,0],[[-.94,0,.09,0,0],[-.67,0,.07,owl?.40:.32,.29],[-.29,0,.01,owl?.54:.44,.42],[.19,0,0,owl?.51:.45,.38],[.59,0,.04,.30,.24],[.94,0,.06,0,0]],mat);shell('bird-head',p,[0,2.94,-.44],[[-.40,0,-.02,0,0],[-.23,0,.02,owl?.37:.28,.25],[.01,0,.04,owl?.43:.32,.36],[.23,0,.01,owl?.34:.28,.29],[.40,0,0,0,0]],'ivory');shell('hook-beak',p,[0,2.80,-.75],[[-.27,0,-.11,0,0],[-.13,0,-.06,.10,.10],[.02,0,.01,.14,.15],[.20,0,.06,0,0]],'amber');}
  else{body('aerial-body',p,2.54,.85,.48,.40,mat,1);ell('bird-head',p,0,2.94,-.44,owl?.41:.30,.36,.36,owl?'ivory':'amber');ell('hook-beak',p,0,2.80,-.75,.13,.16,.20,'gold',rx(.35));}
  for(const side of [-1,1]){
   ell('eye-disc'+side,p,side*.19,3.03,-.71,.15,.16,.08,'ivory');ell('pupil'+side,p,side*.19,3.03,-.77,.055,.07,.035,'ink');
   if(owl)ell('ear-tuft'+side,p,side*.28,3.25,-.35,.12,evolved?.25:.21,.12,evolved?'violet':'carbon',rz(side*-.24));
   const wing=joint('wing-'+(side<0?'L':'R'),p,[side*.35,2.64,.03],side<0?'wingL':'wingR');
   if(evolved)h.nodes[wing].evolutionWing=owl?{rest:.10,amplitude:.24,frequency:5.2}:{rest:.18,amplitude:.16,frequency:3.7};
   shell('feather-fan'+side,wing,[side*.62,0,.1],evolved?[[-.83,side*.05,0,0,0],[-.62,side*.13,.02,owl?.48:.62,.095],[-.29,side*.19,.025,owl?.70:.83,.13],[.12,side*.32,.035,owl?.64:.79,.10],[.48,side*.46,.02,owl?.43:.55,.075],[.85,side*.69,.025,0,0]]:[[-.72,0,0,0,0],[-.42,side*.09,.015,.69,.12],[.25,side*.24,.02,.68,.11],[.80,side*.55,.03,0,0]],mat);
   for(let j=0;j<3;j++){const name='flight-feather'+side+'-'+j,x=side*(.6+j*.31),z=.53+j*.06;if(evolved)shell(name,wing,[x,-.025,z],[[-.47,0,0,0,0],[-.29,0,.01,.18,.065],[.04,side*.025,0,.18,.055],[.32,side*.07,-.015,.11,.038],[.53,side*.15,-.02,0,0]],owl?(j===2?'mint':'ivory'):'ink',ry(side*(.18+j*.11)));else ell(name,wing,x,-.025,z,.19,.06,.48,owl?'ivory':'ink',ry(side*.25));}
   capsule('talon-shank'+side,p,[side*.30,2.34,.15],[side*.33,2.12,.10],.095,'gold');if(evolved){shell('talon'+side,p,[side*.34,2.04,.06],[[-.22,0,-.025,0,0],[-.13,0,.015,.16,.10],[.02,0,.035,.17,.12],[.19,0,.06,0,0]],'gold');}else ell('talon'+side,p,side*.33,2.03,.03,.17,.10,.20,'gold');
  }
  shell('tail-fan',p,[0,2.49,.49],evolved?[[0,0,0,0,0],[.18,0,.01,.31,.075],[.48,0,.03,owl?.52:.43,.065],[.76,0,.05,owl?.42:.35,.055],[1.01,0,.09,0,0]]:[[0,0,0,0,0],[.32,0,0,.40,.08],[.63,0,0,.46,.06],[.93,0,0,0,0]],evolved?(owl?'mint':'ivory'):mat);
  hanging(p,1.00);
 }else if(id==='chair'){
  const p=root,spin=joint('chair-swivel',p,[0,0,0],'swivel');
  ell('five-star-hub',p,0,.23,0,.18,.13,.18,'alloy');for(let j=0;j<5;j++){const a=j*Math.PI*2/5,x=.64*Math.cos(a),z=.64*Math.sin(a);capsule('star-leg'+j,p,[0,.22,0],[x,.15,z],.055,'alloy');if(evolved){const axle=joint('caster-axle'+j,p,[x,.12,z],'wheel');add('caster'+j,axle,[0,0,0],tire(.075,.030,tier),'tire');}else ell('caster'+j,p,x,.12,z,.105,.10,.105,'tire');}
  capsule('gas-lift',p,[0,.24,0],[0,.79,0],.075,'alloy');ell('seat-cushion',spin,0,.83,0,.47,.15,.42,'violet');if(evolved)shell('ergonomic-back',spin,[0,1.19,.42],[[-.17,0,-.02,0,0],[-.10,0,-.015,.36,.40],[.01,0,.03,.49,.51],[.11,0,.015,.37,.43],[.19,0,0,0,0]],'violet',rx(-.10));else ell('ergonomic-back',spin,0,1.19,.42,.45,.48,.14,'violet',rx(-.10));
  for(const side of [-1,1]){capsule('armrest-post'+side,spin,[side*.42,.84,0],[side*.43,1.11,0],.045,'alloy');ell('armrest'+side,spin,side*.43,1.12,-.06,.10,.055,.30,'ink');}seated(spin,.99,true);
 }else if(id==='fish'){
  const p=float();shapeBody('streamlined-fish',p,.62,1.12,.45,.37,'visor',1);if(evolved)shell('dorsal-fin',p,[0,.96,.25],[[-.42,0,0,0,0],[-.22,0,.18,.055,.20],[.06,0,.20,.075,.25],[.36,0,.04,0,0]],'mint');else ell('dorsal-fin',p,0,.96,.25,.07,.28,.37,'mint');
  for(const side of [-1,1]){ell('fish-eye'+side,p,side*.30,.74,-.65,.10,.12,.10,'ivory');ell('fish-pupil'+side,p,side*.35,.74,-.70,.05,.06,.045,'ink');ell('side-fin'+side,p,side*.43,.55,.22,.28,.055,.29,'mint',rz(side*.3));}
  const tail=joint('tail-pivot',p,[0,.62,.88],'tail');if(evolved){for(const side of [-1,1])shell(side>0?'tail-upper':'tail-lower',tail,[0,side*.22,.38],[[-.35,0,0,0,0],[-.15,0,side*.07,.075,.20],[.12,0,side*.12,.068,.28],[.43,0,side*.22,0,0]],'mint',rx(side*.35));}else{ell('tail-upper',tail,0,.22,.38,.07,.30,.34,'mint',rx(.6));ell('tail-lower',tail,0,-.22,.38,.07,.30,.34,'mint',rx(-.6));}ell('surf-footplate',p,0,1.00,0,.42,.065,.48,'carbon');standing(p,1.07);
 }else if(id==='horse'){
  const p=joint('gallop-body',root,[0,0,0],'bob');if(evolved)shell('horse-barrel',p,[0,.92,0],[[-1.02,0,.03,0,0],[-.78,0,.07,.26,.31],[-.49,0,.035,.35,.40],[-.08,0,0,.36,.36],[.40,0,.005,.39,.37],[.76,0,.05,.30,.31],[1.02,0,.08,0,0]],'gold');else body('horse-barrel',p,.92,.96,.37,.39,'gold',1);
  if(evolved){shell('arched-neck',p,[0,1.25,-.57],[[-.48,0,.39,0,0],[-.35,0,.32,.21,.25],[-.12,0,.21,.24,.37],[.15,0,.03,.29,.34],[.40,0,-.20,.25,.23],[.58,0,-.27,0,0]],'gold');shell('horse-muzzle',p,[0,1.63,-.97],[[-.43,0,-.06,0,0],[-.30,0,-.025,.19,.18],[-.04,0,.025,.24,.23],[.22,0,.07,.22,.25],[.37,0,.08,0,0]],'gold');shell('mane',p,[0,1.48,-.45],[[-.41,0,.32,0,0],[-.21,0,.20,.12,.30],[.08,0,-.02,.14,.40],[.32,0,-.19,.11,.23],[.49,0,-.30,0,0]],'ink');}else{capsule('arched-neck',p,[0,1.03,-.50],[0,1.61,-.73],.25,'gold');ell('horse-muzzle',p,0,1.63,-.97,.22,.24,.40,'gold',rx(-.17));ell('mane',p,0,1.49,-.46,.11,.48,.22,'ink',rx(.4));}
  for(const side of [-1,1]){ell('ear'+side,p,side*.17,1.93,-.77,.065,.19,.08,'gold',rz(side*.18));ell('eye'+side,p,side*.19,1.74,-.94,.065,.07,.07,'ink');
   for(const z of [-.54,.56]){const k=side<0?'L':'R',front=z<0,leg=joint((front?'fore':'hind')+'-leg-'+k,p,[side*.24,.70,z],(front?side<0:side>0)?'legL':'legR');capsule('upper-'+k+z,leg,[0,0,0],[0,-.34,.02],.10,'gold');const foot=joint('fetlock-'+k+z,leg,[0,-.34,.02],side<0?'footL':'footR');capsule('cannon-'+k+z,foot,[0,0,0],[0,-.25,-.04],.066,'gold');ell('hoof-'+k+z,foot,0,-.29,-.075,evolved?.115:.105,.08,evolved?.15:.13,'ink');if(evolved){const phase=(front?0:2.45)+(side<0?0:.62);h.nodes[leg].evolutionPhase=phase;h.nodes[foot].evolutionPhase=phase;}}
  }
  const tail=joint('tail-pivot',p,[0,1.11,.79],'tail');shell('flowing-mane-tail',tail,[0,0,0],[[0,0,0,0,0],[.18,0,-.05,.16,.18],[.45,0,-.20,.13,.17],[.77,0,-.34,0,0]],'ink');ell('saddle',p,0,1.32,.12,.36,.09,.36,'carbon');seated(p,1.43,true);
 }else if(id==='broom'){
  const p=float();if(evolved)shell('polished-broomshaft',p,[0,.57,0],[[-1.35,0,.17,0,0],[-1.20,0,.14,.065,.065],[-.71,0,.03,.075,.075],[-.12,0,0,.087,.085],[.44,0,.01,.080,.078],[.84,0,.035,0,0]],'gold');else capsule('polished-broomshaft',p,[0,.57,-1.24],[0,.60,.82],.075,'gold');shell('bundled-bristles',p,[0,.57,.56],evolved?[[0,0,0,0,0],[.16,0,0,.14,.14],[.36,0,-.025,.24,.19],[.67,0,-.055,.40,.27],[.96,0,-.075,.39,.24],[1.23,0,-.09,.23,.13],[1.39,0,-.10,0,0]]:[[0,0,0,0,0],[.20,0,0,.16,.16],[.49,0,-.04,.34,.26],[.91,0,-.06,.29,.22],[1.10,0,-.08,0,0]],'amber');
  ell('binding',p,0,.57,.80,evolved?.21:.19,.18,.09,'violet');ell('broom-seat',p,0,.69,.05,evolved?.27:.22,.09,.30,'carbon');seated(p,.78,true);
 }else if(id==='carpet'){
  const p=float();shell('woven-carpet-surface',p,[0,evolved?.42:.37,0],evolved?[[-1.42,0,.27,0,0],[-1.23,0,.19,.52,.035],[-.92,0,.065,.72,.048],[-.40,0,0,.76,.052],[.34,0,0,.76,.052],[.83,0,.065,.72,.048],[1.16,0,.18,.56,.037],[1.42,0,.27,0,0]]:[[-1.35,0,.13,0,0],[-1.05,0,.05,.65,.045],[-.35,0,0,.70,.045],[.48,0,.025,.70,.045],[1.05,0,.14,.65,.045],[1.35,0,.20,0,0]],'violet');
  for(const side of [-1,1]){if(evolved)shell('woven-edge'+side,p,[side*.67,.45,0],[[-1.19,0,.12,0,0],[-.88,side*.025,.045,.065,.035],[-.35,side*.055,0,.060,.032],[.38,side*.055,0,.060,.032],[.88,side*.025,.045,.065,.035],[1.19,0,.12,0,0]],'amber');else capsule('woven-edge'+side,p,[side*.62,.43,-1.0],[side*.62,.50,1.0],.037,'amber');for(let j=0;j<3;j++){if(evolved){const t=joint('tassel-joint'+side+j,p,[side*(.20+.17*j),.58,1.14],'flight-tassel');h.nodes[t].evolutionPhase=j*.6+(side>0?.3:0);ell('tassel'+side+j,t,0,-.018,.13,.055,.045,.16,'gold');}else ell('tassel'+side+j,p,side*(.28+.16*j),.47,1.21,.055,.05,.13,'gold');}}
  ell('woven-medallion',p,0,evolved?.478:.43,.12,.33,.022,.48,'gold');standing(p,evolved?.48:.47);
 }else if(id==='toilet'){
  const p=root;shapeBody('porcelain-pedestal',p,.39,.63,.38,.27,'ivory');shapeBody('porcelain-bowl',p,.68,.82,.49,.26,'ivory');
  ell('dark-bowl-opening',p,0,.905,-.13,.36,.035,.45,'visor');ell('seat-ring-back',p,0,.96,.43,evolved?.52:.48,.07,.22,evolved?'mint':'ivory');
  if(evolved){shell('cistern',p,[0,1.18,.66],[[-.24,0,0,0,0],[-.16,0,.02,.41,.38],[0,0,.02,.47,.44],[.16,0,.02,.43,.38],[.24,0,0,0,0]],'ivory');const flush=joint('flush-pivot',p,[.23,1.58,.63],'comic-flush');ell('flush-button',flush,0,0,0,.08,.03,.06,'alloy');}else{ell('cistern',p,0,1.18,.66,.44,.44,.20,'ivory');ell('flush-button',p,.23,1.58,.63,.08,.03,.06,'alloy');}seated(p,1.00,true);
 }else if(id==='banana'){
  const p=root;wheel('front',p,0,.43,-.92,.39,.04);wheel('rear',p,0,.43,.92,.39,.04);
  for(const [name,a,b] of [['top',[0,.94,.39],[0,.94,-.54]],['down',[0,.47,.02],[0,.94,-.54]],['seat',[0,.47,.02],[0,.94,.39]],['stay',[0,.47,.02],[0,.43,.92]],['fork',[0,.94,-.54],[0,.43,-.92]]])capsule(name+'-tube',p,a,b,evolved?.055:.04,'amber');
  ell('banana-seat',p,0,1.08,.34,evolved?.22:.19,.055,.26,'ink');const crank=joint('pedal-crank',p,[0,.48,.02],'pedal');for(const side of [-1,1]){capsule('pedal-arm'+side,crank,[0,0,0],[side*.24,side*.15,0],.028,'alloy');ell('pedal'+side,crank,side*.24,side*.15,0,.10,.035,.07,'ink');}
  shell('banana-cargo',p,[0,1.10,.72],evolved?[[-.35,0,0,0,0],[-.21,0,.035,.15,.14],[0,.015,.10,.16,.15],[.22,.06,.20,.13,.12],[.44,.13,.34,0,0]]:[[-.26,0,0,0,0],[-.10,0,.05,.13,.13],[.12,.03,.13,.12,.12],[.40,.09,.24,0,0]],'amber');if(evolved){rider(p,1.10,false,false,'pedal');grips(p,1.35);}else seated(p,1.14);
 }else if(id==='cart'){
  const p=root;for(const side of [-1,1])for(const z of [-.72,.76]){if(evolved){const axle=joint('cart-axle'+side+z,p,[side*.51,.15,z],'wheel');add('cart-wheel'+side+z,axle,[0,0,0],tire(.10,.035,tier),'tire');}else ell('cart-wheel'+side+z,p,side*.51,.15,z,.11,.13,.11,'tire');}
  if(evolved)shell('cargo-floor',p,[0,.36,.02],[[-.95,0,0,0,0],[-.80,0,0,.50,.07],[-.45,0,0,.57,.08],[.45,0,0,.57,.08],[.82,0,0,.53,.07],[.95,0,0,0,0]],'alloy');else ell('cargo-floor',p,0,.36,.02,.56,.08,.91,'alloy');
  for(const side of [-1,1]){for(const z of [-.78,.80])capsule('basket-post'+side+z,p,[side*.53,.35,z],[side*.59,.98,z],.035,'alloy');for(let j=0;j<3;j++)capsule('basket-rail'+side+j,p,[side*.56,.52+j*.18,-.79],[side*.56,.52+j*.18,.82],.027,'alloy');}
  for(const z of [-.79,.82])for(let j=0;j<2;j++)capsule('basket-cross'+z+j,p,[-.55,.60+j*.26,z],[.55,.60+j*.26,z],.03,'alloy');
  capsule('shopping-handle',p,[-.54,1.09,.91],[.54,1.09,.91],.055,'scarlet');if(evolved){const bag=joint('cargo-bag-pivot',p,[.33,.60,-.42],'comic-cargo');ell('cargo-bag',bag,0,0,0,.18,.25,.24,'amber');}else ell('cargo-bag',p,.33,.60,-.42,.18,.25,.24,'amber');standing(p,.45);
 }else if(id==='bath'){
  const p=root;shapeBody('enameled-tub-shell',p,.49,1.16,.61,.36,'ivory',1);ell('tub-interior',p,0,.82,-.05,.48,.075,.90,evolved?'violet':'visor');ell('tub-water',p,0,.86,-.10,.45,.035,.83,'mint');
  for(const side of [-1,1])for(const z of [-.68,.68])ell('claw-foot'+side+z,p,side*.43,.14,z,.14,.14,.15,'alloy');
  capsule('curved-faucet',p,[0,.86,-.94],[0,1.16,-.94],.055,'alloy');capsule('faucet-spout',p,[0,1.16,-.94],[0,1.16,-.74],.05,'alloy');
  const bubbles=joint('bubble-cluster',p,[0,.90,.65],'float');for(let j=0;j<4;j++)ell('bubble-'+j,bubbles,Math.sin(j*2.3)*.31,.06+j*.055,Math.cos(j)*.15,.11+j*.018,.11+j*.018,.11+j*.018,evolved&&j===3?'gold':'ivory');seated(p,.96,true);
 }
}
