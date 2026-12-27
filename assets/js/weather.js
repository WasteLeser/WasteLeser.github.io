(() => {
  'use strict';

  function randomSequence(seed) {
    return () => {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  // Orthographic surface. Evaluate the height, slope and reflected light only at resize.
  const surface = `#version 300 es
    precision highp float;
    uniform float scale;
    uniform bool winter;
    out vec4 frag;
    float hash(vec2 p) {
      vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      q += dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p) {
      vec2 f=fract(p), i=floor(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float fbm(vec2 p) {
      mat2 m=mat2(1.69,1.17,-1.17,1.69);
      return .51*noise(p)+.265*noise(m*p)+.145*noise(m*m*p)+.08*noise(m*m*m*p);
    }
    vec3 slope(float h) {
      return normalize(vec3(-dFdx(h)*scale,-dFdy(h)*scale,1.));
    }
    vec3 snow(vec2 p,float grit) {
      vec2 w=mat2(.88,-.48,.48,.88)*p;
      w.y+=166.*fbm(w*.0023)+38.*noise(w*.006);
      float drift=fbm(w*vec2(.002,.004));
      float ribs=fbm(w*vec2(.005,.024)+drift*1.6);
      float powder=fbm(p*.093);
      float height=drift*43.+ribs*1.9+powder*.68+grit*.037;
      vec3 n=slope(height);
      float sun=dot(n,normalize(vec3(-.45,.83,.31)));
      float l=clamp(.47+sun*.82+(drift-.52)*.60+(ribs-.46)*.13,0.,1.);
      vec3 shade=mix(vec3(.46,.61,.78),vec3(.84,.908,.956),smoothstep(.03,.72,l));
      shade=mix(shade,vec3(1.,.985,.947),smoothstep(.65,1.,l));
      return shade+(grit-.5)*.049+(powder-.5)*.039+step(.997,grit)*.14;
    }
    vec3 stone(vec2 p,float grit) {
      float rough=fbm(p*.069);
      float grain=fbm(p*.28);
      vec2 q=p+vec2(fbm(p*.024),fbm(p*.027+24.))*4.6+(rough-.5)*2.7+(grit-.5)*.68;
      q.y+=39.;
      float row=floor(q.y/110.);
      q.x+=mod(row,2.)*114.+hash(vec2(row,2.))*24.;
      vec2 size=vec2(212.+60.*hash(vec2(row,18.)),110.);
      vec2 cell=floor(q/size);
      float id=hash(cell+317.);
      vec2 local=abs(mod(q,size)-size*.5)-size*.5+6.;
      float edge=6.-length(max(local,0.))-min(0.,max(local.x,local.y));
      float joint=smoothstep(.75,2.9,edge);
      float bevel=smoothstep(1.8,6.5+id*3.,edge);
      vec2 mineral=mat2(.80,.6,-.6,.80)*p+80.*id;
      float bed=fbm(mineral*vec2(.009,.027));
      float vein=fbm(mineral*vec2(.031,.14)+bed*1.8);
      float cracks=smoothstep(.70,.86,vein);
      float level=fbm(p*.0048+15.)+.19*bed;
      float water=smoothstep(.46,.67,level)*bevel;
      float bump=bed*2.4+rough*.72+grain*.21+vein*.45-cracks*.32;
      float h=bevel*2.3+mix(bump,1.95+.19*bed,water);
      vec3 normal=slope(h);
      float sun=dot(normal,normalize(vec3(-.33,.83,.42)));
      float cloud=fbm(p*.0027+normal.xy*.83);
      float sky=smoothstep(.28,.84,cloud);
      float gloss=pow(max(0.,dot(normal,normalize(vec3(-.04,.12,1.)))),48.);
      vec3 base=mix(vec3(.13,.18,.225),vec3(.32,.37,.42),.42*bed+.58*id);
      base+=vec3((rough-.48)*.115+(grain-.5)*.085+(vein-.5)*.088+(grit-.5)*.046);
      vec3 lit=base*(.71+.52*sun-.30*water);
      lit+=vec3(.59,.75,.91)*(.07+.27*water+.20*sky)*gloss*(.36+.64*sky);
      lit+=vec3(.12,.14,.16)*sky*(.3+.7*water);
      lit+=.17*max(0.,sun-.43)*(1.-bevel);
      return mix(vec3(.045,.066,.078)+rough*.055,lit,joint);
    }
    void main(){
      vec2 p=gl_FragCoord.xy/scale;
      float grit=hash(floor(gl_FragCoord.xy));
      frag=vec4(winter?snow(p,grit):stone(p,grit),1.);
    }`;

  function relief(canvas) {
    const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false});
    if (!gl) return null;
    const program=gl.createProgram();
    for(const [kind,code] of [[gl.VERTEX_SHADER,`#version 300 es
      void main() {
        vec2 corner=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
        gl_Position=vec4(corner,0.,1.);
      }`],[gl.FRAGMENT_SHADER,surface]]) {
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,code);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    return (mode,scale)=>{
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform1f(gl.getUniformLocation(program,'scale'),scale);
      gl.uniform1i(gl.getUniformLocation(program,'winter'),mode==='snow'?1:0);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
  }

  // Seven serrated lobes, each with a central vein. Bake variants for the leaf carpet.
  function leafSprite(rand,index) {
    const tile=document.createElement('canvas');
    tile.width=tile.height=192;
    const c=tile.getContext('2d');
    c.translate(96,106);
    const hue=[1,7,13,21,36,5,14,26][index%8]+rand()*5;
    const light=32+rand()*18;
    const blade=new Path2D();
    const ribs=new Path2D();
    blade.moveTo(0,8);
    for(let i=-3;i<=3;i++) {
      const a=i*.59+(rand()-.5)*.12;
      const length=[94,77,61,35][Math.abs(i)]*(.87+.21*rand());
      const bend=(rand()-.5)*13;
      const point=(t,offset)=>{
        const x=offset+bend*t*t, y=length*t;
        return [Math.cos(a)*x+Math.sin(a)*y,Math.sin(a)*x-Math.cos(a)*y];
      };
      const broad=[18,15,12,8][Math.abs(i)];
      const start=point(.24,-5);
      blade.lineTo(...start);
      for(let side of [-1,1]) {
        for(let j=0;j<7;j++) {
          const t=.27+(side<0?j:6-j)*.091;
          const spread=side*broad*(.28+.72*Math.sin((t-.13)*4.1))*(.91+.18*rand());
          if(side===1)blade.lineTo(...point(t+.06,spread));
          blade.lineTo(...point(t,spread*.81));
          if(side===-1)blade.lineTo(...point(t+.06,spread));
          if(j%2===1){ribs.moveTo(...point(t-.1,0));ribs.lineTo(...point(t+.056,spread*.95));}
        }
        if(side===-1)blade.lineTo(...point(1,0));
      }
      blade.lineTo(...point(.24,5));
      ribs.moveTo(0,3);ribs.quadraticCurveTo(...point(.48,0),...point(.94,0));
    }
    blade.closePath();
    c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-6,29,10,61);
    c.strokeStyle='#833414';c.lineWidth=2.3;c.stroke();
    c.shadowColor='#240805a8';c.shadowBlur=9;c.shadowOffsetY=6;
    const fill=c.createLinearGradient(-38,56,36,-80);
    fill.addColorStop(0,`hsl(${hue-8} 79% ${light*.63}%)`);
    fill.addColorStop(.55,`hsl(${hue} 85% ${light}%)`);
    fill.addColorStop(1,`hsl(${hue+10} 94% ${light+16}%)`);
    c.fillStyle=fill;c.fill(blade);c.shadowColor='transparent';
    c.clip(blade);c.lineWidth=.94;c.strokeStyle='#ffe09661';c.stroke(ribs);
    for(let k=0;k<290;k++){
      c.fillStyle=k%4?'#52180827':'#fff0ab43';
      c.fillRect(rand()*172-86,rand()*137-93,rand()*2.2,rand()*2.2);
    }
    return tile;
  }

  function carpet(c,leaves,w,h) {
    const rand=randomSequence(6587);
    c.fillStyle='#582514';c.fillRect(0,0,w,h);
    for(let i=0,n=Math.ceil((w+110)*(h+110)/1830);i<n;i++){
      const x=((i*.754877666)%1)*(w+110)-55;
      const y=((i*.569840291)%1)*(h+110)-55;
      const size=80+rand()*76;
      c.save();c.translate(x,y);c.rotate(rand()*6.28);
      c.drawImage(leaves[i%leaves.length],-size/2,-size/2,size,size);
      c.restore();
    }
    const light=c.createLinearGradient(0,0,w*.84,h);
    ['#2e0d099e','#ffbb442b','#3e09125b','#e88b1826','#29080575'].forEach((col,i)=>light.addColorStop(i/4,col));
    c.fillStyle=light;c.fillRect(0,0,w,h);
  }

  function snowflake() {
    const flake=document.createElement('canvas');
    flake.width=flake.height=48;
    const c=flake.getContext('2d');
    const glow=c.createRadialGradient(24,26,2,24,26,23);
    glow.addColorStop(0,'#7b9dcfa6');
    glow.addColorStop(.53,'#7194b939');
    glow.addColorStop(1,'#7297c200');
    c.fillStyle=glow;c.fillRect(0,0,48,48);
    const core=c.createRadialGradient(24,22,0,24,22,12);
    core.addColorStop(0,'white');
    core.addColorStop(.62,'#ffffffee');
    core.addColorStop(1,'#ffffff00');
    c.fillStyle=core;c.fillRect(0,0,48,48);
    return flake;
  }
  function raindrop(c,x,y,r,phase) {
    if(phase<.67){
      c.lineWidth=r*.36;c.strokeStyle='#d7efff';c.beginPath();
      c.moveTo(x,y);c.lineTo(x+r*1.4,y-r*5);c.stroke();
    } else {
      const age=(phase-.67)/.33;
      c.globalAlpha*=1-age;
      const radius=(.42+age*5.7)*r;
      for(const [offset,color] of [[1,'#081b32'],[0,'#d1efff']]){
        c.beginPath();c.arc(x,y+offset,radius,0,Math.PI*2);
        c.lineWidth=1.25-age*.55;c.strokeStyle=color;c.stroke();
      }
      if(age<.65){
        c.beginPath();c.arc(x,y,radius*.57,0,Math.PI*2);
        c.lineWidth=.62;c.strokeStyle='#9bc1e7';c.stroke();
      }
    }
  }
  const climates={
    snow:{count:660,base:.18,speed:.066},
    maple:{count:60,base:.17,speed:.094},
    rain:{count:360,base:.22,speed:.86}
  };
  window.createWeather = scene => {
    const land=document.createElement('canvas');
    land.className='terrain';
    const air=document.createElement('canvas');
    air.className='precipitation';
    scene.append(land,air);
    const ground=land.getContext('2d',{alpha:false});
    const ctx=air.getContext('2d');
    const material=document.createElement('canvas');
    const flake=snowflake();
    let terrain, leaves, frame;
    function stop(){
      cancelAnimationFrame(frame);
      land.hidden=air.hidden=true;
    }
    function show(mode,still){
      const climate=climates[mode];
      land.hidden=air.hidden=true;
      const w=innerWidth,h=innerHeight;
      const ratio=Math.min(2.5,Math.max(1.4,devicePixelRatio),Math.sqrt(5200000/(w*h)));
      const scale=ratio*(w<750 ? .73:1);
      land.width=Math.round(w*ratio);land.height=Math.round(h*ratio);
      if(mode==='maple'){
        const rand=randomSequence(441);
        leaves??=Array.from({length:32},(_,i)=>leafSprite(rand,i));
        ground.setTransform(scale,0,0,scale,0,0);
        carpet(ground,leaves,land.width/scale,land.height/scale);
        land.hidden=false;
      }else{
        if(terrain===undefined){
          try{terrain=relief(material)}catch(error){console.warn(error);terrain=null}
        }
        if(terrain && !material.getContext('webgl2').isContextLost()){
          material.width=land.width;material.height=land.height;
          terrain(mode,scale);
          ground.drawImage(material,0,0);
          material.width=material.height=1;
          land.hidden=false;
        }
      }
      if(still)return;
      const dpr=Math.min(devicePixelRatio,2,Math.sqrt(3300000/(w*h)));
      air.width=Math.round(w*dpr);air.height=Math.round(h*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      air.hidden=false;
      const rand=randomSequence(978);
      const particles=Array.from({length:Math.round(climate.count*Math.min(1.6,Math.max(.36,w*h/1280000)))},()=>({
        x:rand(),y:rand(),z:rand(),start:rand(),angle:rand()*6.28,speed:climate.speed*(.61+rand()*.85)
      }));
      function progress(){
        return Math.max(0,Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-h)));
      }
      let intensity=progress(), t=0, last=performance.now()-34;
      function draw(now){
        frame=requestAnimationFrame(draw);
        if(now-last<32)return;
        const dt=Math.min(.09,(now-last)/1000);
        last=now;t+=dt;
        intensity+=(progress()-intensity)*(1-Math.exp(-dt*4));
        const active=particles.length*(climate.base+(1-climate.base)*intensity);
        ctx.clearRect(0,0,w,h);
        for(let i=0;i<active;i++){
          const a=particles[i],age=t*a.speed+a.start;
          const phase=age%1, cycle=Math.floor(age);
          const z=.34+a.z*.76;
          const x=(a.x+cycle*.618034)%1;
          const opacity=Math.min(1,(active-i)*.25,phase*15,(1-phase)*12);
          ctx.globalAlpha=opacity*(.46+.44*z);
          if(mode==='rain'){
            const target=(a.y+cycle*.41421)%1*h;
            const dy=Math.max(0,.67-phase)*h;
            raindrop(ctx,x*w+dy*.28,target-dy,3.4*z,phase);
          }else{
            const wind=Math.sin(t*.65+a.angle)+.64*Math.sin(t*.42);
            const px=x*(w+130)-65+wind*44*z;
            const py=phase*(h+125)-62;
            if(mode==='snow'){
              const r=2+8*z*z;
              ctx.drawImage(flake,px-r,py-r,r*2,r*2);
            }else{
              const size=(54+z*70)*(w<750 ? .68:1);
              const flip=Math.cos(t*1.85+a.angle);
              ctx.save();ctx.translate(px,py+13*wind);
              ctx.rotate(a.angle+Math.sin(t+a.angle)*.81+t*.41);
              ctx.transform(1,.24*wind,.18*wind,.12+.88*Math.abs(flip),0,0);
              ctx.globalAlpha=opacity*(.83+.17*Math.abs(flip));
              ctx.drawImage(leaves[i%leaves.length],-size/2,-size/2,size,size);
              ctx.restore();
            }
          }
        }
      }
      draw(performance.now());
    }
    return {stop,show};
  };
})();
