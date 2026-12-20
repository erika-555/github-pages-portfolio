const stage=$('#stage'),zoom=$('#zoom'),room=$('#showroom');
const {sin,cos,PI,min,max,abs}=Math,clamp=(x,l,h)=>max(l,min(h,x));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let calm=reduced.matches,listing=false,busy=false;
const mobileLite=matchMedia('(max-width: 800px), (pointer: coarse)').matches;
const resizedCovers=new Set(['infra','ad','flow','seo-cover','hk','zhuanzhuan','model']);
function coverFor(html,sizes,eager=false){
 return html.replace(/<img\b[^>]*>/g,tag=>{
  const source=tag.match(/src="([^"]+\/)?([a-z0-9-]+)\.webp"/i);
  if(source&&resizedCovers.has(source[2])){
   const base=(source[1]||'')+source[2];
   tag=tag.replace(source[0],'src="'+base+'-320.webp" srcset="'+[320,640,960].map(w=>base+'-'+w+'.webp '+w+'w').join(', ')+'" sizes="'+sizes+'"');
  }
  return eager?tag.replace('loading="lazy"','loading="eager"'):tag
 })
}
// Retry transient requests once on the original URL and once with a cache-busting query.
document.addEventListener('error',e=>{
 const img=e.target;if(!(img instanceof HTMLImageElement))return;
 const original=img.dataset.original||img.currentSrc||img.getAttribute('src');
 if(!original||original.startsWith('data:'))return;
 const tries=Number(img.dataset.retries||0);
 if(tries>=2){img.classList.add('asset-error');img.style.opacity='.4';return}
 img.dataset.original=original;img.dataset.retries=String(tries+1);
 img.removeAttribute('srcset');
 setTimeout(()=>{if(img.isConnected&&img.dataset.original===original&&Number(img.dataset.retries)===tries+1){img.src=original.split('?')[0]+'?retry='+Date.now()}},350*(tries+1));
},true);
document.addEventListener('load',e=>{const img=e.target;if(img instanceof HTMLImageElement){delete img.dataset.retries;delete img.dataset.original;img.classList.remove('asset-error');img.style.opacity=''}},true);


const core=$('#core');
const coreImage=core.firstElementChild;
const numbers=i=>String(i+1).padStart(2,'0');
$('#avatar').innerHTML=pic('avatar').replace('loading="lazy"','loading="eager"');
const poses=[
 [-.332,-.136,.39,26,-7,-6,.215],
 [-.165,.32,.54,17,7,5,.235],
 [-.166,-.355,-.36,13,-10,-7,.233],
 [.327,-.143,.12,-22,-6,6,.224],
 [.108,-.356,-.15,-13,-10,6,.238],
 [-.365,.145,-.21,21,7,6,.213],
 [.359,.13,-.23,-22,7,-6,.218],
 [.154,.313,.49,-20,6,-6,.235]
].map(a=>[...a,16/9]);
const planes=[],indexes=[];
data.forEach(([en,cn,brand,outcome,cover],i)=>{
 const card=document.createElement('button');card.className='plane n'+i;
 card.setAttribute('aria-label',[cn,brand,outcome].filter(Boolean).join(' · '));
 card.innerHTML='<div class="surface">'+coverFor(cover,'(max-width:760px) 30vw, 24vw',true)+'</div><span class="label"><i>'+numbers(i)+'</i>'+en+'</span>';
 stage.append(card);planes.push(card);
 const b=document.createElement('button');b.innerHTML='<small>'+numbers(i)+'</small>'+en;b.title=cn;b.onclick=()=>select(i);
 $('#categories').append(b);indexes.push(b);
 const entry=document.createElement('button');entry.className='entry n'+i;
 entry.innerHTML='<small>'+numbers(i)+'</small><div class="thumb">'+coverFor(cover,'(max-width:760px) 30vw, 22vw')+'</div><div><b>'+cn+'</b><p>'+en+'　/　'+brand+'</p></div>'+(outcome?'<strong>'+outcome+'</strong>':'')+icon;
 entry.onclick=()=>openFile(i);$('#entries').append(entry);
});
const tip=document.createElement('div');tip.id='hint';tip.hidden=true;stage.append(tip);
let yaw=0,pitch=0,dx=0,dy=0,drag=null,hover=-1,focus=null,locked=-1,last=0,fly=null,cool=0,skipClick=false;
let W,H,mobile,base,cam;
function size(){
 W=stage.clientWidth;H=stage.clientHeight;mobile=innerWidth<=760;
 base=min(W,H*(mobile?.94:1.59));cam=base*1.13;
 planes.forEach((el,i)=>{
  const w=base*poses[i][6]*(mobile?1.24:1);
  el.style.width=w+'px';el.querySelector('.surface').style.aspectRatio=poses[i][7]
 });
 if(!listing)draw()
}
function highlight(i){
 hover=i;
 if(i>=0){
  const [en,cn,brand,outcome]=data[i];
  tip.innerHTML='<b>'+cn+'</b><span>'+brand+'</span>'+(outcome?'<strong>'+outcome+'</strong>':'')
 }
 tip.hidden=i<0;
 indexes.forEach((b,k)=>b.classList.toggle('active',k===(i<0?locked:i)));
 if(!listing)draw();
}
// World rotation followed by perspective projection. Limit the projected
// bounds of each print so edge-on views remain selectable.
function draw(){
 const coreX=calm?0:sin(pitch)*7,coreY=calm?0:sin(yaw)*12;
 coreImage.style.transform='perspective(620px) rotateX('+coreX+'deg) rotateY('+coreY+'deg)';
 const ca=cos(yaw),sa=sin(yaw),cp=cos(pitch),sp=sin(pitch);
 const spots=poses.map(([x,y,z,ry,rx,rz,width,ratio],i)=>{
  const u=x*ca+z*.42*sa,v=z*.42*ca-x*sa;
  const h=y*cp+v*.82*sp,d=v*cp-y*sp;
  const scale=1/(1-d*.81),zoom=scale*(hover===i?1.1:1);
  const w=width*base*(mobile?1.24:1)*zoom;
  return {x:u*W*scale,y:h*H*scale,z:d,scale:zoom,w,h:w/ratio+20,ry:ry*.66-u*24,rx:rx+h*11,rz}
 });
 // Soft separation keeps the cluster legible as the viewing axis changes.
 for(let n=0;n<7;n++){
  spots.forEach((a,i)=>{
   for(let j=i+1;j<spots.length;j++){
    const b=spots[j],x=a.x-b.x,y=a.y-b.y;
    const l=(a.w+b.w)*.48+6-abs(x),m=(a.h+b.h)*.49+5-abs(y);
    if(l>0&&m>0){
     if(l<m){let step=(x<0?-1:1)*l*.41;a.x+=step;b.x-=step}
     else{let step=(y<0?-1:1)*m*.41;a.y+=step;b.y-=step}
    }
   }
   const X=max(0,(W-a.w)/2-6),Y=max(0,(H-a.h)/2-9);
   a.x=clamp(a.x,-X,X);a.y=clamp(a.y,-Y,Y)
  })
 }
 planes.forEach((el,i)=>{
  const a=spots[i],hot=hover===i;
  const f=fly&&fly.index===i?fly.f:0,g=1-f;
  const z=cam*(1-1/a.scale)*g;
  el.style.transform='translate(-50%,-50%) translate('+a.x*g+'px,'+a.y*g+'px) perspective('+cam+'px) translateZ('+z+'px) rotateY('+a.ry*g+'deg) rotateX('+a.rx*g+'deg) rotateZ('+a.rz*g+'deg) scale('+(1+f*1.18)+')';
  el.style.zIndex=hot||f?75:Math.round(35+32*a.z);
  el.style.opacity=fly&&fly.index!==i?1-fly.f*.94:hover>=0&&!hot?.42:1;
  el.style.filter='brightness('+(hot||f?1.07:clamp(.91+a.z*.36,.71,1))+')';
  if(hot&&!tip.hidden){
   tip.style.left=clamp(W/2+a.x,tip.offsetWidth/2,W-tip.offsetWidth/2)+'px';
   const bottom=H/2+a.y+a.h*.56+12;
   tip.style.top=(bottom+tip.offsetHeight<H?bottom:H/2+a.y-a.h*.57-tip.offsetHeight-8)+'px'
  }
 });
}
function select(i){
 if(busy)return;
 if(locked===i){openFile(i);return}
 const [x,y,z]=poses[i],toYaw=Math.atan2(-x,z*.42),toPitch=Math.atan2(-y,Math.hypot(x,z*.42)*.82);
 const delta=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
 focus={start:performance.now(),a:yaw,b:pitch,u:delta(yaw,toYaw),v:delta(pitch,toPitch),i};
 dx=dy=0;locked=i;highlight(-1);
}
function loop(t){
 const dt=min(36,t-last);last=t;
 if(window.scrollY<innerHeight&&!listing&&!zoom.open&&!drag&&!busy){
  if(focus){
   const q=calm?1:1-(1-clamp((t-focus.start)/800,0,1))**3;
   yaw=focus.a+focus.u*q;pitch=focus.b+focus.v*q;draw();
   if(q===1){const i=focus.i;focus=null;highlight(i)}
  }else if(!calm&&hover<0&&locked<0&&t>cool&&( !mobileLite || Math.abs(dx)+Math.abs(dy)>.00005)){
   yaw+=(dx+.000044)*dt;pitch+=dy*dt;dx*=Math.exp(-dt/190);dy*=Math.exp(-dt/190);draw()
  }
 }
 requestAnimationFrame(loop)
}
planes.forEach((el,i)=>{
 el.onclick=e=>{if(!busy&&(!skipClick||!e.detail))openFile(i)};
 el.onpointerenter=e=>{if(e.pointerType==='mouse'&&!drag&&!focus&&!busy&&performance.now()>cool)highlight(i)};
 el.onpointerleave=()=>{if(!drag&&!busy&&!focus&&hover===i)highlight(-1)};
 el.onfocus=()=>{if(el.matches(':focus-visible')&&!busy)highlight(i)};
 el.onblur=()=>{if(!busy)highlight(-1)};
});
stage.ondragstart=()=>false;
stage.onpointerdown=e=>{
 if(busy||drag||e.button!==0)return;
 skipClick=false;drag={x:e.clientX,y:e.clientY,id:e.pointerId,time:e.timeStamp};dx=dy=0;
};
window.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const x=e.clientX-drag.x,y=e.clientY-drag.y;
 if(!skipClick&&Math.hypot(x,y)<6)return;
 if(!skipClick){stage.setPointerCapture(e.pointerId);skipClick=true;locked=-1;focus=null;highlight(-1)}
 const k=PI*2/(base*.79),dt=max(12,e.timeStamp-drag.time);
 yaw+=x*k;pitch+=y*k;dx=clamp(x*k/dt,-.004,.004);dy=clamp(y*k/dt,-.004,.004);
 Object.assign(drag,{x:e.clientX,y:e.clientY,time:e.timeStamp});draw()
});
for(const name of ['pointercancel','pointerup'])window.addEventListener(name,e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(e.timeStamp-drag.time>80||calm)dx=dy=0;
 if(skipClick)cool=performance.now()+80;
 drag=null
});
stage.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return;
 e.preventDefault();focus=null;locked=-1;highlight(-1);
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')yaw+=e.key==='ArrowRight'?.17:-.17;
 else pitch+=e.key==='ArrowUp'?-.17:.17;draw()
};
$('#reset').onclick=()=>{if(busy)return;focus=null;locked=-1;dx=dy=yaw=pitch=0;cool=performance.now()+1500;highlight(-1)};
function sync(){document.body.classList.toggle('still',calm);$('#motion').setAttribute('aria-pressed',calm);if(calm)coreImage.style.transform='none'}
$('#motion').onclick=()=>{calm=!calm;sync()};
reduced.onchange=()=>{calm=reduced.matches;sync()};
window.addEventListener('resize',()=>{if(!listing)size()});sync();size();requestAnimationFrame(loop)

const albums={
 architecture:{label:'空间设计',files:['model','city','blocks','park','court','ramp','glass','garden']},
 photography:{label:'影像记录',files:['21','23','24','26','meadow'],filters:['contrast(1.09) saturate(.86) brightness(1.09)','contrast(1.1) saturate(.82) brightness(1.04)','contrast(1.12) saturate(.89) brightness(1.04)','contrast(1.16) saturate(.78)','none']},
 ads:{label:'海外投放视频截图',files:Array.from({length:7},(_,i)=>'slide-ad-'+i),ratio:5/3,width:.26,start:3},
 brand:{label:'香港金融科技周及白皮书',files:['panel','visitor','mascot','whitepaper'].map(id=>'slide-brand-'+id),ratio:2/3,width:.63}
};
function book(key){
 return `<div class="album album-${key}" data-album="${key}" role="group" aria-label="${albums[key].label}"><div class="pages" tabindex="0" aria-label="横向滑动或按方向键切换"><canvas></canvas><img alt="当前展板" hidden></div><output></output><div class="controls"><button aria-label="上一张">←</button><button aria-label="下一张">→</button></div></div>`
}
function enlarge(src,filter='none'){
 const image=$('#zoom img');image.style.filter=filter;image.src=src;zoom.showModal()
}
// The strip mesh has 48 columns. Each column follows the tangent of a curved sheet.
function foldRenderer(canvas,refresh,ratio,width){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
 if(!gl)return null;
 const program=gl.createProgram();
 function shader(type,source){
  const object=gl.createShader(type);gl.shaderSource(object,source);gl.compileShader(object);
  if(!gl.getShaderParameter(object,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(object));
  gl.attachShader(program,object)
 }
 shader(gl.VERTEX_SHADER,`attribute vec2 uv; varying vec2 st;varying float shade;uniform vec4 pose;uniform float bend,aspect;uniform mediump float ratio;
 void main(){st=uv;float x=uv.x-.5;float localX=x*sincosPlaceholder;
 float localZ=bend*x*x;float c=cos(pose.y),s=sin(pose.y);
 float z=pose.z-localX*s+localZ*c;float w=2.5-z;
 gl_Position=vec4((pose.x+localX*c+localZ*s)*pose.w,(.5-uv.y)*ratio*aspect*pose.w,0.,w);
 shade=1.-.18*abs(sin(pose.y+bend*x));}`.replace('sincosPlaceholder','(1.-.15*bend*bend*x*x)'));
 shader(gl.FRAGMENT_SHADER,`precision mediump float;varying vec2 st;varying float shade;uniform sampler2D tex;uniform vec2 fit;uniform mediump float ratio;
 void main(){vec2 corner=max(abs(st-.5)-vec2(.496,.493),0.);
 if(length(corner*vec2(1.,ratio))>.004)discard;
 vec2 uv=(st-.5)/fit+.5;vec3 rgb=vec3(.12,.15,.19);
 if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.))))rgb=texture2D(tex,uv).rgb;
 gl_FragColor=vec4(rgb*shade,1.);}`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('WebGL program');gl.useProgram(program);
 const coords=[];for(let i=0;i<=48;i++)coords.push(i/48,0,i/48,1);
 const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(coords),gl.STATIC_DRAW);
 const uv=gl.getAttribLocation(program,'uv');gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,0,0);
 const loc=Object.fromEntries(['pose','aspect','bend','fit','ratio'].map(u=>[u,gl.getUniformLocation(program,u)]));
 const textures=new Map();
 return (poses,files,filters,current)=>{
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,1.6);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
  gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(loc.aspect,w/h);gl.uniform1f(loc.ratio,ratio);
  for(const p of poses){
   const id=files[p.i];
   if(!textures.has(id)){
    textures.set(id,null);const image=new Image();
    image.onload=()=>{
     const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
     for(const param of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,param,gl.CLAMP_TO_EDGE);
     gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     let source=image;
     if(filters){source=document.createElement('canvas');source.width=image.width;source.height=image.height;const c=source.getContext('2d');c.filter=filters[p.i];c.drawImage(image,0,0)}
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,source);
     textures.set(id,{tex,ratio:image.width/image.height});refresh()
    };image.onerror=()=>{textures.delete(id)};image.src=embedded[id+'.webp']
   }
   const t=textures.get(id);if(!t)continue;
   gl.bindTexture(gl.TEXTURE_2D,t.tex);gl.uniform2f(loc.fit,Math.min(1,t.ratio*ratio),Math.min(1,1/(ratio*t.ratio)));
   gl.uniform4f(loc.pose,p.x,p.angle,p.z,4.1*width);gl.uniform1f(loc.bend,p.bend);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,coords.length/2)
  }
  return !!textures.get(files[current]);
 }
}
function bindBook(el){
 const key=el.dataset.album,{files,filters,ratio=9/16,width=1,start=0}=albums[key],n=files.length,pages=el.querySelector('.pages'),canvas=pages.querySelector('canvas'),buttons=el.querySelectorAll('button');
 const fallback=pages.querySelector('img');let currentAsset='',render,visible=false,frame=0,pos=start,target=start,intro=0,pointer=0,look=0,drag=null,velocity=0,last=0,hover=false;
 const mod=i=>(i%n+n)%n;
 function refresh(){if(visible&&!frame)frame=requestAnimationFrame(tick)}
 function tick(t){
  frame=0;if(!visible)return;
  const dt=Math.min(40,t-last||16);last=t;
  const easing=calm?1:1-Math.exp(-dt/(drag?28:114));
  pos+=(target-pos)*easing;look+=(pointer-look)*easing;intro=calm?1:Math.min(1,intro+dt/640);
  const spread=1-(1-intro)**3,index=Math.round(pos);
  const range=key==='ads'?(innerWidth<700?2:3):key==='architecture'&&innerWidth>=700?2:1,poses=[];
  for(let step=-range;step<=range;step++){
   const d=index+step-pos,r=Math.abs(d),sign=Math.sign(d),near=Math.max(0,1-r);
   poses.push({i:mod(index+step),x:(key==='ads'?d*.56:sign*(.52*Math.min(1,r)+.09*Math.max(0,r-1)))*spread,
    angle:-sign*Math.min(1.43,r*(key==='ads'?.39:1.14))*spread+(1-spread)*.93+look*.09,
    z:-.32*r+(hover?.055:0)*near,bend:sign*Math.min(.85,r*.72)+look*.13})
  }
  poses.sort((a,b)=>a.z-b.z);
  const current=mod(index),source=embedded[files[current]+'.webp'];
  if(currentAsset!==source){
   currentAsset=source;delete fallback.dataset.retries;delete fallback.dataset.original;
   fallback.style.opacity='';fallback.src=source;fallback.style.filter=filters?filters[current]:'none';
  }
  let drawn=false;
  if(render){try{drawn=render(poses,files,filters,current)}catch(_){render=null}}
  fallback.hidden=false;fallback.style.visibility=drawn?'hidden':'visible';
  canvas.style.visibility=drawn?'visible':'hidden';
  el.querySelector('output').textContent=numbers(mod(index))+' / '+numbers(n-1);
  if(intro<1||Math.abs(pos-target)>.0004||Math.abs(look-pointer)>.001)refresh()
 }
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting&&!!el.closest('.expanded');
  if(visible&&render===undefined){
   canvas.style.position='absolute';canvas.style.inset='0';canvas.style.visibility='hidden';
   fallback.hidden=false;fallback.style.display='block';fallback.decoding='async';
   fallback.loading='eager';fallback.style.visibility='visible';
   try{render=mobileLite?null:foldRenderer(canvas,refresh,ratio,width)}catch(_){render=null}
  }
  refresh()
 }).observe(pages);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();render=null;refresh()});
 new ResizeObserver(refresh).observe(pages);
 function step(dir){target=Math.round(target)+dir;refresh()}
 buttons[0].onclick=()=>step(-1);buttons[1].onclick=()=>step(1);
 pages.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}};
 let wheelEnd;
 pages.addEventListener('wheel',e=>{
  if(e.ctrlKey||(!e.shiftKey&&abs(e.deltaX)<=abs(e.deltaY)))return;
  e.preventDefault();
  const delta=e.deltaX||e.deltaY, units=e.deltaMode===1?16:e.deltaMode===2?pages.clientWidth:1;
  target+=clamp(delta*units/(pages.clientWidth*.38),-.85,.85);
  clearTimeout(wheelEnd);
  wheelEnd=setTimeout(()=>{target=Math.round(target);refresh()},120);
  refresh()
 },{passive:false});
 pages.onpointerdown=e=>{if(e.button)return;drag={x:e.clientX,start:pos,time:e.timeStamp,previous:e.clientX};velocity=0;pages.setPointerCapture(e.pointerId)};
 pages.onpointermove=e=>{const w=pages.clientWidth;pointer=calm?0:2*(e.clientX-pages.getBoundingClientRect().left)/w-1;hover=true;
 if(drag){target=drag.start+(drag.x-e.clientX)/(w*.4);velocity=(drag.previous-e.clientX)/Math.max(12,e.timeStamp-drag.time)/(w*.4);drag.previous=e.clientX;drag.time=e.timeStamp}refresh()};
 pages.onpointerleave=()=>{hover=false;pointer=0;refresh()};
 pages.onpointerup=e=>{if(!drag)return;const moved=drag.x-e.clientX;drag=null;
 if(Math.abs(moved)>=7)target=Math.round(target+clamp(velocity*115,-1,1));refresh()};
 pages.onpointercancel=()=>{drag=null;target=Math.round(pos);refresh()}
}
zoom.onclick=()=>zoom.close();
function boardPic(id,alt=''){
 const html=pic(id,alt);
 return resizedCovers.has(id)?coverFor(html,'(max-width:760px) 55vw, 30vw'):html
}
function tile(id,alt='查看大图'){return '<button class="enlarge" data-full="'+embedded[id+'.webp']+'" aria-label="'+alt+'">'+boardPic(id,alt)+'</button>'}
document.addEventListener('click',e=>{const btn=e.target.closest('.enlarge');if(btn)enlarge(btn.dataset.full||btn.querySelector('img').src)});
function board(top){
 const handle=top?'Top_nod':'AnvitaFlow',ids=top?['perps','agent','signal','market','gold','axil','trial','ad','anniversary']:['flow','robot','network'];
 return '<div class="board '+(top?'top':'flow')+'"><div class="gridWall">'+ids.map(id=>tile(id)).join('')+'</div><div class="phone">'+tile(top?'top':'account',handle)+'<div>'+(top?ids.slice(0,6):[...ids,'plaza']).map(id=>boardPic(id,id==='plaza'?'TopNod Signal Plaza':'')).join('')+'</div></div><a class="handle" href="https://x.com/'+handle+'" target="_blank" rel="noopener">@'+handle+'</a></div>'
}
function textFor(i){
 if(i===7)return '<div class="albumPair">'+book('architecture')+book('photography')+'</div>';
 const [,,,,,title,sub,body]=data[i];
 const extra=[
 '',
 book('ads'),
 '<div class="boards">'+board(false)+board(true)+'</div>',
 '',
 book('brand')
 ][i]||'';
 return '<div class="story"><h3>'+title+'</h3><p class="sub">'+sub+'</p>'+body+extra+'</div>'
}
const walk=$('#walk');
walk.innerHTML='<nav class="toc" aria-label="项目目录"><button id="toTop">↑ 空间展厅</button>'+data.map(([en],i)=>'<button data-go="'+i+'">'+numbers(i)+'　'+en+'</button>').join('')+'</nav><div class="sequence"></div>';
const articles=data.map(([en,title,brand,outcome,cover],i)=>{
 const row=document.createElement('article');row.id='work'+i;
 row.innerHTML='<button class="spread" aria-expanded="false" aria-controls="detail'+i+'"><div><small>'+numbers(i)+' / '+en+'</small><h2>'+title+' <i>＋</i></h2><p>'+brand+'</p>'+(outcome?'<strong>'+outcome+'</strong>':'')+'</div>'+coverFor(cover,'(max-width:760px) 90vw, 38vw')+'</button><div id="detail'+i+'" class="reveal" inert><div><section></section></div></div>';
 $('.sequence').append(row);row.firstChild.onclick=()=>openFile(i,true);return row
});

let scrolling=0;
function stopScroll(){cancelAnimationFrame(scrolling)}
for(const name of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(name,stopScroll,{passive:true});
function scrollToNode(el){
 const offset=innerWidth<801&&el.tagName==='ARTICLE'?56:0;
 stopScroll();
 const y=scrollY,dist=el.getBoundingClientRect().top-offset,start=performance.now();
 const duration=clamp(310+abs(dist)*.055,320,610);
 if(calm||abs(dist)<12){window.scrollTo(0,y+dist);return}
 function tick(t){
  const u=clamp((t-start)/duration,0,1);
  window.scrollTo(0,y+dist*(1-(1-u)**3));
  if(u<1)scrolling=requestAnimationFrame(tick)
 }
 scrolling=requestAnimationFrame(tick)
}
function openFile(i,toggle=false){
 focus=null;dx=dy=0;highlight(-1);
 const row=articles[i],btn=row.firstChild,expanded=!(toggle&&row.classList.contains('expanded'));
 if(expanded&&!row.dataset.mounted){
  const section=row.querySelector('.reveal section');
  section.innerHTML=textFor(i)+'<button class="closeRow">收起 ↑</button>';
  row.dataset.mounted='1';section.querySelector('.closeRow').onclick=()=>openFile(i,true);
  section.querySelectorAll('.album').forEach(bindBook);
 }
 row.classList.toggle('expanded',expanded);row.lastChild.inert=!expanded;
 if(expanded){
  // The mobile browser may defer images inside the expanding grid. Explicitly
  // request images in this active detail rather than every closed project.
  row.querySelectorAll('.board img').forEach(img=>{img.loading='eager';img.fetchPriority='low'});
 }
 btn.setAttribute('aria-expanded',expanded);btn.querySelector('i').textContent=expanded?'−':'＋';

 btn.focus({preventScroll:true});scrollToNode(row)
}
const toc=walk.querySelector('.toc');
const tocLinks=[...toc.querySelectorAll('[data-go]')];
tocLinks.forEach((b,i)=>b.onclick=()=>openFile(i));
let currentIndex=-1,tocFrame=0;
function syncToc(){
 tocFrame=0;
 const line=innerHeight*.27;
 let index=-1;
 if(walk.getBoundingClientRect().top<=line&&walk.getBoundingClientRect().bottom>line){
  index=0;
  for(let i=1;i<articles.length;i++){
   if(articles[i].getBoundingClientRect().top>line)break;
   index=i;
  }
 }
 if(index===currentIndex)return;
 currentIndex=index;
 tocLinks.forEach((link,i)=>{
  link.classList.toggle('active',i===index);
  if(i===index)link.setAttribute('aria-current','location');
  else link.removeAttribute('aria-current');
 });
 if(index>=0&&innerWidth<=800){
  const link=tocLinks[index],left=toc.scrollLeft+link.getBoundingClientRect().left-toc.getBoundingClientRect().left-(toc.clientWidth-link.offsetWidth)/2;
  toc.scrollTo({left,behavior:calm?'instant':'smooth'});
 }
}
function scheduleToc(){if(!tocFrame)tocFrame=requestAnimationFrame(syncToc)}
window.addEventListener('scroll',scheduleToc,{passive:true});
window.addEventListener('resize',scheduleToc);
new ResizeObserver(scheduleToc).observe(walk);
scheduleToc();
function mode(list){
 stopScroll();
 listing=list;room.hidden=list;$('#catalog').hidden=!list;
 $('#space').setAttribute('aria-pressed',!list);$('#rows').setAttribute('aria-pressed',list);
 window.scrollTo(0,0);if(!list){highlight(-1);size()}
}
$('#rows').onclick=()=>mode(true);
$('#space').onclick=$('#toTop').onclick=$('#up').onclick=()=>mode(false);
$('#photo').src=embedded['portrait.webp'];$('#cvText').innerHTML=cv;
document.querySelectorAll('[data-info]').forEach(b=>b.onclick=()=>{
 const type=b.dataset.info;
 if(type==='resume')$('#cv').open=true;
 scrollToNode(type==='resume'?$('#cv'):$('#about'));
 if(type==='contact')$('#mail').focus({preventScroll:true})
});

const home=document.createElement('button');home.id='home';home.title='返回顶部';home.setAttribute('aria-label','一键返回顶部');home.innerHTML='↑';document.body.append(home);
home.onclick=()=>{stopScroll();window.scrollTo(0,0)};
function toggleHome(){home.hidden=scrollY<innerHeight*.45}
window.addEventListener('scroll',toggleHome,{passive:true});toggleHome();
