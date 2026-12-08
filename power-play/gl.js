/* Power Play – painting renderer. WebGL two-texture scene compositor:
   living-painting shader (sky breath, mist drift, candle/light flicker, scrims)
   + 3 transitions: 0 dithered pixel wipe, 1 grain dissolve, 2 colour-wheel ring wipe. */
(function(){
const VS=`attribute vec2 pos;varying vec2 vUv;void main(){vUv=pos*.5+.5;gl_Position=vec4(pos,0.,1.);}`;
const FS=`precision highp float;
varying vec2 vUv;
uniform sampler2D tA,tB;
uniform vec2 res,imA,imB,mouse;
uniform vec3 camA,camB;      // focus.x, focus.y (image coords, y down), zoom
uniform vec3 glowA,glowB;    // x,y,strength
uniform vec3 scrA,scrB;      // side(0 left,1 bottom,2 radial,3 top), strength, unused
uniform float p,time,mode,seedA,seedB,pxr;
#define PI 3.14159265
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+17.1;a*=.5;}return v;}
float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}
float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
float b8(vec2 a){return b4(.5*a)*.25+b2(a);}
vec3 hsv(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
vec2 cover(vec2 uv,vec2 im,vec3 cam){
  float ra=res.x/res.y,ri=im.x/im.y;
  vec2 s=ra>ri?vec2(1.,ri/ra):vec2(ra/ri,1.);
  s/=cam.z;
  vec2 f=vec2(cam.x,1.-cam.y)+mouse*vec2(.012,.008)*s;
  vec2 off=clamp(f-s*.5,vec2(0.),1.-s);
  return off+uv*s;
}
vec3 living(sampler2D t,vec2 uv,vec2 im,float seed,vec3 glow,vec3 scr,vec2 suv){
  vec3 c0=texture2D(t,uv).rgb;
  float blue=smoothstep(.04,.22,c0.b-max(c0.r,c0.g)*.9);
  float lum=dot(c0,vec3(.3,.5,.2));
  float white=smoothstep(.6,.85,lum)*(1.-smoothstep(.06,.16,abs(c0.r-c0.b)));
  float sky=clamp(blue+white*.9,0.,1.);
  vec2 q=uv*vec2(3.2,2.2)+vec2(time*.018,time*.004)+seed;
  vec2 d=vec2(fbm(q),fbm(q+5.2))-.5;
  vec3 c=texture2D(t,uv+d*.010*sky).rgb;
  // drifting painterly mist in the sky
  float mist=fbm(uv*vec2(2.2,4.)+vec2(time*.02,0.)+seed*2.);
  c+=sky*smoothstep(.45,.9,mist)*vec3(.95,.93,.9)*.10;
  // light source flicker (candle / oculus)
  if(glow.z>0.){
    vec2 gp=vec2(glow.x,1.-glow.y);
    vec2 dd=(uv-gp)*vec2(im.x/im.y,1.);
    float fl=.82+.1*sin(time*11.+sin(time*5.3)*2.)+.08*noise(vec2(time*6.,seed));
    c+=vec3(1.,.72,.38)*glow.z*fl*exp(-dot(dd,dd)*38.);
    c*=1.+glow.z*.25*(fl-.86);
  }
  // scrim for type (painted cobalt shadow)
  float s=0.;
  if(scr.x<.5)s=1.-smoothstep(.0,.62,suv.x);
  else if(scr.x<1.5)s=1.-smoothstep(.0,.6,suv.y);
  else if(scr.x<2.5)s=smoothstep(.25,.95,length((suv-.5)*vec2(res.x/res.y,1.))/.9);
  else s=smoothstep(.45,1.,suv.y);
  c=mix(c,vec3(.04,.08,.26),s*scr.y);
  return c;
}
void main(){
  vec2 uv=vUv;
  vec3 col;
  if(p<=0.0005){
    col=living(tA,cover(uv,imA,camA),imA,seedA,glowA,scrA,uv);
  } else if(p>=.9995){
    col=living(tB,cover(uv,imB,camB),imB,seedB,glowB,scrB,uv);
  } else {
    vec2 fc=gl_FragCoord.xy;
    if(mode<.5){
      // dithered pixel wipe
      float cell=floor(mix(1.,42.*pxr,pow(sin(p*PI),1.4)));
      cell=max(cell,1.);
      vec2 pc=(floor(fc/cell)+.5)*cell; vec2 puv=pc/res;
      vec2 suv=cell>1.5?puv:uv;
      vec3 a=living(tA,cover(suv,imA,camA),imA,seedA,glowA,scrA,suv);
      vec3 b=living(tB,cover(suv,imB,camB),imB,seedB,glowB,scrB,suv);
      float th=b8(fc/max(cell*.25,1.));
      float g=clamp(puv.x*.55+(1.-puv.y)*.45+(fbm(puv*3.+seedB)-.5)*.35,0.,1.);
      float w=.8; float e=p*(1.+w)-w*g;
      float m=step(th,e);
      col=mix(a,b,m);
      // pixel tint on the frontier
      float fr=smoothstep(.12,0.,abs(e-th))*(1.-step(cell,1.5));
      col=mix(col,vec3(.12,.24,.72),fr*.35);
    } else if(mode<1.5){
      // grain dissolve with cream burn edge
      vec3 a=living(tA,cover(uv,imA,camA),imA,seedA,glowA,scrA,uv);
      vec3 b=living(tB,cover(uv,imB,camB),imB,seedB,glowB,scrB,uv);
      float n=fbm(uv*vec2(res.x/res.y,1.)*3.+seedA)*.75+hash(floor(fc/(2.*pxr)))*.25;
      float e=p*1.3-.15;
      float m=smoothstep(e+.03,e-.03,n);
      col=mix(a,b,m);
      float edge=1.-smoothstep(0.,.045,abs(n-e));
      col+=vec3(1.,.92,.78)*edge*.55;
    } else {
      // colour-wheel ring wipe
      vec2 cuv=(uv-.5)*vec2(res.x/res.y,1.);
      float d=length(cuv); float maxd=length(vec2(res.x/res.y,1.))*.5;
      float R=p*(maxd+.12)-.04;
      float th=(b8(fc/(2.*pxr))-.5)*.06;
      float m=step(d,R+th);
      vec3 a=living(tA,cover(uv,imA,camA),imA,seedA,glowA,scrA,uv);
      vec3 b=living(tB,cover(uv,imB,camB),imB,seedB,glowB,scrB,uv);
      col=mix(a,b,m);
      float ring=exp(-pow((d-R)/.028,2.));
      float ang=atan(cuv.y,cuv.x)/(2.*PI)+time*.03;
      col=mix(col,col+hsv(fract(ang))*.55,ring*.85);
    }
  }
  // film grain + vignette
  float gr=hash(gl_FragCoord.xy/pxr+fract(time*7.)*100.)-.5;
  col+=gr*.055;
  vec2 v=uv-.5; col*=1.-dot(v,v)*.42;
  gl_FragColor=vec4(col,1.);
}`;

function PPGL(canvas){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'})||canvas.getContext('webgl',{antialias:false,alpha:false});
  if(!gl) throw new Error('no webgl');
  const isGL2=typeof WebGL2RenderingContext!=='undefined'&&gl instanceof WebGL2RenderingContext;
  function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;}
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,'pos');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const U={};['tA','tB','res','imA','imB','mouse','camA','camB','glowA','glowB','scrA','scrB','p','time','mode','seedA','seedB','pxr'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
  gl.uniform1i(U.tA,0);gl.uniform1i(U.tB,1);
  const maxAniso=(gl.getExtension('EXT_texture_filter_anisotropic'));
  function tex(img){
    const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    if(isGL2){gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);}
    else gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    if(maxAniso)gl.texParameterf(gl.TEXTURE_2D,maxAniso.TEXTURE_MAX_ANISOTROPY_EXT,4);
    return t;
  }
  let scale=1;
  const api={gl,
    textures:[],
    maxDpr:2, maxPixels:3840*2160,
    resize(){
      const dpr=Math.min(window.devicePixelRatio||1,api.maxDpr)*scale;
      let w=Math.round(innerWidth*dpr),h=Math.round(window.innerHeight*dpr);
      const k=Math.min(1,Math.sqrt(api.maxPixels/(w*h)));w=Math.round(w*k);h=Math.round(h*k);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);gl.uniform2f(U.res,w,h);gl.uniform1f(U.pxr,Math.max(1,w/1600));
    },
    degrade(){ if(scale>0.6){scale-=0.15;api.resize();return true;} return false; },
    add(img){const t=tex(img);api.textures.push({t,w:img.naturalWidth,h:img.naturalHeight});return api.textures.length-1;},
    draw(s){
      const A=api.textures[s.a],B=api.textures[s.b];
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,A.t);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,B.t);
      gl.uniform2f(U.imA,A.w,A.h);gl.uniform2f(U.imB,B.w,B.h);
      gl.uniform3fv(U.camA,s.camA);gl.uniform3fv(U.camB,s.camB);
      gl.uniform3fv(U.glowA,s.glowA);gl.uniform3fv(U.glowB,s.glowB);
      gl.uniform3fv(U.scrA,s.scrA);gl.uniform3fv(U.scrB,s.scrB);
      gl.uniform1f(U.p,s.p);gl.uniform1f(U.mode,s.mode);gl.uniform1f(U.time,s.time);
      gl.uniform1f(U.seedA,s.a*3.7);gl.uniform1f(U.seedB,s.b*3.7);
      gl.uniform2f(U.mouse,s.mx,s.my);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
  };
  return api;
}
window.PPGL=PPGL;
})();
