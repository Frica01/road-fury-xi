const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync('android/app/src/main/assets/edge-insets.js','utf8');
function check(args,rotated,w,h,expected){
 const map={},nodes={},classes=new Set();
 const document={body:{classList:{contains:k=>k==='game-rotated'&&rotated}},documentElement:{classList:{add:k=>classes.add(k)},style:{setProperty:(k,v)=>map[k]=v},appendChild:n=>nodes[n.id]=n},getElementById:k=>nodes[k],createElement:()=>({})};
 const fn=vm.runInNewContext(src,{document,innerWidth:w,innerHeight:h});
 fn(...args);fn(...args);
 assert.deepEqual(['l','t','r','b','cl','ct','cr','cb'].map(k=>map['--rf-'+k]),expected.map(x=>x+'px'));
 assert.equal(Object.keys(nodes).length,1);
 assert(classes.has('rf-native-edge'));
 assert(nodes['rf-native-edge-style'].textContent.includes('data-touch-hand=left'));
 assert(!/canvas\s*\{|body\s*\{[^}]*padding/.test(nodes['rf-native-edge-style'].textContent));
}
check([2400,1080,120,0,0,0,0,0,24,30],false,800,360,[40,0,0,0,40,0,8,10]);
check([2400,1080,0,0,120,0,24,0,0,30],false,800,360,[0,0,40,0,8,0,40,10]);
check([1080,2400,0,120,0,0,0,0,0,30],true,360,800,[40,0,0,0,40,0,10,0]);
check([2400,1080,0,0,0,0,0,0,0,0],false,800,360,[0,0,0,0,0,0,0,0]);
console.log('PASS native CSS insets: left/right cutout, logical rotation, gesture edges, no cutout and idempotent style');
