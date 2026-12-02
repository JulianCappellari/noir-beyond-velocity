/**
 * Minimal raw-WebGL "cinema stage": blends two photographic frames and layers
 * a diagonal light sweep, directional motion blur, chromatic aberration, speed
 * streaks, vignette, film grain and a fade — all in one fragment shader.
 *
 * Why raw WebGL instead of three.js: the Codex production is photographic
 * (no 3D mesh), so a scene graph adds ~600 KB for nothing. One quad + one
 * shader is the smallest correct tool. Render is on-demand (no idle loop).
 */
export type StageState = {
  mix: number; // 0..1 blend between frame A and B
  sweep: number; // 0..1 position of the light band (-1 hides it)
  sweepAmt: number; // strength of the light band
  zoom: number; // >=1, camera push-in
  cx: number; // zoom centre (image uv 0..1)
  cy: number;
  blur: number; // horizontal motion blur radius in uv units
  aberr: number; // chromatic aberration in uv units
  vignette: number; // 0..1
  exposure: number; // 0..~1.4
  streaks: number; // 0..1 speed-line intensity
  streakT: number; // streak phase (driven by scroll distance)
  shakeX: number;
  shakeY: number;
  fade: number; // 0..1 fade to black
  tint: number; // 0..1 red tail-light bias
  lx: number; // pointer light position (top-left uv)
  ly: number;
  lamt: number; // pointer light strength
  anchor: number; // vertical anchor (0..1 of canvas) used when a tall canvas width-fits the plate
};

export const defaultState = (): StageState => ({
  mix: 0, sweep: -1, sweepAmt: 0, zoom: 1, cx: 0.5, cy: 0.5, blur: 0, aberr: 0, vignette: 0.55, exposure: 1, streaks: 0, streakT: 0, shakeX: 0, shakeY: 0, fade: 0, tint: 0, lx: 0.5, ly: 0.5, lamt: 0, anchor: 0.5,
});

const VERT = `attribute vec2 p; varying vec2 vUv; void main(){ vUv = p*0.5+0.5; gl_Position = vec4(p,0.0,1.0); }`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uA, uB;
uniform vec2 uCanvas, uImgA, uImgB;
uniform float uMix, uSweep, uSweepAmt, uZoom, uBlur, uAberr, uVig, uExp, uStreaks, uStreakT, uFade, uTint;
uniform vec2 uCenter, uShake;
uniform float uAnchor, uLamt;
uniform vec2 uLight;

float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
float hash2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }

float feather = 1.0;
vec2 cover(vec2 uv, vec2 img){
  float ca = uCanvas.x/uCanvas.y, ia = img.x/img.y;
  if (ca < ia*0.82) {
    // tall canvas (phones): fit the plate by width and extend the dark studio above/below
    vec2 u = vec2(uv.x, (uv.y-(1.0-uAnchor))*(ia/ca)+0.5);
    feather = smoothstep(0.0,0.07,u.y)*smoothstep(1.0,0.93,u.y);
    return u;
  }
  feather = 1.0;
  vec2 s = ca > ia ? vec2(1.0, ia/ca) : vec2(ca/ia, 1.0);
  return (uv-0.5)*s+0.5;
}
vec3 frame(vec2 uv, float off){
  vec2 u = (uv - uCenter)/uZoom + uCenter + vec2(off,0.0) + uShake;
  vec2 a = cover(u, uImgA); float fa = feather;
  vec2 b = cover(u, uImgB); float fb = feather;
  return mix(texture2D(uA, vec2(a.x, 1.0-a.y)).rgb*fa, texture2D(uB, vec2(b.x, 1.0-b.y)).rgb*fb, uMix);
}
void main(){
  vec2 uv = vUv;
  vec3 col = vec3(0.0);
  if (uBlur > 0.0003) {
    float tw = 0.0;
    for (int i=-6;i<=6;i++){
      float f = float(i)/6.0;
      float w = exp(-f*f*2.2);
      col += frame(uv, f*uBlur)*w; tw += w;
    }
    col /= tw;
  } else {
    col = frame(uv, 0.0);
  }
  if (uAberr > 0.00005) {
    float r = frame(uv, uAberr).r; float b = frame(uv, -uAberr).b;
    col.r = mix(col.r, r, 0.85); col.b = mix(col.b, b, 0.85);
  }
  float luma = dot(col, vec3(0.299,0.587,0.114));
  // diagonal light sweep, lifts glints on already-lit surfaces
  if (uSweepAmt > 0.001) {
    float d = dot(uv-0.5, normalize(vec2(1.0,-0.55)));
    float pos = (uSweep*2.0-1.0)*0.85;
    float band = exp(-pow((d-pos)/0.11, 2.0));
    float core = exp(-pow((d-pos)/0.025, 2.0));
    col += vec3(0.78,0.84,0.95)*band*uSweepAmt*(0.08 + smoothstep(0.03,0.55,luma)*1.1);
    col += vec3(1.0,0.97,0.94)*core*uSweepAmt*0.12;
  }
  // pointer-driven light: a soft lamp that rakes across already-lit surfaces
  if (uLamt > 0.001) {
    vec2 q = (uv - uLight) * vec2(uCanvas.x/uCanvas.y, 1.0);
    float g = exp(-dot(q,q)/0.045);
    col += vec3(0.82,0.88,1.0)*g*uLamt*(0.04 + smoothstep(0.03,0.5,luma)*0.9);
  }
  // speed streaks, kept away from the car body
  if (uStreaks > 0.001) {
    float rows = 120.0;
    float row = floor(uv.y*rows);
    float h = hash(row+1.7);
    float lane = step(0.86, h);
    float x = fract(uv.x*0.55 + uStreakT*(0.6+h*1.6) + h*7.0);
    float streak = smoothstep(0.0,0.02,x)*smoothstep(0.38,0.0,x);
    vec2 q = (uv-vec2(0.5,0.52))*vec2(0.85,1.7);
    float away = smoothstep(0.22,0.62,length(q));
    vec3 sc = mix(vec3(0.8,0.88,1.0), vec3(1.0,0.25,0.3), uTint*hash(row+9.0));
    col += sc*lane*streak*away*uStreaks*0.55;
  }
  col *= uExp;
  // vignette
  vec2 v = uv-0.5; float vg = smoothstep(0.35, 0.95, length(v*vec2(1.0,1.15)));
  col *= 1.0 - vg*uVig;
  // grain
  float g = hash2(uv*uCanvas + uStreakT*13.0) - 0.5;
  col += g*0.022*(0.4+uVig);
  col *= 1.0 - uFade;
  gl_FragColor = vec4(col, 1.0);
}`;

export class Stage {
  private gl: WebGLRenderingContext;
  private prog: WebGLProgram;
  private tex: [WebGLTexture, WebGLTexture];
  private keys: [string | null, string | null] = [null, null];
  private sizes: [[number, number], [number, number]] = [[16, 9], [16, 9]];
  private u: Record<string, WebGLUniformLocation | null> = {};
  private buf: WebGLBuffer;
  lost = false;
  onLost?: () => void;
  readonly maxTextureSize: number;
  private dprCap: number;

  constructor(private canvas: HTMLCanvasElement, dprCap = 1.75) {
    this.dprCap = dprCap;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: false });
    if (!gl) throw new Error("WebGL unavailable");
    this.gl = gl;
    this.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      return s;
    };
    const prog = gl.createProgram()!;
    const vertex = compile(gl.VERTEX_SHADER, VERT);
    const fragment = compile(gl.FRAGMENT_SHADER, FRAG);
    gl.attachShader(prog, vertex);
    gl.attachShader(prog, fragment);
    gl.linkProgram(prog);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error("link");
    gl.useProgram(prog);
    this.prog = prog;
    this.buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const mk = () => {
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0]));
      return t;
    };
    this.tex = [mk(), mk()];
    for (const n of ["uA", "uB", "uCanvas", "uImgA", "uImgB", "uMix", "uSweep", "uSweepAmt", "uZoom", "uBlur", "uAberr", "uVig", "uExp", "uStreaks", "uStreakT", "uFade", "uTint", "uCenter", "uShake", "uAnchor", "uLamt", "uLight"]) {
      this.u[n] = gl.getUniformLocation(prog, n);
    }
    gl.uniform1i(this.u.uA, 0);
    gl.uniform1i(this.u.uB, 1);
    canvas.addEventListener("webglcontextlost", this.handleLost);
  }

  private handleLost = (e: Event) => {
    e.preventDefault();
    this.lost = true;
    this.onLost?.();
  };

  /** Uploads `img` into slot 0/1 unless that key is already resident. */
  setSlot(slot: 0 | 1, key: string, img: HTMLImageElement | ImageBitmap) {
    if (this.lost || this.keys[slot] === key) return;
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[slot]);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    this.keys[slot] = key;
    const w = "naturalWidth" in img ? img.naturalWidth : img.width;
    const h = "naturalHeight" in img ? img.naturalHeight : img.height;
    this.sizes[slot] = [w || 16, h || 9];
  }
  has(slot: 0 | 1, key: string) {
    return this.keys[slot] === key;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    const w = Math.max(2, Math.round(this.canvas.clientWidth * dpr));
    const h = Math.max(2, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.gl.viewport(0, 0, w, h);
    }
  }

  render(s: StageState) {
    if (this.lost) return;
    const gl = this.gl;
    this.resize();
    gl.uniform2f(this.u.uCanvas, this.canvas.width, this.canvas.height);
    gl.uniform2f(this.u.uImgA, this.sizes[0][0], this.sizes[0][1]);
    gl.uniform2f(this.u.uImgB, this.sizes[1][0], this.sizes[1][1]);
    gl.uniform1f(this.u.uMix, s.mix);
    gl.uniform1f(this.u.uSweep, s.sweep);
    gl.uniform1f(this.u.uSweepAmt, s.sweepAmt);
    gl.uniform1f(this.u.uZoom, Math.max(1, s.zoom));
    gl.uniform2f(this.u.uCenter, s.cx, 1 - s.cy); // API is top-left based; GL is bottom-left
    gl.uniform1f(this.u.uBlur, s.blur);
    gl.uniform1f(this.u.uAberr, s.aberr);
    gl.uniform1f(this.u.uVig, s.vignette);
    gl.uniform1f(this.u.uExp, s.exposure);
    gl.uniform1f(this.u.uStreaks, s.streaks);
    gl.uniform1f(this.u.uStreakT, s.streakT);
    gl.uniform1f(this.u.uFade, s.fade);
    gl.uniform1f(this.u.uTint, s.tint);
    gl.uniform2f(this.u.uShake, s.shakeX, s.shakeY);
    gl.uniform1f(this.u.uAnchor, s.anchor);
    gl.uniform1f(this.u.uLamt, s.lamt);
    gl.uniform2f(this.u.uLight, s.lx, 1 - s.ly);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  dispose() {
    // Release this stage's resources while keeping the canvas available for motion toggles.
    const gl = this.gl;
    this.canvas.removeEventListener("webglcontextlost", this.handleLost);
    gl.deleteTexture(this.tex[0]);
    gl.deleteTexture(this.tex[1]);
    gl.deleteBuffer(this.buf);
    gl.deleteProgram(this.prog);
  }
}

/** Loads and decodes frame images lazily; keeps decoded <img> references. */
export class FrameBank {
  private imgs = new Map<number, HTMLImageElement>();
  private pending = new Map<number, Promise<HTMLImageElement | null>>();
  constructor(private urls: string[]) {}
  get count() {
    return this.urls.length;
  }
  url(i: number) {
    return this.urls[i];
  }
  get(i: number) {
    return this.imgs.get(i) ?? null;
  }
  load(i: number): Promise<HTMLImageElement | null> {
    const hit = this.imgs.get(i);
    if (hit) return Promise.resolve(hit);
    const p = this.pending.get(i);
    if (p) return p;
    const img = new Image();
    img.decoding = "async";
    img.src = this.urls[i];
    const pr = img
      .decode()
      .then(() => {
        this.imgs.set(i, img);
        return img;
      })
      .catch(() => null)
      .finally(() => this.pending.delete(i));
    this.pending.set(i, pr);
    return pr;
  }
  /** Warm a window of frames around index i. */
  warm(i: number, radius = 2) {
    for (let k = Math.max(0, i - radius); k <= Math.min(this.urls.length - 1, i + radius); k++) void this.load(k);
  }
  /** Frees decoded images that are far from the active index. */
  trim(i: number, keep = 6) {
    for (const k of [...this.imgs.keys()]) if (Math.abs(k - i) > keep) this.imgs.delete(k);
  }
  dispose() {
    this.imgs.clear();
    this.pending.clear();
  }
}
