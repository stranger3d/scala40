/* Trova le carte in una foto, le raddrizza e ne ripulisce la luce. Tutto sul telefono, la foto non esce mai. */
function trova(cnv,parte,dorsi){ // parte: [x, y, largo, alto] della foto da guardare, tutta se manca; dorsi: cerca anche carte scure
  const[X0,Y0,w0,h0]=parte||[0,0,cnv.width,cnv.height],W=640,s=W/w0,H=Math.round(h0*s),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(cnv.video||cnv,X0,Y0,w0,h0,0,0,W,H);const d=g.getImageData(0,0,W,H).data,n=W*H,L=new Float32Array(n),S=new Float32Array(n);
  for(let i=0;i<n;i++){const r=d[i*4],b=d[i*4+2],q=d[i*4+1];L[i]=Math.min(r,q,b);S[i]=Math.max(r,q,b)-L[i];} // il bianco ha il minimo alto; il fondo colorato no
  // la luce cambia nella foto: si modella il massimo locale su blocchi, lisciato
  const B=40,bw=Math.ceil(W/B),bh=Math.ceil(H/B),mx=new Float32Array(bw*bh),mn=new Float32Array(bw*bh);
  for(let y=0;y<bh;y++)for(let x=0;x<bw;x++){const v=[];for(let j=Math.max(0,(y-1)*B);j<Math.min(H,(y+2)*B);j+=3)for(let i=Math.max(0,(x-1)*B);i<Math.min(W,(x+2)*B);i+=3)v.push(L[j*W+i]);v.sort((a,b)=>a-b);mx[y*bw+x]=v[v.length*.95|0];mn[y*bw+x]=v[v.length*.05|0];}
  // solo i blocchi con dentro sia carta sia tavolo sanno quanto e' chiara una carta li' intorno: gli altri lo chiedono ai vicini
  const G=[...mx].sort((a,b)=>a-b)[mx.length*.97|0],sa=mx.map((v,i)=>v>=G*.45&&v>mn[i]*1.25+8?1:0);if(!sa.includes(1)){if(!dorsi)return[];sa.fill(1);mx.fill(255)}
  for(let giri=0;sa.includes(0)&&giri<99;giri++){const nu=[];for(let i=0;i<sa.length;i++)if(!sa[i]){const x=i%bw,y=i/bw|0;let a=0,b=0,q=0;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const X=x+u,Y=y+v,j=Y*bw+X;if(X>=0&&X<bw&&Y>=0&&Y<bh&&sa[j]){a+=mx[j];b+=mn[j];q++}}if(q)nu.push([i,a/q,b/q])}for(const[i,a,b]of nu){mx[i]=a;mn[i]=b;sa[i]=1}}
  const at=(a,x,y)=>{const u=Math.min(Math.max(x/B-.5,0),bw-1),v=Math.min(Math.max(y/B-.5,0),bh-1),i=u|0,j=v|0,p=u-i,q=v-j,I=Math.min(i+1,bw-1),J=Math.min(j+1,bh-1);return(a[j*bw+i]*(1-p)+a[j*bw+I]*p)*(1-q)+(a[J*bw+i]*(1-p)+a[J*bw+I]*p)*q};
  // il fondo e' cio' che tocca i bordi: si allaga da li' fermandosi dove comincia il bianco
  const m=new Uint8Array(n);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const M=at(mx,x,y);m[y*W+x]=L[y*W+x]>M*.72+at(mn,x,y)*.06?1:0;}
  const f=new Uint8Array(n),st=[];const push=i=>{if(!m[i]&&!f[i]){f[i]=1;st.push(i)}};for(let x=0;x<W;x++){push(x);push((H-1)*W+x)}for(let y=0;y<H;y++){push(y*W);push(y*W+W-1)}
  while(st.length){const i=st.pop(),x=i%W;if(x)push(i-1);if(x<W-1)push(i+1);if(i>=W)push(i-W);if(i<n-W)push(i+W);}
  const lab=new Int32Array(n),out=[];let k=0; // macchie di "non fondo": le figure dentro la carta restano piene
  for(let i=0;i<n;i++)if(!f[i]&&!lab[i]){k++;lab[i]=k;const q=[i];for(let a=0;a<q.length;a++){const j=q[a],x=j%W;for(const t of[x?j-1:-1,x<W-1?j+1:-1,j-W,j+W])if(t>=0&&t<n&&!f[t]&&!lab[t]){lab[t]=k;q.push(t)}}
    if(q.length<n*.006)continue;const o=quad(q,W);if(o)out.push({...o,area:q.length,q});else for(const z of stacca(q,W,H))out.push(z);}
  if(dorsi){ // i dorsi scuri non si vedono dal bianco: si cerca cio' che ha un colore diverso dal tavolo
    const pr=new Uint8Array(n);for(const o of out)for(const i of o.q||[])pr[i]=1;let I=[];for(let y=2;y<H;y+=6)for(let x=2;x<W;x+=6)if(!pr[y*W+x])I.push(y*W+x);const v=(i,c)=>d[i*4+c],piano=()=>[0,1,2].map(c=>{const M=[[0,0,0,0],[0,0,0,0],[0,0,0,0]];for(const i of I){const q=[1,i%W/W,(i/W|0)/H];for(let a=0;a<3;a++){for(let b=0;b<3;b++)M[a][b]+=q[a]*q[b];M[a][3]+=q[a]*v(i,c)}}for(let a=0;a<3;a++){M[a][a]+=1e-6;for(let r=0;r<3;r++)if(r!==a){const f=M[r][a]/M[a][a];for(let b=a;b<4;b++)M[r][b]-=f*M[a][b]}}return M.map((r,a)=>r[3]/r[a])});
    let F=piano();const dist=i=>{let e=0;for(let c=0;c<3;c++)e+=Math.abs(v(i,c)-F[c][0]-F[c][1]*(i%W)/W-F[c][2]*(i/W|0)/H);return e};let T=60;for(let k=0;k<6;k++){const e=I.map(dist).sort((a,b)=>a-b);T=Math.max(30,e[e.length*.6|0]*2.6);const J=I.filter(i=>dist(i)<T);if(J.length<200)break;I=J;F=piano()}
    let u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=!pr[i]&&dist(i)>T?1:0;for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!u[i]&&!pr[i]&&u[i-1]+u[i+1]+u[i-W]+u[i+W]>2)u[i]=1} // riempie i puntini
    const g2=new Uint8Array(n),s2=[],pu=i=>{if(!u[i]&&!g2[i]){g2[i]=1;s2.push(i)}};for(let x=0;x<W;x++){pu(x);pu((H-1)*W+x)}for(let y=0;y<H;y++){pu(y*W);pu(y*W+W-1)}while(s2.length){const i=s2.pop(),x=i%W;if(x)pu(i-1);if(x<W-1)pu(i+1);if(i>=W)pu(i-W);if(i<n-W)pu(i+W)}
    const vi=new Uint8Array(n);for(let i=0;i<n;i++)if(!g2[i]&&!pr[i]&&!vi[i]){const q=[i];vi[i]=1;for(let a=0;a<q.length;a++){const j=q[a],x=j%W;for(const t of[x?j-1:-1,x<W-1?j+1:-1,j-W,j+W])if(t>=0&&t<n&&!g2[t]&&!pr[t]&&!vi[t]){vi[t]=1;q.push(t)}}if(q.length<n*.006)continue;const o=quad(q,W);if(o)out.push({...o,area:q.length,q})}
  }
  let med=out.map(o=>o.area).sort((a,b)=>a-b)[out.length>>1];
  for(const o of [...out])if(o.q&&o.area>med*1.6){const z=stacca(o.q,W,H);if(z.length>1){out.splice(out.indexOf(o),1,...z)}} // due carte affiancate hanno quasi le proporzioni di una
  med=out.map(o=>o.area).sort((a,b)=>a-b)[out.length>>1];
  return out.filter(o=>o.area>med*.55&&o.area<med*1.8).map(o=>({p:o.p.map(([x,y])=>[X0+(x+.5)/s,Y0+(y+.5)/s]),pieno:o.pieno}));
}
function stacca(q,W,H){ // carte che si toccano: si assottiglia la macchia finche' si divide, poi ogni pezzo torna della sua misura
  let v=new Uint8Array(W*H);for(const i of q)v[i]=1;let L=q;
  for(let k=1;k<13;k++){const w=v.slice();L=L.filter(i=>{const x=i%W;if(!x||x===W-1||i<W||i>=W*(H-1)||!v[i-1]||!v[i+1]||!v[i-W]||!v[i+W]||(k%2&&(!v[i-W-1]||!v[i-W+1]||!v[i+W-1]||!v[i+W+1]))){w[i]=0;return false}return true});v=w;
    const vi=new Uint8Array(W*H),P=[];for(const i of L)if(!vi[i]){const z=[i];vi[i]=1;for(let a=0;a<z.length;a++)for(const t of[z[a]-1,z[a]+1,z[a]-W,z[a]+W])if(v[t]&&!vi[t]){vi[t]=1;z.push(t)}if(z.length>q.length*.03)P.push(z)}
    if(P.length<2)continue;const o=P.map(z=>{const c=quad(z,W);if(c)return[{...c,z}];return stacca(z,W,H).map(r=>({...r,z}))}).flat();if(!o.length)return[];
    return o.map(c=>{const p=c.p.map((a,i)=>{const b=c.p[(i+1)%4],d=c.p[(i+3)%4],u=(x,y)=>{const m=Math.hypot(a[0]-x[0],a[1]-x[1]);return[(a[0]-x[0])/m,(a[1]-x[1])/m]},e=u(b),f=u(d);return[a[0]+(e[0]+f[0])*k,a[1]+(e[1]+f[1])*k]});const A=Math.abs(p.reduce((s,a,i)=>s+a[0]*p[(i+1)%4][1]-p[(i+1)%4][0]*a[1],0))/2;return{p,pieno:c.pieno,area:A}})}
  return[];
}
function quad(q,W){ // involucro convesso, poi il rettangolo inclinato minimo e i lati rifiniti a minimi quadrati
  const by={};for(const i of q){const x=i%W,y=i/W|0;(by[y]||=[x,x]);if(x<by[y][0])by[y][0]=x;if(x>by[y][1])by[y][1]=x;}
  const P=Object.entries(by).flatMap(([y,[a,b]])=>[[a,+y],[b,+y]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=L=>{const h=[];for(const p of L){while(h.length>1&&cr(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p)}h.pop();return h};
  const h=[...half(P),...half([...P].reverse())];let best=null;
  for(let i=0;i<h.length;i++){const a=h[i],b=h[(i+1)%h.length],t=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(t),s=Math.sin(t);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const[x,y]of h){const u=x*c+y*s,v=-x*s+y*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}const A=(u1-u0)*(v1-v0);if(!best||A<best.A)best={A,t,u0,u1,v0,v1};}
  const{t,u0,u1,v0,v1,A}=best,w=u1-u0,l=v1-v0,ra=Math.min(w,l)/Math.max(w,l);if(ra<.55||ra>.85||q.length/A<.86)return null;
  // punti del contorno vicini a ogni lato, lontano dagli angoli tondi
  const c=Math.cos(t),s=Math.sin(t),lati=[[],[],[],[]],bx={};for(const i of q){const x=i%W;(bx[x]||=[1e9,-1]);const y=i/W|0;if(y<bx[x][0])bx[x][0]=y;if(y>bx[x][1])bx[x][1]=y;}
  const E=[...P,...Object.entries(bx).flatMap(([x,[a,b]])=>[[+x,a],[+x,b]])];
  for(const[x,y]of E){const u=x*c+y*s,v=-x*s+y*c,U=(u-u0)/w,V=(v-v0)/l,z=.09;if(V>.14&&V<.86){if(U<z)lati[3].push([v,u]);else if(U>1-z)lati[1].push([v,u])}if(U>.14&&U<.86){if(V<z)lati[0].push([u,v]);else if(V>1-z)lati[2].push([u,v])}}
  const fit=L=>{let I=L;for(let k=0;;k++){const n=I.length;if(n<4)return null;let a=0,b=0,cc=0,d=0;for(const[x,y]of I){a+=x;b+=y;cc+=x*x;d+=x*y}const m=(n*d-a*b)/(n*cc-a*a||1),r=(b-m*a)/n;if(k>3)return[m,r];const e=I.map(([x,y])=>Math.abs(y-m*x-r)),so=[...e].sort((x,y)=>x-y)[n*.8|0]+.35;I=I.filter((_,i)=>e[i]<=so)}};
  const F=lati.map(fit);if(F.some(x=>!x))return null;const X=(o,v)=>{const[a,b]=F[o],[m,r]=F[v];const u=(m*b+r)/(1-m*a);return[u,a*u+b]}; // o: v=a*u+b, v: u=m*v+r
  let p=[X(0,3),X(0,1),X(2,1),X(2,3)].map(([u,v])=>[u*c-v*s,u*s+v*c]);
  // verso: il lato corto in alto
  const D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);if(D(p[0],p[1])>D(p[1],p[2]))p=[p[1],p[2],p[3],p[0]];const up=i=>p[i][1]+p[(i+1)%4][1];if(up(0)>up(2))p=[p[2],p[3],p[0],p[1]];
  return{p,pieno:q.length/A};
}
function ordina(C){ // righe dall'alto, poi da sinistra: l'ordine in cui si legge
  const h=C.map(c=>Math.hypot(c.p[3][0]-c.p[0][0],c.p[3][1]-c.p[0][1])).sort((a,b)=>a-b)[C.length>>1],K=C.map(c=>({...c,x:c.p.reduce((a,b)=>a+b[0],0)/4,y:c.p.reduce((a,b)=>a+b[1],0)/4})).sort((a,b)=>a.y-b.y),R=[];
  for(const c of K){const r=R.find(r=>{const v=r.reduce((a,b)=>Math.abs(b.x-c.x)<Math.abs(a.x-c.x)?b:a);return Math.abs(v.y-c.y)<h*.45});r?r.push(c):R.push([c])}
  return R.flatMap(r=>r.sort((a,b)=>a.x-b.x));
}
function raddrizza(src,p,w=400,h=560){ // omografia inversa con campionamento bilineare
  const M=[],V=[];[[0,0],[w,0],[w,h],[0,h]].forEach(([x,y],i)=>{const[u,v]=p[i];M.push([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]);V.push(u,v)});
  for(let i=0;i<8;i++){let k=i;for(let r=i+1;r<8;r++)if(Math.abs(M[r][i])>Math.abs(M[k][i]))k=r;[M[i],M[k]]=[M[k],M[i]];[V[i],V[k]]=[V[k],V[i]];for(let r=0;r<8;r++)if(r!==i){const q=M[r][i]/M[i][i];for(let c=i;c<8;c++)M[r][c]-=q*M[i][c];V[r]-=q*V[i]}}
  const a=V.map((v,i)=>v/M[i][i]),{data:d,width:W,height:H}=src,o=new ImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const z=a[6]*(x+.5)+a[7]*(y+.5)+1,u=Math.min(Math.max((a[0]*(x+.5)+a[1]*(y+.5)+a[2])/z-.5,0),W-1.01),v=Math.min(Math.max((a[3]*(x+.5)+a[4]*(y+.5)+a[5])/z-.5,0),H-1.01),i=u|0,j=v|0,f=u-i,g=v-j,k=(j*W+i)*4,t=(y*w+x)*4;for(let c=0;c<3;c++)o.data[t+c]=(d[k+c]*(1-f)+d[k+4+c]*f)*(1-g)+(d[k+W*4+c]*(1-f)+d[k+W*4+4+c]*f)*g;o.data[t+3]=255}
  return o;
}
function pulisci(o,dorso){ // toglie la luce storta e la tinta della lampada: la carta torna bianca, la foto non perde i colori
  const{data:d,width:w,height:h}=o,B=20,P=[[],[],[]],all=[];
  for(let y=0;y<h;y+=B)for(let x=0;x<w;x+=B){const v=[];for(let j=y;j<Math.min(h,y+B);j+=3)for(let i=x;i<Math.min(w,x+B);i+=3){const k=(j*w+i)*4;v.push([d[k]+d[k+1]+d[k+2],k])}v.sort((a,b)=>a[0]-b[0]);const k=v[v.length*.7|0][1],r=[d[k],d[k+1],d[k+2]],M=Math.max(...r);all.push({x:x/w,y:y/h,r,l:r[0]+r[1]+r[2],s:(M-Math.min(...r))/(M||1)})}
  // la carta e' il gruppo di blocchi piu' chiari e meno colorati
  const so=[...all].sort((a,b)=>b.l-a.l),top=so[so.length*.06|0].l;let I=all.filter(b=>b.l>top*.55&&b.s<.45);if(dorso||I.length<all.length*.15){const k=250/Math.max(1,top/3);for(let i=0;i<d.length;i+=4)for(let c=0;c<3;c++)d[i+c]=Math.min(255,d[i+c]*Math.min(k,1.9));return o}
  const piano=L=>[0,1,2].map(c=>{const M=[[0,0,0,0],[0,0,0,0],[0,0,0,0]];for(const b of L){const q=[1,b.x,b.y];for(let i=0;i<3;i++){for(let j=0;j<3;j++)M[i][j]+=q[i]*q[j];M[i][3]+=q[i]*b.r[c]}}for(let i=0;i<3;i++){M[i][i]+=1e-6;for(let r=0;r<3;r++)if(r!==i){const f=M[r][i]/M[i][i];for(let j=i;j<4;j++)M[r][j]-=f*M[i][j]}}return M.map((r,i)=>r[3]/r[i])});
  let F=piano(I);for(let k=0;k<4;k++){const J=I.filter(b=>{const e=F.reduce((a,f)=>a+f[0]+f[1]*b.x+f[2]*b.y,0);return b.l>e*.965});if(J.length<12)break;I=J;F=piano(I)}
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4)for(let c=0;c<3;c++){const f=Math.max(25,F[c][0]+F[c][1]*x/w+F[c][2]*y/h),v=d[i+c]/f;d[i+c]=v>=.93?255:Math.max(0,(v-.03)/.9)*255} // un filo di contrasto: il bianco resta bianco
  return o;
}
function nitida(o){ // quanto sono netti i bordi piu' netti: sotto una soglia la foto e' mossa
  const{data:d,width:w,height:h}=o,v=[];for(let y=2;y<h-2;y+=2)for(let x=2;x<w-2;x+=2){const k=(y*w+x)*4,g=Math.abs(d[k+5]-d[k-3])+Math.abs(d[k+w*4+1]-d[k-w*4+1]);if(g>12)v.push(g)}v.sort((a,b)=>b-a);return(v[250]||0)/255;
}
