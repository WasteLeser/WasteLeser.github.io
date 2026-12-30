(() => {
  'use strict';

  // Height, width, flexibility, spread, and chance of growing across the prevailing wind.
  const species = [
    [1,    1,    1,    .48, 0],
    [.66,  1.38, .73,  .65, 0],
    [1.34, .84,  1.24, .36, 0],
    [.96,  .95,  .92,  .8,  1],
    [1.27, .52,  .46,  .27, 0]
  ];
  function randomSource(seed) {
    return () => {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0;
      return (seed >>> 0) / 4294967296;
    };
  }
  function field(count, aspect) {
    const rand = randomSource(1147);
    const grid = Float32Array.from({length: 65536}, () => rand()*2-1);
    function noise(x,y) {
      const i = Math.floor(x), j = Math.floor(y);
      let u = x-i, v = y-j;
      u *= u*(3-2*u);
      v *= v*(3-2*v);
      const a = (i+256*j)&65535;
      return (1-v)*((1-u)*grid[a]+u*grid[(a+1)&65535])
           + v*((1-u)*grid[(a+256)&65535]+u*grid[(a+257)&65535]);
    }
    const blades = new Float32Array(count*12);
    // R2 low-discrepancy sequence. Every density uses a prefix of the same meadow.
    for (let i=0; i<count; i++) {
      const x = ((.5+i*.75487766625)%1-.5)*(aspect+.38);
      const y = ((.5+i*.569840291)%1)*1.55-.18;
      const a = x + .105*noise(3*x,5*y) + .023*noise(14*x,17*y);
      const b = y + .066*noise(4*x+65,5*y) + .016*noise(13*x,21*y);
      const ridge = noise(4*a,9*b);
      const eddy = noise(8*a,18*b+27);
      const roll = .028*noise(x*2,y*4) + .009*ridge;
      const r = rand();
      const [h,w,f,spread,wild] = species[r<.53 ? 0 : r<.71 ? 1 : r<.87 ? 2 : r<.96 ? 3 : 4];
      const angle = wild ? rand()*6.283 : .15+ridge*1.48+eddy*.7+(rand()-.5)*spread*1.46;
      const height = h*(.86+rand()*.29)*(.93+.14*eddy);
      const lean = (.34+.36*rand()+.19*ridge)*f;
      const tint = noise(a*3,b*7+50)*.38 + rand()*.42;
      blades.set([x,y,roll,height, w*(.7+.65*rand()),f*(.8+.35*rand()),
        Math.cos(angle)*lean,Math.sin(angle)*lean,tint,rand(),rand(),rand()],i*12);
    }
    return blades;
  }

  const vertex = `#version 300 es
    precision highp float;
    layout(location=0) in vec4 root;
    layout(location=1) in vec4 shape;
    layout(location=2) in vec4 seed;
    uniform highp sampler3D breeze;
    uniform vec4 view; // aspect, time, camera travel, blade width
    out vec3 color;
    out float across;
    out float distanceToGlass;
    void main() {
      float t = view.y;
      float s = float(gl_VertexID / 2) / 7.;
      across = float(gl_VertexID % 2)*2.-1.;
      vec2 p = root.xy;
      float depth = p.y-view.z;
      float scale = .46 + .66*depth;
      vec3 uv = vec3((p.x-.066*t)*.066, (p.y-.020*t)*.142, .006*t);
      uv.xy += (textureLod(breeze,uv*.72+vec3(.21,.7,.17),0.).r-.5)*vec2(.008,.014);
      float longWave = textureLod(breeze,uv,0.).r;
      float ripple = textureLod(breeze,uv*2.31+vec3(-.009*t,0.,.014*t),0.).r;
      float gust = smoothstep(.19,.84,.71*longWave+.29*ripple);
      float flutter = sin(t*3.2+seed.z*39.+p.y*60.)*.034;
      vec2 bend = shape.zw + shape.y*vec2(.09+.83*gust+flutter,.48*(ripple-.45));
      vec2 curl = vec2(seed.w-.5,seed.z-.5)*.42;
      // Integrate a gradually turning tangent along a circular arc.
      float angle = min(2.25,length(bend)*1.31+.04);
      vec2 dir = normalize(bend+vec2(.00001));
      float phi = (.14+.86*s)*angle;
      float run = (cos(.14*angle)-cos(phi))/(.86*angle);
      float rise = (sin(phi)-sin(.14*angle))/(.86*angle);
      float length3d = root.w*.126*scale;
      vec3 blade = vec3(dir*run+curl*s*s*s*.42,rise)*length3d;
      distanceToGlass = clamp(1.05 - depth*.48 - blade.z*4.5, .02, 1.);
      vec3 tangent = normalize(vec3(dir*sin(phi)+curl*s*s*1.26,cos(phi)));
      vec2 perp = normalize(vec2(tangent.z*.78-tangent.y*.60,tangent.x));
      vec2 point = vec2(p.x,depth-root.z)+vec2(blade.x,blade.y*.60-blade.z*.78);
      float width = view.w*shape.x*scale*(1.-.925*s*s*mix(.4,1.,s))*(.77+.3*seed.y);
      point += perp*width*across;
      gl_Position = vec4(point.x*2./view.x,1.-point.y*2.,.65-p.y-blade.y*.78-blade.z*.6,1.);

      vec3 sun = normalize(vec3(-.79,-.31,.59));
      vec3 eye = vec3(0.,.78,.60);
      float diffuse = length(cross(tangent,sun));
      float glint = length(cross(tangent,normalize(sun+eye)));
      float shine = pow(glint,35.)*(.44+.56*seed.z);
      float light = clamp(.14+.59*gust+.115*seed.y+.16*diffuse+.17*shape.w,0.,1.);
      vec3 green = mix(vec3(.065,.235,.158),vec3(.54,.695,.235),light);
      green += vec3(.18,.09,-.026)*seed.x;
      float ao = smoothstep(.0,.96,s);
      color = mix(vec3(.038,.126,.10),green,.17+ao*.83);
      color += vec3(.94,.91,.56)*ao*(shine*.43+.11*gust+.06*seed.x);
      color *= .90+.13*sin(p.x*5.+p.y*8.+root.z*19.)+.09*gust;
      color = mix(color,vec3(.90,.90,.69),.34*pow(max(0.,1.-depth),3.));
    }`;
  const fragment = `#version 300 es
    precision mediump float;
    in vec3 color;
    in float across;
    in float distanceToGlass;
    out vec4 pixel;
    void main() {
      pixel = vec4(color*(1.-.13*across),distanceToGlass);
    }`;

  function link(gl,vertex,fragment) {
    const program = gl.createProgram();
    for (const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    return program;
  }
  function renderer(canvas) {
    const gl = canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'});
    if (!gl) return null;
    const program = link(gl,vertex,fragment);
    gl.useProgram(program);
    const view = gl.getUniformLocation(program,'view');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    for (let i=0;i<3;i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,16*i);
      gl.vertexAttribDivisor(i,1);
    }
    const rand = randomSource(707);
    gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,64,64,64,0,gl.RED,gl.UNSIGNED_BYTE,
      Uint8Array.from({length:64**3},()=>rand()*256));
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(.084,.215,.124,1);
    let count, aspect, width, glass, backdrop;
    return {
      select(id) {
        if (backdrop?.id === id) return;
        backdrop?.dispose();
        backdrop = null;
        aspect = null;
        if (id) backdrop = window.createScene(gl,link,id);
      },
      resize(supersample, optical) {
        const w=innerWidth, h=innerHeight;
        // Preserve display pixels up to 4K. Spend spare pixels on thin blade edges.
        const native = Math.min(devicePixelRatio,Math.sqrt(8294400/(w*h)));
        const extra = Math.min(2,Math.sqrt(5760000/(w*h)));
        const samples = optical && !optical.image ? 1.6 : 1;
        const budget = w < 760 ? 440000 : 1550000;
        const ratio = backdrop ? Math.min(native,Math.sqrt(budget*(supersample ? 1 : .6)/(w*h))) : optical
          ? Math.min(Math.max(native,supersample ? samples : 1),Math.sqrt(3600000/(w*h)))
          : supersample ? Math.max(native,extra) : native;
        if ((count || backdrop || optical?.image) && aspect === w/h && canvas.width === Math.round(w*ratio) &&
            canvas.height === Math.round(h*ratio)) return;
        aspect=w/h;
        canvas.width=Math.round(w*ratio);
        canvas.height=Math.round(h*ratio);
        gl.viewport(0,0,canvas.width,canvas.height);
        if (backdrop || optical?.image) { count=0; return; }
        count=Math.min(165000,Math.round((aspect+.38)*49000*(w<700 ? .7 : 1)));
        width=.0016*Math.sqrt((aspect+.38)*49000/count);
        gl.bufferData(gl.ARRAY_BUFFER,field(count,aspect),gl.STATIC_DRAW);
      },
      releaseGlass() {
        glass?.dispose();
        glass = null;
      },
      draw(seconds,travel,pane,reuseField) {
        if (pane && !reuseField) {
          glass ??= window.createWiredGlass(gl,link);
          glass.begin(pane.image);
        }
        if (!pane?.image && !reuseField) {
          gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          if (backdrop) {
            backdrop.draw(seconds,program);
          } else {
            gl.uniform4f(view,aspect,seconds+travel*9,travel,width);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,16,count);
          }
        }
        if (pane) glass.draw(pane,seconds,program,reuseField);
      }
    };
  }
  const scene = document.getElementById('meadow');
  const canvas = scene.querySelector('canvas');
  const lights = scene.querySelector('.fireflies');
  // Keep the lights anchored to the same patch of grass across theme switches.
  for (let i = 0; i < 68; i++) {
    const light = document.createElement('i');
    light.style.setProperty('--across', (i * 61.803 + .9) % 100 + '%');
    light.style.top = (i * 41.421 + 12) % 100 + '%';
    light.style.setProperty('--size', 1.5 + (i * 17 % 7) * .44 + 'px');
    light.style.setProperty('--drift', (i * 13 % 47 - 23) + 'px');
    light.style.setProperty('--cycle', (6 + i % 6) + 's');
    light.style.setProperty('--phase', -(i * 2.71 % 11) + 's');
    lights.append(light);
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const view = document.getElementById('meadow-view');
  view.onclose = () => document.querySelector('.wallpaper summary').focus({preventScroll:true});
  let engine, mode, frame, last, resizeTimer;
  let pane, sourceURL, photo, shaderScene, failed = false;
  const light = [.34,.28];
  const target = light.slice();
  function draw(interim = 0) {
    try {
      engine.draw(time+interim,travel,pane,interim>0);
    } catch (error) {
      console.warn(error);
      if (!pane) engine = null;
      failed = true;
      update();
      return false;
    }
    return true;
  }
  // Reduce refresh rate before dropping extra samples. Recover after a stable stretch.
  const intervals = [32,48,48];
  let load = 0, slow = 0, stable = 0;
  let time = 3, travel = 0, lastRain = 0;
  function animate(now) {
    frame = requestAnimationFrame(animate);
    const elapsed = now-last;
    const interval = shaderScene && innerWidth < 760 ? 48 : intervals[load];
    if (elapsed < interval) {
      // Reuse the last grass texture between wind frames. Scrolling only moves the grass.
      if (pane?.rain && now-lastRain >= (innerWidth < 760 ? 30 : 15) && elapsed > 0) {
        lastRain = now;
        draw(elapsed/1000);
      }
      return;
    }
    lastRain = now;
    last = now;
    const dt = Math.min(.1,elapsed/1000);
    const range = Math.max(1,document.documentElement.scrollHeight-innerHeight);
    const progress = Math.min(1,Math.max(0,scrollY/range));
    travel += (.115*progress-travel)*(1-Math.exp(-dt*6));
    time += dt;
    slow = elapsed > interval+24 ? Math.min(10,slow+1) : Math.max(0,slow-1);
    stable = elapsed < interval+10 ? stable+1 : 0;
    if ((slow>=10 && load<2) || (stable>=240 && load>0)) {
      load += slow>=10 ? 1 : -1;
      slow=stable=0;
      engine.resize(load<2,pane);
    }
    for (let i=0;i<2;i++) light[i]+=(target[i]-light[i])*(1-Math.exp(-dt*5));
    draw();
    if (pane?.image && !pane.rain && Math.hypot(target[0]-light[0],target[1]-light[1])<.001) {
      cancelAnimationFrame(frame);
      frame = null;
    }
  }
  function update() {
    cancelAnimationFrame(frame);
    frame = null;
    slow=stable=0;
    canvas.hidden = true;
    const status = document.querySelector('[data-motion-note]');
    status.hidden = true;
    delete scene.dataset.optics;
    pane = null;
    const wired = scene.dataset.finish === 'wired' && !view.open;
    if (!wired || mode === 'plain' || failed) engine?.releaseGlass();
    if (!mode || mode === 'plain' || document.hidden || (!view.open && document.querySelector('.harbor,.overture'))) return;
    const moving = (mode === 'wind' || shaderScene) && !reduced.matches;
    if (reduced.matches && (mode === 'wind' || shaderScene)) {
      status.textContent = '已跟随系统设置，减少动态效果。';
      status.hidden = false;
    }
    if (!moving && !wired) return;
    if (engine === undefined) {
      try { engine = renderer(canvas); }
      catch (error) { console.warn(error); engine=null; }
    }
    try { engine?.select(shaderScene && moving ? mode : undefined); }
    catch (error) {
      console.warn(error);
      status.textContent = '当前设备使用静态背景。';
      status.hidden = false;
      return;
    }
    if (wired && (!engine || failed)) {
      status.textContent = '当前设备使用简化玻璃，雨滴与折射已关闭。';
      status.hidden = false;
    } else if (wired) {
      if (!moving) {
        const url = sourceURL || getComputedStyle(scene).backgroundImage.slice(5,-2);
        if (photo?.url !== url) {
          const image = new Image();
          photo = {url,image};
          image.onload = update;
          image.onerror = () => { if (photo?.image === image) { failed=true; update(); } };
          image.src = url;
        }
        if (!photo.image.naturalWidth) return;
      }
      pane = {
        image:moving ? null : photo.image,
        screen:[scene.clientWidth,scene.clientHeight],
        width:parseFloat(getComputedStyle(scene,'::after').width),
        blur:parseFloat(scene.style.getPropertyValue('--pane-blur')),
        mesh:scene.dataset.mesh === 'true',
        rain:scene.dataset.rain === 'true',
        light
      };
    } else if (!engine) {
      status.textContent = '当前设备使用静态背景。';
      status.hidden = false;
    }
    if ((!moving && !pane) || !engine) return;
    engine.resize(load<2,pane);
    if (!draw()) return;
    if (pane) scene.dataset.optics = '';
    canvas.hidden = false;
    last = performance.now();
    if (!reduced.matches && (moving || pane?.rain)) frame = requestAnimationFrame(animate);
  }
  window.addEventListener('pointermove',event => {
    if (!pane || reduced.matches) return;
    target[0]=event.clientX/innerWidth;
    target[1]=event.clientY/innerHeight;
    if (!frame) {
      last=performance.now();
      frame=requestAnimationFrame(animate);
    }
  },{passive:true});
  window.refreshMeadow = () => {
    if (pane || scene.dataset.finish === 'wired' || failed) update();
  };
  window.setMeadow = (selection,url,shader) => {
    mode = selection;
    shaderScene = shader;
    sourceURL = url;
    photo = null;
    failed = false;
    scene.dataset.scene = mode;
    scene.hidden = mode === 'plain';
    update();
  };
  canvas.addEventListener('webglcontextlost',event => {
    event.preventDefault();
    engine=null;
    update();
  });
  canvas.addEventListener('webglcontextrestored',() => { engine=undefined; failed=false; update(); });
  new MutationObserver(update).observe(view,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',update);
  reduced.addEventListener('change',update);
  window.addEventListener('resize',() => {
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(update,220);
  });
})();
