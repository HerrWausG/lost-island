export function islandAudio(){
  let ctx,bus,sea,wind,feet,rotor,engine,waveClock=0,lastBird=0,lastStep=0,muted=false;
  function noise(seconds){
    const len=Math.floor(ctx.sampleRate*seconds),sample=ctx.createBuffer(1,len,ctx.sampleRate);
    let value=0;const data=sample.getChannelData(0);
    for(let i=0;i<len;i++){value=.82*value+.18*(Math.random()*2-1);data[i]=value;}
    return sample;
  }
  function stream(buffer,type,freq){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    source.buffer=buffer;source.loop=true;filter.type=type;filter.frequency.value=freq;
    gain.gain.value=0;source.connect(filter).connect(gain).connect(bus);source.start();
    return {gain,filter};
  }
  async function start(){
    if(!ctx){
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      ctx=new Audio();
      bus=ctx.createGain();bus.gain.value=muted?0:.65;bus.connect(ctx.destination);
      const n=noise(5);
      sea=stream(n,'lowpass',420);wind=stream(n,'bandpass',820);rotor=stream(n,'lowpass',160);feet=noise(.23);
      engine=ctx.createOscillator();engine.type='triangle';engine.frequency.value=44;
      const engineGain=ctx.createGain();engineGain.gain.value=.12;
      engine.connect(engineGain).connect(rotor.gain);engine.start();
    }
    await ctx.resume();
  }
  function mute(value){
    muted=value;
    if(ctx)bus.gain.setTargetAtTime(value?0:.65,ctx.currentTime,.12);
  }
  function bird(now){
    const gain=ctx.createGain();gain.gain.value=0;gain.connect(bus);
    for(let i=0;i<3;i++){
      const src=ctx.createOscillator(),t=now+i*.14;
      src.type='sine';src.frequency.setValueAtTime(1750+i*260,t);src.frequency.exponentialRampToValueAtTime(2550+i*190,t+.05);
      src.frequency.exponentialRampToValueAtTime(1600+i*155,t+.115);
      src.connect(gain);gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.052,t+.026);gain.gain.linearRampToValueAtTime(0,t+.111);
      src.start(t);src.stop(t+.12);
    }
  }
  function update(dt,coast,cave,walking,rescue){
    if(!ctx||ctx.state!=='running')return;
    waveClock+=dt;const t=ctx.currentTime;
    sea.gain.gain.setTargetAtTime((.07+.22*coast)*(.78+.18*Math.sin(waveClock*1.37)+.15*Math.sin(waveClock*2.3))*(1-cave*.94),t,.24);
    sea.filter.frequency.setTargetAtTime(260+coast*450+Math.sin(waveClock*1.62)*95,t,.25);
    wind.gain.gain.setTargetAtTime((.066+Math.sin(waveClock*.61)*.034)*(1-cave*.58),t,.25);
    rotor.gain.gain.setTargetAtTime(rescue?rescue*(.34+Math.sin(t*46)*.19):0,t,.024);
    if(walking&&t-lastStep>.38){
      lastStep=t;
      const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
      src.buffer=feet;src.playbackRate.value=.85+Math.random()*.32;f.type='lowpass';f.frequency.value=390+coast*510;
      g.gain.setValueAtTime(.005,t);g.gain.linearRampToValueAtTime(.21,t+.025);g.gain.exponentialRampToValueAtTime(.004,t+.17);
      src.connect(f).connect(g).connect(bus);src.start();
    }
    if(!cave&&t-lastBird>8+Math.random()*11&&!rescue){lastBird=t;bird(t+.02);}
  }
  return {start,mute,update};
}
