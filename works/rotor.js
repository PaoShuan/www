'use strict';

function createRotor(deck,canvas,dust,works) {
  const pen=canvas.getContext('2d');
  const sky=dust.getContext('2d');
  const style=getComputedStyle(deck);
  const color=token=>style.getPropertyValue('--'+token).trim();
  const black=color('cavity'), iron=color('steel-dark'), steel=color('steel-mid');
  const graphite=color('graphite'), satin=color('polish'), light=color('steel-light');
  const white=color('diamond'),blue=color('lightbar'), cyan=color('signal'),slate=color('anodized');
  const mono=style.getPropertyValue('--mono'), sans=style.getPropertyValue('--sans');
  const numeric=style.getPropertyValue('--font-face');
  const {sin,cos,PI}=Math;
  let width,height,unit,center,radius,step,ratio,base;

  function resize() {
    width=deck.clientWidth; height=deck.clientHeight;
    const portrait=width/height<=1.2;
    ratio=Math.min(devicePixelRatio || 1,2,Math.sqrt(3200000/(width*height)));
    unit=portrait ? Math.min(width/610,height/905) : Math.min(width/1350,height/820);
    const edge=parseFloat(style.getPropertyValue('--horizon-top'))*.01;
    base=height*edge+Math.max(unit*49,25);
    radius=Math.max(width*(portrait ? 1.15 : .98),unit*900);
    center=base+radius;
    step=Math.max(portrait ? .355 : .209,unit*290/radius);
    for(const surface of [canvas,dust]) {
      surface.width=Math.round(width*ratio);surface.height=Math.round(height*ratio);
    }
    sky.setTransform(ratio,0,0,ratio,0,0);
    let seed=74071;
    const random=()=>{
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    };
    const aura=sky.createRadialGradient(width*.45,base,0,width*.45,base,width*.5);
    aura.addColorStop(0,cyan+'21');aura.addColorStop(1,cyan+'00');
    sky.fillStyle=aura;sky.fillRect(0,0,width,height);
    for(let star=0;star<width*height/850;star++) {
      const bright=random()**5, extent=.55+bright*1.15;
      sky.fillStyle=white;sky.globalAlpha=.085+bright*.54;
      sky.fillRect(random()*width,random()*height,extent,extent);
    }
    pen.setTransform(ratio,0,0,ratio,0,0);
  }
  function ramp(left,top,right,bottom,colors) {
    const gradient=pen.createLinearGradient(left,top,right,bottom);
    colors.forEach((shade,index)=>gradient.addColorStop(index/(colors.length-1),shade));
    return gradient;
  }
  function polygon(points,shade) {
    pen.beginPath();
    for(const [left,top] of points) pen.lineTo(left,top);
    pen.closePath();pen.fillStyle=shade;pen.fill();
  }
  function rect(left,top,across,down,shade) {
    pen.fillStyle=shade;pen.fillRect(left,top,across,down);
  }
  function rail(top,thickness,shade,begin=-.92,end=.92) {
    pen.beginPath();
    pen.arc(width/2,center,radius-(top+thickness/2)*unit,begin-PI/2,end-PI/2);
    pen.lineWidth=thickness*unit;pen.strokeStyle=shade;pen.stroke();
  }
  function place(angle,depth) {
    const distance=radius-depth*unit;
    pen.translate(width/2+distance*sin(angle),center-distance*cos(angle));
    pen.rotate(angle);pen.scale(unit,unit);
  }
  function bolt(left,top,size) {
    const angle=left*.77+top*.15;
    pen.save();pen.translate(left,top);
    for(const [factor,offset,shade] of [[1.23,.4,satin],[1.2,0,black],[.79,0,steel],[.58,-.07,light]]) {
      pen.beginPath();pen.arc(0,offset*size,size*factor,0,PI*2);pen.fillStyle=shade;pen.fill();
    }
    pen.rotate(angle);rect(-size*.59,-size*.13,size*1.18,size*.26,iron);pen.restore();
  }
  function lamp(left,top,length,breadth,lit) {
    rect(left-2,top-2,length+4,breadth+5,satin);
    rect(left-2,top-3,length+4,breadth+5,black);
    pen.save();
    if (lit) { pen.shadowColor=cyan;pen.shadowBlur=14*ratio*unit; }
    rect(left,top,length,breadth,lit ? blue : steel);
    if(lit) rect(left,top,length,1.4,white);
    pen.restore();
  }
  function track(position) {
    const finish=ramp(0,0,width,0,[steel,light,satin,white,steel]);
    const hollow=ramp(0,0,width,0,[black,slate,iron,steel,black]);
    rail(-1,1.2,satin);rail(11,2.6,steel);rail(17,1,blue+'8a');
    rail(28,380,black);rail(28,4,finish);rail(33,9,graphite);rail(42,5,iron);
    rail(48,2,finish);rail(53,148,hollow);rail(192,2,light);rail(196,11,slate);
    rail(212,4,finish);rail(218,1,cyan);rail(223,8,graphite);
    rail(236,44,hollow);rail(282,3,satin);rail(291,6,steel);
    const origin= -position*step;
    const tick=step/48;
    for(let index=Math.floor((-.86-origin)/tick);index<(.86-origin)/tick;index++) {
      const angle=origin+index*tick;
      const major=index%12===0;
      rail(major ? -4 : 3,major ? 17 : index%3 ? 4 : 7,major ? blue : light,angle,angle+tick*(major ? .48 : .22));
      if(index%3===0)rail(237,39,index%12 ? iron : satin,angle,angle+tick*.97);
      if(index%6===0) {
        rail(33,9,black,angle,angle+tick*.48);
        rail(198,6,steel,angle,angle+tick*4.4);
      }
    }
    const innerStep=step*.56;
    const innerOffset=position*innerStep*.39;
    for(let index=Math.floor((-.8-innerOffset)/innerStep);index<(.8-innerOffset)/innerStep;index++) {
      const angle=innerOffset+index*innerStep;
      rail(257,52,slate,angle,angle+innerStep*.944);
      rail(257,3,finish,angle,angle+innerStep*.944);
      rail(266,4,index%4===1 ? cyan : black,angle+.01,angle+innerStep*.72);
    }
  }
  function cartridge(angle,slot,lift) {
    const extent=(radius/unit-180)*Math.tan(step/2)-6;
    const title=works[slot].title;
    const label=works[slot].number;
    const elevated=lift>.6;
    const end=extent+10;
    pen.save();place(angle,52-lift*19);
    const metal=ramp(-end,0,end,96,[satin,steel,graphite,iron]);
    const panel=ramp(-end,-10,end,130,elevated ? [white,light,white,satin] : [steel,graphite,slate,iron]);
    const surface=(inset,top,shade)=>{
      const side=end-inset,foot=extent-inset;
      polygon([[-side+12,top], [side-12,top], [side,top+11], [foot,top+104-2*inset],
        [foot-12,top+116-2*inset],[-foot+12,top+116-2*inset],[-foot,top+104-2*inset],[-side,top+11]],shade);
    };
    surface(0,29,black);surface(0,22,metal);surface(1,18,black);surface(0,14,steel);
    surface(0,10,iron);surface(0,4,black);surface(0,0,elevated ? white : satin);surface(2,3,metal);
    surface(6,7,black);surface(8,9,panel);
    rect(-extent+10,18,2,76,elevated ? light : steel);
    rect(-extent+16,18,1,76,elevated ? steel : iron);
    rect(extent-20,19,1,77,steel);
    for(const side of [-1,1]) {
      bolt(side*(extent-3),14,3.1);bolt(side*(extent-9),100,3.2);
      const left=side*(extent-14)-7;
      rect(left,46,14,31,black);rect(left+1,47,12,27,satin);rect(left+1,49,12,26,iron);
      for(let vent=0;vent<4;vent++) rect(left+2,51+vent*6,10,2,steel);
    }
    const ink=elevated ? iron : white;
    const cap=Math.min(1,(extent-21)/102);
    pen.save();pen.scale(cap,1);
    pen.fillStyle=ink;pen.textBaseline='middle';pen.font=`62px ${numeric}`;
    pen.fillText(label,-97,59,62);
    rect(-25,31,1,55,elevated ? satin : steel);
    pen.fillStyle=ink;
    pen.font=`bold 19px ${sans}`;pen.fillText(title,-11,50,106);
    for(let stripe=0;stripe<33;stripe++) {
      const value=Math.abs(sin((stripe+11)*(slot+9)*32.7));
      rect(-10+stripe*3,70,1+value,8+(stripe%5===0 ? 4 : 0),ink);
    }
    pen.restore();
    lamp(-extent*.47,102,extent*.94,3.5,elevated);
    rect(-extent*.78,119,extent*1.56,9,black);
    for(let pin=0;pin<32;pin++) {
      const left=(pin-15.5)*extent*.047;
      rect(left,119,extent*.03,9,steel);rect(left,120,extent*.03,2,satin);
    }
    if(!elevated) surface(0,0,black+'19');
    pen.restore();
  }
  function reader() {
    pen.save(); place(0,0);
    const finish=ramp(-150,0,150,110,[graphite,light,steel,iron,satin]);
    polygon([[-12,-10],[12,-10],[0,4]],blue);
    rect(-1,6,2,20,blue);rect(-5,23,10,2,white);
    for(const side of [1,-1]) {
      pen.save();pen.scale(side,1);
      polygon([[81,147],[105,147],[125,174],[183,174],[205,197],[205,278],[73,278]],black);
      polygon([[86,149],[103,149],[123,177],[181,177],[201,197],[201,278],[81,278]],finish);
      polygon([[90,154],[100,154],[120,182],[177,182],[196,201],[196,278],[89,278]],slate);
      for(let tooth=0;tooth<10;tooth++) {
        rect(140+tooth*4,198,2,30,black);rect(141+tooth*4,198,1,30,steel);
      }
      bolt(114,201,5);bolt(188,240,4);
      pen.restore();
    }
    rect(-97,173,194,119,black);rect(-95,171,190,104,finish);
    rect(-91,176,182,99,iron);rect(-89,179,178,95,graphite);
    lamp(-63,182,126,4,true);
    pen.textAlign='center';pen.textBaseline='middle';pen.font=`bold 12px ${mono}`;pen.fillStyle=light;
    pen.fillText('R E A D   H E A D',0,207);
    rect(-87,221,174,2,iron);rect(-87,223,174,1,satin);
    bolt(-77,208,3);bolt(77,208,3);
    pen.restore();
  }
  function draw(position,settle) {
    pen.clearRect(0,0,width,height);
    track(position);
    for(let index=Math.round(position)-3;index<=Math.round(position)+3;index++) {
      const distance=index-position,angle=distance*step;
      if(Math.abs(angle)>.91)continue;
      const slot=((index%works.length)+works.length)%works.length;
      cartridge(angle,slot,Math.max(0,1-Math.abs(distance)*4)*settle);
    }
    reader();
  }
  return {resize,draw, pitch:()=>radius*step, offset:(left,top)=>Math.atan2(left-width/2,center-top)/step};
}
