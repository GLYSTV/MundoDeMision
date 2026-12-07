/* Mundo de Misión — renderer WebGL 3D mejorado.
   Renderiza la escena en 3D sin alterar el motor 2D de física, misiones,
   colisiones, controles, enemigos, monedas ni guardado. Sin dependencias externas. */
(() => {
  const old = document.getElementById('game');
  const host = old && old.parentElement;
  if (!old || !host) return;
  const canvas = document.createElement('canvas');
  canvas.id = 'game3d'; canvas.setAttribute('aria-label', 'Mundo de Misión en 3D');
  canvas.style.cssText = 'display:block;width:100%;height:auto;aspect-ratio:16/10;touch-action:none;background:#10243a';
  old.style.display = 'none'; host.insertBefore(canvas, old.nextSibling);
  let gl;
  try { gl = canvas.getContext('webgl', { antialias:true, alpha:false, powerPreference:'high-performance' }) || canvas.getContext('experimental-webgl'); }
  catch (_) { gl = null; }
  if (!gl) { canvas.remove(); old.style.display='block'; return; }

  const vs = `attribute vec3 p; attribute vec3 n; uniform mat4 mvp; uniform mat4 model; varying vec3 N; varying vec3 P; varying vec3 V; void main(){ vec4 w=model*vec4(p,1.0); P=w.xyz; N=normalize(mat3(model)*n); V=normalize(-w.xyz); gl_Position=mvp*vec4(p,1.0); }`;
  const fs = `precision mediump float; uniform vec3 color; uniform vec3 fog; uniform float fogAmount; uniform float uTime; varying vec3 N; varying vec3 P; varying vec3 V;
  float hash3(vec3 p){p=fract(p*.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float noise3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
  void main(){vec3 nn=normalize(N);vec3 L=normalize(vec3(-.48,.82,.95));float dif=max(dot(nn,L),0.0);vec3 vv=normalize(V);vec3 H=normalize(L+vv);float spec=pow(max(dot(nn,H),0.0),32.0)*.24;float hemi=.34+.22*max(nn.y,0.0);float grain=noise3(P*vec3(19.0,23.0,17.0));float broad=noise3(P*3.4+vec3(uTime*.025,0.0,0.0));float textureMix=mix(.91,1.075,grain)*mix(.96,1.04,broad);float rim=pow(1.0-max(dot(nn,vv),0.0),3.0)*.12;vec3 c=color*textureMix*(hemi+dif*.88)+vec3(spec+rim*.45);float f=clamp(length(P)*fogAmount,0.0,.62);gl_FragColor=vec4(mix(c,fog,f),1.0);}`;
  function shader(type, src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
  const prog=gl.createProgram(); gl.attachShader(prog,shader(gl.VERTEX_SHADER,vs)); gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,fs)); gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){canvas.remove();old.style.display='block';return;}
  gl.useProgram(prog);
  const loc={p:gl.getAttribLocation(prog,'p'),n:gl.getAttribLocation(prog,'n'),mvp:gl.getUniformLocation(prog,'mvp'),model:gl.getUniformLocation(prog,'model'),color:gl.getUniformLocation(prog,'color'),fog:gl.getUniformLocation(prog,'fog'),fogAmount:gl.getUniformLocation(prog,'fogAmount'),time:gl.getUniformLocation(prog,'uTime')};
  function mesh(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {b,count:data.length/6};}
  function tri(a,b,c,arr){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;[a,b,c].forEach(v=>arr.push(...v,nx,ny,nz));}
  function cubeData(){let a=[];const f=[[[0,0,1],[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]],[[0,0,-1],[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]],[[1,0,0],[[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]]],[[-1,0,0],[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]]],[[0,1,0],[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]]],[[0,-1,0],[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]]];f.forEach(q=>{let v=q[1];tri(v[0],v[1],v[2],a);tri(v[0],v[2],v[3],a)});return a;}
  function sphereData(){let a=[],lat=18,lon=24;for(let y=0;y<lat;y++)for(let x=0;x<lon;x++){const pt=(u,v)=>{let th=u*Math.PI*2,ph=v*Math.PI;return [Math.sin(ph)*Math.cos(th)*.5,Math.cos(ph)*.5,Math.sin(ph)*Math.sin(th)*.5]};let p0=pt(x/lon,y/lat),p1=pt((x+1)/lon,y/lat),p2=pt((x+1)/lon,(y+1)/lat),p3=pt(x/lon,(y+1)/lat);tri(p0,p1,p2,a);tri(p0,p2,p3,a)}return a;}
  function coneData(){let a=[],k=24;for(let i=0;i<k;i++){let t=i/k*Math.PI*2,u=(i+1)/k*Math.PI*2;tri([0,.5,0],[Math.cos(t)*.5,-.5,Math.sin(t)*.5],[Math.cos(u)*.5,-.5,Math.sin(u)*.5],a);tri([0,-.5,0],[Math.cos(u)*.5,-.5,Math.sin(u)*.5],[Math.cos(t)*.5,-.5,Math.sin(t)*.5],a)}return a;}
  function cylinderData(){let a=[],k=20;for(let i=0;i<k;i++){let t=i/k*Math.PI*2,u=(i+1)/k*Math.PI*2,p=[Math.cos(t)*.5,-.5,Math.sin(t)*.5],q=[Math.cos(u)*.5,-.5,Math.sin(u)*.5],r=[Math.cos(u)*.5,.5,Math.sin(u)*.5],s=[Math.cos(t)*.5,.5,Math.sin(t)*.5];tri(p,q,r,a);tri(p,r,s,a);tri([0,-.5,0],q,p,a);tri([0,.5,0],s,r,a)}return a;}
  const meshes={cube:mesh(cubeData()),sphere:mesh(sphereData()),cone:mesh(coneData()),cylinder:mesh(cylinderData())};
  const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
  function mul(a,b){let o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
  function model(x,y,z,sx,sy,sz,ry=0){let c=Math.cos(ry),s=Math.sin(ry);return [c*sx,0,-s*sx,0,0,sy,0,0,s*sz,0,c*sz,0,x,y,z,1];}
  function perspective(fov,asp,n,f){let t=1/Math.tan(fov/2);return [t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0];}
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{let l=Math.hypot(...a)||1;return a.map(v=>v/l)};
  function look(eye,at){let z=norm([eye[0]-at[0],eye[1]-at[1],eye[2]-at[2]]),x=norm(cross([0,1,0],z)),y=cross(z,x);return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];}
  const hex=h=>{let n=parseInt((h||'#6b8f61').replace('#','').slice(0,6),16);return [((n>>16)&255)/255,((n>>8)&255)/255,(n&255)/255]};
  let VP=I(),W=800,H=500,frameTime=0;
  function draw(kind,x,y,z,sx,sy,sz,color,ry=0){let m=model(x,y,z,sx,sy,sz,ry);gl.uniformMatrix4fv(loc.model,false,new Float32Array(m));gl.uniformMatrix4fv(loc.mvp,false,new Float32Array(mul(VP,m)));gl.uniform3fv(loc.color,hex(color));const q=meshes[kind]||meshes.cube;gl.bindBuffer(gl.ARRAY_BUFFER,q.b);gl.enableVertexAttribArray(loc.p);gl.vertexAttribPointer(loc.p,3,gl.FLOAT,false,24,0);gl.enableVertexAttribArray(loc.n);gl.vertexAttribPointer(loc.n,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,q.count);}
  function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,1.5),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.width/1.6*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}W=canvas.width;H=canvas.height;gl.viewport(0,0,W,H);}
  function tree(x,h,color,variant=0){const sway=Math.sin(frameTime*.8+x*1.7)*.035;draw('cylinder',x,.38,-.72,.15,h*.78,.15,'#60402c',sway*.25);if(variant%2===0){draw('cone',x+sway,.82+h*.32,-.72,h*.82,h*.92,h*.82,color,sway);draw('cone',x+sway*1.4,.82+h*.62,-.72,h*.62,h*.72,h*.62,color,sway*1.4);draw('cone',x+sway*1.8,.82+h*.83,-.72,h*.39,h*.52,h*.39,'#65a65c',sway*1.8);}else{draw('sphere',x+sway,.9+h*.25,-.72,h*.9,h*.74,h*.8,color);draw('sphere',x-.24+sway,1.0+h*.2,-.72,h*.5,h*.53,h*.5,'#4f9656');draw('sphere',x+.22+sway,1.0+h*.2,-.72,h*.5,h*.53,h*.5,'#70b85e');draw('sphere',x+sway,1.22+h*.45,-.72,h*.43,h*.43,h*.42,'#8bc96b');}}
  function character(p,t){const x=(p.x+p.w/2)/100,y=(380-p.y-p.h/2)/100+.34,dir=p.face<0?-1:1,run=Math.sin((t||0)*.22),bob=Math.abs(run)*.025;draw('sphere',x,y-.31,.48,.34,.10,.25,'#101a24');draw('cube',x-dir*.19,y-.02,.32,.19,.36,.18,'#9a623d',-.12);draw('cube',x,y-.01,.48,.30,.40,.22,'#d72e3e',run*.05);draw('cube',x,y-.19,.49,.31,.09,.23,'#244eaa');
    // piernas articuladas y zapatillas
    draw('cylinder',x-.09+run*.055,y-.31,.5,.105,.28,.105,'#2450a4',run*.28);draw('cylinder',x+.09-run*.055,y-.31,.5,.105,.28,.105,'#2450a4',-run*.28);draw('cube',x-.10+run*.07,y-.46,.55,.19,.09,.27,'#f4f0e7',run*.18);draw('cube',x+.10-run*.07,y-.46,.55,.19,.09,.27,'#f4f0e7',-run*.18);draw('cube',x-.10+run*.07,y-.49,.57,.19,.035,.28,'#d72e3e');draw('cube',x+.10-run*.07,y-.49,.57,.19,.035,.28,'#d72e3e');
    // brazos, mochila y manos
    draw('cube',x-dir*.22,y+.01,.34,.12,.30,.13,'#8b5a38',-.12);draw('cube',x+dir*.20,y-.01,.57,.12,.30,.13,'#d72e3e',-dir*.28);draw('sphere',x+dir*.21,y-.17,.59,.10,.09,.10,'#e7b58e');draw('cube',x-dir*.16,y+.03,.22,.17,.28,.16,'#8a5737');draw('cube',x-dir*.16,y+.12,.31,.18,.045,.18,'#bd8b58');
    // cabeza, cabello, ojos y sonrisa
    draw('sphere',x,y+.28,.55,.25,.27,.24,'#e9bd94');draw('sphere',x,y+.43,.51,.27,.14,.25,'#30231d');draw('sphere',x-.12,y+.38,.62,.12,.10,.09,'#30231d');draw('sphere',x+.11,y+.38,.62,.12,.10,.09,'#30231d');draw('sphere',x-dir*.07,y+.29,.75,.035,.045,.025,'#ffffff');draw('sphere',x+dir*.07,y+.29,.75,.035,.045,.025,'#ffffff');draw('sphere',x-dir*.07,y+.29,.775,.018,.025,.012,'#35251e');draw('sphere',x+dir*.07,y+.29,.775,.018,.025,.012,'#35251e');draw('cube',x,y+.19,.76,.075,.018,.018,'#a64d43');
    // Detalles de acabado: costuras, cremallera, correas de mochila y mechones.
    draw('cube',x,y-.005,.603,.018,.30,.012,'#f5c85c');draw('sphere',x,y+.07,.616,.027,.027,.018,'#ffe39a');draw('cube',x-dir*.105,y+.015,.605,.025,.29,.018,'#f0a1a1',-.08);draw('cube',x+dir*.105,y+.015,.605,.025,.29,.018,'#f0a1a1',.08);draw('cube',x-dir*.18,y+.015,.16,.055,.24,.045,'#bd8050',-.12);draw('sphere',x-.10,y+.49,.61,.10,.07,.10,'#493027');draw('sphere',x+.09,y+.49,.61,.10,.07,.10,'#493027');draw('sphere',x,y+.51,.64,.12,.045,.09,'#30221d');draw('sphere',x,y+.255,.785,.025,.025,.018,'#f2c7a0');
  }
  function render(s){if(!s)return;frameTime=(s.tick||0)*.035;resize();gl.uniform1f(loc.time,frameTime);const cx=(s.camX||0)+400,cy=2.5,eye=[cx/100,cy+1.05,8.8],at=[cx/100,cy-.12,0];VP=mul(perspective(40*Math.PI/180,W/H,.1,100),look(eye,at));
    const sky=s.sky||['#244b70','#72a9c8','#c5d8d7'];gl.clearColor(...hex(sky[1]),1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform3fv(loc.fog,hex(sky[1]));gl.uniform1f(loc.fogAmount,.009);
    // Sol, nubes y cordillera en distintos planos para una mayor profundidad.
    draw('sphere',cx/100+2.4,4.45,-5.4,.62,.62,.18,(s.sun||sky[2]||'#fff0c0'));
    for(let i=-2;i<9;i++){let x=(Math.floor(cx/300)*300+i*300)/100;let h=1.7+((i*37+(s.mission||0)*13)%7+7)%7*.22;draw('cone',x,h*.40,-4.5,3.2,h*1.55,1.2,sky[0]);draw('cone',x+.55,h*.34,-4.0,2.3,h*1.25,1.0,sky[1]);}
    for(let i=-1;i<6;i++){let x=(Math.floor(cx/420)*420+i*420+120)/100;let y=3.65+Math.sin(i*2.1)*.22;draw('sphere',x,y,-3.4,.72,.20,.22,'#ffffff');draw('sphere',x+.38,y+.06,-3.4,.55,.25,.22,'#ffffff');draw('sphere',x-.38,y+.04,-3.4,.48,.19,.2,'#ffffff');}
    // Plano base, caras laterales y bordes superiores de las plataformas.
    (s.ground||[]).forEach(g=>{let x=(g.x+g.w/2)/100,w=g.w/100;draw('cube',x,-.04,0,w,.48,1.55,s.groundColor||'#61724b');draw('cube',x,.205,.01,w,.055,1.56,s.trim||'#8a9c58');});
    (s.platforms||[]).forEach(p=>{draw('cube',(p[0]+p[2]/2)/100,(380-p[1])/100,0,p[2]/100,.25,1.05,s.platformColor||'#8a7652');draw('cube',(p[0]+p[2]/2)/100,(380-p[1]+12)/100,.02,p[2]/100,.045,1.08,s.trim||'#d8b66b');});
    (s.blocks||[]).forEach(b=>{let c=b.used?'#62584b':b.kind==='heart'?'#d94a64':b.kind==='power'?'#5d9de0':'#e3b94d';draw('cube',(b.x+b.w/2)/100,(380-b.y-b.h/2)/100,.12,.36,.36,.36,c);draw('cube',(b.x+b.w/2)/100,(380-b.y-b.h/2)/100+.19,.12,.30,.025,.30,'#ffffff');});
    (s.spikes||[]).forEach(a=>{for(let x=a[0];x<a[1];x+=22)draw('cone',(x+10)/100,.17,.1,.22,.42,.35,'#cbd4dc',Math.PI);});
    // Decoración 3D adaptada a los tipos reales del motor de misiones.
    (s.scenery||[]).forEach(o=>{let x=o.x/100;if(x<cx/100-8||x>cx/100+8)return;let h=Math.max(.7,Math.min(2.3,(o.h||80)/85)),k=o.k||o.type||'bush',col=(s.decor||'#397c4b');if(k==='tri'||k==='pine'||k==='cap'){tree(x,h,col,k==='cap'?1:0);}else if(k==='rock'){draw('sphere',x,.24,-.55,.42,.30,.42,'#777d80',.2);draw('sphere',x-.12,.35,-.58,.20,.14,.20,'#9da3a5');}else if(k==='arm'){draw('cylinder',x,.52,-.65,.10,1.05,.10,'#765337');draw('sphere',x,.95,-.65,.28,.24,.28,col);}else{draw('sphere',x,.22,-.52,.27,.18,.27,col);draw('sphere',x-.10,.30,-.52,.13,.12,.13,'#8fbd69');if(k==='flower'){draw('sphere',x,.43,-.5,.09,.09,.09,'#f8d56a');}}});
    // Coleccionables con volumen y brillo visual.
    (s.coins||[]).forEach(c=>{if(!c.got){let y=(380-c.y)/100;draw('cylinder',c.x/100,y,.30,.13,.035,.13,'#f8c84a',Math.PI/2);draw('sphere',c.x/100,y,.34,.055,.055,.055,'#fff0a0');}});
    (s.orbs||[]).forEach(o=>{let x=o.x/100,y=(380-o.y)/100;draw('sphere',x,y,.25,.19,.19,.19,'#77dcff');draw('sphere',x-.04,y+.04,.36,.055,.055,.055,'#ffffff');});
    (s.enemies||[]).forEach(e=>{if(!e.alive)return;let x=(e.x+e.w/2)/100,y=(380-e.y-e.h/2)/100+.20;if(e.type==='bat'){draw('sphere',x,y,.1,.20,.18,.18,'#59417f');draw('cone',x-.20,y,.08,.24,.11,.12,'#b7a1e6',-Math.PI/2);draw('cone',x+.20,y,.08,.24,.11,.12,'#b7a1e6',Math.PI/2);}else{let c=e.type==='guard'?'#8c3c42':'#638c50';draw('sphere',x,y,.1,.29,.27,.25,c);draw('sphere',x,y+.08,.28,.18,.16,.13,'#d8b18b');draw('sphere',x-.07,y+.10,.40,.035,.04,.025,'#ffffff');draw('sphere',x+.07,y+.10,.40,.035,.04,.025,'#ffffff');}});
    if(s.boss&&s.boss.alive){let b=s.boss,x=(b.x+b.w/2)/100,y=(380-b.y-b.h/2)/100;draw('sphere',x,y,.12,.48,.52,.42,'#342c4d');draw('cone',x-.20,y+.38,.2,.18,.38,.18,'#b5a0d8');draw('cone',x+.20,y+.38,.2,.18,.38,.18,'#b5a0d8');draw('sphere',x-.12,y+.08,.42,.05,.06,.035,'#ffdf76');draw('sphere',x+.12,y+.08,.42,.05,.06,.035,'#ffdf76');}
    // Motas ambientales animadas en distintos planos para dar escala y vida al escenario.
    for(let i=0;i<18;i++){let px=cx/100-5.8+((i*1.73+frameTime*.22)%11.6),py=1.0+((i*0.618)%3.4)+Math.sin(frameTime*1.4+i)*.10,pz=-1.1-(i%4)*.42;let pulse=.025+.018*(.5+.5*Math.sin(frameTime*3+i));draw('sphere',px,py,pz,pulse,pulse,pulse,'#ffe7a0');}
    if(s.player)character(s.player,s.tick||0);
    (s.bolts||[]).forEach(b=>{let x=b.x/100,y=(380-b.y)/100,c=b.k==='fire'?'#ff8b32':b.k==='ice'?'#9deaff':'#a6e9ff';draw('sphere',x,y,.5,.11,.09,.11,c);draw('sphere',x-.035,y+.025,.59,.035,.035,.035,'#ffffff');});
    if(s.liquid){draw('cube',cx/100-1,-.48,-.8,12,.12,1.1,s.liquid);for(let i=0;i<8;i++){let wx=cx/100-5+i*1.4+Math.sin(frameTime*1.2+i)*.10;draw('sphere',wx,-.36+Math.sin(frameTime*2+i)*.012,-.2,.24,.022,.10,'#d8f7ff');}}
  }
  window.MDM3DRender=render;
  window.addEventListener('webglcontextlost',e=>{e.preventDefault();canvas.remove();old.style.display='block';},{once:true});
})();
