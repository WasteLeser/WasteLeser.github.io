(() => {
  'use strict';
  // A tileable orange-peel height map. Bake the slopes once, not once per frame.
  function relief(size) {
    const heights = new Float32Array(size*size);
    const pixels = new Uint8Array(size*size*4);
    let seed = 9421;
    const random = () => ((seed = Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    const table = Float32Array.from({length:16384},random);
    function noise(x,y,n) {
      const i=Math.floor(x), j=Math.floor(y);
      let u=x-i,v=y-j;
      u*=u*(3-2*u);
      v*=v*(3-2*v);
      const a=i%n, b=(i+1)%n, c=j%n*128, d=(j+1)%n*128;
      return (1-v)*(table[c+a]*(1-u)+table[c+b]*u)+v*(table[d+a]*(1-u)+table[d+b]*u);
    }
    function cells(x,y,n) {
      const i=Math.floor(x), j=Math.floor(y);
      let m=3;
      for(let oy=-1;oy<=1;oy++) for(let ox=-1;ox<=1;ox++) {
        const a=((j+oy+n)%n*128+(i+ox+n)%n)*2;
        const dx=i+ox+table[a]-x, dy=j+oy+table[a+1]-y;
        const r=dx*dx+dy*dy;
        const k=Math.max(.24-Math.abs(r-m),0);
        m=Math.min(m,r)-k*k/.96;
      }
      return Math.exp(-3.2*m);
    }
    for(let i=0;i<heights.length;i++) {
      const u=i%size/size,v=Math.floor(i/size)/size;
      const x=u+(noise(u*7,v*7,7)-.5)*.032;
      const y=v+(noise(v*11,u*11,11)-.5)*.021;
      heights[i]=.63*cells(32*x,32*y,32)+.28*cells(56*y,56*x,56)+.09*noise(u*116,v*116,116);
    }
    const mask=size-1;
    for(let i=0;i<heights.length;i++) {
      const row=i&~mask;
      const dx=heights[row+((i+1)&mask)]-heights[row+((i-1)&mask)];
      const dy=heights[(i+size)%heights.length]-heights[(i+heights.length-size)%heights.length];
      pixels.set([128+115*dx,128+115*dy,heights[i]*230,random()*255],4*i);
    }
    return pixels;
  }
  const vertex = `#version 300 es
    out vec2 uv;
    void main() {
      uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec2 uv;
    out vec4 pixel;
    uniform sampler2D field, grain;
    uniform vec2 screen, lamp, crop;
    uniform float span, fog, clock;
    uniform bool mesh, rain, photo;

    ${window.rainField}
    void main() {
      vec2 pos=uv*screen;
      vec2 coord=(uv-.5)*crop+.5;
      float edge=span*.5-abs(pos.x-screen.x*.5);
      if(edge<0.) { pixel=vec4(textureLod(field,coord,0.).rgb,1.); return; }
      vec4 n=texture(grain,pos/164.);
      vec2 slope=n.rg*2.-1.;
      vec4 water=vec4(0.);
      if(rain) {
        vec4 a=droplets(pos,vec2(114.,352.),1.,.24,8.);
        vec4 b=droplets(pos+vec2(37.,111.),vec2(97.,313.),.83,-.21,6.);
        vec4 c=droplets(pos+vec2(59.,17.),vec2(76.,286.),.66,.015,4.5);
        water=a.z>b.z?a:b;
        if(c.z>water.z) water=c;
        water.w=min(1.,max(max(a.w,b.w),c.w));
        // Fine condensation breathes slowly, clearing behind passing drops.
        vec2 cell=pos/24.;
        vec3 seed=hash(floor(cell));
        float phase=fract(clock*(.09+.06*seed.z)+seed.y);
        vec2 bead=(fract(cell)-.19-.62*seed.xy)*24./(.68+1.48*seed.z);
        float life=smoothstep(.03,.24,phase)*(1.-smoothstep(.58,.94,phase));
        float dew=(1.-smoothstep(.52,1.,dot(bead,bead)))*life*(1.-water.w);
        if(dew>water.z) water.xyz=vec3(bead,dew);
      }
      float wet=clamp(water.z+water.w*.86,0.,1.);
      vec2 lens=water.xy*water.z;
      slope=mix(slope,lens*.86,wet);
      vec2 offset=(slope*6.8+lens*8.)*crop/screen;
      vec4 base=textureLod(field,coord,2.);
      float dist=photo ? clamp(.78-.49*uv.y+.42*(.48-base.g),.08,1.) : base.a;
      float blur=fog*(.05+dist*dist*1.65)*(1.-wet*.96);
      float lod=log2(1.+blur*float(textureSize(field,0).y)*crop.y/screen.y);
      vec3 c=textureLod(field,coord+offset,lod).rgb;
      c.r=textureLod(field,coord+offset*1.044,lod).r;
      c.b=textureLod(field,coord+offset*.956,lod).b;

      vec3 normal=normalize(vec3(slope,1.));
      vec3 eye=normalize(vec3((lamp-uv)*vec2(.72,.5),1.));
      vec3 light=normalize(vec3((lamp-.5)*.56+vec2(-.26,.32),1.));
      float nh=max(dot(normal,normalize(eye+light)),0.);
      float fresnel=pow(1.-max(0.,dot(eye,normal)),3.);
      float gloss=.086*pow(nh,18.)+.21*pow(nh,185.)+.26*fresnel;
      if(mesh) {
        vec2 g=(pos+slope*1.75+lens*3.)/42.;
        vec2 d=abs(fract(g+.5)-.5)*42.;
        float line=1.-smoothstep(.21,1.18,min(d.x,d.y));
        c=mix(c,vec3(.12,.19,.18)+.37*pow(nh,24.),line*.42);
      }
      c+=vec3(.96,.99,1.)*(gloss+(n.a-.5)*.066+(n.b-.5)*.064);
      float rim=smoothstep(.52,.9,length(water.xy));
      float sparkle=1.-smoothstep(.06,.32,length(water.xy-vec2(-.34,.4)));
      c+=water.z*(.62*sparkle+.32*pow(nh,42.)-.25*rim-.16*water.y);
      c+=water.w*(1.-water.z)*.115;
      c+=.25*exp(-edge*.37);
      pixel=vec4(c,1.);
    }`;

  window.createWiredGlass = (gl,link) => {
    const program=link(gl,vertex,fragment);
    const uniforms={};
    for(const name of ['screen','lamp','crop','span','fog','clock','mesh','rain','photo','grain']) {
      uniforms[name]=gl.getUniformLocation(program,name);
    }
    const vao=gl.createVertexArray();
    const grain=gl.createTexture(), field=gl.createTexture();
    const fbo=gl.createFramebuffer(), depth=gl.createRenderbuffer();
    const tex=gl.TEXTURE_2D, fb=gl.FRAMEBUFFER;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(tex,grain);
    gl.texImage2D(tex,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,relief(256));
    gl.generateMipmap(tex);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(tex,field);
    gl.texParameteri(tex,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(tex,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(tex,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    let source, w, h;
    return {
      begin(image) {
        if(image) {
          if(source===image) return;
          const limit=gl.getParameter(gl.MAX_TEXTURE_SIZE);
          w=image.naturalWidth;
          h=image.naturalHeight;
          if(Math.max(w,h)>limit) throw Error('Image exceeds texture limit');
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
          try { gl.texImage2D(tex,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image); }
          finally { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false); }
          gl.generateMipmap(tex);
          source=image;
          return;
        }
        // Keep the distance of each visible blade in the alpha channel.
        gl.bindFramebuffer(fb,fbo);
        if(source || w!==gl.drawingBufferWidth || h!==gl.drawingBufferHeight) {
          source=null;
          w=gl.drawingBufferWidth;
          h=gl.drawingBufferHeight;
          gl.texImage2D(tex,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
          gl.framebufferTexture2D(fb,gl.COLOR_ATTACHMENT0,tex,field,0);
          gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
          gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
          gl.framebufferRenderbuffer(fb,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
          if(gl.checkFramebufferStatus(fb)!==gl.FRAMEBUFFER_COMPLETE) {
            gl.bindFramebuffer(fb,null);
            throw Error('Glass framebuffer unavailable');
          }
        }
      },
      draw(pane,time,grassProgram,reuseField) {
        gl.bindFramebuffer(fb,null);
        if(!source && !reuseField) gl.generateMipmap(tex);
        gl.disable(gl.DEPTH_TEST);
        gl.bindVertexArray(vao);
        gl.useProgram(program);
        const [width,height]=pane.screen;
        const ratio=source ? (width/height)/(w/h) : 1;
        gl.uniform2f(uniforms.crop,Math.min(1,ratio),Math.min(1,1/ratio));
        gl.uniform2f(uniforms.screen,width,height);
        gl.uniform2f(uniforms.lamp,pane.light[0],1-pane.light[1]);
        gl.uniform1f(uniforms.span,pane.width);
        gl.uniform1f(uniforms.fog,pane.blur);
        gl.uniform1f(uniforms.clock,time);
        gl.uniform1i(uniforms.mesh,pane.mesh);
        gl.uniform1i(uniforms.rain,pane.rain);
        gl.uniform1i(uniforms.photo,!!source);
        gl.uniform1i(uniforms.grain,1);
        gl.drawArrays(gl.TRIANGLES,0,3);
        gl.bindVertexArray(null);
        gl.useProgram(grassProgram);
        gl.enable(gl.DEPTH_TEST);
      },
      dispose() {
        gl.deleteFramebuffer(fbo);
        gl.deleteRenderbuffer(depth);
        gl.deleteTexture(field);
        gl.deleteTexture(grain);
        gl.deleteVertexArray(vao);
        gl.deleteProgram(program);
      }
    };
  };
})();
