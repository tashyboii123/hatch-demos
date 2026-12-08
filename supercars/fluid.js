/* Supercar demo entrance (adapted from the LeadHunter demo): a small WebGL2 stable-fluids solver (semi-Lagrangian advection,
   vorticity confinement, Jacobi pressure projection) whose dye field is used as a reveal
   mask over the glowing wordmark. Written for this demo by Hatch Dev. */
(function () {
  'use strict';
  const LH = (window.HFluid = {});
  LH.start = function (canvas, opts) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: !!opts.preserve });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
    const mobile = Math.min(innerWidth, innerHeight) < 700;
    const CFG = { sim: mobile ? 96 : 128, dye: mobile ? 512 : 768, pressureIt: mobile ? 16 : 22, curl: 26, velDiss: 0.6, dyeDiss: 0.9, radius: mobile ? 0.0042 : 0.0026, force: 5200 };

    const VS = `#version 300 es
    precision highp float; in vec2 aPos; uniform vec2 uTexel; out vec2 vUv,vL,vR,vT,vB;
    void main(){vUv=aPos*.5+.5;vL=vUv-vec2(uTexel.x,0.);vR=vUv+vec2(uTexel.x,0.);vT=vUv+vec2(0.,uTexel.y);vB=vUv-vec2(0.,uTexel.y);gl_Position=vec4(aPos,0.,1.);}`;
    const H = `#version 300 es
    precision highp float; precision highp sampler2D; in vec2 vUv,vL,vR,vT,vB; out vec4 o;`;
    const FS = {
      splat: H + `uniform sampler2D uT; uniform float uAspect,uR; uniform vec3 uC; uniform vec2 uP;
        void main(){vec2 p=vUv-uP;p.x*=uAspect;vec3 s=exp(-dot(p,p)/uR)*uC;o=vec4(texture(uT,vUv).xyz+s,1.);}`,
      advect: H + `uniform sampler2D uV,uS; uniform vec2 uSimTexel; uniform float uDt,uDiss,uMax;
        void main(){vec2 c=vUv-uDt*texture(uV,vUv).xy*uSimTexel;vec4 r=texture(uS,c)/(1.+uDiss*uDt);o=min(r,vec4(uMax));}`,
      div: H + `uniform sampler2D uV;
        void main(){float L=texture(uV,vL).x,R=texture(uV,vR).x,T=texture(uV,vT).y,B=texture(uV,vB).y;vec2 C=texture(uV,vUv).xy;
        if(vL.x<0.)L=-C.x;if(vR.x>1.)R=-C.x;if(vT.y>1.)T=-C.y;if(vB.y<0.)B=-C.y;o=vec4(.5*(R-L+T-B),0.,0.,1.);}`,
      curl: H + `uniform sampler2D uV;
        void main(){float L=texture(uV,vL).y,R=texture(uV,vR).y,T=texture(uV,vT).x,B=texture(uV,vB).x;o=vec4(.5*(R-L-T+B),0.,0.,1.);}`,
      vort: H + `uniform sampler2D uV,uCurl; uniform float uK,uDt;
        void main(){float L=texture(uCurl,vL).x,R=texture(uCurl,vR).x,T=texture(uCurl,vT).x,B=texture(uCurl,vB).x,C=texture(uCurl,vUv).x;
        vec2 f=.5*vec2(abs(T)-abs(B),abs(R)-abs(L));f/=length(f)+1e-4;f*=uK*C;f.y*=-1.;vec2 v=texture(uV,vUv).xy+f*uDt;o=vec4(clamp(v,-1000.,1000.),0.,1.);}`,
      press: H + `uniform sampler2D uP,uD;
        void main(){float L=texture(uP,vL).x,R=texture(uP,vR).x,T=texture(uP,vT).x,B=texture(uP,vB).x;o=vec4((L+R+B+T-texture(uD,vUv).x)*.25,0.,0.,1.);}`,
      grad: H + `uniform sampler2D uP,uV;
        void main(){float L=texture(uP,vL).x,R=texture(uP,vR).x,T=texture(uP,vT).x,B=texture(uP,vB).x;vec2 v=texture(uV,vUv).xy-vec2(R-L,T-B);o=vec4(v,0.,1.);}`,
      scale: H + `uniform sampler2D uT; uniform float uK; void main(){o=uK*texture(uT,vUv);}`,
      reduce: H + `uniform sampler2D uD,uW; void main(){float w=texture(uW,vUv).a;float d=smoothstep(.12,.4,texture(uD,vUv).r);o=vec4(d*w,w,0.,1.);}`,
      display: H + `uniform sampler2D uD,uV,uW; uniform float uT,uAspect,uReveal,uWarp,uFade; uniform vec2 uRes; uniform vec3 uAcc;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+7.1;a*=.5;}return s;}
        float line(float x,float w){float d=.5-abs(fract(x)-.5);return 1.-smoothstep(0.,w,d);}
        void main(){
          vec2 uv=vUv; vec2 vel=texture(uV,uv).xy; float d=texture(uD,uv).r;
          float m=max(smoothstep(.06,.6,d),uReveal);
          vec2 p=(uv-.5)*vec2(uAspect,1.);
          // cover layer: dark drifting noise, faint grid, film grain
          float n=fbm(p*2.6+vec2(uT*.02,-uT*.035));
          vec3 cover=vec3(.012,.012,.014)+n*n*vec3(.05,.045,.04);
          cover+=vec3(.12,.10,.08)*.22*max(line(p.x*14.,.03),line(p.y*14.,.03));
          float wa=texture(uW,uv).a; cover+=vec3(.6,.45,.3)*wa*.05;
          // revealed layer: refracted by the flow, chromatic split along velocity, zoom-streaks during warp
          vec2 off=clamp(vel*.00012,-.012,.012)*(1.-uReveal);
          vec2 ruv=uv-off*2.; vec2 ca=clamp(vel*.0001,-.005,.005)+vec2(.004,0.)*uWarp;
          vec3 w=vec3(0.); float tw=0.;
          for(int i=0;i<10;i++){float k=float(i)/9.;float s=1.-uWarp*.55*k;vec2 q=(ruv-.5)*s+.5;float wt=1.-k*.85*uWarp;if(i>0&&uWarp<.001)break;
            vec4 a=texture(uW,q+ca),g=texture(uW,q),c=texture(uW,q-ca);w+=wt*vec3(a.r*a.a,g.g*g.a,c.b*c.a);tw+=wt;}
          w/=tw;
          float r=length(p); float rings=line(r*9.-uT*.25,.04)*smoothstep(.95,.2,r);
          vec3 deep=vec3(.02,.015,.01)+vec3(.22,.16,.10)*.55*max(line(p.x*14.+off.x*40.,.05),line(p.y*14.+off.y*40.,.05));
          deep+=vec3(.40,.25,.12)*rings*.25+vec3(.12,.07,.03)*smoothstep(.9,0.,r);
          deep+=vec3(.60,.40,.20)*pow(fbm(p*6.+uT*.1),3.)*.35;
          vec3 rev=deep+w*1.15;
          float edge=smoothstep(0.,.5,m)*smoothstep(1.,.5,m)*(1.-uReveal);
          vec3 col=mix(cover,rev,m)+edge*uAcc*.75;
          col+=uAcc*min(d,1.)*.04*(1.-uReveal);
          col*=.93+.07*sin(uv.y*uRes.y*1.6+uT*4.);
          col+=(h(uv*uRes+fract(uT)*91.)-.5)*.035;
          col*=1.-.55*pow(length(uv-.5)*1.25,2.5);
          col+=uAcc*smoothstep(.72,1.,uWarp)*1.6;
          o=vec4(col*uFade,1.);}`
    };

    function sh(t, s) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
    const vs = sh(gl.VERTEX_SHADER, VS);
    const P = {};
    for (const k in FS) {
      const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS[k])); gl.bindAttribLocation(pr, 0, 'aPos'); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      const u = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(pr, i).name; u[nm] = gl.getUniformLocation(pr, nm); }
      P[k] = { pr, u };
    }
    const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    function tex(w, h, ifmt, fmt, type, filt) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, null); return t;
    }
    function fbo(w, h, lin = true, rgba8 = false) {
      const t = rgba8 ? tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.NEAREST) : tex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, lin ? gl.LINEAR : gl.NEAREST);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      return { t, f, w, h, tx: [1 / w, 1 / h] };
    }
    const dbl = (w, h) => { let a = fbo(w, h), b = fbo(w, h); return { get r() { return a; }, get w() { return b; }, swap() { [a, b] = [b, a]; }, wd: w, ht: h }; };
    const res = (r) => { const a = gl.drawingBufferWidth / gl.drawingBufferHeight; return a > 1 ? [Math.round(r * a), r] : [r, Math.round(r / a)]; };

    let vel, dye, prs, dv, cu, red, wordTex = gl.createTexture(), W = 0, Hh = 0;
    const DPR = Math.min(devicePixelRatio || 1, opts.maxDpr || 1.5);
    function resize() {
      const w = Math.round(canvas.clientWidth * DPR), h = Math.round(canvas.clientHeight * DPR);
      if (w === W && h === Hh) return false; W = canvas.width = w; Hh = canvas.height = h;
      const [sw, shh] = res(CFG.sim), [dw, dh] = res(CFG.dye);
      vel = dbl(sw, shh); dye = dbl(dw, dh); prs = dbl(sw, shh); dv = fbo(sw, shh, false); cu = fbo(sw, shh, false); red = fbo(64, 36, false, true);
      buildWord(); return true;
    }
    function buildWord() {
      const c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d');
      opts.drawWord(x, W, Hh, DPR);
      gl.bindTexture(gl.TEXTURE_2D, wordTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }

    let unit = 0;
    function use(k, texel) { const p = P[k]; gl.useProgram(p.pr); unit = 0; if (p.u.uTexel) gl.uniform2fv(p.u.uTexel, texel); return p; }
    function bindT(p, name, t) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[name], unit++); }
    function draw(target) { if (target) { gl.bindFramebuffer(gl.FRAMEBUFFER, target.f); gl.viewport(0, 0, target.w, target.h); } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, Hh); } gl.drawArrays(gl.TRIANGLES, 0, 3); }

    function splat(x, y, dx, dy, amt, rad) {
      const aspect = W / Hh, R = (rad || CFG.radius) * (aspect > 1 ? 1 : 1 / aspect) * 100 / 100;
      let p = use('splat', vel.r.tx); bindT(p, 'uT', vel.r.t); gl.uniform1f(p.u.uAspect, aspect); gl.uniform2f(p.u.uP, x, y); gl.uniform3f(p.u.uC, dx, dy, 0); gl.uniform1f(p.u.uR, R); draw(vel.w); vel.swap();
      p = use('splat', dye.r.tx); bindT(p, 'uT', dye.r.t); gl.uniform1f(p.u.uAspect, aspect); gl.uniform2f(p.u.uP, x, y); gl.uniform3f(p.u.uC, amt, amt, amt); gl.uniform1f(p.u.uR, R); draw(dye.w); dye.swap();
    }

    function step(dt) {
      gl.disable(gl.BLEND);
      let p = use('curl', vel.r.tx); bindT(p, 'uV', vel.r.t); draw(cu);
      p = use('vort', vel.r.tx); bindT(p, 'uV', vel.r.t); bindT(p, 'uCurl', cu.t); gl.uniform1f(p.u.uK, CFG.curl); gl.uniform1f(p.u.uDt, dt); draw(vel.w); vel.swap();
      p = use('div', vel.r.tx); bindT(p, 'uV', vel.r.t); draw(dv);
      p = use('scale', prs.r.tx); bindT(p, 'uT', prs.r.t); gl.uniform1f(p.u.uK, 0.8); draw(prs.w); prs.swap();
      p = use('press', prs.r.tx); bindT(p, 'uD', dv.t);
      for (let i = 0; i < CFG.pressureIt; i++) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, prs.r.t); gl.uniform1i(p.u.uP, 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dv.t); gl.uniform1i(p.u.uD, 0); draw(prs.w); prs.swap(); }
      p = use('grad', vel.r.tx); bindT(p, 'uP', prs.r.t); bindT(p, 'uV', vel.r.t); draw(vel.w); vel.swap();
      p = use('advect', vel.r.tx); bindT(p, 'uV', vel.r.t); bindT(p, 'uS', vel.r.t); gl.uniform2fv(p.u.uSimTexel, vel.r.tx); gl.uniform1f(p.u.uDt, dt); gl.uniform1f(p.u.uDiss, CFG.velDiss); gl.uniform1f(p.u.uMax, 1000); draw(vel.w); vel.swap();
      p = use('advect', dye.r.tx); bindT(p, 'uV', vel.r.t); bindT(p, 'uS', dye.r.t); gl.uniform2fv(p.u.uSimTexel, vel.r.tx); gl.uniform1f(p.u.uDt, dt); gl.uniform1f(p.u.uDiss, S.dyeDiss); gl.uniform1f(p.u.uMax, 1.6); draw(dye.w); dye.swap();
    }

    const S = { reveal: 0, warp: 0, fade: 1, t: 0, dyeDiss: CFG.dyeDiss, coverage: 0, running: true };
    function render() {
      const p = use('display', [1 / W, 1 / Hh]); bindT(p, 'uD', dye.r.t); bindT(p, 'uV', vel.r.t); bindT(p, 'uW', wordTex);
      gl.uniform1f(p.u.uT, S.t); gl.uniform1f(p.u.uAspect, W / Hh); gl.uniform1f(p.u.uReveal, S.reveal); gl.uniform1f(p.u.uWarp, S.warp); gl.uniform1f(p.u.uFade, S.fade); gl.uniform2f(p.u.uRes, W, Hh); gl.uniform3fv(p.u.uAcc, opts.accent || [1,.42,.12]); draw(null);
    }
    const px = new Uint8Array(64 * 36 * 4);
    function measure() {
      const p = use('reduce', red.tx); bindT(p, 'uD', dye.r.t); bindT(p, 'uW', wordTex); draw(red);
      gl.readPixels(0, 0, 64, 36, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let a = 0, b = 0; for (let i = 0; i < px.length; i += 4) { a += px[i]; b += px[i + 1]; }
      S.coverage = b > 0 ? a / b : 0;
    }

    // input
    const ptr = { x: .5, y: .5, px: .5, py: .5, moved: false, down: false, last: 0, user: 0 };
    function onMove(e) {
      const r = canvas.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
      if (!ptr.init) { ptr.px = x; ptr.py = y; ptr.init = true; }
      ptr.x = x; ptr.y = y; ptr.moved = true; ptr.last = performance.now();
      if (opts.onPointer) opts.onPointer(e.clientX, e.clientY);
    }
    canvas.parentElement.addEventListener('pointermove', onMove, { passive: true });
    canvas.parentElement.addEventListener('pointerdown', (e) => { ptr.init = false; onMove(e); }, { passive: true });

    let idleT = 0, frame = 0, lastT = performance.now(), raf = 0;
    const ip = { x: .5, y: .5 };
    function loop(now) {
      if (!S.running) return;
      raf = requestAnimationFrame(loop);
      const dt = Math.min((now - lastT) / 1000, 1 / 30); lastT = now; S.t += dt; frame++;
      if (resize()) { }
      // idle auto-swirl: a phantom pointer on a slow lissajous loop around the wordmark
      const idle = now - ptr.last > 1800;
      if (idle && S.reveal < 1) {
        idleT += dt; const a = W / Hh;
        const nx = .5 + Math.sin(idleT * .9) * (a > 1 ? .28 : .34) + Math.sin(idleT * 2.3) * .05;
        const ny = .5 + Math.sin(idleT * 1.37 + 1.2) * (a > 1 ? .16 : .2);
        splat(nx, ny, (nx - ip.x) * CFG.force * .8, (ny - ip.y) * CFG.force * .8, .16, CFG.radius * 1.2);
        ip.x = nx; ip.y = ny;
      } else { ip.x = ptr.x; ip.y = ptr.y; }
      if (ptr.moved) {
        const dx = ptr.x - ptr.px, dy = ptr.y - ptr.py; const dist = Math.hypot(dx * W / Hh, dy);
        ptr.user += dist;
        const n = Math.max(1, Math.min(6, Math.ceil(dist / .015)));
        for (let i = 1; i <= n; i++) { const k = i / n; splat(ptr.px + dx * k, ptr.py + dy * k, dx * CFG.force / n * 1.0, dy * CFG.force / n * 1.0, .42 / Math.sqrt(n)); }
        ptr.px = ptr.x; ptr.py = ptr.y; ptr.moved = false;
      }
      step(dt);
      render();
      if (frame % 12 === 0) { measure(); if (opts.onCoverage) opts.onCoverage(S.coverage, ptr.user); }
    }
    resize(); raf = requestAnimationFrame(loop);
    addEventListener('resize', () => {}, { passive: true });

    return {
      state: S,
      burst() { // radial burst of splats from the centre, used at the start of the transition
        for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; splat(.5 + Math.cos(a) * .03, .5 + Math.sin(a) * .03 * W / Hh, Math.cos(a) * 900, Math.sin(a) * 900, 1.2, CFG.radius * 3); }
      },
      splat,
      rebuildWord() { buildWord(); },
      stop() { S.running = false; cancelAnimationFrame(raf); },
      resume() { if (!S.running) { S.running = true; lastT = performance.now(); raf = requestAnimationFrame(loop); } },
      userTravel: () => ptr.user
    };
  };
})();
