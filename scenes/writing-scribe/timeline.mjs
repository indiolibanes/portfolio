// A bounded, deterministic loop: copy, sweep, release, then replace.
export const COPY = 4.2, RELEASE = 4.5, LAND = 5.25, CYCLE = 5.7;
export const LINES = 8, FLOOR_SHEETS = 42;
export const clamp = x => Math.max(0, Math.min(1, x));
export const ease = x => { x = clamp(x); return x*x*(3-2*x); };
export function scribeFrame(seconds) {
  const loop = Math.floor(Math.max(0, seconds)/CYCLE);
  const t = Math.max(0, seconds) - loop*CYCLE;
  const progress = clamp(t/COPY);
  const row = Math.min(LINES-1, Math.floor(progress*LINES));
  const f = Math.min(1, progress*LINES-row);
  // Rapid quill strokes, with a visible lifted carriage return.
  const stroke = f < .84 ? f/.84 : 1-ease((f-.84)/.16);
  const ink = progress >= 1 ? LINES : row+Math.min(1,f/.84);
  return { loop, t, row, stroke, ink,
    lift: f>.84 && progress<1 ? Math.sin((f-.84)/.16*Math.PI)*.024 : 0,
    phase: t<COPY?'copy':t<RELEASE?'sweep':t<LAND?'throw':'replace',
    sweep: ease((t-COPY)/(RELEASE-COPY)),
    flight: clamp((t-RELEASE)/(LAND-RELEASE)),
    replace: ease((t-LAND)/(CYCLE-LAND)),
    landed: loop + (t>=LAND?1:0),
  };
}
export function random(seed) {
  let v = seed >>> 0;
  return () => { v = (Math.imul(v,1664525)+1013904223)>>>0; return v/4294967296; };
}
// A disorderly ring of pages round the desk, thicker on the side she throws towards (+x).
export function scatter(index, generation=0) {
  const rand=random(129+index*317+generation*9137);
  const thrown=rand()<.55;
  return {x:thrown ? .02+rand()*.42 : -.72+rand()*1.14,
    z:thrown ? .08+rand()*.62 : -.3+rand()*1.02,
    y:.004+(index%14)*.0011,
    yaw:rand()*Math.PI*2, pitch:(rand()-.5)*.16, roll:(rand()-.5)*.16};
}
