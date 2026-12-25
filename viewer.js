(()=>{
const panel=document.querySelector('.viewer'),canvas=panel.querySelector('canvas'),image=panel.querySelector('img'),modes=[...panel.querySelectorAll('[data-mode]')];
const reset=panel.querySelector('#reset')
let mode='body',draw=null,loadStarted=false,raf=0,yaw=-.49,pitch=.33,spread=0,cut=false,last
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
function update(){
 image.src='assets/'+mode+'.webp'
 modes.forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode))
 cancelAnimationFrame(raf)
 const initial=[yaw,pitch,spread],target=mode==='inside'?[.07,.11,0]:[-.49,.33,mode==='parts'?1:0];
 cut=mode==='inside'
 const t=performance.now();
 function tick(now){
  const k=reduce.matches||!draw?1:Math.min(1,Math.max(0,(now-t)/650));
  [yaw,pitch,spread]=initial.map((a,i)=>a+(target[i]-a)*k*k*(3-2*k));
  draw?.()
  if(k<1)raf=requestAnimationFrame(tick)
 }
 tick(t)
}
function fallback(){
 draw=null;canvas.hidden=true;image.hidden=false;panel.querySelector('.hint').hidden=true;
 panel.querySelector('.fallback').hidden=false;reset.hidden=true
}
function init(){
 const gl=canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:true})
 if(!gl)throw new Error('WebGL unavailable')
 const program=gl.createProgram()
 function shader(type,src){
  const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
  gl.attachShader(program,s)
 }
 shader(gl.VERTEX_SHADER,`
 attribute vec3 pos,normal;
 uniform vec3 offset;
 uniform vec2 view,scale;
 uniform float roll;
 varying vec3 n;
 varying float y;
 void main(){
 float a=sin(view.x),b=cos(view.x),s=sin(view.y),c=cos(view.y);
 mat3 cam=mat3(b,-a*s,a*c,a,b*s,-b*c,0.,c,s);
 mat3 spin=mat3(cos(roll),sin(roll),0.,-sin(roll),cos(roll),0.,0.,0.,1.);
 vec3 p=spin*(pos/64.)+offset;
 y=p.y;
 vec3 v=cam*(p-vec3(-23.,0.,179.));
 gl_Position=vec4(v.xy*scale,-v.z/500.,1.);
 n=cam*spin*(normal/32000.);
 }`)
 shader(gl.FRAGMENT_SHADER,`
 precision mediump float;
 varying vec3 n;
 varying float y;
 uniform vec3 color;
 uniform float clipping;
 void main(){
 if(y<clipping)discard;
 vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;
 vec3 L=normalize(vec3(-.69,.82,.54));
 vec3 R=reflect(vec3(0.,0.,-1.),N);
 float d=.59+.37*max(dot(N,L),0.)+.13*N.y+.14*N.z;
 float spec=.24*pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),45.);
 float sheen=.09*exp(-abs(R.x+.69)*12.);
 float edge=pow(max(0.,1.-abs(N.z)),3.);
 gl_FragColor=vec4(color*d+spec+sheen+vec3(.15,.24,.29)*edge+vec3(.17,.22,.27)*smoothstep(.88,.99,R.x),1.);
 }`)
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Link failure')
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 const u={};for(const key of ['offset','view','scale','color','clipping','roll'])u[key]=gl.getUniformLocation(program,key)
 const P=gl.getAttribLocation(program,'pos'),N=gl.getAttribLocation(program,'normal')
 gl.enableVertexAttribArray(P);gl.enableVertexAttribArray(N)
 const colors='c2d3dd e6f1f4 249da5 5fc9c3 494ba3 434780 ffa622 153351 264867 0d7776 229789 116863 122b48 05989f 204159 f7971f 168f9c 213a45 566779 a3c156 f3ac42'.split(' ').map(c=>c.match(/../g).map(t=>parseInt(t,16)/255))
 function buf(target,str){
  const b=gl.createBuffer(),data=Uint8Array.from(atob(str),s=>s.charCodeAt(0));
  gl.bindBuffer(target,b);gl.bufferData(target,data,gl.STATIC_DRAW);return b
 }
 const mesh=window.assembly.map(([id,v,f])=>[id,buf(gl.ARRAY_BUFFER,v),buf(gl.ELEMENT_ARRAY_BUFFER,f),atob(f).length/2])
 window.assembly=null
 canvas.hidden=false;image.hidden=true
 draw=()=>{
  const w=canvas.width,h=canvas.height
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  const z=Math.min(h/(398+212*spread),w/(282+140*spread))
  gl.uniform2f(u.scale,2*z/w,2*z/h);gl.uniform2f(u.view,yaw,pitch)
  for(const [k,v,idx,size] of mesh){
   gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,idx)
   gl.vertexAttribPointer(P,3,gl.SHORT,false,12,0);gl.vertexAttribPointer(N,3,gl.SHORT,false,12,6)
   gl.uniform3fv(u.color,colors[k-1])
   gl.uniform1f(u.clipping,cut&&[1,2,3,4,5,6,8,13,14,17,18].includes(k)?0:-500)
   for(let i=0;i<([6,7].includes(k)?2:1);i++){
    const dx=({10:-52,11:-52,20:-52,12:-85,15:62,16:62,21:62}[k]||0)*spread
    const dz=({1:-12,2:32,3:-12,4:32,8:66,9:111,19:88,13:-68,14:-102,17:-42,18:-87,11:34,20:12}[k]||0)*spread
    gl.uniform1f(u.roll,k===7?Math.PI*i:0);gl.uniform3f(u.offset,dx,0,dz+(k===6?19*i:0))
    gl.drawElements(gl.TRIANGLES,size,gl.UNSIGNED_SHORT,0)
   }
  }
 }
 const resize=()=>{
  const dpr=Math.min(devicePixelRatio,2)
  canvas.width=Math.round(canvas.clientWidth*dpr);canvas.height=Math.round(canvas.clientHeight*dpr)
  draw?.()
 }
 new ResizeObserver(resize).observe(canvas.parentElement);resize()
 canvas.onwebglcontextlost=fallback;
 function rotate(x,y){
  cancelAnimationFrame(raf);yaw=(yaw+x)%(Math.PI*2);pitch=Math.min(1.56,Math.max(-1.56,pitch+y));draw?.()
 }
 canvas.onpointerdown=e=>{last=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(last&&canvas.hasPointerCapture(e.pointerId)){rotate((e.clientX-last[0])*.011,(e.clientY-last[1])*.009);last=[e.clientX,e.clientY]}}
 canvas.onlostpointercapture=()=>last=null
 canvas.onkeydown=e=>{const delta={ArrowRight:[.22,0],ArrowLeft:[-.22,0],ArrowUp:[0,.19],ArrowDown:[0,-.19]}[e.key];if(delta){e.preventDefault();rotate(...delta)}}
}
function load(){
 if(loadStarted)return;loadStarted=true
 const script=document.createElement('script');script.src='assets/cad.js'
 script.onload=()=>{try{init()}catch(err){console.warn(err.message);fallback()}}
 script.onerror=fallback;document.head.appendChild(script)
}
modes.forEach(b=>b.onclick=()=>{mode=b.dataset.mode;load();update()})
reset.onclick=()=>{load();update()}
if('IntersectionObserver' in window)new IntersectionObserver(entries=>{if(entries[0].isIntersecting)load()},{rootMargin:'450px'}).observe(panel)
else load()
})()
