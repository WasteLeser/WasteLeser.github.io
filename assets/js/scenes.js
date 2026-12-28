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
      // Each lane accelerates briefly without reversing direction.
      float fall=clock*speed+15.*sin(clock*3.1+seed*28.);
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
      float fade=1.-smoothstep(.018,.19+.1*r.x,age);
      float width=mix(.32,size*.42,fade);
      float trail=fade*smoothstep(.35,1.,q.y)*(1.-smoothstep(.1,width+.52,abs(d.x)));
      // Tiny beads break off along the damp path and evaporate in place.
      float fleck=fract(y/(11.+r.x*7.)+r.y)-.5;
      float residue=(1.-smoothstep(.38,1.,dot(vec2(d.x*.72,fleck*9.),vec2(d.x*.72,fleck*9.))));
      return vec4(q,bead,trail*(.74+.26*fade)+residue*trail*.55);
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
    uniform bool night;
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
      // One drifting grid per depth. Local wobble stays inside the cell.
      float t=clock*(.018+.044*z);
      float gust=.034*sin(clock*.46+z*2.)+.012*sin(clock*.94+p.y*5.);
      vec2 f=p+vec2(-t*.24+gust*z,t);
      vec2 g=f*density+z*73.;
      vec2 r=rnd(floor(g));
      float phase=clock*(.58+r.x)+r.y*30.;
      vec2 d=fract(g)-.3-r*.4-.134*vec2(sin(phase),.42*cos(phase*1.6));
      float rad=(.014+.024*r.y)*z;
      float blur=mix(.007,.036,smoothstep(1.05,1.8,z));
      return disc(d,rad,blur)*(.21+.74*r.x)*(.85+.15*cos(phase));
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
      float altitude=smoothstep(.25,1.12,p.y);
      vec3 sky;
      if(night) {
        sky=mix(vec3(.29,.42,.59),vec3(.025,.055,.16),altitude)+.085*(haze-.45);
        sky+=.56*stars(p,62.)*altitude;
        // Put the moon in the open margin, outside the reading pane.
        vec2 q=p-vec2(-.449*screen.x/screen.y,.73);
        float r=min(.043,.029*screen.x/screen.y);
        float radius=length(q)/r;
        vec3 pearl=vec3(.88,.947,1.);
        sky+=pearl*(.25*exp(-radius*.53)+.22*exp(-abs(radius-1.)*4.));
        float maria=hills(4.*q/r);
        vec3 moon=pearl*(1.-.24*smoothstep(.42,.85,maria)-.13*radius*radius);
        sky=mix(sky,moon,disc(q,r,1.4/screen.y));
        sky=peaks(sky,p,vec3(.245,.336,.49),vec3(.034,.076,.16));
      } else {
        sky=mix(vec3(.99,.8,.68),vec3(.34,.52,.72),altitude)+.21*(haze-.35);
        vec2 sun=p-vec2(-.449*screen.x/screen.y,.62);
        sky+=vec3(1.,.83,.6)*(.45*disc(sun,min(.052,.031*screen.x/screen.y),.004)+.35*exp(-length(sun)*7.));
        sky=peaks(sky,p,vec3(.67,.74,.82),vec3(.105,.218,.304));
      }
      float slope=.052+.075*sin(4.*p.x+2.);
      sky=mix(sky,(night?vec3(.34,.46,.62):vec3(.77,.85,.94))+.12*p.y,1.-smoothstep(slope,slope+.003,p.y));
      float flakes=.61*snowDust(p,.57,38.)+snowDust(p,.91,23.)+.86*snowDust(p,1.23,14.)+.52*snowDust(p,1.68,6.);
      return mix(sky,vec3(1.),min(1.,flakes));
    }`,
    crystal: `
    float branch(vec2 q,float seed) {
      float sector=PI/3.;
      float a=mod(atan(q.y,q.x)+.5*sector,sector)-.5*sector;
      q=vec2(cos(a),abs(sin(a)))*length(q);
      float arm=max(q.x-1.,q.y-.024);
      for(int i=0;i<4;i++){
        float x=.17+.035*seed+.192*float(i);
        vec2 b=rotation(-.77-.28*seed)*(q-vec2(x,0.));
        float len=(1.-x)*(.32+.19*seed);
        arm=min(arm,max(abs(b.y)-.021,max(-b.x,b.x-len)));
        vec2 twig=rotation(.96)*(b-vec2(len*.52,0.));
        arm=min(arm,max(abs(twig.y)-.014,max(-twig.x,twig.x-.38*len)));
      }
      return min(arm,abs(q.x-.29)-.017);
    }
    vec3 scene(vec2 p) {
      vec3 col=mix(vec3(.046,.107,.22),vec3(.26,.60,.70),hills(p*2.1+.015*clock));
      col+=vec3(.4,.3,.55)*pow(1.-p.y,3.);
      col+=.34*stars(p,35.);
      for(int i=0;i<3;i++){
        float k=float(i);
        vec2 drift=vec2(.058*sin(clock*.32+k+p.y*2.),clock*(.023+k*.017));
        vec2 v=(p+drift)*(7.7-2.5*k)+k*9.;
        vec2 r=rnd(floor(v));
        vec2 d=fract(v)-.34-.32*r;
        float radius=.16+.134*r.y;
        float glow=exp(-30.*dot(d,d));
        col+=vec3(.42,.71,.96)*glow*.24;
        if(length(d)<radius*1.09 && r.x>.42){
          float tilt=clock*(.45+r.y*.36)+r.x*31.;
          vec2 plane=rotation(tilt*.53)*d/radius;
          plane.x/=.46+.54*abs(cos(tilt));
          float ice=branch(rotation(clock*(r.x-.55)+r.y*9.)*plane,r.y);
          float glint=pow(.5+.5*cos(tilt*2.+plane.y*3.),6.);
          float focus=.024+(2.-k)*.029;
          col+=mix(vec3(.52,.81,.97),vec3(1.),glint)*(1.-smoothstep(-focus,focus,ice))*(.44+.24*k);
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
    const night=gl.getUniformLocation(program,'night');
    const vao=gl.createVertexArray();
    return {
      id,
      draw(time,previous){
        gl.useProgram(program);
        gl.bindVertexArray(vao);
        gl.disable(gl.DEPTH_TEST);
        gl.uniform2f(size,gl.drawingBufferWidth,gl.drawingBufferHeight);
        gl.uniform1f(clock,time);
        if(night) gl.uniform1i(night,document.documentElement.dataset.theme==='dark' ? 1 : 0);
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
