// The field and the distant railway use the coordinate system of the original cover.
// Other photographs get only translucent light and airborne seeds.
Journal.page(({on, observe, cleanup}) => {
  const photo = document.querySelector('.overture .summer');
  if (!photo) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const layer = document.createElement('canvas');
  layer.className = 'field-air';
  layer.setAttribute('aria-hidden','true');
  layer.width = 1672;
  layer.height = 941;
  layer.style.cssText = photo.style.cssText;
  const c = layer.getContext('2d');
  if (!c) return;
  photo.after(layer);
  let seed = 396;
  function random() {
    seed = (seed*16807)%2147483647;
    return seed/2147483647;
  }
  const sin = Math.sin;
  const dust = Array.from({length:64},()=>[random()*1750,random()*930,.35+random()**3*2]);
  const stems = [];
  for (let i=0;i<1450;i++) {
    const x = random()*1700-20;
    const depth = random();
    const y = 411 + depth*635;
    const length = (18 + depth*142)*(.64+random()*.72);
    // Leave the figure and the shirt untouched.
    if (x>925 && x<1510 && y>410 && i%19) continue;
    stems.push({x,y,length,depth,lean:random()*.93-.35,ear:random()<.19,
      hue:63+random()*29,phase:random()*6});
  }
  stems.sort((a,b)=>a.y-b.y);
  const field = new Path2D('M0 386 H1140 L1126 418 Q1036 432 1000 541 L930 690 L885 855 L833 941 H0Z M1346 386 H1672 V941 H1490 L1483 793 Q1481 733 1472 681 L1492 544 Q1501 467 1402 441 L1346 415Z');

  function rice(t) {
    c.save();
    c.clip(field);
    for (const {x,y,length:h,depth,lean,ear,hue,phase} of stems) {
      const wave = sin(x*.009 - t*1.35 + y*.014) + .45*sin(x*.025 - t*2.24 - y*.026);
      const bend = h*(lean+.15*wave+.04*sin(t*3+phase));
      const tip = y-h+Math.abs(bend)*.24;
      const width = .65+depth*3;
      c.fillStyle = 'hsla('+hue+',64%,'+(31+9*wave+8*sin(phase))+'%,.55)';
      c.beginPath();
      c.moveTo(x-width,y);
      c.quadraticCurveTo(x+bend*.14-width,y-h*.63,x+bend,tip);
      c.quadraticCurveTo(x+bend*.18+width,y-h*.58,x+width,y);
      c.fill();
      if (!ear) continue;
      c.strokeStyle = 'rgba(219,202,86,.48)';
      c.lineWidth = .8+depth*1.4;
      c.beginPath();
      c.moveTo(x+bend,tip);
      c.quadraticCurveTo(x+bend+h*.17,tip-h*.08,x+bend+h*.31,tip+h*.086);
      c.stroke();
      c.fillStyle = 'rgba(225,207,106,.54)';
      for(let i=0;i<9;i++) {
        const q=i/9;
        c.fillRect(x+bend+h*.31*q,tip+h*(.24*q*q-.16*q),width,2+width*(i%2));
      }
    }
    c.restore();
  }

  function railway(t) {
    // A faint tree line sits behind the new train where the original still shows a car.
    c.save();
    const haze = c.createRadialGradient(1571,369,0,1571,369,72);
    haze.addColorStop(0,'#d1c9b9');
    haze.addColorStop(.77,'#d6cdbf');
    haze.addColorStop(1,'#d6cdbf00');
    c.fillStyle = haze;
    c.fillRect(1499,358,144,24);
    c.fillStyle = '#a9a6888a';
    for(let i=0;i<72;i++) c.fillRect(1500+i*2,379+2*sin(i*.8),2,3);
    c.fillStyle = '#9f988e';
    c.fillRect(1616,317,2,63);
    c.beginPath();
    c.rect(0,344,1152,37);
    c.rect(1348,344,330,37);
    c.clip();
    const x = 1508 - (t*79)%2460;
    c.globalAlpha = .55;
    for(let car=0;car<3;car++) {
      const left = x + car*91;
      c.fillStyle = '#726f5c';
      c.fillRect(left+4,375,88,4);
      c.fillStyle = '#beb5a2';
      c.fillRect(left+3,358,82,3);
      c.fillStyle = '#c1a557';
      c.beginPath();
      c.roundRect(left,360,89,16,3);
      c.fill();
      c.fillStyle = '#fff4db';
      c.fillRect(left,370,89,3);
      for(let j=0;j<12;j++){
        c.fillStyle = (j+car)%5 ? '#686f69' : '#fff3cc';
        c.fillRect(left+3+j*7,363,5,5);
      }
    }
    c.globalAlpha=.7;
    c.fillStyle='#968b7c';
    for(const pole of [18,1404,1494,1616]) c.fillRect(pole,344,1.5,36);
    c.restore();
  }

  function sky(t) {
    c.save();
    c.scale(1,.21);
    for (let i=0;i<24;i++) {
      const x=((i*431+t*(6+i%3))%2400)-360;
      const y=260+300*sin(i*3.66)+i%4*145;
      // Fade wisps before they reach the silhouette, without a hard clipping edge.
      c.globalAlpha=Math.min(1,Math.max(0,(Math.abs(x-1240)-226)/210),Math.max(0,(1180-y)/240));
      const cloud=c.createRadialGradient(x,y,8,x,y,250);
      cloud.addColorStop(0,'rgba(255,255,251,.32)');
      cloud.addColorStop(1,'rgba(255,255,251,0)');
      c.fillStyle=cloud;
      c.fillRect(x-250,y-250,500,500);
    }
    c.restore();
  }

  let visible=false, frame=0, last=0, seconds=0, original=false;
  function paint(now) {
    frame=requestAnimationFrame(paint);
    if (last && now-last < 40) return;
    seconds+=last ? Math.min(now-last,100)/1000 : 0;
    last=now;
    c.clearRect(0,0,layer.width,layer.height);
    if (original) {
      sky(seconds);
      railway(seconds);
      rice(seconds);
    }
    const sun = c.createRadialGradient(1470,320,0,1470,320,610);
    sun.addColorStop(0,'rgba(255,235,177,'+(.13+.055*sin(seconds*.68))+')');
    sun.addColorStop(1,'rgba(255,235,177,0)');
    c.fillStyle=sun;
    c.fillRect(850,0,822,941);
    for(const [x,y,r] of dust) {
      c.fillStyle='rgba(255,253,216,'+(.36+.28*sin(x+seconds*.93))+')';
      c.beginPath();
      c.arc((x+seconds*8*r+10*sin(seconds*.7+y))%1750,y+16*sin(seconds*.5+x),r,0,Math.PI*2);
      c.fill();
    }
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame=last=0;
  }
  function update() {
    const enabled = readerEffects.cover && !motion.matches && photo.complete && photo.naturalWidth;
    layer.classList.toggle('moving',!!enabled);
    original = photo.src.endsWith('/assets/images/fields/summer.webp') &&
      photo.naturalWidth===1672 && photo.naturalHeight===941;
    if (!enabled || !visible || document.hidden || document.querySelector('.arrival[open]')) pause();
    else if (!frame) paint(performance.now());
  }
  observe(([entry])=>{ visible=entry.isIntersecting; update(); }).observe(photo);
  on(document.querySelector('.arrival'),'close',update);
  on(document,'effectschange',update);
  on(document,'visibilitychange',update);
  on(motion,'change',update);
  on(photo,'load',update);
  on(photo,'error',update);
  cleanup(()=>{ pause(); layer.remove(); });
});
