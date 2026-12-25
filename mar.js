(() => {
  const tela = document.createElement('canvas');
  const gl = tela.getContext('webgl');
  if (!gl) return;

  const codigo = `
precision highp float;
uniform vec2 res;
uniform float t, s;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float ruido(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
             mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = .5;
  for (int i = 0; i < 4; i++) { v += a*ruido(p); p = p*2.03 + 7.1; a *= .5; }
  return v;
}
vec2 lua(){ return vec2(.32*res.x/res.y, .31); }

/* cor do céu, lua e nuvens (também usada no reflexo) */
vec3 ceu(vec2 uv){
  float y = max(uv.y + .2, 0.0);
  vec3 noite = mix(vec3(.12,.20,.38), vec3(.008,.015,.06), smoothstep(0.0,.5,y));
  vec3 alto = mix(vec3(.58,.29,.47), vec3(.10,.17,.40), smoothstep(.1,.6,y));
  vec3 dia = mix(vec3(1.0,.62,.30), alto, smoothstep(0.0,.24,y));
  vec3 c = mix(noite, dia, s);
  float dl = length(uv - lua());
  vec3 disco = vec3(.93,.95,1.0) * (.78 + .3*fbm(uv*38.0));
  c = mix(c, disco, smoothstep(.048,.044,dl) * (1.0-s));
  c += vec3(.25,.35,.6) * exp(-dl*11.0) * (1.0-s);
  vec2 sp = uv - vec2(0.0, -.29 + .18*s);
  float ds = length(sp);
  c = mix(c, vec3(1.0,.93,.70), smoothstep(.066,.060,ds) * s);
  c += vec3(1.0,.55,.22) * exp(-ds*6.0) * .75 * s;
  float n = fbm(vec2(uv.x*2.2 - t*.07, uv.y*6.0 + t*.008));
  float nuvem = smoothstep(.45,.80,n) * smoothstep(-.18,.0,uv.y);
  vec3 corNuvem = mix(vec3(.10,.15,.29) + vec3(.3,.35,.5)*exp(-dl*4.0),
                      vec3(1.0,.60,.45), s);
  return mix(c, corNuvem, nuvem*.8);
}

float estrelas(vec2 uv, float escala, float raridade){
  vec2 p = uv*escala, i = floor(p);
  float h = hash(i);
  vec2 centro = vec2(hash(i+3.1), hash(i+8.7))*.6 + .2;
  float brilho = .55 + .45*sin(t*(1.0 + 4.0*hash(i+1.7)) + h*60.0);
  return step(raridade, h) * smoothstep(.17,0.0,length(fract(p)-centro)) * brilho * 1.5;
}

/* cabeça brilhante e rastro que se apaga */
float risco(vec2 uv, vec2 cab, vec2 dir, float comp, float larg){
  vec2 q = uv - cab;
  float a = -dot(q, dir), l = abs(q.x*dir.y - q.y*dir.x);
  float cauda = step(0.0,a) * max(1.0 - a/comp, 0.0);
  return cauda*cauda * smoothstep(larg*(1.0 + a*12.0), 0.0, l)
       + exp(-dot(q,q)/(larg*larg*3.0));
}
float meteoro(vec2 uv, float periodo, float atraso, vec2 ini, vec2 dir){
  float k = mod(t + atraso, periodo), dur = 1.4;
  if (k > dur) return 0.0;
  return risco(uv, ini + dir*k*.55, dir, .22, .0022) * sin(3.1416*k/dur);
}

float altura(vec2 p){
  return ruido(p*vec2(.6,1.1) + vec2(t*.35, t*.8))*.55
       + ruido(p*vec2(1.7,2.6) - vec2(t*.6, -t*.9))*.25
       + ruido(p*5.0 + vec2(t*1.3))*.09;
}

void main(){
  vec2 uv = (gl_FragCoord.xy - .5*res) / res.y;
  float asp = res.x/res.y, noite = 1.0 - s;
  vec3 cor;
  if (uv.y >= -.2) {
    cor = ceu(uv);
    float limpo = smoothstep(-.19,-.05,uv.y) * noite;
    /* Via Láctea */
    vec2 g = uv - vec2(t*.002, 0.0);
    float faixa = exp(-pow((g.y - g.x*.55 - .12)*4.5, 2.0));
    float po = fbm(g*7.0);
    cor += mix(vec3(.10,.12,.28), vec3(.34,.26,.42), fbm(g*3.0+4.0))
           * faixa * po * po * 1.9 * limpo;
    /* estrelas em três profundidades */
    float e = estrelas(uv + vec2(t*.002,0), 110.0, .93)*.55
            + estrelas(uv + vec2(t*.005,0), 55.0, .94)*.8
            + estrelas(uv + vec2(t*.010,0), 24.0, .95)
            + estrelas(g, 160.0, .80)*faixa*.7;
    cor += vec3(.85,.9,1.0) * e * limpo;
    /* meteoros em várias direções */
    float m = meteoro(uv, 4.0, 0.0, vec2(.35*asp,.45), normalize(vec2(-.8,-.45)))
            + meteoro(uv, 5.5, 2.5, vec2(-.40*asp,.40), normalize(vec2(.9,-.3)))
            + meteoro(uv, 7.0, 5.0, vec2(.05*asp,.48), normalize(vec2(-.3,-.9)));
    cor += vec3(.9,.95,1.0) * m * limpo;
    /* cometa lento */
    float k = mod(t + 3.0, 16.0)/9.0;
    if (k < 1.0) {
      vec2 dir = normalize(vec2(1.0,-.12));
      vec2 cab = vec2(mix(-.6*asp, .6*asp, k), .36 - .11*k);
      cor += vec3(.55,.8,1.0) * risco(uv, cab, dir, .38, .0045) * sin(3.1416*k) * limpo;
    }
  } else {
    float prof = -(uv.y + .2);
    float dist = 1.0/(prof + .004) * .55;
    vec2 p = vec2(uv.x*dist*1.8, dist*1.8);
    float e = .06, h = altura(p), f = 1.0/(1.0 + dist*.2);
    vec2 n = vec2(h - altura(p+vec2(e,0)), h - altura(p+vec2(0,e)))/e * f;
    vec2 r = vec2(uv.x + n.x*.09, -.2 + prof + abs(n.y)*.10 + n.y*.04);
    r.y = max(r.y, -.2);
    float fres = .25 + .6*exp(-prof*5.0);
    cor = mix(mix(vec3(.004,.018,.045), vec3(.08,.05,.09), s), ceu(r), fres);
    /* caminho de luz da lua e do sol sobre a água */
    float cint = smoothstep(.52,.85, ruido(vec2(uv.x*70.0 + n.x*9.0, dist*14.0 - t*3.5)));
    float colL = exp(-pow((uv.x - lua().x + n.x*.08)/(.025 + prof*.22), 2.0));
    float colS = exp(-pow((uv.x + n.x*.08)/(.04 + prof*.28), 2.0));
    cor += vec3(.6,.72,1.0) * colL * (cint*.9 + .07) * noite;
    cor += vec3(1.0,.66,.30) * colS * (cint*1.0 + .15) * s;
    cor += vec3(.04,.06,.10) * max(h - .45, 0.0) * 3.0;
    cor = mix(cor, ceu(vec2(uv.x,-.2)), exp(-prof*55.0));
  }
  /* pontos de luz flutuando */
  for (int i = 0; i < 14; i++) {
    float a = float(i);
    vec2 pos = vec2((hash(vec2(a,1.0))-.5)*asp + .04*sin(t*.5 + a),
                    fract(hash(vec2(a,2.0)) + t*(.012 + .02*hash(vec2(a,3.0)))) - .5);
    cor += vec3(1.0,.85,.6) * exp(-dot(uv-pos,uv-pos)*90000.0)
           * (.5 + .5*sin(t*2.0 + a*4.0));
  }
  gl_FragColor = vec4(cor, 1.0);
}`;

  function compilar(tipo, texto) {
    const sh = gl.createShader(tipo);
    gl.shaderSource(sh, texto);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
    return sh;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, compilar(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p,0,1); }'));
  gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, codigo));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  const u = nome => gl.getUniformLocation(prog, nome);
  const uRes = u('res'), uT = u('t'), uS = u('s');
  tela.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none';
  document.body.prepend(tela);

  function ajustar() {
    const q = Math.min(devicePixelRatio, 1.25);
    tela.width = innerWidth * q;
    tela.height = innerHeight * q;
    gl.viewport(0, 0, tela.width, tela.height);
  }
  addEventListener('resize', ajustar);
  ajustar();

  let inicio = 0;
  document.getElementById('sim').addEventListener('click', () => inicio = performance.now());

  function desenhar(agora) {
    const x = inicio ? Math.min(Math.max((agora - inicio) / 10000, 0), 1) : 0;
    gl.uniform2f(uRes, tela.width, tela.height);
    gl.uniform1f(uT, agora / 1000);
    gl.uniform1f(uS, x*x*(3 - 2*x));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(desenhar);
  }
  requestAnimationFrame(desenhar);
})();
