'use client';
import { useEffect, useRef } from 'react';
import { isPaused, onMotion } from './motion-toggle';

const VERT = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}`;
// scripts/gorsel/sahne.html içindeki saten ile aynı kumaş. Buna zaman, imleç ışığı ve kabartma yuvarlaklar eklenir.
const FRAG = `#version 300 es
precision highp float;uniform vec2 res,m;uniform float t,px,emboss;out vec4 o;
float fold(vec2 p){vec2 q=p+.5*vec2(sin(p.y*1.1+t*.11),cos(p.x*.9-t*.09));q+=.22*vec2(sin(q.y*2.6-t*.13+1.3),cos(q.x*2.1+t*.1));float a=sin(q.x*1.5+q.y*2.3),b=sin(q.x*2.9-q.y*1.7+1.7+a*.9),c=sin(q.x*4.4+q.y*5.3+b*1.4+a);return a*.46+b*.26+c*.085+.02*sin(q.x*13.+q.y*9.+c*2.);}
void main(){
 vec2 f=gl_FragCoord.xy,uv=f/res,p=(f-.5*res)/max(res.y,res.x*.42)*2.1;
 float e=.005;vec2 g=vec2(fold(p+vec2(e,0))-fold(p-vec2(e,0)),fold(p+vec2(0,e))-fold(p-vec2(0,e)))/(2.*e);
 vec3 n=vec3(-g*.62,1.);float ink=0.;
 if(emboss>0.){vec2 c=f/px/40.+g*.05;vec2 id=floor(c),k=fract(c)-.5;float d=length(k)+1e-4,s=emboss*smoothstep(.30,.72,uv.x);
  float h=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453);
  float w=(d-.29)/.045;n.xy+=k/d*(-w*exp(-w*w))*1.5*s;
  if(h<.13&&d<.27){n.xy+=k/d*pow(d/.27,2.)*1.1*s;ink=s*smoothstep(.27,.25,d);}}
 n=normalize(n);
 vec3 v=vec3(0,0,1),l1=normalize(vec3((m-uv)*vec2(1.5,1.1)+vec2(0,.12),.62)),l2=normalize(vec3(.9,-.5,.45)),l3=normalize(vec3(-.8,.2,.5));
 float d=max(dot(n,l1),0.);vec3 c=mix(vec3(.006,.013,.062),mix(vec3(.022,.105,.50),vec3(.05,.20,.85),ink),pow(d,2.2));
 c+=vec3(.42,.66,1.)*pow(max(dot(n,normalize(l1+v)),0.),60.)*.62;c+=vec3(.20,.42,1.)*pow(max(dot(n,normalize(l1+v)),0.),14.)*.20;
 c+=vec3(.30,.17,.95)*pow(max(dot(n,normalize(l2+v)),0.),16.)*.34;c+=vec3(.05,.35,.9)*pow(max(dot(n,normalize(l3+v)),0.),30.)*.2;
 // Yazının durduğu sol taraf her zaman koyu kalır.
 c*=res.x>res.y*1.25?mix(.15,1.,smoothstep(.14,.80,uv.x)):.28;
 c=pow(clamp(c,0.,1.),vec3(1./2.2));c+=(fract(sin(dot(f,vec2(12.9898,78.233)))*43758.5453)-.5)/170.;o=vec4(c,1);}`;

/** Kumaşı çizmeye başlar, durduran işlevi döndürür. */
function weave(canvas: HTMLCanvasElement, emboss: number) {
  const host = canvas.parentElement!;
  const gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  if (!gl) return () => {};
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const prog = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog);
  let raf = 0, seen = false, ready = false, last = 0, px = 1, dead = false, slow = 0;
  const light = { x: 0.78, y: 0.8 };
  let goal: typeof light | null = null;
  const spot: Record<string, WebGLUniformLocation | null> = {};
  const at = (n: string) => (spot[n] ??= gl.getUniformLocation(prog, n));
  const draw = (now: number) => {
    const target = goal ?? { x: 0.76 + Math.cos(now / 6100) * 0.16, y: 0.72 + Math.sin(now / 4700) * 0.2 };
    const ease = 1 - Math.exp(-Math.min(80, now - last) / (goal ? 220 : 1200));
    light.x += (target.x - light.x) * ease; light.y += (target.y - light.y) * ease;
    last = now;
    gl.uniform2f(at('res'), canvas.width, canvas.height); gl.uniform2f(at('m'), light.x, light.y);
    gl.uniform1f(at('t'), 4 + now / 1000); gl.uniform1f(at('px'), px); gl.uniform1f(at('emboss'), emboss);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (now: number) => {
    raf = 0;
    if (dead || !seen) return;
    if (!ready) {
      if (parallel && !gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) { raf = requestAnimationFrame(loop); return; }
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      gl.useProgram(prog); ready = true; canvas.style.opacity = '1';
    }
    // Zayıf cihazda art arda yavaş kare gelirse kumaş son halinde sabitlenir.
    slow = last && now - last > 80 ? slow + 1 : 0;
    if (now - last > 31) draw(now);
    if (!still && !isPaused() && slow < 6) raf = requestAnimationFrame(loop);
  };
  const wake = () => { if (seen && !raf) raf = requestAnimationFrame(loop); };
  const size = () => { px = Math.min(1, 1100 / host.clientWidth) * Math.min(1.25, devicePixelRatio || 1); canvas.width = Math.round(host.clientWidth * px); canvas.height = Math.round(host.clientHeight * px); gl.viewport(0, 0, canvas.width, canvas.height); last = 0; wake(); };
  const move = (e: PointerEvent) => { if (e.pointerType === 'touch') return; const r = host.getBoundingClientRect(); goal = { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height }; };
  const leave = () => { goal = null; };
  const lost = (e: Event) => { e.preventDefault(); dead = true; canvas.style.opacity = '0'; };
  const ro = new ResizeObserver(size), io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; wake(); });
  const unhook = onMotion(() => { last = 0; slow = 0; wake(); });
  ro.observe(host); io.observe(host);
  host.addEventListener('pointermove', move); host.addEventListener('pointerleave', leave); canvas.addEventListener('webglcontextlost', lost);
  return () => { dead = true; unhook(); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener('pointermove', move); host.removeEventListener('pointerleave', leave); canvas.removeEventListener('webglcontextlost', lost); gl.deleteProgram(prog); };
}

/**
 * Canlı saten zemin. `.night` yüzeyinin içine konur. WebGL yoksa, ekran kartı yerine işlemci çizecekse veya hazır olana kadar yüzeyin
 * kendi durağan saten görseli görünür.
 * Ekran kartı programını derlemek açılışı beklettiği için ancak görünürken ve tarayıcı boştayken başlar.
 * Dokunmatik ekranda ışığı yönlendirecek imleç yoktur: pil ve hız için durağan görsel kalır. Ekran dışındayken ve `MotionToggle` ile durdurulunca bekler, hareket azaltılmışsa tek kare çizer.
 */
export function Satin({ emboss = 0 }: { emboss?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    if (matchMedia('(pointer: coarse)').matches) return;
    let stop: (() => void) | undefined, wait = 0;
    const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 400)), cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const io = new IntersectionObserver(([x]) => {
      if (!x.isIntersecting) return;
      io.disconnect();
      wait = idle(() => { stop = weave(canvas, emboss); }, { timeout: 3000 });
    });
    io.observe(canvas.parentElement!);
    return () => { io.disconnect(); cancel(wait); stop?.(); };
  }, [emboss]);
  return <canvas ref={ref} aria-hidden style={{ opacity: 0 }} className="pointer-events-none absolute inset-0 size-full transition-opacity duration-700" />;
}
