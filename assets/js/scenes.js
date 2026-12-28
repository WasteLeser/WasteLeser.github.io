// Full-screen backgrounds share one WebGL context with the meadow and reading glass.
(() => {
  window.rainField = `
    vec3 hash(vec2 p) {
      vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
      a+=dot(a,a.yzx+19.19);
      return fract((a.xxy+a.yzz)*a.zyx);
    }
    // Shear the entire lane before indexing it, so drops can cross the pane without clipping.
    vec4 droplets(vec2 p,vec2 cell,float speedScale,float lean,float radius) {
      p.x+=lean*p.y;
      float lane=floor(p.x/cell.x);
      float seed=hash(vec2(lane,23.+lean)).x;
      float speed=(158.+108.*seed)*speedScale;
      float fall=clock*speed;
      float y=p.y;
      p.y+=fall+cell.y*seed;
      vec3 r=hash(floor(p/cell));
      vec2 d=mod(p,cell)-cell*vec2(.39+.22*r.x,.18+.12*r.y);
      float size=radius*(.46+.54*r.z);
      // The drop and its wake sample the same smooth route at each height.
      float segment=y/(74.+68.*r.x)+r.z*29.;
      vec2 key=vec2(floor(segment),r.y*117.);
      float a=hash(key).y, b=hash(key+vec2(1.,0.)).y;
      float bend=mix(a,b,smoothstep(0.,1.,fract(segment)))-.5;
      d.x-=cell.x*.45*bend+1.6*sin(y*.045+r.x*26.);
      vec2 q=d/vec2(size,size*1.12);
      float m=dot(q,q);
      float bead=1.-smoothstep(.76,1.,m);
      float age=max(d.y,0.)/speed;
      float fade=1.-smoothstep(.025,.31,age);
      float width=mix(.32,size*.42,fade);
      float trail=fade*smoothstep(.35,1.,q.y)*(1.-smoothstep(.1,width+.52,abs(d.x)));
      return vec4(q,bead,trail);
    }
`;
  const vertex = `#version 300 es
    out vec2 uv;
    void main() {
      uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  const common = `#version 300 es
    precision highp float;
    in vec2 uv;
    out vec4 pixel;
    uniform vec2 screen;
    uniform float clock;
    const float PI=3.14159265;
    mat2 rotation(float a) {return mat2(cos(a),sin(a),-sin(a),cos(a));}
    vec2 rnd(vec2 p) {
      vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
      v+=dot(v,v.yzx+33.33);
      return fract((v.xx+v.yz)*v.zy);
    }
    float noise(vec2 p) {
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(rnd(i).x,rnd(i+vec2(1,0)).x,f.x),
                 mix(rnd(i+vec2(0,1)).x,rnd(i+1.).x,f.x),f.y);
    }
    float hills(vec2 p) {
      float h=0.,amp=.54;
      for(int i=0;i<4;i++){
        h+=amp*noise(p);
        p=mat2(1.6,1.2,-1.2,1.6)*p+23.;
        amp*=.48;
      }
      return h;
    }
    float disc(vec2 d,float r,float feather) {
      return 1.-smoothstep(r-feather,r+feather,length(d));
    }
    float stars(vec2 p,float zoom) {
      vec2 g=p*zoom, id=floor(g), r=rnd(id);
      vec2 d=fract(g)-.2-r*.6;
      float a=.64+.32*sin(1.2*clock+75.*r.y);
      return a*smoothstep(.69,1.,r.x)*exp(-dot(d,d)*360.);
    }
    float treeLine(vec2 p,float base,float zoom){
      float g=p.x*zoom;
      float r=rnd(vec2(floor(g),zoom)).y;
      float h=(p.y-base)*zoom/(1.7+2.9*r);
      float w=(1.-h)*(.43+.08*sin(floor(h*7.)))+.09*fract(h*5.);
      return (1.-smoothstep(.95,1.,h))*(1.-smoothstep(w-.025,w+.025,abs(fract(g)-.5)));
    }
    vec3 peaks(vec3 sky,vec2 p,vec3 farTint,vec3 pine) {
      float h=hills(vec2(4.5*p.x,31.));
      float edge=.12+.33*h;
      float crest=smoothstep(edge-.12,edge,p.y+.045*noise(p*48.));
      sky=mix(sky,farTint*(.74+.35*crest),1.-smoothstep(edge,edge+.002,p.y));
      for(int i=0;i<2;i++){
        float z=float(i);
        float base=.08-.09*z+.17*hills(vec2(p.x*4.2,z*7.));
        float trees=treeLine(p,base,78.-40.*z);
        sky=mix(sky,mix(farTint,pine,.58+.42*z),max(trees,1.-smoothstep(base-.01,base,p.y)));
      }
      return sky;
    }
    float snowDust(vec2 p,float z,float density) {
      float t=clock*(.034+.037*z);
      vec2 f=p+vec2(-t*.42+.025*sin(p.y*4.+t*3.+z*8.),t);
      vec2 g=f*density+z*73.;
      vec2 r=rnd(floor(g));
      vec2 d=fract(g)-.23-r*.54;
      float rad=(.012+.026*r.y)*z;
      return disc(d,rad,rad*.72+.009)*(.25+.72*r.x);
    }
  `;
  const scenes = {
    aurora: `
    vec3 scene(vec2 p){
      float t=clock*.105;
      vec3 sky=mix(vec3(.027,.052,.154),vec3(.14,.31,.46),pow(1.-p.y,2.));
      sky+=stars(p,87.)+stars(p+.6,41.);
      for(int i=0;i<3;i++){
        float layer=float(i);
        float x=p.x*(2.8+layer*.85)+layer*12.;
        float wave=hills(vec2(x+t*.4,layer+t*.32));
        float hem=.33+layer*.081+.35*wave+.072*sin(x*2.3-t);
        float y=p.y-hem;
        float folds=.44+.65*noise(vec2(x*7.+wave*2.,t));
        float rays=.5+.5*noise(vec2((x+.29*y)*53.,t*2.));
        float veil=smoothstep(-.03,.012,y)*exp(-max(y,0.)*(6.3+layer))*folds;
        float rim=.38*exp(-42.*abs(y));
        vec3 hue=mix(vec3(.11,.97,.62),vec3(.46,.32,1.),smoothstep(.02,.24,y+layer*.023));
        sky+=hue*(veil*rays+rim*folds)*.66;
      }
      return peaks(sky,p,vec3(.105,.19,.29),vec3(.016,.055,.10));
    }`,
    snow: `
    vec3 scene(vec2 p) {
      float haze=hills(vec2(p.x*3.+clock*.012,p.y*4.));
      vec3 sky=mix(vec3(.99,.8,.68),vec3(.34,.52,.72),smoothstep(.25,1.12,p.y));
      sky+=.21*(haze-.35);
      vec2 sun=p-vec2(-.28,.56);
      sky+=vec3(1.,.83,.6)*(.45*disc(sun,.057,.005)+.35*exp(-length(sun)*7.));
      sky=peaks(sky,p,vec3(.67,.74,.82),vec3(.105,.218,.304));
      float slope=.052+.075*sin(4.*p.x+2.);
      sky=mix(sky,vec3(.77,.85,.94)+.12*p.y,1.-smoothstep(slope,slope+.003,p.y));
      float flakes=snowDust(p,.64,36.)+snowDust(p,1.14,18.)+.79*snowDust(p,1.52,8.);
      return mix(sky,vec3(1.),min(1.,flakes));
    }`,
    crystal: `
    float branch(vec2 q) {
      float sector=PI/3.;
      float a=mod(atan(q.y,q.x)+.5*sector,sector)-.5*sector;
      q=vec2(cos(a),abs(sin(a)))*length(q);
      float arm=max(q.x-1.,q.y-.024);
      for(int i=0;i<4;i++){
        float x=.20+.186*float(i);
        vec2 b=rotation(-.9)*(q-vec2(x,0.));
        arm=min(arm,max(abs(b.y)-.018,max(-b.x,b.x-(1.-x)*.42)));
      }
      return min(arm,abs(q.x-.29)-.017);
    }
    vec3 scene(vec2 p) {
      vec3 col=mix(vec3(.046,.107,.22),vec3(.26,.60,.70),hills(p*2.1+.015*clock));
      col+=vec3(.4,.3,.55)*pow(1.-p.y,3.);
      col+=.34*stars(p,35.);
      for(int i=0;i<3;i++){
        float k=float(i);
        vec2 v=rotation(.42*k-.36)*(p+vec2(.055*sin(clock*.22+k+p.y*3.),clock*(.024+k*.012)))*(7.7-2.5*k)+k*9.;
        vec2 r=rnd(floor(v));
        vec2 d=fract(v)-.32-.36*r;
        float radius=.12+.15*r.y;
        float glow=exp(-30.*dot(d,d));
        col+=vec3(.42,.71,.96)*glow*.24;
        if(length(d)<radius*1.09 && r.x>.42){
          float ice=branch(rotation(clock*(r.x-.55)+r.y*9.)*d/radius);
          col+=vec3(.79,.94,1.)*(1.-smoothstep(-.02,.025+(2.-k)*.042,ice))*(.4+.21*k);
        }
      }
      return col+.48*snowDust(p,.82,23.);
    }`,
    pool: `
    float caustics(vec2 p,float t) {
      vec2 anchor=floor(p), q=fract(p);
      float first=4.,second=4.;
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
        vec2 offset=vec2(x,y);
        vec2 d=offset+.5+.39*sin(t+6.283*rnd(anchor+offset))-q;
        float dist=dot(d,d);
        second=min(second,max(first,dist));
        first=min(first,dist);
      }
      float gap=sqrt(second)-sqrt(first);
      return exp(-gap*gap*500.)+.37*exp(-gap*gap*45.);
    }
    vec3 scene(vec2 p){
      float t=.46*clock;
      vec2 q=p*6.7;
      q+=.46*vec2(noise(q+t*.7),noise(q.yx-t*.53));
      q+=.084*sin(q.yx*4.6+t);
      float l=caustics(q,t);
      float m=caustics(rotation(.4)*q*1.07,t+.6);
      float depth=clamp(.23+p.y*.4+.29*noise(q*.36+t*.12)+.12*sin(3.*p.x+t*.4),0.,1.);
      vec3 c=mix(vec3(.018,.245,.42),vec3(.29,.86,.82),depth);
      c+=vec3(.65,.95,1.)*(.26*l+.13*m+.21*l*m)*(.53+depth*.52);
      return c;
    }`,
    sakura: `
    vec3 scene(vec2 p){
      float t=clock*.13;
      vec3 c=mix(vec3(1.,.83,.80),vec3(.46,.69,.84),p.y);
      c+=vec3(.27,.21,.16)*exp(-length(p-vec2(.3,.65))*3.);
      c+=.17*hills(vec2(3.*p.x-t*.07,13.*p.y));
      for(int i=0;i<3;i++){
        float z=float(i);
        float ridge=.21-.108*z+.17*sin(3.5*p.x+3.*z)+.16*hills(vec2(p.x*5.,z*4.));
        c=mix(c,mix(vec3(.74,.62,.74),vec3(.36,.34,.49),z*.44),1.-smoothstep(ridge,ridge+.016,p.y));
      }
      for(int i=0;i<4;i++){
        float z=float(i);
        vec2 g=p*vec2(1.,1.28);
        g+=vec2(-t*(.47+.16*z)+.09*sin(p.y*5.+t*2.+z),t*(.32+.09*z));
        g=g*(13.-3.35*z)+z*4.;
        vec2 r=rnd(floor(g));
        vec2 d=fract(g)-.26-r*.48;
        if(r.x>.17 && dot(d,d)<.055){
          vec2 q=rotation(r.x*7.+sin(t*3.+r.y*19.)*1.3+t)*d/(.065+.083*r.y);
          q.x/=.23+.53*abs(cos(t*5.+r.x*22.));
          q.x+=.19*q.y*q.y;
          float e=length(q)-.91+.26*exp(-abs(q.x)*10.)*max(q.y,0.);
          vec3 petal=mix(vec3(1.,.52,.64),vec3(1.,.97,.87),smoothstep(-1.,.7,q.x+.3*q.y));
          c=mix(c,petal,(1.-smoothstep(-.1,.16,e))*(.57+z*.13));
        }
      }
      return c;
    }`,
    drive: `${window.rainField}
    vec3 road(vec2 p) {
      float t=clock*.25;
      float y=p.y-.49;
      float street=1.-smoothstep(-.04,.05,y);
      vec3 c=mix(vec3(.024,.053,.104),vec3(.23,.254,.36),exp(-abs(y)*6.));
      float x=p.x+.087*sin(t*.36);
      float shimmer=street*noise(vec2(p.x*31.,p.y*135.+clock*5.));
      for(int i=0;i<9;i++){
        float z=fract((float(i)+t)/9.);
        float s=z*z;
        for(int side=-1;side<=1;side+=2) {
          float k=float(side);
          vec2 d=vec2(x-k*(.06+s*.93),mix(y-.018-s*.38,y+.035+s*.42,street));
          d.x+=shimmer*.037;
          d.y*=1.-.83*street;
          float radius=.009+.036*s;
          float glow=disc(d,radius,radius*.24)*.56+.28*exp(-length(d)/radius*.8);
          c+=mix(vec3(1.,.49,.16),vec3(.32,.72,1.),step(0.,k))*glow*(.34+.9*s)*(1.-street*.59);
        }
      }
      for(int i=0;i<5;i++) {
        float z=fract((float(i)+t*1.3)/5.);
        float s=z*z;
        float k=mod(float(i),2.)*2.-1.;
        vec2 d=vec2(abs(x-k*(.045+.57*s))-(.014+.06*s),y+.024+s*.23);
        d.y*=1.-.46*street;
        float r=.012+.034*s;
        vec3 tint=k<0.?vec3(.68,.87,1.):vec3(1.,.105,.032);
        c+=tint*(disc(d,r,r*.24)+.63*exp(-length(d)/r));
        c+=tint*s*street*exp(-abs(d.x+shimmer*.04)*25.)*.48*shimmer;
      }
      return c;
    }
    vec3 scene(vec2 p){
      vec2 u=p*780.;
      vec4 a=droplets(u,vec2(86.,280.),.94,.16,10.);
      vec4 b=droplets(u+17.,vec2(63.,204.),.75,-.19,6.);
      vec4 w=a.z>b.z?a:b;
      vec2 grid=u/26.;
      vec2 r=rnd(floor(grid));
      vec2 q=(fract(grid)-.19-.62*r)/(.037+.077*r.x);
      float dew=disc(q,.85,.18)*smoothstep(.37,.75,r.y)*(.68+.32*sin(clock+r.x*32.));
      float trail=max(a.w,b.w);
      vec2 normal=w.xy*w.z+q*dew*(1.-trail);
      float wet=clamp(w.z+trail+dew,0.,1.);
      vec3 c=road(p+normal*.068);
      c=mix(c,vec3(.25,.35,.46),.19*(1.-wet));
      c+=(.33*disc(normal-vec2(-.25,.37),.21,.16)-.13*normal.y)*wet+.044*trail;
      return c;
    }`
  };
  window.createScene=(gl,link,id)=>{
    if(!Object.hasOwn(scenes,id)) throw Error('Unknown background: '+id);
    const fragment=common+scenes[id]+`
      void main(){
        vec2 p=vec2((uv.x-.5)*screen.x/screen.y,uv.y);
        vec3 c=scene(p);
        c*=1.-.29*dot(uv-.5,uv-.5);
        c+=(rnd(gl_FragCoord.xy).x-.5)/140.;
        pixel=vec4(c,.83-.42*uv.y);
      }`;
    const program=link(gl,vertex,fragment);
    const size=gl.getUniformLocation(program,'screen');
    const clock=gl.getUniformLocation(program,'clock');
    const vao=gl.createVertexArray();
    return {
      id,
      draw(time,previous){
        gl.useProgram(program);
        gl.bindVertexArray(vao);
        gl.disable(gl.DEPTH_TEST);
        gl.uniform2f(size,gl.drawingBufferWidth,gl.drawingBufferHeight);
        gl.uniform1f(clock,time);
        gl.drawArrays(gl.TRIANGLES,0,3);
        gl.enable(gl.DEPTH_TEST);
        gl.bindVertexArray(null);
        gl.useProgram(previous);
      },
      dispose(){
        gl.deleteVertexArray(vao);
        gl.deleteProgram(program);
      }
    };
  };
})();
