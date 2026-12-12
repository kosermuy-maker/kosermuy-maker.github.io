// All sounds are synthesized locally after a user gesture.
let ctx,wind,wheels,beat,rumble
function gain(parent,level){
  const g=ctx.createGain();g.gain.value=level;g.connect(parent);return g
}
function init(){
  if(!ctx){
    ctx=new AudioContext()
    const out=gain(ctx.destination,.65)
    wind=gain(out,0);wheels=gain(out,0)
    const buffer=ctx.createBuffer(1,ctx.sampleRate*8,ctx.sampleRate)
    const data=buffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    const noise=ctx.createBufferSource()
    noise.buffer=buffer;noise.loop=true;noise.start()
    function filtered(destination,freq,q){
      const filter=ctx.createBiquadFilter()
      filter.type='lowpass';filter.frequency.value=freq;filter.Q.value=q
      noise.connect(filter).connect(destination)
      return filter
    }
    const sea=filtered(wind,620,-4)
    const swell=ctx.createOscillator()
    swell.frequency.value=.122;swell.connect(gain(sea.frequency,320));swell.start()
    rumble=filtered(wheels,138,3.5)
    const rail=gain(wheels,0)
    filtered(rail,860,1)
    beat=ctx.createOscillator()
    const curve=new Float32Array(512)
    for(let i=0;i<curve.length;i++){
      const x=i/256-1
      curve[i]=.48*Math.exp(-300*(x-.69)**2)
    }
    const knocks=ctx.createWaveShaper()
    knocks.curve=curve
    beat.connect(knocks).connect(rail.gain);beat.start()
  }
  if(ctx.state==='suspended')ctx.resume()
}
export const sounds={
  update(on,speed){
    if(!ctx&&!on)return
    init()
    const now=ctx.currentTime
    wind.gain.setTargetAtTime(on?.22:0,now,.27)
    wheels.gain.setTargetAtTime(on&&speed?.59:0,now,.18)
    rumble.frequency.setTargetAtTime(72+speed*50,now,.2)
    beat.frequency.setTargetAtTime(speed*1.36,now,.1)
  },
  horn(){
    init()
    const now=ctx.currentTime
    if(now<(this.until||0))return
    this.until=now+1.35
    for(const [freq,vol] of [[293.66,.098],[369.99,.071],[440,.057],[587.33,.035],[880,.01]]){
      for(const delay of [0,.37,.79]){
        const t=now+delay,osc=ctx.createOscillator(),amp=gain(ctx.destination,0)
        const level=vol*Math.exp(-delay*4)
        osc.type='triangle'
        osc.frequency.setValueAtTime(freq*.985,t)
        osc.frequency.exponentialRampToValueAtTime(freq,t+.14)
        osc.frequency.exponentialRampToValueAtTime(freq*.988,t+1.28)
        amp.gain.setValueAtTime(0,t)
        amp.gain.linearRampToValueAtTime(level,t+.13)
        amp.gain.linearRampToValueAtTime(level*.87,t+.78)
        amp.gain.exponentialRampToValueAtTime(.00001,t+1.52)
        osc.connect(amp);osc.start(t);osc.stop(t+1.55)
      }
    }
  }
}
