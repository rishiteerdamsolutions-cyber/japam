import {launch,mountJS} from './cdp.mjs'; const [,,cp,a,b,st=1,secs=60]=process.argv; const c=await launch(+cp); await c.go('http://localhost:5183/japam-3d/package.json'); await c.size(390,780); await c.ev(mountJS({scene:'levels-yatra',quality:'medium',mode:'general',currentLevelIndex:0}));
console.log(await c.ev(`(async()=>{ const P=await import('/japam-3d/runtime/kit/path.js'); const life=world.scene.getObjectByName('menagerie').userData.api,S=life.space,out=[]; world.renderer.render=()=>{};
const crowd=[]; world.scene.traverse(o=>{if(o.name?.startsWith('crowd:')&&o.people)crowd.push(o)}); const T={};
for(let e=${a};e<=${b};e+=${st}){ world.setProgress({currentLevelIndex:(e-1)*10+4,instant:true}); await new Promise(r=>setTimeout(r,30)); for(let i=0;i<20;i++) world.renderFrame(.03);
 const G={sol:0,solMax:0,grass:0,graze:0,grazeBad:0,peck:0,peckBad:0,pray:0,prayBad:0,over:0,overPeople:0,run:0,walk:0,n:0,near:0}, who={}, mv=new Map();
 for(let f=0;f<${secs}*30;f++){ try{world.renderFrame(1/30);}catch(E){out.push('ERR '+e+' '+E.stack.slice(0,300));break;} if(f%3) continue; const B=[];
  for(const h of life.herds) for(const x of h.list){ if(!x.parts||x.stay||x.calm) continue; const k=(x.key||x.kind).split('/')[0]; const q=mv.get(x)||{x:x.x,z:x.z,d:0,k}; q.d+=Math.hypot(x.x-q.x,x.z-q.z);q.x=x.x;q.z=x.z;mv.set(x,q); if(['fly','flit'].includes(x.st)||x.climb||x.home==='perch') continue; G.n++; if(G[x.st]!==undefined)G[x.st]++;
   const s=Math.sin(x.ry),co=Math.cos(x.ry); let w=0,g=0; if(!x.afloat) for(const [o,r] of x.parts){const px=x.x+s*o,pz=x.z+co*o; w=Math.max(w,r-S.room(px,pz)); if(o<=(x.chest??9)) g=Math.max(g,S.inGrass(px,pz,r));} if(w>.12){G.sol++;who[k]=(who[k]||0)+1;} if(w>G.solMax)G.solMax=+w.toFixed(2); if(g>.06)G.grass++;
   if(x.st==='graze'){ let m=99; for(const p of x.pasture||[]) m=Math.min(m,Math.hypot(p.x-x.x,p.z-x.z)); if(m>3.5)G.grazeBad++; }
   if(x.st==='peck'){ const M=.0; const q=x; const m=(x.mouthD??=0); }
   B.push([x,k]); }
  for(const m of crowd) for(const p of m.people) if(!p.hidden&&p.mode==='namaste'&&p.blend>.5){ G.pray++; let ok=false; for(const h of ([...world.api.chunks.values()].flatMap(c=>c.holy)||[])) if(Math.abs(h.z-p.z)<6&&Math.abs(Math.atan2(Math.sin(p.ry-Math.atan2(h.x-p.x,h.z-p.z)),Math.cos(p.ry-Math.atan2(h.x-p.x,h.z-p.z))))<.2) ok=true; if(!ok)G.prayBad++; }
 }
 const still=[...mv.values()].filter(q=>q.d<.3).map(q=>q.k); out.push(e+' '+JSON.stringify(G)+(G.sol?JSON.stringify(who):'')+' still '+still.length+'/'+mv.size+' '+[...new Set(still)]+' holy '+([...world.api.chunks.values()].flatMap(c=>c.holy).length)); }
 return out.join('\\n'); })()`)); if(c.logs.length) console.log(c.logs.slice(0,2)); c.close();
