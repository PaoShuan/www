'use strict';

function createOrbitalDeck(deck, surface, works, trace, linked) {
  const gl=surface.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if (!gl) return null;
  const resources=[];
  const program=gl.createProgram();
  function compile(type,source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  compile(gl.VERTEX_SHADER,`
    layout(location=0) in vec3 vertex;
    layout(location=1) in vec2 texcoord;
    layout(location=2) in vec4 part;
    uniform vec4 lens;
    uniform vec4 rig;
    uniform vec4 scope;
    uniform vec4 motion;
    uniform vec4 pose;
    uniform float slots;
    out vec3 viewPoint;
    out vec3 local;
    out vec2 uv;
    flat out vec4 metal;
    mat2 rot(float angle) {
      float cs=cos(angle),sn=sin(angle);
      return mat2(cs,sn,-sn,cs);
    }
    void main(){
      float arrival=motion.x;
      float slot=part.x;
      float offset=mod(slot-motion.y+slots*.5,slots)-slots*.5;
      float raised=(1.-smoothstep(.015,.43,abs(offset)))*motion.z;
      float detail=smoothstep(.15,.8,arrival);
      vec3 point=vertex;
      local=vertex;uv=texcoord;
      metal=vec4(part.yzw,raised);
      vec2 anchor=lens.xy;
      vec2 scale=lens.zw;
      if(slot==-4.) {
        float yaw=scope.w<1.2 ? -.15 : -.38;
        point.xz=rot(yaw+pose.x*.14+.026*sin(motion.w*.48))*point.xz;
        point.yz=rot(.105+pose.y*.12)*point.yz;
        point.xy=rot(-.034+pose.x*.027)*point.xy;
        point*=scope.z*(.75+.25*arrival);
        point.y+=(1.-smoothstep(.56,1.,arrival))*1.7;
        point.z+=.32;
        anchor=scope.xy+vec2(pose.x*.024,pose.y*.02+sin(motion.w*.67)*.007);
        scale=vec2(1.,scope.w);
        metal.w=1.;
      } else {
        float angle=0.;
        if(slot>=0.) {
          float width=pose.z;
          point.x*=width;
          point.y+=.978+raised*.013*detail;
          point.z+=raised*.049*detail;
          angle=-offset*pose.w;
        } else if(slot==-1.) {
          angle=motion.y*pose.w;
        } else if(slot==-2.) {
          angle=-motion.y*pose.w*.37+motion.w*.034;
        } else {
          point.z-=(1.-detail)*.2;
          metal.w=1.;
        }
        point.z=point.z*(.25+.75*detail)-.14*(1.-smoothstep(0.,.27,arrival));
        point.xy=rot(angle+rig.w)*point.xy;
        point.y-=rig.z;
        point.yz=rot(rig.x)*point.yz;
        point.xz=rot(pose.x*.19*detail)*point.xz;
        point.xy=rot(rig.y)*point.xy;
      }
      viewPoint=point;
      float depth=1.-point.z*mix(.245,.72,arrival);
      gl_Position=vec4(anchor*depth+point.xy*scale,-point.z*.20,depth);
    }
  `);
  compile(gl.FRAGMENT_SHADER,`
    in vec3 viewPoint;
    in vec3 local;
    in vec2 uv;
    flat in vec4 metal;
    uniform sampler2D labels;
    uniform sampler2D signalMap;
    uniform vec4 motion;
    uniform vec4 pose;
    out vec4 pixel;
    float hash(vec2 coordinate) {
      vec3 seed=fract(coordinate.xyx*vec3(.1031,.103,.0973));
      seed+=dot(seed,seed.yzx+33.33);
      return fract((seed.x+seed.y)*seed.z);
    }
    void main(){
      vec3 face=normalize(cross(dFdx(viewPoint),dFdy(viewPoint)));
      vec3 eye=normalize(vec3(-viewPoint.xy,1.4-viewPoint.z));
      vec3 incident=reflect(-eye,face);
      vec3 key=normalize(vec3(-.76,.62,.46));
      float power=metal.x;
      float mode=metal.y;
      float selected=metal.w;
      float grain=hash(floor(local.xy*vec2(1150.,39000.)))-.5;
      float mottling=hash(floor(local.xy*8500.))-.5;
      float lambert=max(.0,dot(face,key));
      float facing=abs(dot(face,eye));
      float fresnel=pow(1.-clamp(facing,0.,1.),3.);
      float streak=incident.y+.36*incident.x+.46*viewPoint.x+.018*grain;
      float reflection=exp(-abs(streak-.44)*6.)+.47*exp(-abs(streak+.82)*14.);
      float shine=pow(max(.0,dot(incident,key)),28.);
      float fill=max(0.,dot(face,normalize(vec3(.53,-.8,.13))));
      vec3 steel=vec3(.76,.83,.89)*power*(.15+.59*lambert+.17*fill);
      steel+=vec3(.87,.92,.98)*(.03+power)*(.35*reflection+.78*shine+.29*fresnel);
      steel*=1.+grain*.115+mottling*.062;
      float pulse=.9+.1*sin(motion.w*.89);
      float core=exp(-abs(viewPoint.x)*4.-abs(viewPoint.y+.15)*6.);
      vec3 cold=vec3(.145,.65,.96);
      steel+=cold*power*(.05+.36*core)*pulse*(.27+fill+fresnel);
      if(mode==1.) {
        steel+=cold*(.046+selected*.73)*pulse+vec3(.25,.32,.32)*selected;
      } else if(mode==2.) {
        float ink=texture(labels,uv).a;
        steel+=vec3(.66,.74,.82)*ink*(.79+selected*.21);
      } else if(mode==3.) {
        vec2 centered=uv*2.-1.;
        vec2 warped=.5+centered*(.484+.016*dot(centered,centered));
        vec4 sampleColor=texture(signalMap,warped);
        vec3 trace=sampleColor.rgb*sampleColor.a;
        float lens=clamp(1.-pow(abs(centered.x),12.)-pow(abs(centered.y),12.),0.,1.);
        float scan=.92+.08*sin(uv.y*810.);
        float strip=exp(-pow(abs(centered.y+.83+centered.x*.24)*5.,2.));
        steel=vec3(.009,.024,.036)+cold*.046*lens+trace*1.07*scan;
        steel+=vec3(.06,.08,.09)*strip+vec3(.1,.14,.17)*reflection;
        steel*=.45+.55*lens;
      } else if(mode==4.) {
        steel+=cold*(.18+selected*.83)*pulse;
      } else if(mode==5.) {
        float distanceToCore=length(uv-.5)*2.;
        float halo=exp(-distanceToCore*3.5)+.42*exp(-abs(distanceToCore-.19)*29.);
        steel=cold*halo*pulse;
      }
      pixel=vec4(steel,1.);
    }
  `);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  const uniforms=Object.fromEntries(['lens','rig','scope','motion','pose','slots','labels','signalMap'].map(name=>[name,gl.getUniformLocation(program,name)]));
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  const vertices=[],elements=[];
  let group=-1;
  function face(points,alloy,mode=0,texture=[0,0,1,1]) {
    const start=vertices.length/9;
    const [left,top,right,bottom]=texture;
    points.forEach((point,index)=>vertices.push(...point,index===0 || index===3 ? left : right,index<2 ? top : bottom,group,alloy,mode,0));
    for(let index=2;index<points.length;index++)elements.push(start,start+index-1,start+index);
  }
  function block(across,up,depth,width,height,thickness,shade,bevel=.001,mode=0) {
    const lip=Math.min(bevel,width*.23,height*.23,thickness*.45);
    const rim=(inset,level)=>{
      const halfWidth=width*.5-inset,halfHeight=height*.5-inset;
      return [[across-halfWidth,up+halfHeight,level],[across+halfWidth,up+halfHeight,level],
        [across+halfWidth,up-halfHeight,level],[across-halfWidth,up-halfHeight,level]];
    };
    const back=rim(0,depth-thickness),middle=rim(0,depth-lip),front=rim(lip,depth);
    face(front,shade,mode);
    for(let side=0;side<4;side++) {
      const next=(side+1)%4;
      face([middle[side],middle[next],back[next],back[side]],shade*.58,mode);
      if(lip)face([front[side],front[next],middle[next],middle[side]],shade*1.26,mode);
    }
    face(back,shade*.35);
  }
  function plate(across,up,depth,width,height,mode,texture) {
    const left=across-width/2,right=across+width/2,top=up+height/2,bottom=up-height/2;
    face([[left,top,depth],[right,top,depth],[right,bottom,depth],[left,bottom,depth]],.12,mode,texture);
  }
  function arc(radius,breadth,level,depth,start,end,shade,mode=0) {
    const slices=Math.ceil((end-start)*58);
    function rim(angle) {
      const points=[];
      for(const [distance,offset] of [[0,0],[breadth,0],[breadth,depth],[0,depth]]) {
        points.push([(radius-distance)*Math.sin(angle),(radius-distance)*Math.cos(angle),level-offset]);
      }
      return points;
    }
    let previous=rim(start);
    face(previous,shade*.42);
    for(let slice=1;slice<=slices;slice++) {
      const next=rim(start+(end-start)*slice/slices);
      for(let edge=0;edge<4;edge++) {
        const adjacent=(edge+1)%4;
        face([previous[edge],next[edge],next[adjacent],previous[adjacent]],shade*(edge ? .48 : 1),mode);
      }
      previous=next;
    }
    face(previous,shade*.58);
  }
  function drum(radius,breadth,level,depth,segments,seam,alloy,mode=0) {
    const stride=2*Math.PI/segments;
    for(let piece=0;piece<segments;piece++)arc(radius,breadth,level,depth,piece*stride,(piece+1-seam)*stride,alloy*(piece%3===1 ? .82 : 1),mode);
  }
  drum(1.051,.153,-.035,.061,48,.008,.21);
  drum(1.066,.009,-.016,.035,60,.024,.73);
  drum(1.053,.004,-.006,.022,60,.04,.26,4);
  drum(1.044,.013,.001,.038,120,.08,.49);
  drum(.927,.011,.001,.028,96,.02,.57);
  drum(.911,.006,-.011,.022,72,.025,.12,4);
  drum(.902,.013,-.023,.032,72,.05,.83);
  for(let index=0;index<384;index++) {
    const angle=index*Math.PI/192;
    const major=index%8===0;
    arc(major ? 1.099 : 1.082,major ? .031 : .012,-.024,.014,angle,angle+(major ? .004 : .002),.8,major ? 4 : 0);
  }
  group=-2;
  drum(.873,.039,-.051,.048,84,.045,.49);
  drum(.895,.012,-.087,.054,42,.035,.85);
  drum(.819,.007,-.048,.021,72,.035,.57,4);
  drum(.796,.072,-.064,.056,60,.04,.24);
  for(let index=0;index<84;index++) {
    const angle=index*Math.PI/42;
    arc(.864,.018,-.038,.025,angle,angle+.011,.8);
    arc(.86,.003,-.042,.013,angle+.018,angle+.064,.26,index%4===1 ? 4 : 0);
  }
  for(let index=0;index<works.length;index++) {
    group=index;
    block(0,0,.007,.205,.113,.055,.29,.005);
    block(0,.001,.017,.197,.104,.015,.74,.003);
    block(0,.002,.020,.19,.096,.005,.13,.001);
    block(0,.002,.026,.169,.082,.011,.43,.002);
    block(0,.002,.028,.151,.068,.003,.19,.001);
    plate(0,.003,.0283,.146,.063,2,[0,index/8,1,(index+1)/8]);
    for (const side of [-1,1]) {
      block(side*.094,.002,.031,.011,.086,.024,.68,.0018);
      block(side*.092,.004,.033,.012,.052,.006,.12);
      for(let notch=0;notch<7;notch++)block(side*.092,.024-notch*.0065,.035,.012,.002,.003,.48,.00035);
      block(side*.075,.047,.027,.026,.005,.011,.87);
      block(side*.068,-.047,.025,.027,.008,.011,.78);
    }
    block(0,-.043,.027,.103,.01,.011,.06);
    block(0,-.043,.028,.096,.0028,.003,.08,.0005,1);
    for(let contact=-11;contact<=11;contact++)block(contact*.006,-.054,.009,.003,.009,.014,.64,.0004);
  }
  group=-3;
  block(0,.811,.096,.284,.117,.126,.24,.005);
  block(0,.836,.103,.198,.126,.04,.48,.005);
  block(0,.862,.107,.172,.065,.014,.14,.002);
  block(0,.889,.109,.148,.0025,.003,.08,.0005,4);
  for(const side of [-1,1]) {
    block(side*.112,.851,.112,.029,.14,.075,.7,.003);
    block(side*.109,.892,.115,.02,.048,.014,.17);
    for(let fin=0;fin<7;fin++)block(side*(.061+fin*.005),.85,.11,.002,.034,.009,.59,.0004);
  }
  plate(0,.855,.108,.078,.054,5);
  group=-4;
  block(0,0,-.04,1,.566,.268,.45,.019);
  block(0,0,.003,1.015,.57,.076,.68,.008);
  block(0,0,.011,.975,.54,.022,.13,.006);
  block(0,.003,.016,.928,.512,.02,.39,.006);
  block(0,.009,.024,.87,.46,.019,.07,.007);
  plate(0,.009,.025,.835,.425,3);
  for(const side of [-1,1]) {
    block(side*.48,0,.045,.037,.551,.08,.76,.006);
    block(side*.48,0,.046,.027,.342,.011,.14,.002);
    for(let fin=0;fin<20;fin++)block(side*.481,.15-fin*.016,.052,.023,.006,.009,.65,.001);
    for(const top of [-1,1]) {
      block(side*.48,top*.226,.052,.023,.023,.011,.082,.003);
      block(side*.48,top*.226,.054,.013,.013,.008,.63,.003);
      block(side*.48,top*.226,.055,.011,.002,.001,.06,.0002);
    }
    for(let fin=0;fin<11;fin++)block(side*.508,0,-.1-fin*.016,.04,.504,.006,.65,.001);
    block(side*.268,-.247,.023,.142,.004,.008,.4,.001,4);
  }
  const buffer=(target,data)=>{
    const handle=gl.createBuffer();resources.push(handle);gl.bindBuffer(target,handle);gl.bufferData(target,data,gl.STATIC_DRAW);
  };
  buffer(gl.ARRAY_BUFFER,new Float32Array(vertices));
  buffer(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(elements));
  for(const [slot,size,start] of [[0,3,0],[1,2,3],[2,4,5]]) {
    gl.enableVertexAttribArray(slot);gl.vertexAttribPointer(slot,size,gl.FLOAT,false,36,start*4);
  }
  gl.bindVertexArray(null);
  const atlas=document.createElement('canvas');atlas.width=768;atlas.height=256*8;
  const ink=atlas.getContext('2d');
  ink.fillStyle='white';ink.textBaseline='middle';
  const style=getComputedStyle(deck);
  works.forEach((work,index)=>{
    const baseline=index*256+126;
    ink.font=`178px ${style.getPropertyValue('--font-face')}`;ink.fillText(work.number,25,baseline,210);
    ink.font=`bold 65px ${style.getPropertyValue('--sans')}`;ink.fillText(work.title,283,baseline-20,450);
    ink.font=`32px ${style.getPropertyValue('--mono')}`;ink.fillText('ZHAWU   /   '+work.number,288,baseline+53);
    ink.fillRect(250,baseline-74,3,148);
  });
  function texture(unit,source){
    const handle=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,handle);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    return handle;
  }
  const labels=texture(0,atlas),signalMap=texture(1,trace);
  let width,height,scope,top,zoom,spacing,angle,lean=0,rise=0,dirty=true;
  function resize() {
    width=deck.clientWidth;height=deck.clientHeight;
    if(!linked){
      const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2350000/(width*height)));
      surface.width=Math.round(width*ratio);surface.height=Math.round(height*ratio);
      gl.viewport(0,0,surface.width,surface.height);
    }
    const bounds=deck.querySelector('.instrument').getBoundingClientRect();
    const portrait=width/height<=1.2;
    scope=[(2*bounds.left+bounds.width)/width-1+(portrait ? .037 : .02),1-(2*bounds.top+bounds.height)/height,bounds.width*(portrait ? 1.36 : 1.51)/width,width/height];
    zoom=portrait ? Math.min(width*1.74,height*1.12) : Math.min(width*1.04,height*1.91);
    top=parseFloat(style.getPropertyValue('--horizon-top'))*.01*height+Math.max(42,zoom*.121);
    angle=portrait ? .277 : .226;
    spacing=zoom*angle;
    dirty=true;
  }
  function draw(position,settle,time,approach=1,view) {
    if(!scope || gl.isContextLost())return;
    const parallax=lean*.68+Math.sin(time*.46)*.105;
    const pitch=-.61+rise*.11+Math.cos(time*.58)*.024;
    const pan=parallax*.021;
    if(!linked || approach>=.61) {
      gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    }
    gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(true);
    gl.useProgram(program);gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,labels);
    gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,signalMap);
    if(dirty){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,trace);dirty=false;
    }
    gl.uniform1i(uniforms.labels,0);gl.uniform1i(uniforms.signalMap,1);
    gl.uniform1f(uniforms.slots,works.length);
    gl.uniform4fv(uniforms.scope,scope);
    gl.uniform4f(uniforms.motion,approach,position,settle,time);
    gl.uniform4f(uniforms.pose,parallax,rise,angle/.226,angle);
    const mix=approach*approach*(3-2*approach),distance=1-mix;
    const magnification=zoom*mix+(view?.scale || zoom)*distance;
    const anchorX=pan*mix+(view?.left || 0)*distance;
    const anchorY=(1-2*top/height)*mix+((view?.up || 0)+1.956*magnification/height)*distance;
    gl.uniform4f(uniforms.lens,anchorX,anchorY,magnification*2/width,magnification*2/height);
    gl.uniform4f(uniforms.rig,pitch*mix+(view?.tilt || 0)*distance,.028*parallax*mix+(view?.roll || 0)*distance,.978,.24*distance);
    gl.drawElements(gl.TRIANGLES,elements.length,gl.UNSIGNED_INT,0);
    gl.bindVertexArray(null);
  }
  return {resize,draw,pitch:()=>spacing,offset:(left,up)=>Math.atan2(left-width*.5,zoom+top-up)/angle,
    point(horizontal,vertical){lean=horizontal;rise=vertical;},
    upload(){dirty=true;},
    dispose(){gl.deleteProgram(program);gl.deleteVertexArray(vao);resources.forEach(resource=>gl.deleteBuffer(resource));gl.deleteTexture(labels);gl.deleteTexture(signalMap);}
  };
}
