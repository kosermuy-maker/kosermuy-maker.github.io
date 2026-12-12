import * as T from 'three'

export function ocean(scene,renderer,cam,texture) {
  const clock={value:0}, day={value:0}, night={value:0}
  const sun={value:new T.Vector3(-.60,.095,-.8).normalize()}
  const narrow={value:0},shared={clock,day,night,sun,narrow}
  const vertexShader=`
    varying vec3 v;
    void main(){
      v=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    }`
  const common=`
    uniform float clock,day,night,narrow;
    uniform vec3 sun;
    varying vec3 v;
    float hash(vec2 p) {
      vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }`
  texture.wrapS=T.MirroredRepeatWrapping
  const sky=new T.Mesh(new T.SphereGeometry(900,48,24),new T.ShaderMaterial({
    uniforms:{...shared,clouds:{value:texture}},side:T.BackSide,depthWrite:false,vertexShader,
    fragmentShader:common+`
      uniform sampler2D clouds;
      void main(){
        vec3 d=normalize(v-cameraPosition);
        float az=atan(d.x,-d.z);
        vec2 uv=vec2((az+.9+.52*narrow+sin(clock*.009)*.027)/1.5707963+.5,clamp(d.y*(2.13-.87*narrow)+.022,.015,.999));
        vec3 c=texture2D(clouds,uv).rgb;
        float lum=dot(c,vec3(.36,.52,.12));
        vec3 blue=mix(vec3(.16,.5,.88),vec3(.78,.95,1.),pow(1.-max(0.,d.y),4.));
        vec3 noon=mix(blue,vec3(1.,.99,.95),smoothstep(.44,.98,lum));
        vec3 dusk=mix(vec3(.035,.058,.21),vec3(.39,.45,.78),pow(lum,3.));
        vec2 stars=vec2(az,asin(d.y))*125.;
        float star=hash(floor(stars));
        dusk+=smoothstep(.987,1.,star)*(1.-smoothstep(.0,.15,length(fract(stars)-.5)))*(.7+.3*sin(1400.*star+clock*2.));
        c=mix(mix(c,noon,day),dusk,night);
        c=mix(c,mix(blue,vec3(.02,.03,.13),night),smoothstep(.37+.19*narrow,.46+.23*narrow,d.y));
        float a=distance(d,sun);
        vec3 glow=mix(vec3(1.,.57,.22),vec3(.4,.69,1.),night);
        c+=glow*(.2*exp(-7.*a)+.44*exp(-29.*a));
        c=mix(c,vec3(1.,1.,.95),1.-smoothstep(.032,.034,a));
        gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=-5
  scene.add(sky)
  // Render the world from below the sea, then refract the reflected rays with wind ripples.
  const mirror=cam.clone(), rt=new T.WebGLRenderTarget(1,1)
  const water=new T.Mesh(new T.PlaneGeometry(1550,1550),new T.ShaderMaterial({
    uniforms:{...shared,reflection:{value:rt.texture},size:{value:new T.Vector2()},travel:{value:0}},
    vertexShader,fragmentShader:common+`
      uniform sampler2D reflection;
      uniform vec2 size;
      uniform float travel;
      void main(){
        vec3 ray=normalize(v-cameraPosition);
        float depth=length(v-cameraPosition);
        vec2 uv=gl_FragCoord.xy/size;
        vec2 p=vec2(v.x*.63-v.z*.78,v.x*.78+v.z*.63);
        p+=travel*vec2(.63,.78);
        float t=clock*.55;
        float swell=noise(p*vec2(.52,1.25)+t*.46);
        p.y+=swell*.24;
        float a=noise(p*vec2(1.25,8.)+vec2(t,-t*1.3));
        float b=noise(p*vec2(2.8,21.)-vec2(t*1.3,t));
        float f=noise(p*vec2(.8,3.4)+vec2(-t,t*.64));
        float wave=(a-.5)*.96+(b-.5)*.38+(f-.5)*.85;
        float dist=smoothstep(.0,.055,-ray.y)*mix(.18,1.,smoothstep(.0,.26,-ray.y));
        vec2 warp=vec2((f-.5)*.032,wave*.092)*dist;
        vec2 coord=clamp(vec2(uv.x,1.-uv.y)+warp,vec2(.002),vec2(.998));
        vec3 ref=pow(texture2D(reflection,coord).rgb,vec3(.4545));
        vec3 base=mix(vec3(.085,.27,.5),vec3(.01,.62,.79),day);
        base=mix(base,vec3(.02,.065,.19),night);
        float facing=clamp(-ray.y+wave*.17,0.,1.);
        vec3 c=mix(ref,base,.21+.62*smoothstep(.01,.73,facing));
        float along=length(normalize(ray.xz)-normalize(sun.xz));
        float glitter=smoothstep(0.,.033,-ray.y)*exp(-along*along*36./(.18+1.7*facing));
        vec3 light=mix(vec3(1.,.61,.26),vec3(.49,.73,1.),night);
        c+=glitter*light*(.093+.84*smoothstep(.55,.88,a*.56+b*.44+.13*f));
        c+=light*glitter*1.3*smoothstep(.79,.9,b);
        c+=vec3(.9,.92,1.)*smoothstep(.81,.91,a*.54+b*.32+f*.24)*(.3+glitter)*dist;
        c+=vec3(.09,.13,.16)*wave;
        // Ambient shadow beneath the viaduct and foam around the piers.
        c*=1.-.43*(1.-smoothstep(1.4,3.5,abs(v.z)));
        vec2 pier=vec2(mod(v.x+travel+4.,8.)-4.,v.z);
        float edge=length(max(abs(pier)-vec2(.43,1.39),0.));
        c+=vec3(.4,.55,.65)*(1.-smoothstep(.015,.095,abs(edge-.11-.16*swell+.12*wave)));
        gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
  }))
  water.rotation.x=-Math.PI/2
  scene.add(water)
  const dir=new T.Vector3()
  return {
    resize(){
      const s=renderer.getDrawingBufferSize(water.material.uniforms.size.value)
      rt.setSize(Math.round(s.x*.72),Math.round(s.y*.72))
    },
    render(time,x,d,n){
      day.value=d;night.value=n;clock.value=time
      narrow.value=Math.max(0,1-cam.aspect/1.35)
      const az=.665+narrow.value*.57
      sun.value.set(-Math.sin(az),.080+.19*d+.06*n+.051*narrow.value,-Math.cos(az)).normalize()
      water.material.uniforms.travel.value=x
      water.visible=false
      mirror.copy(cam)
      mirror.position.y*=-1
      cam.getWorldDirection(dir)
      dir.y*=-1
      mirror.lookAt(dir.add(mirror.position))
      renderer.setRenderTarget(rt)
      renderer.render(scene,mirror)
      renderer.setRenderTarget(null)
      water.visible=true
      renderer.render(scene,cam)
    }
  }
}
