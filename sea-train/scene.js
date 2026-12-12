import * as T from 'three'
import {ocean} from './ocean.js'
import {railway,train} from './model.js'
import {coast} from './coast.js'
import {sounds} from './sound.js'

const $=id=>document.getElementById(id),canvas=$('sea')
const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.075,1100)
let renderer
try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
}catch(error){
  $('loading').textContent='请在支持 WebGL 2 的浏览器中开启硬件加速后重试'
  throw error
}
const hemi=new T.HemisphereLight(0xfff3fe,0xb7a4d2,1.96)
const key=new T.DirectionalLight(0xffd19a,2.1)
key.position.set(4,8,4)
scene.fog=new T.FogExp2(0xffccbf,.0073)
scene.add(hemi,key)
const water=ocean(scene,renderer,camera,new T.TextureLoader().load('sky.webp',start))
const tracks=railway(scene),cars=train(scene),world=coast(scene)
let view=0,lighting=0,rate=1,playing=true,ambient=false
let elapsed=0,travel=0,day=0,night=0,prev=0,shot=false
let yaw=0,pitch=0,zoom=1
const pose=new T.Vector3(),aim=new T.Vector3(),target=new T.Vector3(),eye=new T.Vector3()
function resize(){
  const w=innerWidth,h=innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8,Math.sqrt(2600000/(w*h))))
  renderer.setSize(w,h,false)
  camera.aspect=w/h
  water.resize()
}
addEventListener('resize',resize)
resize()
function frame(now){
  const dt=Math.min(.14,(now-prev)*.001)
  prev=now
  const mix=1-Math.exp(-dt*2.6)
  day+=((lighting===1?1:0)-day)*mix
  night+=((lighting===2?1:0)-night)*mix
  const speed=playing?rate:0
  travel+=dt*speed*5.8
  elapsed+=dt
  tracks(travel);world(elapsed,travel,night)
  hemi.intensity=1.94+day*.24-night*1.11
  key.intensity=2.25+day*.36-night*1.59
  key.color.setRGB(1-.62*night,.67+.21*day-.13*night,.47+.34*day+.53*night)
  scene.fog.color.setRGB(1-.85*night-.36*day,.61-.44*night+.22*day,.56+.34*day-.13*night)
  cars.cab.color.setScalar(1-night*.67)
  cars.win.color.setScalar(1-.29*day)
  const narrow=Math.max(0,1-camera.aspect/1.35)
  const floating=Math.sin(elapsed*.35)*.085
  if(view===0){
    target.set(-3.3+2.2*narrow,4.87-.85*narrow,0)
    eye.set(14.4+4*narrow,4.58+floating-.54*narrow,10.95-6*narrow)
  }else if(view===1){
    target.set(24,2.45,0)
    eye.set(.85,3.85+floating*.2,0)
  }else if(view===2){
    target.set(-9,1,0)
    eye.set(7,19+floating,28+16*narrow)
  }else{
    target.set(-6,3.5,0)
    eye.set(-17,5.65+floating,11+6*narrow)
  }
  if(view===1){
    target.sub(eye).applyEuler(new T.Euler(0,-yaw,pitch,'YZX')).add(eye)
  }else{
    const offset=new T.Spherical().setFromVector3(eye.sub(target))
    offset.theta+=yaw
    offset.phi=T.MathUtils.clamp(offset.phi-pitch,.2,Math.PI/2+(target.y-1.1)/offset.radius)
    eye.setFromSpherical(offset).add(target)
  }
  // Keep the orbit outside the train, even when looking along its roof.
  if(view!==1 && eye.x<.6){
    eye.y=Math.max(eye.y,5.9-4.8*T.MathUtils.smoothstep(Math.abs(eye.z),1.9,4.4))
  }
  pose.lerp(eye,now===0?1:1-Math.exp(-dt*8))
  aim.lerp(target,now===0?1:1-Math.exp(-dt*8))
  camera.position.copy(pose);camera.lookAt(aim)
  camera.fov+=((38+narrow*24)*zoom-camera.fov)*(now===0?1:1-Math.exp(-dt*9))
  camera.updateProjectionMatrix()
  water.render(elapsed,travel,day,night)
  if(shot){
    shot=false
    canvas.toBlob(blob=>{
      if(!blob){notice('保存失败，请重试');return}
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob);a.download='海上列车-'+Date.now()+'.png';a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),8000)
      notice('已拍下沿途风景')
    })
  }
  requestAnimationFrame(frame)
}
function start(){frame(0);$('loading').style.opacity=0}
let hide
const notice=message=>{
  $('hint').style.opacity=0
  $('notice').textContent=message;$('notice').style.opacity=1
  clearTimeout(hide);hide=setTimeout(()=>$('notice').style.opacity=0,1900)
}
if(matchMedia('(pointer:coarse)').matches)$('hint').textContent='滑动环视　·　双指缩放'
const icon=path=>'<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
const playIcon=()=>{
  $('play').innerHTML=icon(playing?'M7 5H10V19H7ZM14 5H17V19H14Z':'M7 4L20 12L7 20Z')
  $('play').setAttribute('aria-label',playing?'暂停行驶':'继续行驶')
}
playIcon()
$('play').onclick=()=>{playing=!playing;playIcon();sounds.update(ambient,playing?rate:0);notice(playing?'继续行驶':'已暂停行驶')}
$('speed').onclick=()=>{
  rate=rate===1?2:rate===2?.5:1
  $('speed').lastElementChild.textContent=rate+'×'
  playing=true;playIcon();sounds.update(ambient,rate);notice('行驶速度　'+rate+'×')
}
function reset(){yaw=pitch=0;zoom=1}
$('view').onclick=()=>{
  view=(view+1)%4;reset()
  if(view===1){pose.set(.85,3.85,0);aim.set(24,2.45,0)}
  const name=['追随','车头','俯瞰','侧望'][view]
  $('view').lastElementChild.textContent=name;notice(name+'视角')
}
const timeIcon=()=>{
  $('light').innerHTML=icon(['M2 17H22M5 21H19M6 17A6 6 0 0 1 18 17M12 3V7M4 8L6 10M20 8L18 10M2 13H3M21 13H22','M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6 6M18 18L19 19M5 19L6 18M18 6L19 5','M21 14A9 9 0 0 1 10 3A9.2 9.2 0 1 0 21 14ZM17 3V9M14 6H20'][lighting])+'<span>'+['黄昏','晴昼','月夜'][lighting]+'</span>'
}
timeIcon()
$('light').onclick=()=>{lighting=(lighting+1)%3;timeIcon()}
$('photo').onclick=()=>{shot=true}
$('horn').onclick=()=>{sounds.horn();world.scatter();notice('海岬号 · 鸣笛')}
const audioIcon=()=>{
  $('audio').innerHTML=icon('M3 9H7L12 5V19L7 15H3Z'+(ambient?'M16 8Q20 12 16 16M19 5Q26 12 19 19':'M16 10L21 15M21 10L16 15'))
  $('audio').setAttribute('aria-label',ambient?'关闭环境音':'开启环境音')
}
audioIcon()
$('audio').onclick=()=>{
  ambient=!ambient;audioIcon();sounds.update(ambient,playing?rate:0);notice(ambient?'环境音已开启':'环境音已关闭')
}
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=async()=>{
  try{await(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}
  catch{notice('当前浏览器无法进入全屏')}
}
document.onfullscreenchange=()=>{
  $('full').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'进入全屏')
  $('full').innerHTML=icon(document.fullscreenElement?'M9 4V9H4M15 4V9H20M4 15H9V20M15 20V15H20':'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15')
}
const fingers=new Map()
function scale(z){zoom=T.MathUtils.clamp(z,.54,1.58)}
canvas.onwheel=e=>{e.preventDefault();scale(zoom*Math.exp(e.deltaY*.001))}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,e)
  $('hint').style.opacity=0
}
canvas.onpointermove=e=>{
  const old=fingers.get(e.pointerId)
  if(!old)return
  fingers.set(e.pointerId,e)
  if(fingers.size===2){
    const other=[...fingers.values()].find(v=>v!==e)
    const dist=p=>Math.max(1,Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY))
    scale(zoom*dist(old)/dist(e))
  }else{
    yaw-=(e.clientX-old.clientX)*.005
    if(view===1)yaw=T.MathUtils.clamp(yaw,-1.54,1.54)
    pitch=T.MathUtils.clamp(pitch+(e.clientY-old.clientY)*.004,view===1?-.85:-.66,1.34)
  }
}
canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=e=>fingers.delete(e.pointerId)
canvas.ondblclick=reset
document.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
  if(e.code==='Space'&&e.target.tagName==='BUTTON')return
  const id={Space:'play',KeyV:'view',KeyT:'light',KeyH:'horn',KeyM:'audio',KeyP:'photo',KeyF:'full'}[e.code]
  if(id){e.preventDefault();$(id).click()}
  if(e.code==='KeyR')reset()
}
