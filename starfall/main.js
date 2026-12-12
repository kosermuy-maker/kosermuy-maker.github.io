import * as T from 'three'
const scene=new T.Scene(), cam=new T.PerspectiveCamera(40,1,.07,500)
const renderer=new T.WebGLRenderer({antialias:true,canvas:document.querySelector('canvas')})
const V=T.Vector3, whale=new T.Group()
scene.add(whale)
let quality=2450000,aspect, zoom=1, yaw=0, lift=0, clock=0, start=-100, last=0, dist=18
function resize(){
 aspect=innerWidth/innerHeight
 cam.aspect=aspect
 cam.fov=2*Math.atan(.37*Math.max(1,1.31/aspect))*180/Math.PI
 cam.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(quality/innerWidth/innerHeight)))
 renderer.setSize(innerWidth,innerHeight)
}
resize()
addEventListener('resize',resize)
const loader=new T.TextureLoader()
function tex(src){
 let t=loader.load(src)
 t.wrapS=T.RepeatWrapping
 if(src.endsWith('.png'))t.wrapT=T.RepeatWrapping
 return {value:t}
}
const U={sky:tex('sky.jpg'),noiseTex:tex('noise.png'),time:{value:0},pulse:{value:0},beam:{value:0},basis:{value:new T.Matrix3()},extent:{value:new T.Vector2()},ratio:{value:1}}
const shared=`
uniform sampler2D sky,noiseTex;
uniform float time,pulse,beam,ratio;
float n(vec2 p){return texture2D(noiseTex,p/512.).r;}
float fb(vec2 p){return .5*n(p)+.25*n(p*2.07)+.125*n(p*4.19)+.08*n(p*8.41)+.045*n(p*16.81);}
`
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:U,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 v; void main(){v=position.xy;gl_Position=vec4(v,0.,1.);}`,
 fragmentShader:shared+`
 varying vec2 v;
 uniform mat3 basis;
 uniform vec2 extent;
 vec3 moon; float lunar;
 vec3 air(vec3 d){
 vec2 uv=vec2(.5+atan(d.x,-d.z)/6.283185,asin(clamp(d.y,0.,1.))*.63662);
 vec3 c=texture2D(sky,uv).rgb;
 vec3 delta=d-moon; delta.y*=1.+max(0.,extent.y-.37)*.31;float r=length(delta)/lunar;
 c+=vec3(.96,.63,.37)*(.27*exp(-abs(r-1.)*3.)+.19*exp(-r*r*.41));
 c+=vec3(.78,.8,1.)*.16*exp(-abs(r-1.)*27.);
 if(r<1.01){
 vec2 m=(d.xy-moon.xy)*51.;
 float f=fb(m+fb(m*2.)*2.);
 vec3 disc=mix(vec3(1.,.96,.83),vec3(.83,.52,.37),smoothstep(.43,.78,f)*.64);
 disc+=.13*(1.-smoothstep(.0,.07,1.-r));
 c=mix(c,disc,1.-smoothstep(.992,1.005,r));
 }
 return c;
 }
 vec2 wave(vec2 p){return texture2D(noiseTex,p/512.).gb-.5;}
 void main(){
 float phone=smoothstep(.0,.63,extent.y-.37); moon=normalize(vec3(.226-.08*phone,.32+.34*phone,-1.));lunar=.126+.065*phone;
 vec3 d=normalize(basis*vec3(v*extent,-1.));
 vec3 c;
 if(d.y>=0.)c=air(d);
 else{
 float t=time*.52;
 float D=-cameraPosition.y/d.y;
 vec3 wp=cameraPosition+d*D;
 vec2 p=wp.xz*vec2(.55,1.55);
 vec2 w=wave(p*.57+t*.23)*.48+wave(p*1.68-t*.52)*.37+wave(p*4.83+t)*.28+wave(p*12.3-t*1.3)*.18+wave(p*30.+t*2.1)*.12;
 vec3 normal=normalize(vec3(.31*w.x,1.,.56*w.y));
 vec3 r=reflect(d,normal);
 r.y=abs(r.y);
 float gl=length(r-moon);
 c=air(r)*vec3(.27,.46,.6)*(.52+.48*exp(5.*d.y));
 c+=vec3(.99,.62,.35)*(.8*exp(-gl*6.)+1.3*exp(-gl*gl*89.))*smoothstep(-.05,.19,r.y);
 c+=vec3(.01,.045,.105);
 float zone=exp(-.012*dot(wp.xz,wp.xz));
 float spark=smoothstep(.13,.34,w.y+.15*w.x);
 float ring=exp(-abs(length(wp.xz)-beam)*1.3)*pulse;
 c+=vec3(.01,.76,1.)*(1.6*zone*(.19+.14*sin(time*1.36)+.72*pulse)+ring*1.6+pulse*.39+.08)*(spark*2.3+.16);
 c=mix(c,vec3(.96,.63,.58),.84*exp(-abs(d.y)*104.));
 }
 c*=1.-.31*dot(v,v);
 c+=.016*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5);
 gl_FragColor=vec4(c,1.);
 }`}))
bg.frustumCulled=false
bg.renderOrder=-100
scene.add(bg)
const deform=`
vec3 swim(vec3 p,float fin){
 float a=smoothstep(-1.8,7.5,p.x);
 float cycle=time*1.36-.32*min(p.x,6.2);
 float bend=sin(cycle)*(.16+a*1.23);
 float z=p.z;
 p.y+=bend+fin*abs(z)*.16*sin(time*1.36-1.9)+a*z*(.57+.105*cos(cycle));
 p.z+=a*.54*sin(cycle+.7);
 return p;
}`
const surface=new T.ShaderMaterial({
 uniforms:U,side:T.DoubleSide,
 vertexShader:shared+deform+`
 attribute float kind;
 varying vec3 local,wn,world;
 varying vec2 st;
 varying float k;
 void main(){
 local=position;k=kind;st=uv;
 float f=step(.5,k)*(1.-step(1.5,k));
 vec3 p=swim(local,f);
 vec3 a=normalize(cross(normal,abs(normal.x)<.95?vec3(1,0,0):vec3(0,1,0)));
 vec3 b=cross(normal,a);
 wn=mat3(modelMatrix)*normalize(cross(swim(local+.012*a,f)-p,swim(local+.012*b,f)-p));
 world=(modelMatrix*vec4(p,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
 fragmentShader:shared+`
 varying vec3 local,wn,world;
 varying vec2 st;
 varying float k;
 float dots(vec2 p,float size){
 vec2 id=floor(p);
 vec3 seed=texture2D(noiseTex,(id+.5)/512.).rgb;
 float d=length(fract(p)-.25-.5*seed.xy);
 return (1.-smoothstep(.0,size*seed.z+.014,d))*seed.z;
 }
 void main(){
 vec3 N=normalize(wn),V=normalize(cameraPosition-world);
 if(dot(N,V)<0.)N=-N;
 float rim=1.-max(0.,dot(N,V));
 vec2 q=st*vec2(13.,9.);
 float f=fb(q*2.4),fine=fb(q*14.);
 float light=max(0.,dot(N,normalize(vec3(.3,.8,-.64))));
 vec3 blue=vec3(.011,.041,.105)+vec3(.04,.23,.35)*(f*.71+light*.9)+.06*(fine-.5);
 float s=abs(st.y-.5)*2.;
 float jaw=.46+.12*smoothstep(-6.8,-3.5,local.x)-.035*sin(local.x);
 float belly=smoothstep(jaw-.01,jaw+.012,s)*(1.-smoothstep(-2.,2.6,local.x));
 float line=exp(-abs(s-jaw)*142.)*(1.-smoothstep(-4.,-2.,local.x));
 if(k<.5){
 float rib=cos(157.*(s-jaw)/(1.-jaw)+.06*f);
 vec3 pale=mix(vec3(.095,.29,.41),vec3(.66,.86,.91),.25+rim*.55+light*.23+.2*f);
 pale*=.92+.085*rib-.24*pow(.5-.5*rib,5.);
 blue=mix(blue,pale,belly);
 blue*=1.-.91*line;
 }else{
 belly=0.;
 blue+=vec3(.07,.31,.37)*smoothstep(.5,1.,st.x);
 }
 float stripe=sin(31.*s+local.x*1.45+sin(local.x*1.7)+f*1.8);
 float spots=dots(q*2.9,.29)*smoothstep(-.4,.9,stripe)+dots(q*8.,.26)*smoothstep(.28,.67,f)+dots(q*15.,.19)*.72;
 vec3 cyan=vec3(.21,.95,1.);
 float flash=pow(max(0.,cos(1.22*local.x-3.*time)),8.);
 blue+=cyan*(.71+flash*1.1+pulse)*spots*(1.-belly*.85);
 blue+=cyan*pow(max(0.,stripe),20.)*.15*f*(1.-belly);
 blue+=vec3(.055,.53,.86)*pow(rim,2.)*(.58+f+pulse);
 blue+=vec3(1.,.81,.6)*pow(rim,4.)*(.55+1.4*light);
 blue+=vec3(.71,.48,.39)*pow(light,4.);
 if(k>3.5)blue=vec3(.003,.016,.034)+vec3(.6,.87,1.)*pow(rim,3.);
 if(k>4.5)blue=vec3(1.,.86,.5);
 gl_FragColor=vec4(blue,1.);
 }`})
function mesh(g,k){
 const a=new Float32Array(g.attributes.position.count).fill(k)
 g.setAttribute('kind',new T.BufferAttribute(a,1))
 g.computeVertexNormals()
 whale.add(new T.Mesh(g,surface))
}
function shell(nodes,fn,k,steps=84,N=48){
 let curve=new T.CatmullRomCurve3(nodes.map(p=>new V(...p))),verts=[],indices=[],uv=[]
 for(let i=0;i<=steps;i++){
 let u=i/steps,p=curve.getPoint(u)
 for(let j=0;j<=N;j++){
 let a=(j/N-.5)*Math.PI*2
 verts.push(...fn(p,Math.cos(a),Math.sin(a),u))
 uv.push(u,j/N)
 let l=i*(N+1)+j
 if(i*j)indices.push(l-N-2,l-1,l,l-N-2,l,l-N-1)
 }}
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 mesh(g,k)
}
shell([[-6.9,.001,.19],[-6.77,.42,.13],[-6.29,.82,.07],[-5.42,1.16,0],[-3.7,1.53,0],[-2.1,1.61,.04],[-.55,1.42,.13],[1.45,1.07,.14],[3.7,.63,0],[5.9,.29,-.08],[6.68,.18,0],[6.95,0,0]],({x,y,z},c,s)=>[x,z+c*y,s*y*(.85+.48*Math.exp(-((x+6)**2)/2))],0,166,112)
for(const sign of [-1,1]){
 shell([[0,.31,6.52],[.55,.75,6.56],[1.31,.78,6.76],[2.16,.59,7.13],[2.9,.32,7.77],[3.47,0,8.54]],({x,y,z},c,s)=>[z+s*y,-.04+y*.26*c+.038*x*x,sign*x],2)
 shell([[0,.34,-2.92],[.49,.65,-2.58],[1.34,.66,-1.86],[2.24,.47,-.87],[3,.29,.27],[3.47,0,1.27]],({x,y,z},c,s)=>[z+y*s,-.42-x*.76+.22*c*y+.36*s*y+.027*x*x,sign*(.91+x)],1)
 function orb(x,y,z,r,k){mesh(new T.SphereGeometry(r,28,16).scale(1,.84,.55).translate(x,y,z*sign),k)}
 orb(-4.14,-.27,1.263,.171,4)
 orb(-4.16,-.25,1.349,.051,5)
}
shell([[0,.68,1.65],[.31,.52,1.79],[.58,.29,2.02],[.76,0,2.39]],({x,y,z},c,s)=>[z+s*y,.94+x,c*y*.27],3)
function particles(count,trail){
 let points=new T.BufferGeometry()
 let data=Float32Array.from({length:count*3},()=>Math.random())
 points.setAttribute('position',new T.BufferAttribute(data,3))
 let obj=new T.Points(points,new T.ShaderMaterial({uniforms:U,blending:T.AdditiveBlending,transparent:true,depthWrite:false,
 vertexShader:shared+deform+`
 varying vec3 col;
 varying float size;
 void main(){
 vec3 r=position;
 vec3 p;
 float phase=time*.12+r.x*230.;
 float blink=.56+.44*sin(phase*12.);
 if(${trail?'true':'false'}){
 float u=fract(r.x+time*.058);
 p=vec3(-4.+u*19.,(r.y-.5)*(3.5+u*u*5.),(r.z-.5)*4.);
 p.y+=sin(u*6.+r.z*3.+time*.87)*.6;
 p.y+=r.z>.5?-.7:.2;
 p=mix(swim(p,0.),p, smoothstep(4.,12.,p.x));
 col=mix(vec3(.04,.56,1.),vec3(.74,1.,1.),r.y)*sin(u*3.14159)*blink;
 }else{
 p=vec3((r.x-.5)*51.,r.y*r.y*16.,r.z*36.-20.);
 p.y+=.44*sin(phase)+pulse*r.x*2.;
 p.x+=sin(time*.19+r.z*90.);
 col=mix(vec3(.15,.67,1.),vec3(1.,.62,.24),step(.74,r.x*13.-floor(r.x*13.)))*blink;
 }
 vec4 mv=modelViewMatrix*vec4(p,1.);
 col*=smoothstep(1.,6.,-mv.z);
 size=ratio*(1.5+pow(r.z,6.)*9.+4.*blink)*clamp(14./-mv.z,.46,3.);
 gl_PointSize=size;
 gl_Position=projectionMatrix*mv;
 }`,
 fragmentShader:`varying vec3 col;varying float size;
 void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p);
 float g=.28*exp(-4.*d*d)+exp(-44.*d*d);
 if(size>8.)g+=.36*exp(-abs(p.x*p.y)*85.)*max(0.,1.-d);
 gl_FragColor=vec4(col*g,1.);
 }`}))
 obj.frustumCulled=false
 ;(trail?whale:scene).add(obj)
}
particles(2800,true)
particles(1550,false)
// Meteors cross the celestial sphere at staggered intervals.
for(let i=0;i<5;i++){
 const g=new T.PlaneGeometry(1,1)
 const mat=new T.ShaderMaterial({
 uniforms:{...U,seed:{value:i}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float time,seed,pulse;
 varying vec2 coord; varying float lum;
 void main(){
 float f=fract(time*.127+seed*.372+.12);
 float a=min(1.,f*3.);
 lum=sin(3.14159*a);
 float dir=mod(seed,2.)>.5?1.:-1.;
 vec3 c=vec3(dir*(.14+.13*seed-.37*a),.57+.1*sin(seed*8.)-.24*a,-1.);
 coord=uv;
 c.xy+=vec2(dir*position.x*.165,position.x*.107+position.y*.007);
 gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+90.*c,1.);
 }`,
 fragmentShader:`varying vec2 coord;varying float lum;
 void main(){
 float y=abs(coord.y-.5);
 float v=exp(-y*14.)*pow(1.-coord.x,2.)+exp(-length(vec2(coord.x*24.,y))*6.);
 gl_FragColor=vec4(vec3(.67,.86,1.)*v*lum,1.);
 }`})
 let obj=new T.Mesh(g,mat)
 obj.frustumCulled=false;scene.add(obj)
}
let audio,master,on=false
const sound=document.querySelector('#sound'),call=document.querySelector('#call')
function tone(freq,peak,length,to,delay=0){
 let osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay
 osc.frequency.setValueAtTime(freq,t)
 osc.frequency.exponentialRampToValueAtTime(to,t+length*.65)
 osc.frequency.exponentialRampToValueAtTime(to*.78,t+length)
 gain.gain.setValueAtTime(0,t)
 gain.gain.linearRampToValueAtTime(peak,t+length*.23)
 gain.gain.exponentialRampToValueAtTime(.0001,t+length)
 osc.connect(gain).connect(master)
 osc.start(t);osc.stop(t+length)
}
function chord(){
 if(!on)return
 ;[55,82.41,110,164.81,220,329.63].forEach((v,i)=>tone(v,.066,12,v*1.002,i*.47))
}
sound.onclick=()=>{
 if(!audio){
 audio=new AudioContext()
 master=audio.createGain()
 master.gain.value=0;master.connect(audio.destination)
 setInterval(chord,8500)
 }
 audio.resume()
 on=!on
 master.gain.setTargetAtTime(+on,audio.currentTime,.16)
 sound.classList.toggle('on',on)
 sound.setAttribute('aria-pressed',on)
 if(on)chord()
}
function summon(){
 if(clock-start<8)return
 if(!audio)sound.click()
 start=clock
 if(on)for(let i=1;i<5;i++){
 tone(110*i,.21/i,5,194*i)
 tone(176*i,.12/i,4,78*i,3)
 }
 call.classList.add('active')
}
call.onclick=summon
document.querySelector('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.()
const canvas=renderer.domElement
let pointers=new Map(),pinch
canvas.onpointerdown=e=>{
 canvas.setPointerCapture(e.pointerId)
 pointers.set(e.pointerId,e)
 if(pointers.size===2)pinch=gap()
}
function gap(){let [a,b]=pointers.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
const clamp=T.MathUtils.clamp
canvas.onpointermove=e=>{
 let a=pointers.get(e.pointerId)
 if(!a)return
 pointers.set(e.pointerId,e)
 if(pointers.size===2){
 let g=gap()
 zoom=clamp(zoom*pinch/Math.max(g,1),.55,1.55)
 pinch=g
 }else{
 yaw-=(e.clientX-a.clientX)*.005
 lift=clamp(lift+(e.clientY-a.clientY)*.012,-1.3,8)
 }
}
canvas.onlostpointercapture=e=>pointers.delete(e.pointerId)
canvas.onwheel=e=>zoom=clamp(zoom*Math.exp(.001*e.deltaY),.55,1.55)
function reset(){yaw=lift=0;zoom=1}
canvas.ondblclick=reset
document.querySelector('#home').onclick=reset
let slow=0,angle=0,height=0
function render(ms){
 let dt=Math.min(1,(ms-last)/1000);last=ms
 if(dt>.048&&clock>1&&quality>320000&&renderer.domElement.width*renderer.domElement.height>320000){
   if(++slow>=7){quality=Math.max(310000,renderer.domElement.width*renderer.domElement.height*.62);resize();slow=0}
 }else slow=0
 clock+=dt
 let t=clock,age=t-start,pulse=Math.sin(Math.PI*clamp(age/8,0,1))**2
 if(age>=8)call.classList.remove('active')
 U.time.value=t;U.pulse.value=pulse;U.beam.value=age*1.42
 whale.position.set(-.05,5.58+.23*Math.sin(t*.79)+pulse*.8,0)
 whale.rotation.set(.046*Math.cos(t*.9),.36+.075*Math.sin(t*.53),-.08+.05*Math.sin(t*.87)-pulse*.13)
 let k=1-Math.exp(-dt*5)
 angle+=(yaw-angle)*k
 height+=(lift-height)*k
 dist+=(18*zoom-dist)*k
 let a=angle+.043*Math.sin(.37*t)-pulse*.55
 let rad=dist*(1-pulse)+13.55*pulse
 cam.position.set(Math.sin(a)*rad,1.85+.13*Math.sin(t*.6)+height+pulse*3.05,Math.cos(a)*rad)
 cam.lookAt(-pulse*1.72,4.92+pulse*1.64,0)
 cam.updateMatrixWorld()
 U.basis.value.setFromMatrix4(cam.matrixWorld)
 let f=Math.tan(cam.fov*Math.PI/360)
 U.extent.value.set(f*aspect,f)
 U.ratio.value=renderer.getPixelRatio()*Math.min(1.3,innerHeight/800)
 renderer.render(scene,cam)
 requestAnimationFrame(render)
}
requestAnimationFrame(render)
