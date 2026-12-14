'use strict';

async function createPassage(canvas,{still=false,linked=false}={}) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});
  if(!gl) return null;

  const shot={radius:59,bend:.78,bank:.24,yaw:.39,pitch:.02,roll:-.17,field:.55};
  const secondRing={across:5.6,up:-1.4};
  const bayLength=6.85,bays=18,wallPeriod=bays*bayLength,secondsPerBay=20;
  const yieldFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
  let seed=81216;
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const range=(low,high)=>low+(high-low)*random();
  const blocks=[];
  function block(across,up,along,width,height,length,alloy,lean=0,slope=0){
    blocks.push(across,up,along,width,height,length,alloy,random()*131,lean,slope);
  }
  function run(across,up,width,height,alloy,span=2,gap=.01){
    for(let station=-3;station<142;station+=span){
      block(across,up,station,width,height,span-gap,alloy);
    }
  }
  function lights(across,up,along,width,height,length,amber=false){
    block(across,up,along,width,height,length,amber ? 6 : 5);
  }
  function cluster(across,up,along,width,length,height,amount){
    for(let item=0;item<amount;item++){
      const breadth=width*range(.025,.19);
      const span=length*range(.022,.24);
      const rise=height*range(.09,1);
      const center=across+(width-breadth)*(random()-.5);
      const at=along+(length-span)*(random()-.5);
      block(center,up+rise*.47,at,breadth,rise,span,random()<.77 ? 1 : 2);
      if(random()<.08)lights(center,up+rise,at,breadth*.72,.004,.005,random()<.32);
    }
  }
  function spire(across,up,along,height,breadth){
    block(across,up+height*.18,along,breadth,height*.38,breadth*1.94,1);
    block(across,up+height*.419,along,breadth*.55,height*.68,breadth*.81,2);
    block(across,up+height*.79,along,breadth*.09,height*.42,breadth*.09,3);
    block(across+breadth*.37,up+height*.44,along,breadth*.17,height*.54,breadth*.25,2);
    lights(across,up+height,along,.008,.008,.008,true);
  }
  function plate(across,up,along,width,length,height,alloy){
    block(across,up-height*.5,along,width,height,length,alloy);
    const inset=width*range(.1,.32);
    block(across-width*.48+inset*.5,up+.006,along,inset,.014,length*.985,alloy);
    if(random()<.46)block(across+width*.31,up+.002,along,width*.05,.006,length*.93,4);
    if(random()<.58)cluster(across+width*.2,up,along-length*.36,width*.39,length*.14,.039,14);
  }
  function deck(){
    run(-.65,-2.035,9.8,.74,0);
    const tracks=[[-5.4,1.29,-1.36],[-3.93,1.61,-1.48],[-2.24,.78,-1.54],[-1.24,1.17,-1.42],
      [.08,.42,-1.53],[.74,1.67,-1.46],[2.54,.76,-1.39],[3.58,.59,-1.52]];
    for(const [left,width,level] of tracks){
      run(left+width/2,level-.227,width,.4,1,1.15);
      run(left-.055,level-.22,.028,.12,2,.85);
      run(left-.086,level-.25,.016,.07,3,.85);
      for(let station=0;station<139;){
        const length=range(.85,2.81);
        const along=station+length*.5;
        const lid=level+range(.009,.065);
        if(random()<.17 && station<42){
          cluster(left+width/2,level-.04,along,width,length,.227,71);
          block(left+width*.5,level+.088,along,width*.78,.028,.054,2);
        }else{
          const pieces=width>1 && random()<.68 ? 3 : 1;
          for(let piece=0;piece<pieces;piece++){
            const panel=width/pieces;
            plate(left+(piece+.5)*panel,lid+range(0,.027),along,panel-.013,length-.025,.145,random()<.57 ? 3 : 2);
          }
        }
        block(left-.048,level-.093,station,.132,.056,.051,2);
        lights(left-.026,level-.026,along,.006,.006,length*range(.19,.8),random()<.6);
        station+=length;
      }
    }
    for(const edge of [-5.33,-2.16,.56,3.93]){
      run(edge,-1.4,.072,.3,1,1.5);
      run(edge,-1.239,.055,.028,3,1.5);
      for(let station=2;station<74;station+=.61){
        block(edge,-1.29,station,.16,.135,.083,2);
        if(random()<.43)lights(edge,-1.21,station,.015,.009,.018);
      }
    }
    for(let station=2;station<58;station+=range(.42,1.57)){
      const left=random()<.6 ? -4.12 : 3.53;
      cluster(left,-1.51,station,.62,.85,.41,18);
      if(random()<.27)spire(left,-1.32,station,range(.32,1.08),range(.045,.115));
    }
    for(const station of [7.8,17.7,37.5,58]){
      const edge=station===7.8 ? -2.75 : 1.81;
      for(let tier=0;tier<4;tier++){
        const width=1.35-tier*.215;
        block(edge,-1.29+tier*.113,station,width,.157,1.93-tier*.32,tier%2 ? 1 : 2);
        cluster(edge,-1.216+tier*.113,station,width,1.85-tier*.31,.09,21);
      }
      spire(edge-.13,-.88,station,1.12,.086);
      spire(edge+.16,-.88,station+.14,.64,.046);
    }
  }
  function wall(){
    function band(across,up,width,height,alloy,length,gap=.01){
      const pieces=Math.round(wallPeriod/length),span=wallPeriod/pieces;
      for(let piece=0;piece<pieces;piece++)block(across,up,piece*span,width,height,span-gap,alloy);
    }
    band(9.82,-.6,5.69,4.94,0,2,-.012);
    const tiers=[[-2.62,1.24,6.78],[-1.53,.67,6.96],[-.85,.37,6.93],[-.31,.51,6.62],
      [.33,.48,6.78],[.88,.13,6.46],[1.47,.83,6.73],[2.11,.31,6.25],[2.49,.28,6.52]];
    for(const [level,height,left] of tiers){
      band(left+.69,level,1.21,height,1,1.75);
      for(let station=0;station<wallPeriod;){
        const remaining=wallPeriod-station;
        const span=remaining<3.8 ? remaining : range(1.1,Math.min(3.12,remaining-1.1));
        const front=left+range(-.072,.053);
        const middle=station+span/2;
        block(front+.17,level,middle,.34,height*.96,span-.042,level>2 ? 3 : random()<.52 ? 1 : 2);
        block(front-.035,level+height*.33,middle,.088,.025,span-.077,2);
        if(random()<.66)block(front-.016,level-height*.18,middle,.064,height*.14,span*.93,random()<.28 ? 4 : 0);
        if(random()<.7 && level<2){
          for(let bay=0;bay<24;bay++){
            const rise=range(.015,.12);
            const berth=station+span*random();
            const altitude=level+height*range(-.44,.21);
            block(front-rise*.33,altitude,berth,rise,range(.014,.112),range(.021,.17),random()<.8 ? 1 : 2);
            if(random()<.42)lights(front-rise*.87,altitude,berth,.009,.005,range(.012,.057),random()<.23);
          }
        }
        station+=span;
      }
    }
    for(const [altitude,front] of [[2.61,6.13],[2.45,6.27],[1.046,6.54],[.757,6.39],[-.67,6.58],[-2.005,6.55]]){
      band(front+.63,altitude,1.26,.072,altitude>2 ? 3 : 2,1.42);
      band(front-.029,altitude-.09,.045,.03,1,.7);
      const spacing=wallPeriod/Math.round(wallPeriod/.57);
      for(let piece=spacing/2;piece<wallPeriod;piece+=spacing){
        block(front,altitude-.079,piece,.085,.105,.045,2);
        if(random()<.23)lights(front-.02,altitude-.064,piece+.22,.014,.008,.32,altitude<1);
      }
    }
    for(let section=0;section<bays;section++){
      const station=6.58+section*bayLength;
      const depth=section%3===0 ? 1.48 : .94;
      block(6.45,-.16,station,depth,5.86,1.62,1,0,.115);
      for(const side of [-1,1]){
        block(6.42,-.17,station+side*.82,depth+.14,5.88,.194,2,0,.115);
        block(6.33,-.13,station+side*.712,depth+.03,5.89,.048,3,0,.115);
        block(6.42,.22,station+side*1.67,.29,4.94,.212,1,0,side*.385);
        block(6.24,.22,station+side*1.67,.049,4.89,.083,2,0,side*.385);
      }
      for(let brace=0;brace<13;brace++){
        const altitude=brace*.44-2.79;
        block(6.46-depth*.5,altitude,station-altitude*.115,.105,.29,1.13,brace%4===1 ? 4 : 1,0,.115);
      }
      const peak=2.72+range(.15,.64);
      block(6.84,peak-.37,station,2.21,.76,2.41,3);
      cluster(6.84,peak,station,2.08,2.33,.4,93);
      for(let tower=0;tower<6;tower++)spire(range(5.94,7.12),peak,station+range(-.74,.74),range(.29,1.01),.053);
      for(let pipe=0;pipe<7;pipe++)block(6.31-depth*.5,.08,station+pipe*.094-.26,.067,5.21,.063,pipe===1 ? 4 : 2,0,.115);
    }
  }
  deck();
  if(linked)await yieldFrame();
  const wallStart=blocks.length;
  wall();
  const facade=blocks.splice(wallStart);
  for(let offset=0;offset<facade.length;offset+=10){
    facade[offset]+=secondRing.across;
    facade[offset+1]+=secondRing.up;
  }

  function terraces(){
    for(const [across,up,along,width,length,rise] of [
      [-1.04,-1.32,3.25,1.45,2.18,.25],[1.82,-1.39,4.27,1.77,2.23,.28],
      [-.16,-1.34,6.03,.59,1.47,.157],[2.72,-1.36,8.78,1.42,3.42,.57],
      [-1.91,-1.42,12.1,2.86,3.21,.49],[-.74,-1.28,22.5,2.71,3.3,.32]
    ]){
      block(across,up+rise*.37,along,width,rise*.87,length,1);
      for(let tier=0;tier<3;tier++){
        const span=length*(1.-tier*.16);
        const level=up+rise*(.73+.14*tier);
        const edge=across-width*.5;
        block(across,level,along,width+.02,.032,span,2);
        for(let part=0;part<7;part++){
          const center=edge+(part+.5)*width/7;
          block(center,level+.03,along,width*.137,.035,span,part===2 ? 4 : 2);
          lights(center,level+.006,along-span*.501,width*.081,.002,.004,part===4);
        }
      }
      cluster(across-width*.27,up+rise+.04,along,width*.43,length*.63,.107,53);
      cluster(across+width*.29,up+rise+.04,along+length*.12,width*.39,length*.39,.054,39);
    }
    for(let berth=0;berth<20;berth++){
      const along=3.1+berth*2.7;
      const across=range(2.9,3.82);
      const rise=range(.23,.82);
      const length=range(.42,1.25);
      block(across,-1.43+rise*.44,along,.65,rise,length,1);
      cluster(across,-1.43+rise*.94,along,.65,length,.24,40);
      for(let flange=0;flange<4;flange++){
        block(across,-1.43+rise*(.5+.13*flange),along,.74,.021,length*1.11,2);
      }
      if(berth%4===2)spire(across,-1.35+rise,along,.61,.042);
    }
  }
  seed=2153941374;
  terraces();
  if(linked)await yieldFrame();

  function program(vertex,fragment){
    const handle=gl.createProgram();
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+source);
      gl.compileShader(shader);
      gl.attachShader(handle,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(handle);
    return handle;
  }
  const shared=`
    const float radius=${shot.radius.toFixed(4)};
    const vec2 bend=vec2(cos(${shot.bend}),sin(${shot.bend}));
    const vec3 sun=normalize(vec3(.082,.224,1.));
    uniform vec4 lens;
    uniform vec4 camera;
    uniform vec3 attitude;
    mat2 rotate(float angle){return mat2(cos(angle),sin(angle),-sin(angle),cos(angle));}
    vec3 view(vec3 point){
      vec2 radial=vec2(dot(point.xy,bend),point.z);
      vec2 turned=rotate(camera.w)*radial;
      point.xy+=bend*(turned.x-radial.x);
      point.z=turned.y;
      point.xz=rotate(attitude.x)*point.xz;
      point.yz=rotate(attitude.y)*point.yz;
      point.xy=rotate(attitude.z)*point.xy;
      return point;
    }
    vec3 ray(vec2 ndc){
      vec3 dir=vec3((ndc-lens.zw)*lens.xy,1.);
      dir.xy=rotate(-attitude.z)*dir.xy;
      dir.yz=rotate(-attitude.y)*dir.yz;
      dir.xz=rotate(-attitude.x)*dir.xz;
      return normalize(dir);
    }
    vec3 solar(vec3 point){
      vec3 right=normalize(cross(vec3(0.,1.,0.),sun));
      vec3 up=cross(sun,right);
      return vec3(dot(point,right)/18.,dot(point,up)/12.,(50.-dot(point,sun))/100.);
    }
    float hash(vec2 coord){
      vec3 seed=fract(coord.xyx*vec3(.1031,.1030,.0973));
      seed+=dot(seed,seed.yzx+33.33);
      return fract((seed.x+seed.y)*seed.z);
    }
    float noise(vec2 coord){
      vec2 cell=floor(coord),part=fract(coord);
      part=part*part*(3.-2.*part);
      return mix(mix(hash(cell),hash(cell+vec2(1.,0.)),part.x),mix(hash(cell+vec2(0.,1.)),hash(cell+1.),part.x),part.y);
    }
    vec3 atmosphere(vec3 color,float distanceToEye,vec3 direction){
      float light=max(0.,dot(direction,sun));
      float haze=1.-exp(-.009*distanceToEye);
      return mix(color,vec3(.018,.038,.08)+vec3(.21,.31,.45)*pow(light,12.),haze)+vec3(.8,.76,.65)*pow(light,110.)*haze;
    }
  `;
  const geometry=shared+`
    layout(location=0) in vec3 corner;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 center;
    layout(location=3) in vec3 size;
    layout(location=4) in vec4 part;
    uniform float phase;
    out vec3 world;
    out vec2 mapping;
    out vec2 border;
    flat out vec2 alloy;
    void main(){
      vec3 local=corner*size;
      mapping=abs(normal.y)>.5 ? local.xz : abs(normal.x)>.5 ? local.zy : local.xy;
      vec2 span=abs(normal.y)>.5 ? size.xz : abs(normal.x)>.5 ? size.zy : size.xy;
      border=mapping/span;
      local.xy=rotate(part.z)*local.xy;
      local.yz=rotate(part.w)*local.yz;
      local+=center;
      vec2 crossSection=rotate(${shot.bank})*local.xy;
      float orbit=radius-dot(crossSection,bend);
      if(phase>=0.)local.z+=mod(center.z+phase+7.,${wallPeriod.toFixed(3)})-7.-center.z;
      float angle=local.z/radius;
      world=vec3(crossSection+bend*orbit*(1.-cos(angle)),orbit*sin(angle));
      alloy=part.xy;
      mapping+=vec2(part.y*.17,part.y*.35);
      #ifdef SHADOW
        gl_Position=vec4(solar(world),1.);
      #else
        vec3 projected=view(world-camera.xyz);
        gl_Position=vec4(projected.xy/lens.xy+lens.zw*projected.z,projected.z*1.0005-.12,projected.z);
      #endif
    }
  `;
  const metal=shared+`
    in vec3 world;
    in vec2 mapping;
    in vec2 border;
    flat in vec2 alloy;
    uniform highp sampler2DShadow depthMap;
    uniform highp sampler2DShadow rotatingMap;
    uniform float elapsed;
    out vec4 pixel;
    float shadow(vec3 point,vec3 face){
      vec3 location=solar(point+face*.012)*.5+.5;
      if(max(abs(location.x-.5),abs(location.y-.5))>.499)return .7;
      location.z-=.000035;
      float moving=texture(rotatingMap,location);
      vec3 delta=vec3(.00014,.00014,0.);
      float fixedLight=texture(depthMap,location+delta)+texture(depthMap,location-delta)
        +texture(depthMap,location+vec3(-delta.x,delta.y,0.))+texture(depthMap,location+vec3(delta.x,-delta.y,0.));
      return min(moving,fixedLight*.25);
    }
    vec2 cells(vec2 coords){
      vec2 edge=.5-abs(fract(coords)-.5);
      vec2 footprint=max(fwidth(coords),vec2(.0001));
      float line=1.-smoothstep(.0,.86,min(edge.x/footprint.x,edge.y/footprint.y));
      float amount=1.-smoothstep(.3,1.,max(footprint.x,footprint.y));
      return vec2((hash(floor(coords))-.5)*amount,line*amount);
    }
    void main(){
      vec3 face=normalize(cross(dFdx(world),dFdy(world)));
      vec3 eye=normalize(camera.xyz-world);
      if(dot(face,eye)<0.)face=-face;
      float material=alloy.x;
      vec3 tint=material==0. ? vec3(.055,.068,.082) : material==1. ? vec3(.16,.181,.211) :
        material==2. ? vec3(.39,.432,.47) : material==3. ? vec3(.81,.815,.788) : vec3(.49,.203,.082);
      vec2 large=cells(mapping*vec2(3.,4.));
      vec2 medium=cells(mapping*vec2(12.,8.));
      vec2 fine=cells(mapping*vec2(36.,64.));
      vec2 micro=cells(mapping*vec2(170.,96.));
      vec2 distanceToEdge=(.5-abs(border))/max(fwidth(border),vec2(.00001));
      float edge=1.-smoothstep(0.,1.15,min(distanceToEdge.x,distanceToEdge.y));
      float wear=noise(mapping*vec2(58.,5.))-.5;
      float paint=1.+.18*large.x+.23*medium.x+.25*fine.x+.3*micro.x+.12*wear+.21*(fract(alloy.y)-.5);
      float seams=1.-.39*large.y-.31*medium.y-.16*fine.y;
      float direct=max(0.,dot(face,sun));
      float shade=shadow(world,face);
      float reflection=pow(max(dot(reflect(-sun,face),eye),0.),36.);
      float fresnel=pow(1.-max(dot(face,eye),0.),4.);
      float blue=max(0.,dot(face,normalize(vec3(-.9,.42,-.26))));
      vec3 diffuse=vec3(1.,.96,.86)*direct*shade*1.68;
      vec3 ambient=vec3(.021,.038,.071)*(.39+.56*blue+.41*face.y);
      vec3 color=tint*(diffuse+ambient)*paint*seams;
      color+=vec3(.52,.7,1.)*(.004+.015*fresnel)*(.3+blue);
      color+=vec3(1.,.96,.88)*shade*(.034+.16*direct)*reflection*max(0.,paint-.34);
      color+=vec3(.52,.69,.9)*edge*(.008+.041*shade);
      vec2 lightUV=mapping*vec2(68.,142.);
      vec2 local=abs(fract(lightUV)-.5);
      float sector=noise(mapping*vec2(2.,5.));
      float windows=step(.82,hash(floor(lightUV)))*step(.55,sector);
      windows*=1.-smoothstep(.09,.36,max(local.x,local.y));
      windows*=1.-smoothstep(.28,1.7,max(fwidth(lightUV).x,fwidth(lightUV).y));
      vec3 lamp=hash(floor(mapping*14.))<.19 ? vec3(1.,.51,.19) : vec3(.59,.81,1.);
      color+=lamp*windows*(.18+.95*sector);
      if(material>=5.)color=(material==6. ? vec3(1.,.42,.13) : vec3(.48,.77,1.))*(.85+.85*fract(alloy.y))*(.93+.07*cos(elapsed*.65+alloy.y));
      pixel=vec4(sqrt(max(vec3(0.),atmosphere(color,length(world-camera.xyz),-eye))),1.);
    }
  `;
  const triangle=`
    out vec2 screen;
    void main(){
      screen=vec2(gl_VertexID==1 ? 3. : -1.,gl_VertexID==2 ? 3. : -1.);
      gl_Position=vec4(screen,1.,1.);
    }
  `;
  const sky=shared+`
    in vec2 screen;
    out vec4 pixel;
    float turbulence(vec2 coord){
      float value=0.,weight=.52;
      for(int layer=0;layer<8;layer++){
        value+=noise(coord)*weight;
        coord=rotate(.86)*coord*2.12+vec2(14.1,3.8);
        weight*=.52;
      }
      return value;
    }
    void main(){
      vec3 look=ray(screen);
      vec3 original=look;
      original.xz=rotate(${shot.yaw})*original.xz;
      original.yz=rotate(${shot.pitch})*original.yz;
      original.xy=rotate(${shot.roll})*original.xy;
      vec2 plane=original.xy/(original.z*${shot.field}*2.);
      float light=length(look-sun);
      vec3 color=vec3(.001,.002,.005)+vec3(.008,.015,.032)*exp(-light*3.);
      vec2 grid=plane*143.;
      float star=hash(floor(grid));
      vec2 relative=fract(grid)-.17-.66*vec2(hash(floor(grid)+23.),hash(floor(grid)-36.));
      color+=vec3(.74,.83,1.)*smoothstep(.958,1.,star)*exp(-length(relative)*23.)*.63;
      vec2 center=vec2(-.77,-.44);
      vec2 local=(plane-center)/.782;
      float horizon=length(local)-1.;
      if(horizon<0.){
        vec3 normal=vec3(local,sqrt(1.-dot(local,local)));
        float day=max(0.,dot(normal,normalize(vec3(.59,.71,-1.53))));
        vec2 coords=vec2(atan(normal.y,normal.x),asin(normal.z))*vec2(12.,7.);
        float cloud=turbulence(coords+vec2(turbulence(coords*1.95),noise(coords*4.))*.6);
        color=vec3(.004,.01,.023)+vec3(.09,.19,.32)*day;
        color+=vec3(.43,.53,.62)*smoothstep(.38,.79,cloud)*(.018+day);
        color+=vec3(.055,.22,.53)*pow(1.-normal.z,4.);
      }
      float haze=exp(-abs(horizon)*34.)*.17+exp(-abs(horizon)*144.)*.46+exp(-abs(horizon)*640.)*.8;
      color+=vec3(.19,.55,1.)*haze*(.25+.85*exp(-light*1.95));
      color+=vec3(.9,.92,.98)*(.058*exp(-light*5.)+.15*exp(-light*20.)+.53*exp(-light*50.));
      color+=vec3(1.,.98,.93)*(1.-smoothstep(.005,.006,light));
      pixel=vec4(sqrt(color),1.);
    }
  `;
  const grade=shared+`
    in vec2 screen;
    uniform sampler2D image;
    uniform float coverage;
    out vec4 pixel;
    void main(){
      vec2 uv=screen*.5+.5;
      vec3 color=textureLod(image,uv,0.).rgb;
      vec3 bloom=textureLod(image,uv,2.).rgb*.045+textureLod(image,uv,4.).rgb*.065+textureLod(image,uv,6.).rgb*.10;
      color=color*color+bloom*bloom*3.8;
      color*=1.-.25*dot(screen,screen);
      color=pow(color,vec3(.52));
      color+=vec3((hash(gl_FragCoord.xy)-.5)*.015);
      pixel=vec4(color,coverage);
    }
  `;
  const shadows=program('#define SHADOW\n'+geometry,'void main(){}');
  const structure=program(geometry,metal);
  const stars=program(triangle,sky);
  const finish=program(triangle,grade);
  const programs=[shadows,structure,stars,finish];
  const parallel=gl.getExtension('KHR_parallel_shader_compile');
  if(parallel){
    while(!gl.isContextLost() && programs.some(handle=>!gl.getProgramParameter(handle,parallel.COMPLETION_STATUS_KHR)))await yieldFrame();
  }
  for(const handle of programs){
    if(!gl.getProgramParameter(handle,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(handle));
  }
  const phaseLocations=new Map([shadows,structure].map(shader=>[shader,gl.getUniformLocation(shader,'phase')]));
  const elapsed=gl.getUniformLocation(structure,'elapsed');
  gl.useProgram(structure);
  gl.uniform1i(gl.getUniformLocation(structure,'rotatingMap'),1);
  const coverage=gl.getUniformLocation(finish,'coverage');
  const views=[structure,stars].map(shader=>({shader,
    camera:gl.getUniformLocation(shader,'camera'),lens:gl.getUniformLocation(shader,'lens'),
    attitude:gl.getUniformLocation(shader,'attitude')
  }));
  const buffers=[];
  function upload(values,stride,attributes,divisor){
    const handle=gl.createBuffer();
    buffers.push(handle);gl.bindBuffer(gl.ARRAY_BUFFER,handle);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);
    let offset=0;
    for(const [location,components] of attributes){
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location,components,gl.FLOAT,false,stride*4,offset*4);
      gl.vertexAttribDivisor(location,divisor);offset+=components;
    }
  }
  const cube=[],triangles=[];
  for(let axis=0;axis<3;axis++)for(const side of [-1,1]){
    const base=cube.length/6;
    const face=side<0 ? [0,1,2,2,1,3] : [0,2,1,2,3,1];
    for(const index of face)triangles.push(base+index);
    for(let index=0;index<4;index++){
      const corner=[0,0,0],normal=[0,0,0];
      normal[axis]=side;corner[axis]=side*.5;
      corner[(axis+1)%3]=index&1 ? .5 : -.5;
      corner[(axis+2)%3]=index&2 ? .5 : -.5;
      cube.push(...corner,...normal);
    }
  }
  const indices=gl.createBuffer();
  buffers.push(indices);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(triangles),gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);
  function instances(data){
    const model=gl.createVertexArray();
    gl.bindVertexArray(model);
    upload(cube,6,[[0,3],[1,3]],0);
    upload(data,10,[[2,3],[3,3],[4,4]],1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
    gl.bindVertexArray(null);
    return {model,count:data.length/10};
  }
  const deckMesh=instances(blocks),wallMesh=instances(facade);
  function texture(filter){
    const result=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,result);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return result;
  }
  gl.activeTexture(gl.TEXTURE0);
  gl.disable(gl.BLEND);
  gl.depthMask(true);
  const maxSize=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  const shadowSize=Math.min(still ? 4096 : innerWidth<850 ? 2048 : 3072,maxSize);
  function makeShadow(size){
    const map=texture(gl.LINEAR),frame=gl.createFramebuffer();
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,map,0);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    return {map,frame,size};
  }
  const fixedShadow=makeShadow(shadowSize),wallShadow=makeShadow(Math.min(shadowSize,1536));
  function solids(shader,mesh,phase){
    gl.useProgram(shader);gl.bindVertexArray(mesh.model);gl.enable(gl.DEPTH_TEST);
    gl.uniform1f(phaseLocations.get(shader),phase);
    gl.drawElementsInstanced(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0,mesh.count);
    gl.bindVertexArray(null);gl.disable(gl.DEPTH_TEST);
  }
  function cast(target,mesh,phase){
    gl.bindFramebuffer(gl.FRAMEBUFFER,target.frame);
    gl.viewport(0,0,target.size,target.size);gl.clear(gl.DEPTH_BUFFER_BIT);
    solids(shadows,mesh,phase);
  }
  cast(fixedShadow,deckMesh,-1);
  cast(wallShadow,wallMesh,0);
  let shadowTime=0;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0,0,canvas.width,canvas.height);
  const targets=new Map();
  function targetFor(moving){
    const width=canvas.width,height=canvas.height;
    const budget=moving ? 880000 : innerWidth<850 ? 1536000 : 2350000;
    const scale=Math.min(still ? 2 : moving ? 1 : 1.25,still ? 3840/width : Math.sqrt(budget/(width*height)),maxSize/width,maxSize/height);
    const across=Math.max(1,Math.floor(width*scale)),down=Math.max(1,Math.floor(height*scale));
    if(!targets.has(moving))targets.set(moving,{scene:gl.createFramebuffer(),depth:gl.createRenderbuffer(),image:texture(gl.LINEAR_MIPMAP_LINEAR)});
    const target=targets.get(moving);
    gl.bindFramebuffer(gl.FRAMEBUFFER,target.scene);
    if(target.across!==across || target.down!==down){
      gl.bindTexture(gl.TEXTURE_2D,target.image);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,across,down,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target.image,0);
      gl.bindRenderbuffer(gl.RENDERBUFFER,target.depth);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,across,down);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,target.depth);
      target.across=across;target.down=down;
    }
    return target;
  }
  function resize(){
    if(linked)return;
    const ratio=Math.min(devicePixelRatio||1,still ? 3840/canvas.clientWidth : Math.sqrt(2304000/Math.max(1,canvas.clientWidth*canvas.clientHeight)));
    const width=still ? Math.max(16,Math.round(canvas.clientWidth*ratio/16)*16) : Math.max(1,Math.round(canvas.clientWidth*ratio));
    const height=still ? width*9/16 : Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height;}
  }
  const stops=[
    [0,0,0,0,0,0], [3.25,-.82,.46,.059,.033,-.039],
    [6.9,.44,.26,-.07,-.032,.071], [10.2,1.96,1.04,.105,-.084,.027],
    [14.65,.61,.51,.054,.01,-.084], [18.25,-1.35,.8,-.072,-.02,.084],
    [21.6,-.28,1.25,.012,-.064,.035]
  ];
  function route(position){
    const segment=Math.floor(position),index=((segment%stops.length)+stops.length)%stops.length;
    const fraction=position-segment;
    const previous=stops[(index+stops.length-1)%stops.length];
    const next=stops[(index+1)%stops.length];
    const following=stops[(index+2)%stops.length];
    const tangent=(before,after)=>before*after<=0 ? 0 : 2*before*after/(before+after);
    const blend=fraction*fraction*(3-2*fraction);
    return stops[index].map((value,axis)=>{
      const delta=next[axis]-value;
      const start=tangent(value-previous[axis],delta),end=tangent(delta,following[axis]-next[axis]);
      return value+delta*blend+fraction*(1-fraction)*((1-fraction)*start-fraction*end);
    });
  }
  function aim(position,lookX,lookY,approach,clock,speed){
    const [along,across,up]=route(position);
    const lead=Math.tanh(speed*.85);
    const [,,,yaw,pitch,roll]=route(position+.105*lead);
    const entry=(1-approach)**2*(1+2*approach);
    const lift=Math.sin(position*Math.PI)**2*.18+lead*lead*.12;
    const angle=(along-entry*3.4+.067*Math.sin(clock*.174))/shot.radius;
    const horizontal=across+.19*lookX+entry*2.4+.056*Math.sin(clock*.27);
    const altitude=up+lift+.093*lookY+entry*4.1+.029*Math.sin(clock*.33);
    const radial=shot.radius-horizontal*Math.cos(shot.bend)-altitude*Math.sin(shot.bend);
    const displacement=radial*(1-Math.cos(angle));
    const aspect=canvas.width/canvas.height;
    const field=shot.field*Math.max(1,1.03/aspect)*(1+entry*.24);
    const framing=Math.max(0,Math.min(1,(1.35-aspect)/.72));
    for(const view of views){
      gl.useProgram(view.shader);
      gl.uniform4f(view.camera,horizontal+displacement*Math.cos(shot.bend),altitude+displacement*Math.sin(shot.bend),radial*Math.sin(angle),angle);
      gl.uniform4f(view.lens,field*aspect,field,-framing*.02,framing*.31);
      gl.uniform3f(view.attitude,shot.yaw+yaw+lookX*.023-entry*.14+.009*lead,shot.pitch+pitch+lookY*.017-entry*.36,shot.roll+roll-entry*.34-.019*lead+.0025*Math.sin(clock*.22));
    }
  }
  function draw(position=0,lookX=0,lookY=0,approach=1,moving=false,clock=0,speed=0,warming=false){
    if(gl.isContextLost())return;
    gl.activeTexture(gl.TEXTURE0);gl.disable(gl.BLEND);gl.depthMask(true);
    const phase=clock*bayLength/secondsPerBay%wallPeriod;
    if(Math.abs(clock-shadowTime)>=.075){
      cast(wallShadow,wallMesh,phase);
      shadowTime=clock;
    }
    const target=targetFor(moving);
    aim(position,lookX,lookY,approach,clock,speed);
    gl.viewport(0,0,target.across,target.down);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.CULL_FACE);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,wallShadow.map);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,fixedShadow.map);
    gl.useProgram(structure);gl.uniform1f(elapsed,clock);
    solids(structure,deckMesh,-1);
    solids(structure,wallMesh,phase);
    gl.disable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    gl.useProgram(stars);gl.drawArrays(gl.TRIANGLES,0,3);
    gl.depthFunc(gl.LESS);gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,target.image);gl.generateMipmap(gl.TEXTURE_2D);
    gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(finish);
    if(warming)return;
    const opacity=Math.min(1,approach*2.45);
    if(opacity<1){
      gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.uniform1f(coverage,opacity*opacity*(3-2*opacity));
    gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND);
  }
  function dispose(){
    for(const target of targets.values()){
      gl.deleteTexture(target.image);gl.deleteRenderbuffer(target.depth);gl.deleteFramebuffer(target.scene);
    }
    for(const target of [fixedShadow,wallShadow]){gl.deleteFramebuffer(target.frame);gl.deleteTexture(target.map);}
    for(const mesh of [deckMesh,wallMesh])gl.deleteVertexArray(mesh.model);
    buffers.forEach(handle=>gl.deleteBuffer(handle));
    programs.forEach(handle=>gl.deleteProgram(handle));
  }
  async function warm(){
    for(const moving of [true,false]){
      await yieldFrame();
      draw(0,0,0,1,moving,0,0,true);
    }
  }
  return {draw,resize,dispose,warm};
}

const stillCanvas=document.querySelector('canvas[data-still]');
if(stillCanvas){
  const frozen=new URLSearchParams(location.search).has('still');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  createPassage(stillCanvas,{still:frozen}).then(scene=>{
    if(!scene)return;
    let paused=frozen || reduced.matches,previous=0,clock=0,frame=0;
    function tick(now){
      if(previous && !paused)clock+=Math.min(.12,(now-previous)/1000);
      previous=now;
      scene.draw(0,0,0,1,false,clock);
      if(!paused && !document.hidden)frame=requestAnimationFrame(tick);
    }
    function refresh(){
      cancelAnimationFrame(frame);previous=0;
      if(!document.hidden){scene.resize();tick(performance.now());}
    }
    addEventListener('keydown',event=>{
      if(!frozen && !event.repeat && event.code==='Space'){
        event.preventDefault();paused=!paused;refresh();
      }
    });
    reduced.addEventListener('change',()=>{paused=frozen || reduced.matches;refresh();});
    document.addEventListener('visibilitychange',refresh);
    addEventListener('resize',refresh);
    refresh();
  });
}
