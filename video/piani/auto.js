window.LW={" ": 15.7, "a": 31.5, "b": 34.6, "c": 31.5, "d": 34.6, "e": 31.5, "f": 18.8, "g": 34.6, "h": 34.6, "i": 15.7, "j": 15.7, "k": 31.5, "l": 15.7, "m": 50.3, "n": 34.6, "o": 34.6, "p": 34.6, "q": 34.6, "r": 22.0, "s": 31.5, "t": 18.8, "u": 34.6, "v": 31.5, "w": 44.0, "x": 31.5, "y": 31.5, "z": 28.3, "A": 40.8, "B": 40.8, "C": 40.8, "D": 40.8, "E": 37.8, "F": 34.6, "G": 44.0, "H": 40.8, "I": 15.7, "J": 31.5, "K": 40.8, "L": 34.6, "M": 47.1, "N": 40.8, "O": 44.0, "P": 37.8, "Q": 44.0, "R": 40.8, "S": 37.8, "T": 34.6, "U": 40.8, "V": 37.8, "W": 53.4, "X": 37.8, "Y": 37.8, "Z": 34.6, "0": 31.5, "1": 31.5, "2": 31.5, "3": 31.5, "4": 31.5, "5": 31.5, "6": 31.5, "7": 31.5, "8": 31.5, "9": 31.5, "à": 31.5, "è": 31.5, "é": 31.5, "ì": 15.7, "ò": 34.6, "ù": 34.6, "È": 37.8, "À": 40.8, "’": 15.7, ".": 15.7, ",": 15.7, ":": 18.8, ";": 18.8, "?": 34.6, "!": 18.8, "-": 18.8, "\"": 26.8, "«": 31.5, "»": 31.5};
// porta in Chrome di auto.py: passaggi scelti -> piano di montaggio. CL={nome:[[a,b,[[vecchio,nuovo]..],{a,b}]..]}
window.auto=(p,CL)=>{const W=WD[p],x=PCM[p],h=160,n=(x.length/h)|0;
 const en=i=>{let s=0;for(let j=i*h;j<i*h+h;j++){const v=x[j]/32767;s+=v*v}return 20*Math.log10(Math.sqrt(s/h)+1e-6)};
 const E=(i)=>{i=Math.max(1,Math.min(n-2,i));return (en(i-1)+en(i)+en(i+1))/3};
 const amin=(a,b)=>{let m=1e9,k=a;for(let i=a;i<b;i++){const e=E(i);if(e<m){m=e;k=i}}return k};
 const wd=t=>{let s=0;for(const c of t)s+=LW[c]??36;return s};
 const nz=s=>s.toLowerCase().replace(/[^a-zàèéìòù0-9']/g,'');
 const FUN=new Set("a ad al alla alle ai agli all' di del della delle dei degli dell' da dal dalla in nel nella nelle nei con per su sul sulla tra fra e o ma se che chi il lo la i gli le l' un una uno mi ti si ci vi ne non è come quando perché cui quello quella questo questa queste questi sono anche più molto ogni nostro nostra nostri nostre vostro vostra vostri vostre qualsiasi ha hanno abbiamo siamo".split(' '));
 const out={},rep=[];
 for(const [name,segs] of Object.entries(CL)){const R=[];let tot=0,fine='.',sq=0,sc=0;rep.push('## '+name);
  segs.forEach((s,si)=>{const [a,b,subs=[],o={}]=s;let ws=W.filter(w=>w[0]>=a-.06&&w[0]<=b).map(w=>[...w]);if(!ws.length){rep.push('!! vuoto '+a);return}
   for(const [old,nw] of subs){const ot=old.split(' ').map(nz);let ok=0;for(let i=0;i<=ws.length-ot.length;i++)if(ot.every((q,j)=>nz(ws[i+j][1])==q)){const t0=ws[i][0],t1=ws[i+ot.length-1][2],nt=nw.split(' ').filter(Boolean);ws.splice(i,ot.length,...nt.map((t,q)=>nt.length==ot.length?[ws[i+q][0],t,ws[i+q][2]]:[t0+(t1-t0+.2)*q/Math.max(1,nt.length),t,t1]));ok=1;break}if(!ok)rep.push('!! non trovato: '+old)}
   for(let i=1;i<ws.length;i++)if(/[.?!]$/.test(ws[i-1][1]))ws[i][1]=ws[i][1][0].toUpperCase()+ws[i][1].slice(1);
   const c0=ws[0][1][0];ws[0][1]=(si==0||/[.?!]$/.test(fine)?c0.toUpperCase():c0.toLowerCase())+ws[0][1].slice(1);fine=ws.at(-1)[1];
   const st=ws[0][0],pv=W.filter(w=>w[0]<st-.05),prev=pv.length?pv.at(-1)[2]:st-1;let hi=Math.floor((st+.06)*100),lo=Math.min(Math.floor(Math.max(prev-.02,st-.35)*100),hi-4);
   let a0=o.a??amin(lo,hi)/100;const le=ws.at(-1)[2],nw=W.find(w=>w[0]>ws.at(-1)[0]+.05),nx=nw?nw[0]:le+1.2;const q0=Math.floor((le-.02)*100),q1=Math.max(q0+3,Math.floor(Math.min(nx+.05,le+.9)*100));
   let e0=null;for(let j=q0;j<q1;j++){let m=-1e9;for(let k=j;k<j+8;k++)m=Math.max(m,E(k));if(m<-46){e0=j/100+.1;break}}if(e0===null)e0=amin(q0,q1)/100;e0=o.b??e0;const N=Math.round((e0-a0)*30);e0=a0+N/30;
   const T=ws.map(w=>w[1].replaceAll("'","’")),m=T.length,best=[0],fr=[0];
   for(let j=1;j<=m;j++){best[j]=1e9;for(let i=Math.max(0,j-9);i<j;i++){const l=T.slice(i,j).join(' '),wl=wd(l);if(wl>990)continue;const te=j<m?ws[j][0]:e0,d=te-ws[i][0];let c=((wl-760)/420)**2*(wl<760?1:.5)+.35+(d<.6?4:0)+(d<.9?1.2:0);
     if(j<m){const gap=ws[j][0]-ws[j-1][2];if(/[.?!]$/.test(T[j-1]))c-=.9;else if(/[,:;]$/.test(T[j-1]))c-=.5;else if(FUN.has(nz(ws[j-1][1]))||T[j-1].endsWith('’'))c+=1.6;if(gap>.5)c-=.4}
     if(T.slice(i,j-1).some(t=>/[.?!]$/.test(t)))c+=.9;if(best[i]+c<best[j]){best[j]=best[i]+c;fr[j]=i}}}
   const L=[];for(let j=m;j>0;j=fr[j])L.unshift([fr[j],j]);const ph=[];L.forEach(([i,j],q)=>ph.push(q?Math.max(0,Math.round((ws[i][0]-.04-a0)*100)):0,T.slice(i,j).join(' ')));
   R.push([+a0.toFixed(2),+e0.toFixed(2),...ph]);tot+=e0-a0;const db=[];for(let i=Math.floor(a0*100);i<e0*100;i+=10){let q=0;for(let k=i;k<i+10;k++)q+=10**(en(k)/10);db.push(q/10)}const th=[...db].sort((u,v)=>v-u)[Math.floor(db.length*.1)]*.02;for(const v of db)if(v>th){sq+=v;sc++}
   rep.push(` ${a0.toFixed(2)}-${e0.toFixed(2)} E=${E(Math.floor(a0*100)).toFixed(0)}/${E(Math.floor(e0*100)).toFixed(0)} pross=${nx.toFixed(2)} | `+ph.filter((_,i)=>i%2).join(' / '))});
  const g=+Math.min(12,10**((-16-(10*Math.log10(sq/sc)+0))/20)).toFixed(2);out[name]=[g,...R];rep.push('  durata '+(tot+4).toFixed(1)+' guadagno '+g)}
 return [out,rep]};
window.leggi=(p,a,b)=>{const o=[];let s='',t=-99;for(const w of WD[p]){if(w[0]<a||w[0]>b)continue;if(w[0]-t>8||/[.?!]$/.test(s)&&w[0]-t>5){s+=' ['+Math.round(w[0])+']';t=w[0]}s+=' '+w[1];if(s.length>920){o.push(s);s=''}}o.push(s);return o};
window.fino=(p,a,b)=>{const o=[];let s='';for(const w of WD[p]){if(w[0]<a||w[0]>b)continue;s+=w[0].toFixed(2)+w[1]+' ';if(s.length>940){o.push(s);s=''}}o.push(s);return o};
