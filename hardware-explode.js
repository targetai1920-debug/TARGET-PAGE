/* Home background: armored mini PC that explodes and closes repeatedly as the
   page scrolls. Every part (and the board) is its own pre-rendered 360° turntable
   clip, scrubbed by scroll; a camera in the corner scans the board.
   Self-contained: builds its own DOM inside #hxStage and only reads scroll. */
(function(){
  var stage=document.getElementById('hxStage');
  if(!stage)return;
  var BASE='assets/hardware-explode/';
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var saveData=!!(navigator.connection&&navigator.connection.saveData);
  var still=reduce||saveData; // posters only, no video downloads

  // ax,ay: spot on the board image (0..1). dx,dy: exploded offset (viewport-min units).
  var P=[
    {ax:.27,ay:.64,dx:-.62,dy:.30,s:1.00,turns:1,dir:1},   // blade spine
    {ax:.48,ay:.58,dx:-.10,dy:-.52,s:1.35,turns:2,dir:-1}, // heatsink
    {ax:.37,ay:.64,dx:-.55,dy:-.30,s:1.10,turns:1,dir:-1}, // chip cover
    {ax:.70,ay:.33,dx:.36,dy:-.44,s:1.10,turns:2,dir:1},   // USB
    {ax:.76,ay:.60,dx:.46,dy:.10,s:1.20,turns:1,dir:1},    // Ethernet
    {ax:.59,ay:.81,dx:.08,dy:.50,s:1.15,turns:2,dir:-1}    // HDMI
  ];

  function media(cls,name){
    var el;
    if(still){el=document.createElement('img');el.src=BASE+name+'.jpg';el.alt='';}
    else{el=document.createElement('video');el.muted=true;el.playsInline=true;el.setAttribute('playsinline','');el.preload='auto';el.poster=BASE+name+'.jpg';el.src=BASE+name+'.mp4';}
    el.className=cls;return el;
  }
  var NS='http://www.w3.org/2000/svg';
  stage.innerHTML='<div class="hx-ring"></div><div class="hx-ring"></div><div class="hx-ring"></div>'+
    '<svg class="hx-svg"><defs><linearGradient id="hxBeamGrad" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#9d84ff" stop-opacity=".5"/><stop offset="1" stop-color="#9d84ff" stop-opacity=".03"/></linearGradient></defs><polygon class="hx-beam"/><line class="hx-scan"/><g class="hx-links"></g></svg>';
  var rings=stage.querySelectorAll('.hx-ring'), svg=stage.querySelector('.hx-svg');
  var beam=svg.querySelector('.hx-beam'), scan=svg.querySelector('.hx-scan'), grad=svg.querySelector('#hxBeamGrad'), linksG=svg.querySelector('.hx-links');
  var board=media('hx-board','board'); stage.appendChild(board);
  var parts=P.map(function(c,i){var v=media('hx-part','p'+i);stage.appendChild(v);return v;});
  var lines=P.map(function(){var l=document.createElementNS(NS,'line');l.setAttribute('class','hx-link');linksG.appendChild(l);return l;});
  var cam=document.createElement('img');cam.className='hx-cam';cam.src=BASE+'cam.jpg';cam.alt='';stage.appendChild(cam);
  var lens=document.createElement('div');lens.className='hx-lens';stage.appendChild(lens);

  function clamp(x){return x<0?0:x>1?1:x;}
  function sstep(a,b,x){x=clamp((x-a)/(b-a));return x*x*(3-2*x);}
  function scrub(v,f){
    if(!v.duration)return;
    var t=Math.min(f*v.duration,v.duration-.04);
    if(Math.abs(v.currentTime-t)>.03)v.currentTime=t;
  }
  var target=0,cur=0;
  function onScroll(){var m=document.documentElement.scrollHeight-innerHeight;target=m>0?clamp(scrollY/m):0;}

  function render(p,now){
    var W=innerWidth,H=innerHeight,mn=Math.min(W,H),mob=W<=900;
    var cx=mob?W*.5:W*.62, cy=H*.52, bw=mob?W*.9:Math.min(W*.5,H*1.6);
    var bh=bw*9/16, pw=bw*.26;
    // open and close repeatedly: one cycle per ~2 screens of scroll
    var N=Math.max(2,Math.round(document.documentElement.scrollHeight/innerHeight/2));
    var q=p*N, ph=q%1;
    var e=sstep(0,1,.5-.5*Math.cos(ph*2*Math.PI)); // 0 closed -> 1 open -> 0 closed
    var s=stage.style;
    s.setProperty('--cx',cx+'px');s.setProperty('--cy',cy+'px');s.setProperty('--bw',bw+'px');s.setProperty('--pw',pw+'px');
    board.style.transform='translate(-50%,-50%) scale('+(1-.25*e)+') rotate('+(-4*e)+'deg)';
    board.style.opacity=1-.35*e;
    scrub(board,ph); // board turns 360° per cycle, back home when closed
    for(var r=0;r<rings.length;r++){
      var d=mn*(.35+.45*r)*(.4+e);
      rings[r].style.width=rings[r].style.height=d+'px';
      rings[r].style.opacity=(.15+.6*e)*(1-r*.25);
    }
    var amp=mn*(mob?.6:.72);
    parts.forEach(function(v,i){
      var c=P[i];
      var x=cx+(c.ax-.5)*bw+c.dx*amp*e, y=cy+(c.ay-.5)*bh+c.dy*amp*e;
      var sc=(.55+(c.s-.55)*e)*(1+.6*e);
      v.style.transform='translate('+(x-pw/2)+'px,'+(y-pw/2)+'px) scale('+sc+')';
      v.style.opacity=.35+.65*e;
      lines[i].setAttribute('x1',cx);lines[i].setAttribute('y1',cy);lines[i].setAttribute('x2',x);lines[i].setAttribute('y2',y);
      lines[i].style.opacity=e;
      var f=(ph*c.turns)%1; if(c.dir<0)f=1-f;
      scrub(v,f);
    });
    // camera: fixed in the corner, scanning the board with a sweeping violet beam
    var cw=pw*1.55, camX=W*(mob?.8:.88), camY=H*(mob?.15:.2)+Math.sin(now/1400)*4;
    s.setProperty('--cw',cw+'px');
    cam.style.transform='translate('+(camX-cw/2)+'px,'+(camY-cw/2)+'px) scaleX(-1)';
    var lx=camX-.20*cw, ly=camY-.05*cw;
    var tx=cx+Math.sin(now/1100)*bw*.3, ty=cy+Math.cos(now/1700)*bh*.18;
    var dx=tx-lx, dy=ty-ly, dl=Math.hypot(dx,dy)||1, nx=-dy/dl, ny=dx/dl, hw=bw*.16;
    var ax=tx+nx*hw, ay=ty+ny*hw, bx=tx-nx*hw, by=ty-ny*hw;
    beam.setAttribute('points',lx+','+ly+' '+ax+','+ay+' '+bx+','+by);
    grad.setAttribute('x1',lx);grad.setAttribute('y1',ly);grad.setAttribute('x2',tx);grad.setAttribute('y2',ty);
    scan.setAttribute('x1',ax);scan.setAttribute('y1',ay);scan.setAttribute('x2',bx);scan.setAttribute('y2',by);
    var pulse=.6+.4*Math.sin(now/260);
    beam.style.opacity=.75*pulse+.25; scan.style.opacity=pulse;
    lens.style.transform='translate('+lx+'px,'+ly+'px) scale('+(cw/260)*(.8+.3*pulse)+')'; lens.style.opacity=.5+.5*pulse;
  }

  onScroll();
  if(reduce){render(.5/Math.max(2,Math.round(document.documentElement.scrollHeight/innerHeight/2)),0);addEventListener('resize',function(){render(target,0);});return;}
  function tick(now){cur+=(target-cur)*.1;render(cur,now);requestAnimationFrame(tick);}
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',onScroll);
  requestAnimationFrame(tick);
})();
