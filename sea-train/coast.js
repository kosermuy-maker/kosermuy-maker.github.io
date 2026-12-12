import * as T from 'three'
import {piece,cyl,box,glow,plain,bake} from './model.js'

export function coast(scene){
  let seed=478
  function rand(){seed=seed*16807%2147483647;return seed/2147483647}
  const stone=0x55546b,pine=0x23505a,red=0xd75232,ivory=0xffeed3,lantern=plain(0xffda7f)
  const ridges=new T.Group()
  // Two staggered chains of distant islands fading into the sea haze.
  for(let layer=0;layer<2;layer++){
    const points=[],indices=[]
    const segments=1100
    for(let i=0;i<=segments;i++){
      const angle=i/segments*Math.PI*2
      const radius=133+layer*43
      const cx=-Math.sin(angle)*radius,cz=-Math.cos(angle)*radius
      const f=angle+layer*2.7
      const profile=4+3*Math.sin(9*f)+1.34*Math.sin(27*f)+.68*Math.sin(42*f)+.31*Math.sin(90*f)
      const gap=T.MathUtils.smoothstep(Math.abs(angle-.64),.13,.55)
      const h=Math.max(0,profile*(.73+layer*.86)+rand()*.66-1.7)*gap
      points.push(cx,-.1,cz,cx,h,cz)
      const v=i*2
      if(i)indices.push(v-2,v-1,v,v,v-1,v+1)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setIndex(indices)
    piece(ridges,geo,new T.MeshBasicMaterial({color:0x655a84,side:T.DoubleSide}),0,0,0)
  }
  scene.add(ridges)
  const islands=[]
  for(let i=0;i<4;i++){
    const island=new T.Group()
    for(let k=0;k<44;k++){
      const x=(rand()-.5)*30,z=rand()*8-4
      const h=.22+Math.pow(1-Math.abs(x)/16,1.8)*2.7
      piece(island,new T.DodecahedronGeometry(1),stone,x,0,z).scale.set(1.2+rand()*3,h*(.65+rand()*.55),2.4)
      if(k%2===0){
        const s=rand()*2+.6
        cyl(island,x,h+s*.25,z,s*.5,s*1.9,pine,0,7)
        cyl(island,x,h+s*.85,z,s*.38,s*1.45,pine,0,7)
      }
    }
    if(i%2===0){
      cyl(island,0,4.3,0,1.15,4.6,ivory,.86)
      cyl(island,0,7.3,0,.87,1.45,red,.76)
      cyl(island,0,8.6,0,.77,1.25,ivory,.67)
      cyl(island,0,9.25,0,1.1,.25,stone)
      cyl(island,0,9.9,0,.64,1.1,lantern)
      cyl(island,0,10.7,0,.96,.66,red,.09)
      cyl(island,0,11.23,0,.055,.66,stone)
      for(let k=0;k<8;k++){
        const a=k*Math.PI*.25
        cyl(island,.65*Math.cos(a),9.9,.65*Math.sin(a),.05,1.23,stone)
      }
      box(island,2.14,3.02,.12,2.5,1.67,2.1,ivory)
      cyl(island,2.14,4.1,.12,2.04,.9,red,.15,4).rotation.y=Math.PI/4
    }
    bake(island)
    if(i%2===0)glow(island,.4,9.88,.45,5)
    island.position.z=i<2?-78:63;islands.push(island);scene.add(island)
  }
  const boats=[]
  for(let i=0;i<6;i++){
    const g=new T.Group()
    cyl(g,0,.32,0,.6,.58,red,1.04,8).scale.x=2.65
    cyl(g,0,3.4,0,.047,6,stone)
    for(let s of [-1,1]){
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute([.12*s,1.1,0,2.26*s,1.1,0,.12*s,s<0?6.35:5.3,0],3))
      geo.computeVertexNormals()
      const sail=new T.MeshLambertMaterial({side:T.DoubleSide,color:s<0?0xfff4da:0xffbe90})
      piece(g,geo,sail,0,0,0)
    }
    g.rotation.y=-.46;scene.add(g);boats.push(g)
  }
  const birds=[]
  const wingGeo=new T.BufferGeometry()
  wingGeo.setAttribute('position',new T.Float32BufferAttribute([
    0,0,0, .035,.15,.45, -.16,.1,.51,
    0,0,0, -.16,.1,.51, -.22,0,0,
    .035,.15,.45, -.21,.045,.97, -.16,.1,.51
  ],3))
  wingGeo.computeVertexNormals()
  const feather=new T.MeshLambertMaterial({color:0xfff8ed,side:T.DoubleSide})
  for(let i=0;i<16;i++){
    const g=new T.Group()
    for(let s of [-1,1]){
      const w=piece(g,wingGeo,feather,0,0,0);w.scale.z=s
    }
    piece(g,new T.SphereGeometry(1,8,6),ivory,0,0,0).scale.set(.27,.06,.074)
    piece(g,new T.SphereGeometry(.072,8,6),ivory,.19,.042,0)
    cyl(g,.27,.039,0,.043,.14,0xffac57,0,6).rotation.z=-1.57
    g.scale.setScalar(.49+.35*rand());scene.add(g)
    birds.push({g,x:rand()*13-13,y:rand()*3.8,z:rand()*11-6,phase:rand()*6.28})
  }
  let burst=0
  const update=(t,x,n)=>{
    ridges.position.x=4*Math.sin(x*.003)
    islands.forEach((g,i)=>g.position.x=((i%2)*260+230+(i>1?87:0)-x%520+520)%520-260)
    boats.forEach((g,i)=>{
      g.position.set((i%3*135+167-x%405+405)%405-202.5,.07*Math.sin(t+i),i<3?-49-i*17:43+i*6)
      g.rotation.z=Math.sin(t*.8+i)*.055
    })
    burst=Math.max(0,burst-(t-update.last)*.48)
    update.last=t
    birds.forEach(({g,x:bx,y,z,phase},i)=>{
      const a=t*.17+phase
      g.position.set(bx+Math.sin(a)*5+(i<6?9:-8),7.85+y+.52*Math.sin(a*2)+burst*2,z-8+Math.cos(a)*4-(i<6?0:20))
      g.rotation.y=-.6+Math.sin(a)*.6
      g.rotation.z=Math.cos(a*2)*.11
      const flap=.18+Math.sin(t*(3.6+burst*3)+phase)*(.12+.39*Math.max(0,Math.sin(a))+burst*.2)
      g.children[0].rotation.x=flap;g.children[1].rotation.x=-flap
    })
  }
  update.last=0
  update.scatter=()=>burst=1
  return update
}
