import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const cache=new Map()
const vertexMat=new T.MeshLambertMaterial({vertexColors:true})
function mat(color){
  if(color.isMaterial)return color
  if(!cache.has(color))cache.set(color,new T.MeshLambertMaterial({color}))
  return cache.get(color)
}
export function piece(g,geo,color,x,y,z){
  const o=new T.Mesh(geo,mat(color))
  g.add(o);o.position.set(x,y,z)
  return o
}
export const box=(g,x,y,z,w,h,d,c,r=0)=>piece(g,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),c,x,y,z)
export const cyl=(g,x,y,z,r,h,c,top=r,sides=16)=>piece(g,new T.CylinderGeometry(top,r,h,sides),c,x,y,z)
export const plain=color=>new T.MeshBasicMaterial({color})
// Merge rigid parts by material. Cars and track segments share the resulting geometry.
export function bake(g){
  const batches=new Map()
  for(const obj of g.children){
    obj.updateMatrix()
    const geo=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry
    geo.applyMatrix4(obj.matrix)
    if(obj.material.isMeshLambertMaterial && !obj.material.map){
      const rgb=new Float32Array(geo.attributes.position.count*3)
      for(let i=0;i<rgb.length;i+=3)obj.material.color.toArray(rgb,i)
      geo.setAttribute('color',new T.BufferAttribute(rgb,3))
      obj.material=vertexMat
    }
    if(!batches.has(obj.material))batches.set(obj.material,[])
    batches.get(obj.material).push(geo)
    obj.geometry.dispose()
  }
  g.clear()
  for(const [material,list] of batches)g.add(new T.Mesh(mergeGeometries(list),material))
  return g
}
function paint(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshBasicMaterial({map,transparent:true})
}
export const glowMap=paint(128,128,ctx=>{
  const gradient=ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [t,c] of [[0,'#fffede'],[.14,'#ffcf65bc'],[.38,'#ff984545'],[1,'#fd744000']])gradient.addColorStop(t,c)
  ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
}).map
export function glow(g,x,y,z,s){
  const obj=new T.Sprite(new T.SpriteMaterial({map:glowMap,blending:T.AdditiveBlending,depthWrite:false}))
  obj.position.set(x,y,z);obj.scale.setScalar(s);g.add(obj);return obj
}
const steel=0x384059,iron=0x222439,wood=0x694c50,edge=0x958b92
export function railway(scene){
  const bridge=new T.Group()
  for(const side of [-1,1]){
    box(bridge,0,.41,1.25*side,8,.4,.19,steel)
    box(bridge,0,.59,1.25*side,8,.052,.28,edge)
    box(bridge,0,.22,1.25*side,8,.06,.24,iron)
    for(let i=0;i<8;i++)box(bridge,i-3.5,.4,1.35*side,.055,.36,.045,iron)
    box(bridge,0,.79,.79*side,8,.16,.105,iron)
    box(bridge,0,.89,.79*side,8,.055,.14,edge)
  }
  box(bridge,0,.43,0,8,.26,2.4,iron)
  for(let i=0;i<12;i++)box(bridge,(i+.5)*8/12-4,.645,0,.27,.16,2.95,wood)
  box(bridge,0,.05,0,.86,.29,2.78,0x686077)
  box(bridge,0,.17,0,1.18,.14,3.06,0x938392)
  bake(bridge)
  const {geometry,material}=bridge.children[0]
  const segments=new T.InstancedMesh(geometry,material,61)
  for(let i=0;i<61;i++)segments.setMatrixAt(i,new T.Matrix4().makeTranslation((i-30)*8,0,0))
  scene.add(segments)
  const posts=new T.Group()
  for(let i=-7;i<=7;i++){
    const x=i*36
    cyl(posts,x,4.47,-1.94,.082,8.86,wood,.057,8)
    for(const h of [7.8,8.5]){
      box(posts,x,h,-1.94,.13,.11,1.8,iron)
      for(const s of [-1,1]){
        cyl(posts,x,h+.12,-1.94+s*.74,.066,.2,steel)
        cyl(posts,x,h+.18,-1.94+s*.74,.083,.044,edge)
      }
    }
    box(posts,x,1.05,-1.94,.32,2.1,.36,steel)
    for(const s of [-1,1]){
      for(let j=0;j<12;j++){
        const height=k=>8.7-.73*Math.sin(Math.PI*k/12)
        box(posts,x+j*3+1.5,(height(j)+height(j+1))/2,-1.94+s*.74,3.02,.018,.018,iron).rotation.z=Math.atan((height(j+1)-height(j))/3)
      }
    }
  }
  scene.add(bake(posts))
  return x=>{
    posts.position.x=16-x%36
    segments.position.x=-(x%8)
  }
}
const dark=0x113844,green=0x09706d,cream=0xffedcc,gold=0xffbd56
const lamp=plain(0xfffce2),tail=plain(0xff4825)
function glass(cab){
  const m=paint(256,256,(ctx,w,h)=>{
    const gr=ctx.createLinearGradient(30,0,150,h)
    const colors=cab?['#27314b','#44445e','#777193','#f7ae8b']:['#3c3345','#a96950','#ffbc69','#fce3a5']
    colors.forEach((c,i)=>gr.addColorStop(i/3,c))
    ctx.fillStyle=gr;ctx.fillRect(0,0,w,h)
    ctx.fillStyle=cab?'#202637':'#6f4135';ctx.fillRect(0,209,w,47)
    if(!cab){
      ctx.fillStyle='#fff1ad';ctx.fillRect(0,20,256,11)
      ctx.fillStyle='#56333777'
      for(let x=25;x<256;x+=90){
        ctx.fillRect(x,34,4,48);ctx.beginPath();ctx.arc(x+2,87,9,0,Math.PI*2);ctx.strokeStyle='#56333788';ctx.lineWidth=4;ctx.stroke()
        ctx.fillRect(x-12,166,57,90)
      }
    }
    ctx.fillStyle='#ffefe822'
    for(const x of [65,145]){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+45,0);ctx.lineTo(x-60,256);ctx.lineTo(x-105,256);ctx.fill()}
  })
  m.transparent=false;return m
}
export function train(scene){
  const g=new T.Group(),cab=glass(true),win=glass(false)
  const face=(x,y,z,w,h,c)=>piece(g,new T.PlaneGeometry(w,h),c,x,y,z).rotateY(Math.PI/2)
  const disc=(x,y,z,r,d,c)=>cyl(g,x,y,z,r,d,c,r,32).rotateZ(Math.PI/2)
  box(g,-6.8,3.25,0,13.6,3.05,3.04,green,.25)
  box(g,-6.8,3.72,0,13.62,1.86,3.055,cream,.195)
  box(g,-6.8,2.89,0,13.63,.21,3.07,cream,.07)
  box(g,-6.8,2.69,0,13.62,.066,3.074,gold,.03)
  box(g,-6.8,1.92,0,13.58,.05,3.055,gold)
  box(g,-6.8,4.7,0,13.73,.43,3.12,dark,.205)
  box(g,-6.8,4.84,0,13.55,.27,2.75,0x687787,.13)
  box(g,-6.8,4.58,0,13.75,.067,3.17,gold,.032)
  for(const x of [-2,-4.8,-8.8,-11.6]){
    box(g,x,5,0,1.54,.21,1.42,steel,.09)
    for(let k=-3;k<=3;k++)box(g,x+k*.18,5.11,0,.08,.04,1.2,edge)
  }
  box(g,-6.8,1.63,0,13.25,.34,2.91,iron)
  box(g,-6.8,1.29,0,6,.58,2.47,steel,.051)
  box(g,-13.8,3,0,.5,2.8,2.33,iron)
  for(const s of [-1,1]){
    function pane(x,w,driver=false){
      box(g,x,3.6,s*1.537,w+.11,1.17,.047,dark,.021)
      piece(g,new T.PlaneGeometry(w,1.065),driver?cab:win,x,3.6,s*1.565).rotation.y=s>0?0:Math.PI
      if(!driver)box(g,x,3.95,s*1.57,w,.042,.03,steel)
    }
    for(let i=0;i<6;i++)pane(-3.25-1.42*i,1.13)
    pane(-.81,.81,true);pane(-12.79,.81,true)
    for(const x of [-1.95,-11.65]){
      box(g,x,3.12,s*1.54,1,2.64,.04,dark)
      box(g,x,3.12,s*1.565,.9,2.55,.025,green)
      box(g,x,3.63,s*1.578,.9,1.48,.025,cream)
      box(g,x,3.57,s*1.61,.65,1.11,.025,win)
      box(g,x,2.71,s*1.6,.9,.066,.03,gold)
      box(g,x+.33,2.54,s*1.63,.05,.25,.04,cream)
      box(g,x,1.75,s*1.55,1.03,.09,.4,edge)
    }
    for(const x of [-2.1,-11.5]){
      for(const dx of [-.78,.78]){
        cyl(g,x+dx,1.26,.92*s,.36,.32,iron).rotation.x=Math.PI/2
        cyl(g,x+dx,1.26,1.1*s,.27,.08,steel).rotation.x=Math.PI/2
      }
      box(g,x,1.34,s*1.24,2.42,.22,.17,iron)
      for(const dx of [-.78,0,.78])box(g,x+dx,1.29,s*1.34,.28,.24,.1,steel)
    }
    box(g,.04,3.59,.847*s,.125,1.23,1.06,dark,.06)
    face(.105,3.59,.847*s,.95,1.11,cab)
    box(g,.12,3.36,s*.88,.03,.78,.035,iron).rotation.x=s*.63
    box(g,.12,4.22,s*.85,.22,.048,1.1,green)
    disc(.065,2.43,s*1.07,.215,.18,dark)
    disc(.17,2.43,s*1.07,.178,.062,gold)
    disc(.208,2.43,s*1.07,.139,.03,lamp)
    disc(.05,2.03,s*1.08,.071,.07,tail)
    for(let i=0;i<3;i++)box(g,.094,2.38+i*.085,s*.52,.06,.046,.4+i*.16,gold)
  }
  box(g,.055,3.17,0,.18,2.65,.67,green,.08)
  box(g,.15,3.6,0,.03,1.18,.54,cream)
  face(.17,3.6,0,.48,1.09,cab)
  disc(.16,2.46,0,.35,.115,gold)
  disc(.222,2.46,0,.303,.02,dark)
  face(.237,2.46,0,.54,.54,paint(256,256,c=>{
    c.fillStyle='#ffcf70';c.beginPath();c.arc(128,119,60,Math.PI,Math.PI*2);c.fill()
    c.strokeStyle='#ffecbf';c.lineWidth=11
    for(let y=140;y<=195;y+=25){c.beginPath();c.moveTo(41,y);c.quadraticCurveTo(85,y-24,128,y);c.quadraticCurveTo(170,y+24,215,y);c.stroke()}
  }))
  box(g,.11,4.39,0,.23,.411,1.46,dark,.089)
  face(.231,4.39,0,1.28,.3,paint(512,120,c=>{
    c.fillStyle='#202431';c.fillRect(0,0,512,120)
    c.fillStyle='#ffdf94';c.font='bold 90px sans-serif';c.textAlign='center';c.fillText('海  岬  号',256,94)
  }))
  box(g,0,1.56,0,.4,.33,2.97,steel,.06)
  box(g,0,1.24,0,.27,.4,2.4,dark,.1)
  box(g,.28,1.44,0,.66,.24,.41,iron)
  bake(g)
  for(const z of [-1.07,1.07])glow(g,.25,2.43,z,1.55)
  for(let i=0;i<4;i++){const car=g.clone();car.position.x=-14*i;scene.add(car)}
  return {cab,win}
}
