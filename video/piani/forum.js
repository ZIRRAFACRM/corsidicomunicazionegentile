window.RAW='https://raw.githubusercontent.com/ZIRRAFACRM/corsidicomunicazionegentile/claude/project-thread-wobrqd/video/piani/';
window.F1='VIDEO/ForumDP cut part1.mp4';window.F2='VIDEO/ForumDP cut part2.mp4';window.TK={};
window.caricaPiani=async()=>{for(const [n,p] of [[1,F1],[2,F2]]){const j=await (await fetch(RAW+'forum'+n+'.json',{cache:'no-store'})).json();PL[p]=j.p;TK[p]=Object.entries(j.t).map(([a,v])=>[+a,v]).sort((x,y)=>x[0]-y[0]);FY[p]={};for(const k in j.p)FY[p][k]=j.p[k].slice(1).map(()=>[1,540,960])}
 window.CARD=await createImageBitmap(await (await fetch(RAW+'cartello.png',{cache:'no-store'})).blob())};
window.dframe0=window.dframe0||dframe;window.TRK=null;
window.xAt=(tr,t)=>{let b=tr[0];for(const s of tr)if(s[0]<=t+.05&&t<=s[0]+s[1].length*.2+.3)b=s;const v=b[1],q=(t-b[0])/.2;let s=0,w=0;for(let i=0;i<v.length;i++){const g=Math.exp(-.5*((i-q)/5)**2);s+=g*v[i];w+=g}return s/w};
window.dframe=(c,T,f,z,fx,fy)=>{if(T.rot||T.w!=1920||!TRK)return dframe0(c,T,f,z,fx,fy);const w=864,x=Math.min(Math.max(xAt(TRK,f.timestamp/1e6)-w/2,0),1920-w);c.drawImage(f,x,0,w,1080,0,0,CW,CH)};
