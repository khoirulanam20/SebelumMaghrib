// Mencari letak benda pipih di tangan dan sudut jarinya, supaya jari menyentuh tanpa tembus (lihat PEGANG di src/actors/tangan.ts).
// Pakai: node tools/cari-pegangan.mjs <Farel|Yanto|Mbah> <jenis>
import { M, TOKOH, bagian } from './tokoh-uji.mjs'; const { THREE } = M;
const V=(...a)=>new THREE.Vector3(...a), siapa=process.argv[2], jenis=process.argv[3];
const k=TOKOH[siapa](); k.t=.5; k.update(.02,'diam'); k.jariLangsung(); k.root.updateMatrixWorld(true); const inv=k.j.sikuL.bone.matrixWorld.clone().invert(), G={jempolL:[],telunjukL:[],jariL:[],sikuL:[]}, v=V();
for(const q of bagian(k.root)) if(q.tulang) q.tulang.forEach((n,i)=>{ if(G[n]) G[n].push(v.fromArray(q.p,i*3).applyMatrix4(inv).clone().multiplyScalar(1000)); });
const sk=inv.getMaxScaleOnAxis()*k.root.scale.x; const P={}; for(const n of ['jempolL','telunjukL','jariL']) P[n]=k.root.getObjectByName(n).getWorldPosition(V()).applyMatrix4(inv).multiplyScalar(1000);
// benda: kotak setengah ukuran h, pusat c, basis [lebar, tinggi, tebal]
const BUKU=[51.5,76,15.3], UANG=[57.5,28,.6];
const putar=(n,e)=>{const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(...e,'YXZ'));return G[n].map(p=>p.clone().sub(P[n]).applyQuaternion(q).add(P[n]))};
const R=(z,y=0,x=0)=>new THREE.Quaternion().setFromEuler(new THREE.Euler(x,y,z,'ZYX'));
// basis dasar. buku: lebar=-x, tinggi=+z, tebal=+y ; uang: lebar=-x.., tinggi=+z, tebal=+y lalu diputar z
const dasar=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1,0,0),V(0,0,1),V(0,1,0)));
function nilai(x,rinci){ const [cx,cy,cz,rz,ry,rx,j1,j2,j3,t,g]=x, h=jenis==='uang'?UANG:BUKU, q=R(rz,ry,rx).multiply(dasar), qi=q.clone().invert(), c=V(cx,cy,cz);
  const sisi={}; let biaya=0, maks=0;
  const S={jempolL:putar('jempolL',[j1,j2,j3]),telunjukL:putar('telunjukL',[0,0,t]),jariL:putar('jariL',[0,0,g]),sikuL:G.sikuL};
  for(const n in S){ let dekat=99, dalam=0; const mau=n==='jempolL'?1:-1; for(const p of S[n]){ const l=p.clone().sub(c).applyQuaternion(qi), ax=h[0]-Math.abs(l.x), ay=h[1]-Math.abs(l.y), d=l.z*mau-h[2]; // d>0 = di sisi yang benar
      if(n==='sikuL'){ const m=Math.min(ax,ay,h[2]+2-Math.abs(l.z)); if(m>0) dalam=Math.max(dalam,m); continue; }
      if(d>=0){ if(ax>4&&ay>4) dekat=Math.min(dekat,d); } else if(ax>0&&ay>0){ const salah=-d>h[2]*2?12:-d; if(jenis==='uang'){dalam=Math.max(dalam,Math.min(12,-d,ax+2,ay+2)); if(-d<1.2)dekat=Math.min(dekat,0);} else {dalam=Math.max(dalam,Math.min(salah,ax,ay)); if(-d<1.5)dekat=Math.min(dekat,0);} } }
    sisi[n]=[+dekat.toFixed(1),+dalam.toFixed(1)]; maks=Math.max(maks,dalam); biaya+=dalam*dalam*(n==='sikuL'?.6:1.5); if(n!=='sikuL') biaya+=Math.pow(Math.min(40,Math.max(0,dekat-.3)),2)*(n==='jempolL'?1:.7); }
  // jempol jangan jauh dari santai, benda cukup masuk
  biaya+= 2*(j1*j1+j2*j2+j3*j3)+ .8*(t*t+g*g)+ 3*(t-g)*(t-g); return rinci?{biaya,sisi}:biaya; }
const pilih={ buku:{x:[-35,-180,50,0,0,0,-.5,-.6,0,-.2,-.2],l:[12,20,8,.35,.1,.12,.6,.9,.6,.5,.5],b:(x)=>Math.max(0,x[0]+30)*.8+Math.abs(x[3])*6+Math.abs(x[4])*40+Math.abs(x[5])*30+Math.abs(x[2]-50)*.3 },
 jinjing:{x:[-20,-240,55,1.15,0,0,-.5,-.4,0,.3,.3],l:[12,16,8,.15,.05,.05,.6,.8,.5,.3,.3],b:(x)=>Math.max(0,1.25-x[3])*60+Math.abs(x[4])*60+Math.abs(x[5])*60+Math.abs(x[2]-55)*.3+Math.max(0,-225-x[1])*.3 },
 uang:{x:[-40,-240,80,-.7,.45,0,-.1,-.2,0,-.1,-.1],l:[10,14,8,.3,.15,.1,.5,.7,.5,.35,.35],b:(x)=>Math.abs(x[4]-.45)*20+Math.abs(x[5])*20+Math.max(0,x[0]+32)*2} }[jenis];
const f=x=>nilai(x)+pilih.b(x); let r=1; const acak=()=>{r=(r*16807)%2147483647;return r/2147483647}, gs=()=>Math.sqrt(-2*Math.log(acak()+1e-9))*Math.cos(6.2832*acak());
let best=null; for(let m=0;m<10;m++){ let x=pilih.x.map((a,i)=>a+gs()*pilih.l[i]*.7), fx=f(x), s=.5; for(let i=0;i<1800;i++){ const y=x.map((a,j)=>acak()<.45?a+gs()*pilih.l[j]*s:a), fy=f(y); if(fy<fx){x=y;fx=fy;s=Math.min(.6,s*1.3)} else s=Math.max(.004,s*.975);} if(!best||fx<best[0])best=[fx,x]; }
console.log(siapa,jenis,best[0].toFixed(1),JSON.stringify(best[1].map((a,i)=>+a.toFixed(i<3?1:2))),JSON.stringify(nilai(best[1],1).sisi));
