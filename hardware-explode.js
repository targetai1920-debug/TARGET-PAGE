/* Home background: armored mini PC that explodes and closes repeatedly as the
   page scrolls. Every part (and the board) is its own pre-rendered 360° turntable
   clip, scrubbed by scroll; a camera in the corner scans the board.
   Self-contained: builds its own DOM inside #hxStage and only reads scroll.

   Performance notes:
   - Sizes are applied only on resize; per frame, elements change only
     transform/opacity (GPU compositing, no layout or repaint).
   - Video scrubbing seeks only when the displayed frame index changes, and never
     queues seeks: while a video is seeking, the newest wanted frame waits and is
     applied on 'seeked' (latest wins), so slow decoders don't pile up work.
   - Scroll-driven work is skipped while the scroll position is at rest. */
(function(){
  var stage=document.getElementById('hxStage');
  if(!stage)return;
  var BASE='assets/hardware-explode/', FPS=24;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData=!!(navigator.connection&&navigator.connection.saveData);
  var still=reduce||saveData; // posters only, no video downloads
  // Phones/small tablets get a lighter clip set sized for how big parts render there.
  var SET=Math.min(screen.width,innerWidth)<=600?'m/':''; // tablets keep full quality

  // ax,ay: spot on the board image (0..1). dx,dy: exploded offset (viewport-min units).
  var P=[
    {ax:.27,ay:.64,dx:-.62,dy:.30,s:1.00,turns:1,dir:1},   // blade spine
    {ax:.48,ay:.58,dx:-.10,dy:-.52,s:1.35,turns:2,dir:-1}, // heatsink
    {ax:.37,ay:.64,dx:-.55,dy:-.30,s:1.10,turns:1,dir:-1}, // chip cover
    {ax:.70,ay:.33,dx:.36,dy:-.44,s:1.10,turns:2,dir:1},   // USB
    {ax:.76,ay:.60,dx:.46,dy:.10,s:1.20,turns:1,dir:1},    // Ethernet
    {ax:.59,ay:.81,dx:.08,dy:.50,s:1.15,turns:2,dir:-1}    // HDMI
  ];

  function el(tag,cls,parent){var e=document.createElement(tag);e.className=cls;(parent||stage).appendChild(e);return e;}
  function media(cls,name){
    var e;
    if(still){e=el('img',cls);e.alt='';e.src=BASE+SET+name+'.jpg';return e;}
    e=el('video',cls);e.muted=true;e.playsInline=true;e.setAttribute('playsinline','');e.preload='auto';
    e.poster=BASE+SET+name+'.jpg';e.src=BASE+SET+name+'.mp4';
    e._want=-1;e._have=-1;
    e.addEventListener('seeked',function(){if(e._want!==e._have)seekTo(e,e._want);});
    // iOS Safari only buffers a video after it has played once: prime it muted, then pause.
    e.addEventListener('loadedmetadata',function(){
      var pr=e.play(); if(pr&&pr.then)pr.then(function(){e.pause();e._have=-1;lastP=-1;}).catch(function(){});
    },{once:true});
    return e;
  }
  function seekTo(v,fr){
    v._have=fr;
    v.currentTime=Math.min((fr+.5)/FPS,v.duration-.02);
  }
  // f in [0,1): position in the clip. Seeks only on a new frame, latest wins.
  function scrub(v,f){
    if(still||!v.duration)return;
    var n=Math.max(1,Math.round(v.duration*FPS)), fr=Math.min(n-1,Math.floor(f*n));
    v._want=fr;
    if(fr===v._have||v.seeking)return;
    seekTo(v,fr);
  }

  var rings=[el('div','hx-ring'),el('div','hx-ring'),el('div','hx-ring')];
  var links=P.map(function(){return el('div','hx-link');});
  var beam=el('div','hx-beam'); el('div','hx-beam-fill',beam);
  var scanL=el('div','hx-scan');
  var board=media('hx-board','board');
  var parts=P.map(function(c,i){return media('hx-part','p'+i);});
  var cam=el('img','hx-cam'); cam.alt=''; cam.src=BASE+'cam.jpg';cam.decoding='async';
  var lens=el('div','hx-lens');

  function clamp(x){return x<0?0:x>1?1:x;}
  function sstep(a,b,x){x=clamp((x-a)/(b-a));return x*x*(3-2*x);}

  // ---- layout (only on load/resize) ----
  var L={};
  function layout(){
    var W=innerWidth,H=innerHeight,mob=W<=900, port=mob&&H>W;
    L.W=W;L.H=H;L.mob=mob;L.port=port;L.mn=Math.min(W,H);
    if(port){ // phone held upright: explode vertically, keep every part on screen
      L.cx=W*.5; L.cy=H*.56;
      L.bw=Math.min(W*.92,H*.55*16/9); L.bh=L.bw*9/16; L.pw=L.bw*.30; L.cw=W*.26;
    }else{
      L.cx=mob?W*.5:W*.62; L.cy=H*.52;
      L.bw=mob?W*.9:Math.min(W*.5,H*1.6); L.bh=L.bw*9/16; L.pw=L.bw*.26; L.cw=L.pw*1.55;
    }
    L.N=Math.max(2,Math.round(document.documentElement.scrollHeight/H/2));
    L.ringBase=[0,1,2].map(function(r){return L.mn*(.35+.45*r)*.9;});
    board.style.width=L.bw+'px';board.style.height=L.bh+'px';
    parts.forEach(function(v){v.style.width=v.style.height=L.pw+'px';});
    cam.style.width=cam.style.height=L.cw+'px';
    lastP=-1;
  }

  // ---- scroll-driven scene ----
  var lastP=-1;
  function scene(p){
    var cx=L.cx,cy=L.cy,bw=L.bw,bh=L.bh,pw=L.pw;
    var q=p*L.N, ph=q%1;
    var e=sstep(0,1,.5-.5*Math.cos(ph*2*Math.PI)); // 0 closed -> 1 open -> 0 closed
    var bs=1-.25*e;
    board.style.transform='translate3d('+(cx-bw/2)+'px,'+(cy-bh/2)+'px,0) scale('+bs+') rotate('+(-4*e)+'deg)';
    board.style.opacity=1-.35*e;
    scrub(board,ph); // board turns 360° per cycle, back home when closed
    for(var r=0;r<3;r++){
      rings[r].style.transform='translate3d('+cx+'px,'+cy+'px,0) scale('+((.4+e)/.9).toFixed(4)+')';
      rings[r].style.opacity=(.15+.6*e)*(1-r*.25);
    }
    var amp=L.mn*(L.mob?.6:.72);
    for(var i=0;i<P.length;i++){
      var c=P[i], v=parts[i];
      var x,y,sc=(.55+(c.s-.55)*e)*(1+.6*e);
      if(L.port){
        sc*=.8;
        var half=pw*sc/2, W=L.W, H=L.H;
        x=cx+(c.ax-.5)*bw+(c.dx/.62)*W*.34*e; y=cy+(c.ay-.5)*bh+(c.dy/.52)*H*.30*e;
        x=Math.max(half+6,Math.min(W-half-6,x));
        y=Math.max((x>W*.55?H*.3:H*.1)+half,Math.min(H-half-6,y)); // keep clear of the camera corner
      }else{
        x=cx+(c.ax-.5)*bw+c.dx*amp*e; y=cy+(c.ay-.5)*bh+c.dy*amp*e;
      }
      v.style.transform='translate3d('+(x-pw/2)+'px,'+(y-pw/2)+'px,0) scale('+sc+')';
      v.style.opacity=.35+.65*e;
      var dx=x-cx, dy=y-cy;
      links[i].style.transform='translate3d('+cx+'px,'+cy+'px,0) rotate('+Math.atan2(dy,dx)+'rad) scaleX('+(Math.hypot(dx,dy)/1000)+')';
      links[i].style.opacity=e;
      var f=(ph*c.turns)%1; if(c.dir<0)f=(1-f)%1;
      scrub(v,f);
    }
  }

  // ---- camera scan (time-driven, transforms only) ----
  function camera(now){
    var cw=L.cw, camX=L.W*(L.port?.82:L.mob?.8:.88), camY=L.H*(L.port?.17:L.mob?.15:.2)+Math.sin(now/1400)*4;
    cam.style.transform='translate3d('+(camX-cw/2)+'px,'+(camY-cw/2)+'px,0) scaleX(-1)';
    var lx=camX-.20*cw, ly=camY-.05*cw;
    var tx=L.cx+Math.sin(now/1100)*L.bw*.3, ty=L.cy+Math.cos(now/1700)*L.bh*.18;
    var dx=tx-lx, dy=ty-ly, len=Math.hypot(dx,dy)||1, ang=Math.atan2(dy,dx), hw=L.bw*.16;
    var pulse=.6+.4*Math.sin(now/260);
    beam.style.transform='translate3d('+lx+'px,'+ly+'px,0) rotate('+ang+'rad) scale('+(len/1000)+','+(2*hw/1000)+')';
    beam.style.opacity=.75*pulse+.25;
    scanL.style.transform='translate3d('+lx+'px,'+ly+'px,0) rotate('+ang+'rad) translateX('+len+'px) scaleY('+(2*hw/1000)+')';
    scanL.style.opacity=pulse;
    lens.style.transform='translate3d('+lx+'px,'+ly+'px,0) scale('+((cw/260)*(.8+.3*pulse))+')';
    lens.style.opacity=.5+.5*pulse;
  }

  var target=0,cur=0;
  function onScroll(){var m=document.documentElement.scrollHeight-innerHeight;target=m>0?clamp(scrollY/m):0;}

  layout(); onScroll();
  if(reduce){scene(.5/L.N);camera(0);addEventListener('resize',function(){layout();scene(.5/L.N);camera(0);});return;}
  function tick(now){
    cur+=(target-cur)*.1;
    if(Math.abs(target-cur)<1e-5)cur=target;
    if(cur!==lastP){scene(cur);lastP=cur;}
    camera(now);
    requestAnimationFrame(tick);
  }
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',function(){layout();onScroll();});
  addEventListener('load',function(){layout();onScroll();});
  requestAnimationFrame(tick);
})();
