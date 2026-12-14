'use strict';

function createScope(canvas) {
  const screen=canvas.getContext('2d');
  const phosphor=getComputedStyle(canvas).getPropertyValue('--crt').trim();
  const turn=Math.PI*2;
  const {sin,cos}=Math;
  let clock=0;

  function line(points, brightness=1, width=1.5) {
    screen.globalAlpha=brightness;
    screen.lineWidth=width;
    screen.beginPath();
    for (const [left,top] of points) screen.lineTo(left,top);
    screen.stroke();
  }
  function path(steps,position,brightness,width) {
    const points=[];
    for (let step=0;step<=steps;step++) points.push(position(step/steps));
    line(points,brightness,width);
  }
  function dot(left,top,radius,brightness=1) {
    screen.globalAlpha=brightness;
    screen.beginPath(); screen.arc(left,top,radius,0,turn); screen.fill();
  }
  function ellipse(left,top,radius,height,brightness=1,width=1.4) {
    screen.globalAlpha=brightness;screen.lineWidth=width;
    screen.beginPath();screen.ellipse(left,top,radius,height,0,0,turn);screen.stroke();
  }
  function grid() {
    for (let offset=-7;offset<=7;offset++) {
      const left=240+offset*30;
      line([[left,34],[left,214]],offset ? .12 : .32,1);
    }
    for (let offset=-3;offset<=3;offset++) {
      const top=124+offset*30;
      line([[30,top],[450,top]],offset ? .12 : .33,1);
    }
    for (let tick=-35;tick<=35;tick++) {
      const length=tick%5===0 ? 4 : 1.6;
      line([[240+tick*6,124-length],[240+tick*6,124+length]],.48,1);
      if (Math.abs(tick)<=15) line([[240-length,124+tick*6],[240+length,124+tick*6]],.48,1);
    }
  }
  function growth() {
    const sample=(phase,depth)=>{
      const level=1.8+Math.pow(phase,3.35)*124;
      const echo=.78+.16*cos(depth*3.8)+.05*sin(clock*1.35+phase*14-depth*5);
      const ripple=sin(phase*54-depth*4+clock)*phase*4+sin(phase*31+depth*5)*phase*5;
      return [54+phase*325+depth*47,194-depth*42-level*echo+ripple];
    };
    for (let depth=15;depth>=0;depth--) path(84,phase=>sample(phase,depth/15),depth ? .27 : 1,depth ? 1.1 : 2.6);
    for (let tick=0;tick<=26;tick++) path(16,depth=>sample(tick/26,depth),tick%2 ? .16 : .46,1);
    for (let tick=0;tick<=13;tick++) {
      const [left,top]=sample(tick/13,0);
      line([[left,top],[left,195]],.55,1);
      dot(left,top,2.1);
    }
    const [left,top]=sample((clock*.14)%1,0);
    ellipse(left,top,6,6,.9);dot(left,top,3);
    screen.font='12px monospace';screen.globalAlpha=.85;
    screen.fillText('2017',46,211);screen.fillText('2030',363,211);
  }
  function rain() {
    for (let drop=0;drop<85;drop++) {
      const left=40+(drop*83.7)%399, top=36+(clock*(112+drop%5*24)+drop*37)%155;
      if (left<132 || left>343 || top<63) line([[left,top],[left-3,top+11]],.53,1.25);
    }
    line([[153,184],[153,77],[315,77],[315,184],[153,184]],1,2);
    line([[142,81],[142,59],[325,59],[325,81],[142,81]],.9,2);
    line([[153,82],[130,107],[340,107],[315,82]],1,2);
    for(let rib=0;rib<13;rib++) line([[154+rib*13.3,82],[131+rib*17.3,107]],.76,2.4);
    line([[171,182],[171,119],[210,119],[210,182]],1,2);
    line([[223,119],[298,119],[298,157],[223,157],[223,119]],.98,2);
    for (let item=0;item<9;item++) line([[228+item*8,153],[228+item*8,149-item%3*3]],.75,4);
    line([[211,70],[257,70]],1,4);line([[116,185],[354,185]],1,2);
    for(let pool=0;pool<8;pool++) ellipse(80+pool*46,190+sin(pool*29)*11,4+((clock*12+pool*7)%15),2,.58,1);
  }
  function garden() {
    for(let ripple=0;ripple<7;ripple++) {
      const age=(clock*.28+ripple/7)%1;
      ellipse(240,162,100+age*99,16+age*36,.72*(1-age),1.2);
    }
    path(100,phase=>[125+phase*230,161-44*Math.pow(sin(phase*Math.PI),.8)+4*sin(phase*24)],1,2);
    line([[200,126],[200,93],[280,93],[280,126]],1,2);
    line([[172,85],[212,78],[240,54],[269,78],[307,85],[280,93],[200,93],[172,85]],1,2);
    line([[240,45],[240,54]],1,3);
    for(let post=0;post<5;post++)line([[215+post*12,94],[215+post*12,117]],.64);
    for (let leaf=0;leaf<92;leaf++) {
      const left=leaf%2 ? 314 : 158;
      dot(left+cos(leaf*4.2)*((leaf*7)%31),119+sin(leaf*9)*21,1.45,.71);
    }
    for (let firefly=0;firefly<21;firefly++) dot(60+firefly*18,99+38*sin(firefly*3.6+clock*.31),1.9,.5+.48*cos(firefly+clock*2));
  }
  function gravity() {
    screen.save();screen.translate(240,124);screen.rotate(-.18);
    for (let flow=0;flow<10;flow++) {
      const radius=70+flow*10;
      path(130,phase=>{
        const distance=radius*cos(phase*turn);
        const height=sin(phase*turn)*radius*.16;
        const bend=Math.exp(-Math.pow(distance/57,2))*(height>0 ? 12 : -58);
        return [distance,height+bend];
      },.75-flow*.055,1.25);
    }
    screen.clearRect(-1,-1,2,2);
    ellipse(0,0,49,49,1,2);ellipse(0,0,54,54,.58,1);
    for(let speck=0;speck<85;speck++) {
      const radius=57+((speck*51.67-clock*8)%138+138)%138;
      const phase=speck*2.4+clock*70/radius;
      const left=radius*cos(phase),top=radius*sin(phase)*.35;
      if(Math.hypot(left,top)>55)dot(left,top,1.4,.85);
    }
    screen.restore();
  }
  function cube() {
    for(let layer=0;layer<4;layer++) {
      const angle=clock*.55-layer*.135, pitch=.53+.19*sin(clock*.43);
      const corners=[];
      for(let corner=0;corner<8;corner++) {
        const across=corner&1 ? 1 : -1, up=corner&2 ? 1 : -1, depth=corner&4 ? 1 : -1;
        const side=across*cos(angle)-depth*sin(angle), far=across*sin(angle)+depth*cos(angle);
        const scale=(51-layer*4)/(1+(far*cos(pitch)+up*sin(pitch))*.085);
        corners.push([240+side*scale,124+(up*cos(pitch)-far*sin(pitch))*scale]);
        for(const bit of [1,2,4]) if(corner&bit)line([corners[corner-bit],corners[corner]],layer ? .15 : 1,layer ? 1 : 2);
        if (!layer) dot(...corners[corner],2.8);
      }
    }
  }
  function particles() {
    const pieces=[[[148,76],[293,76]],[[293,76],[146,180]],[[182,180],[326,180]],[[317,53],[317,108]],[[290,80],[344,80]]];
    for (let grain=0;grain<530;grain++) {
      const [begin,end]=pieces[grain%pieces.length];
      const phase=(grain*.618034)%1, spread=3+Math.pow(.5+.5*sin(clock*1.1+phase*3),5)*65;
      const left=begin[0]+phase*(end[0]-begin[0])+spread*sin(grain*32+clock);
      const top=begin[1]+phase*(end[1]-begin[1])+spread*.6*cos(grain*65+clock);
      dot(left,top,1.38,.86);
    }
  }
  function companion() {
    for(let echo=0;echo<9;echo++) {
      const phase=clock*.67+echo*.09;
      path(400,step=>[240+116*sin(turn*step*3+phase)*(.95+.04*echo),124+71*sin(turn*step*2)],echo ? .22 : 1,echo ? 1 : 2.1);
    }
    dot(240,124,3.5);ellipse(240,124,10,10,.8);
  }
  const signals=[growth,rain,garden,gravity,cube,particles,companion];
  return (slot,time,strength)=>{
    clock=time;
    screen.setTransform(canvas.width/480,0,0,canvas.height/240,0,0);
    screen.clearRect(0,0,480,240);
    screen.strokeStyle=screen.fillStyle=phosphor;
    screen.lineJoin=screen.lineCap='round';
    grid();
    screen.save();
    screen.translate(0,124); screen.scale(1,.02+.98*strength); screen.translate(0,-124);
    (signals[slot] || companion)();
    screen.restore();
    const sweep=30+clock*84%420;
    line([[sweep,34],[sweep,214]],.21,1.25);
    screen.save();screen.resetTransform();screen.globalAlpha=.42;
    screen.globalCompositeOperation='lighter';screen.filter=`blur(${Math.max(1,canvas.width/186)}px)`;
    screen.drawImage(canvas,0,0);screen.restore();
  };
}
