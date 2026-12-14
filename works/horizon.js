'use strict';

(async () => {
  const find=selector=>document.querySelector(selector);
  const deck=find('.deck'), canvas=find('.trace'), wheel=find('.wheel');
  const directory=find('#directory'), list=find('#list'), open=find('.open');
  const full=find('#full'), pause=find('#pause'), back=find('#back');
  const embedded=window!==parent && window.name==='zhawu-horizon';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const origin=location.protocol==='file:' ? '*' : location.origin;
  const signals=['GROWTH','RAINFALL','RIPPLES','GRAVITY','ROTATION','DIFFUSION','RESONANCE'];
  const works=Array.from(document.querySelectorAll('.work'),link=>({
    link,title:link.querySelector('.title').firstChild.textContent,
    number:link.querySelector('.index').textContent,detail:link.querySelector('.desc').textContent,
    meta:link.querySelector('.meta').textContent
  }));
  const count=works.length;
  const wrap=index=>((index%count)+count)%count;
  const screen=createScope(canvas);
  const view=find('#view');
  let scene,linked=false,lookX=0,lookY=0,cameraX=0,cameraY=0;
  let active=-1,position=0,target=0,settle=1,clock=0;
  let reading=!embedded,paused=reduced.matches,expanded=false,drag,animation,lastFrame,lastTrace;
  let scrollAmount=0,lastScroll=0,lastStep=0;
  let journey,quiet=false,velocity=0,idleTime=0,pendingDestination='';
  const stops=works.map((work,index)=>{
    const stop=document.createElement('button');
    stop.type='button';
    stop.textContent=work.number;
    stop.title=work.title;
    stop.setAttribute('aria-label',`前往 ${work.number} ${work.title}`);
    stop.onclick=()=>jump(index);
    find('.stops').append(stop);
    return stop;
  });
  async function setupRenderer(){
    try {
      if (embedded && location.protocol!=='file:' && parent.attachOrbit) {
        linked=await parent.attachOrbit(window,prepared=>{
          scene=prepared;
          return {resize,fly(approach,elapsed){
            if(!paused)clock+=elapsed;
            scene.draw(position,cameraX,cameraY,approach,approach<1,clock,velocity);
          }};
        });
      }
      if(!linked) scene=await createPassage(find('.mechanism'));
    } catch(error) {
      console.warn('三维航道不可用',error);
      scene=null;
    }
    document.body.classList.toggle('shared-view',linked);
    deck.classList.toggle('no-depth',!scene);
    view.hidden=!scene;
  }
  deck.addEventListener('pointermove',event=>{
    if (!scene || paused || reduced.matches || event.pointerType==='touch') return;
    lookX=event.clientX/innerWidth*2-1;
    lookY=1-event.clientY/innerHeight*2;
  });
  deck.addEventListener('pointerleave',()=>{lookX=lookY=0;});

  function send(action) {
    if (embedded) parent.postMessage({type:'horizon:'+action,slot:active,paused,href:pendingDestination},origin);
  }
  function resolveDestination(){
    if(!pendingDestination)return;
    send('navigate');
    pendingDestination='';
  }
  function display(slot) {
    if (active===slot) return;
    active=slot;
    const work=works[slot];
    find('#number').textContent=work.number;
    find('#project').textContent=work.title;
    find('.english').textContent=work.meta;
    find('.description').textContent=work.detail;
    find('#channel').textContent='CH '+work.number;
    find('#signal').textContent=signals[slot] || 'SIGNAL';
    open.href=work.link.href;
    open.setAttribute('aria-label','进入作品：'+work.title);
    wheel.setAttribute('aria-valuenow',slot+1);
    wheel.setAttribute('aria-valuetext',work.title);
    works.forEach((item,index)=>{
      item.link.setAttribute('aria-current',String(slot===index));
      stops[index].setAttribute('aria-current',String(slot===index));
    });
    lastTrace=0;
    if (reading) {
      if (embedded) send('slot');
      else history.replaceState({...history.state,slot},'');
    }
  }
  function toggle(button,pressed,label) {
    button.setAttribute('aria-pressed',String(pressed));
    button.setAttribute('aria-label',label);
    button.title=label;
  }
  function syncTools(isFull) {
    toggle(full,isFull,isFull ? '退出全屏' : '全屏展示');
    toggle(pause,paused,paused ? '播放预览' : '暂停预览');
  }
  function renderSignal() {
    screen(active,clock,settle);
  }
  function paint() {
    renderSignal();
    if(!linked || reading) scene?.draw(position,cameraX,cameraY,1,false,clock,velocity);
  }
  function resize() {
    if (!deck.clientWidth || !deck.clientHeight) return;
    const scale=Math.min(Math.max(1.5,devicePixelRatio || 1),2,1100/canvas.clientWidth);
    canvas.width=Math.round(canvas.clientWidth*scale);
    canvas.height=Math.round(canvas.clientHeight*scale);
    scene?.resize();paint();
  }
  function schedule() {
    if (!animation && reading && !document.hidden && !expanded && !paused) {
      animation=requestAnimationFrame(tick);
    }
  }
  function resume() {
    lastFrame=0;
    idleTime=0;
    schedule();
  }
  function advance(elapsed) {
    journey.time+=elapsed;
    const fraction=Math.min(1,journey.time/journey.duration);
    const rest=1-fraction,distance=target-journey.from;
    position=journey.from+distance*fraction*fraction*(3-2*fraction)+journey.speed*journey.duration*fraction*rest*rest;
    velocity=6*distance*fraction*rest/journey.duration+journey.speed*rest*(1-3*fraction);
    if(fraction===1){position=target;velocity=0;journey=null;}
    if(!journey)resolveDestination();
  }
  function tick(now) {
    animation=0;
    if (!reading || expanded || document.hidden || paused) return;
    const elapsed=lastFrame ? Math.min(.08,(now-lastFrame)/1000) : 0;
    lastFrame=now;
    clock+=elapsed;
    const moving=Boolean(journey || drag?.moved);
    if (journey) advance(elapsed);
    settle=Math.min(1,Math.max(.04,settle+elapsed*(Math.abs(target-position)<.08 && !drag?.moved ? 4.5 : -9)));
    deck.classList.toggle('cruising',moving);
    if (!quiet && (!lastTrace || now-lastTrace>40 || (moving && settle===1))) {
      renderSignal();lastTrace=now;
    }
    const looking=Math.hypot(lookX-cameraX,lookY-cameraY)>.012;
    idleTime+=elapsed;
    if(scene && (moving || looking || idleTime>=1/30)){
      const follow=1-Math.exp(-elapsed*5);
      cameraX+=(lookX-cameraX)*follow;
      cameraY+=(lookY-cameraY)*follow;
      idleTime=moving || looking ? 0 : idleTime%(1/30);
      scene.draw(position,cameraX,cameraY,1,moving || looking,clock,velocity);
    }
    schedule();
  }
  function choose(index,immediate=false) {
    target=index;
    display(wrap(Math.round(target)));
    if (immediate || paused || reduced.matches || !scene) {
      journey=null;position=target;settle=1;velocity=0;
      deck.classList.remove('cruising');paint();
    } else if(drag?.moved){
      journey=null;position=target;
      velocity=Math.max(-1.8,Math.min(1.8,drag.speed*1000/Math.max(160,innerWidth*.34)));
    } else {
      const span=Math.abs(target-position);
      const wraps=Math.floor(position/count)!==Math.floor(target/count);
      const duration=Math.min(3.6,.4+.96*Math.sqrt(span)+(wraps ? 1.65 : 0));
      const limit=Math.max(.12,2.6*span/duration);
      journey={time:0,from:position,duration,speed:Math.max(-limit,Math.min(limit,velocity))};
    }
    schedule();
  }
  function step(direction) {
    if (!drag) choose(Math.round(target)+direction);
  }
  function jump(slot) {
    const distance=wrap(slot-active);
    if(distance)step(distance>count/2 ? distance-count : distance);
  }
  function hideUI(value) {
    if(!scene)return;
    quiet=value;
    deck.classList.toggle('quiet',quiet);
    view.setAttribute('aria-pressed',String(quiet));
    for(const selector of ['.bar','.readout','.browse'])find(selector).inert=quiet;
    if(quiet)wheel.focus({preventScroll:true});
    else renderSignal();
  }
  view.onclick=()=>hideUI(true);
  function showDirectory(value) {
    expanded=value;
    directory.classList.toggle('expanded',value);
    deck.inert=value;
    list.setAttribute('aria-expanded',String(value));
    if (value) {
      directory.scrollTop=0;
      works[active].link.focus();
    } else {
      list.focus({preventScroll:true});resume();
    }
  }
  function exit(event) {
    if (!embedded || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();send('back');
  }
  back.onclick=exit;
  open.addEventListener('click',event=>{
    if(!embedded || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
    event.preventDefault();
    pendingDestination=open.href;
    if(quiet)hideUI(false);
    if(expanded)showDirectory(false);
    if(paused || reduced.matches || !scene){journey=null;position=target;}
    if(!journey)resolveDestination();
  });
  list.onclick=()=>showDirectory(!expanded);
  directory.querySelectorAll('.back').forEach(link=>{
    link.textContent='← 返回航道';
    link.onclick=event=>{ event.preventDefault();showDirectory(false); };
  });
  works.forEach((work,slot)=>{
    work.link.onclick=event=>{
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();showDirectory(false);
      jump(slot);
      stops[slot].focus({preventScroll:true});
    };
  });
  find('#prev').onclick=()=>step(-1);
  find('#next').onclick=()=>step(1);
  pause.onclick=()=>{
    paused=!paused;
    syncTools(full.getAttribute('aria-pressed')==='true');
    if (paused) choose(Math.round(target),true);
    if (paused) resolveDestination();
    send('pause');resume();
  };
  full.hidden=!document.fullscreenEnabled;
  full.onclick=async()=>{
    if (embedded) return send('fullscreen');
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { full.title='浏览器未允许全屏，可按 F11'; }
  };
  document.addEventListener('fullscreenchange',()=>syncTools(!!document.fullscreenElement));
  document.addEventListener('keydown',event=>{
    if (!reading || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!expanded && event.key.toLowerCase()==='h' && !event.repeat) {hideUI(!quiet);return;}
    if (event.key==='Escape') {
      if (quiet)hideUI(false);else if (expanded) showDirectory(false); else back.click();
      return;
    }
    if (expanded || drag) return;
    const direction={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];
    if (direction) {event.preventDefault();step(direction);wheel.focus({preventScroll:true});}
    if (event.key==='Home' || event.key==='End') {
      event.preventDefault();step((event.key==='End' ? count-1 : 0)-active);
    }
    if (event.key==='Enter' && !event.repeat && !event.target.closest('a,button')) {event.preventDefault();if(quiet)hideUI(false);else open.click();}
  });
  deck.addEventListener('wheel',event=>{
    if (event.ctrlKey || !reading || expanded || drag) return;
    event.preventDefault();
    const delta=Math.abs(event.deltaY)>Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    const amount=delta*(event.deltaMode===1 ? 20 : event.deltaMode===2 ? innerHeight : 1);
    if (event.timeStamp-lastScroll>170 || amount*scrollAmount<0) scrollAmount=0;
    lastScroll=event.timeStamp;scrollAmount+=amount;
    if (Math.abs(scrollAmount)>=38 && (!lastStep || lastScroll-lastStep>80)) {
      step(Math.sign(scrollAmount));lastStep=lastScroll;scrollAmount=0;
    }
  },{passive:false});
  wheel.onpointerdown=event=>{
    if (!event.isPrimary || event.button!==0) return;
    wheel.setPointerCapture(event.pointerId);
    drag={left:event.clientX,start:position,previous:event.clientX,time:event.timeStamp,speed:0,moved:false};
  };
  wheel.onpointermove=event=>{
    if (!drag || !event.isPrimary) return;
    const distance=event.clientX-drag.left;
    if (!drag.moved && Math.abs(distance)<5) return;
    drag.moved=true;
    const duration=Math.max(8,event.timeStamp-drag.time);
    drag.speed=(drag.previous-event.clientX)/duration;
    drag.previous=event.clientX;drag.time=event.timeStamp;
    choose(drag.start-distance/Math.max(160,innerWidth*.34));
  };
  wheel.onpointerup=event=>{
    if (!drag || !event.isPrimary) return;
    const gesture=drag;drag=null;
    if (gesture.moved) {
      const speed=event.timeStamp-gesture.time<110 ? gesture.speed : 0;
      choose(Math.round(target+Math.max(-.75,Math.min(.75,speed*.42))));
    } else hideUI(!quiet);
  };
  wheel.onlostpointercapture=()=>{
    if (drag) {drag=null;choose(Math.round(target));}
  };
  addEventListener('message',event=>{
    if (!embedded || event.source!==parent || event.origin!==location.origin) return;
    const {type,slot,paused:still,full:isFull}=event.data || {};
    if (type==='prepare') {
      paused=still || reduced.matches;choose(wrap(slot),true);
    } else if (type==='read') {
      reading=true;deck.classList.remove('waiting');resume();
    } else if (type==='leave') {
      reading=false;deck.classList.add('waiting');
      if (expanded) showDirectory(false);
      if (quiet) hideUI(false);
    }
    syncTools(isFull);
  });
  reduced.addEventListener('change',event=>{
    paused=event.matches;choose(Math.round(target),true);resume();
    syncTools(full.getAttribute('aria-pressed')==='true');
  });
  document.addEventListener('visibilitychange',resume);
  addEventListener('pageshow',resume);
  find('#total').textContent=String(count).padStart(2,'0');
  wheel.setAttribute('aria-valuemax',count);
  position=target=embedded ? 0 : wrap(history.state?.slot || 0);
  display(position);
  syncTools(!!document.fullscreenElement);
  deck.classList.toggle('waiting',embedded);
  deck.hidden=false;
  document.body.classList.add('online');
  await setupRenderer();
  resize();
  new ResizeObserver(resize).observe(deck);
  schedule();send('ready');
})();
