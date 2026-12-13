import { BackSide, Mesh, ShaderMaterial, SphereGeometry, Vector3 } from 'three';

// Tracking shot. Work in Saturn equatorial radii to keep the ring intersections
// precise, independently of the metre-scale foreground and the solar distance.
export const sun = new Vector3(-0.42, 0.2, -1).normalize();
export const saturn = new Vector3(0.301, 0.203, -1).setLength(710000 / 60268);

export function sky() {
  // Two independent events, scheduled in animation time so pausing the flight
  // also freezes any expanding remnant.
  const bursts = [
    { direction: new Vector3(), started: -3, next: 2.7 + Math.random() * 2 },
    { direction: new Vector3(), started: -3, next: 5.6 + Math.random() * 3 },
  ];
  const ages = new Float32Array([3, 3]);
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: {
      planet: { value: saturn },
      burstDirections: { value: bursts.map(({ direction }) => direction) },
      burstAges: { value: ages },
      solar: { value: sun },
      solarRadius: { value: Math.asin(696000 / 1430000000) },
    },
    vertexShader: `
      varying vec3 ray;
      void main(){
        ray = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * ray, 1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform vec3 planet, solar;
      uniform float solarRadius;
      uniform vec3 burstDirections[2];
      uniform float burstAges[2];
      // A synthetic stellar field at infinity. Only nearby particles drift.
      float hash(vec2 p){
        vec3 v = fract(p.xyx * vec3(.1031,.1030,.0973));
        v += dot(v, v.yzx + 33.33);
        return fract((v.x+v.y)*v.z);
      }
      float noise(vec2 p) {
        vec2 i=floor(p), f=smoothstep(0.,1.,fract(p));
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float stars(vec2 uv,float scale,float px){
        vec2 p = uv*scale;
        float seed=hash(floor(p));
        vec2 d=fract(p)-.25-.5*vec2(hash(floor(p)+5.),hash(floor(p)+13.));
        float r=length(d)/max(.044,px*scale*.56);
        return step(.81,seed)*(.2+.8*hash(floor(p)+9.))*exp(-r*r);
      }
      vec3 nebula(vec3 d) {
        vec3 center = normalize(vec3(-.42, -.15, -1.));
        if(dot(d, center) < .95) return vec3(0.);
        vec2 p = vec2(dot(d, vec3(.92,0.,-.39)), d.y-center.y);
        p *= vec2(6., 10.);
        p.y += p.x * .36;
        float clouds = noise(p * 2.3) + .5 * noise(p * 5.1) + .24 * noise(p * 11.);
        float envelope = exp(-dot(p,p) * 1.45);
        float ridge = pow(max(0., clouds-.35), 2.4) * envelope;
        float dust = abs(p.y + .23 * sin(4. * p.x) + .3 * noise(p * 4.));
        float lane = mix(.32, 1., smoothstep(.01,.23,dust));
        vec3 gas = mix(vec3(.16,.57,.81), vec3(.91,.23,.43), smoothstep(-.5,.35,p.y));
        return (gas * ridge * lane + vec3(.38,.21,.44) * envelope * .11);
      }
      vec3 supernova(vec3 d, vec3 center, float age, vec3 tint) {
        if(age > 2.8) return vec3(0.);
        float radius = length(d-center);
        if(radius > .13) return vec3(0.);
        float pulse = smoothstep(0.,.13,age) * exp(-age*3.);
        float remnant = smoothstep(.12,.37,age) * (1.-smoothstep(1.05,2.8,age));
        float front = .004 + age*.025;
        float shell = exp(-pow((radius-front)/(.0018+age*.004),2.));
        float core = exp(-pow(radius/.004,2.));
        float halo = exp(-radius*60.);
        return tint * (pulse * (2.9*core + .9*halo) + remnant * (.35*shell + .21*halo))
          + vec3(.95,.95,1.) * pulse * core;
      }
      void main(){
        vec3 d=normalize(ray);
        float px=length(dFdy(d));
        vec2 uv=vec2(atan(d.x,-d.z),asin(d.y));
        float band = d.y-.4*d.x+.02;
        float mist = noise(uv*7.)+.54*noise(uv*19.)+.28*noise(uv*52.)+.14*noise(uv*143.);
        vec3 col=vec3(.017,.026,.071)+vec3(.078,.116,.215)*mist*exp(-8.*abs(band));
        col+=vec3(.13,.064,.106)*pow(mist,3.)*exp(-19.*abs(band+.11));
        col+=vec3(.74,.87,1.)*stars(uv,71.,px)+vec3(1.,.88,.71)*stars(uv,34.,px);
        col += nebula(d);
        col += supernova(d, burstDirections[0], burstAges[0], vec3(.51,.78,1.));
        col += supernova(d, burstDirections[1], burstAges[1], vec3(1.,.58,.43));
        float a=length(d-solar);
        // Optical bloom surrounds a subpixel solar disk, not a larger star.
        col+=vec3(1.,.67,.32)*(.13*exp(-a*11.)+.6*exp(-a*55.)+1.35*exp(-a*190.));
        col+=1.-smoothstep(solarRadius,solarRadius+px,a);

        vec3 pole=normalize(vec3(-.26,.95,-.17));
        float k=pow(60268./54364.,2.)-1.;
        // Intersect the oblate spheroid and its equatorial plane separately.
        float A=1.+k*pow(abs(dot(d,pole)),2.);
        float B=dot(d,planet)+k*dot(d,pole)*dot(planet,pole);
        float C=dot(planet,planet)+k*pow(abs(dot(planet,pole)),2.)-1.;
        float delta=B*B-A*C;
        float surface=1.e5;
        if(delta>0. && B>0.){
          surface=(B-sqrt(delta))/A;
          vec3 p=d*surface-planet;
          float lat=dot(p,pole);
          vec3 n=normalize(p+k*lat*pole);
          float light=max(0.,dot(n,solar));
          float rings=-lat/dot(solar,pole);
          float radius=length(p+rings*solar);
          if(rings>0. && radius>1.53 && radius<2.27)light*=.32;
          vec3 clouds=mix(vec3(.96,.78,.54),vec3(.64,.61,.56),abs(lat));
          clouds*=.93+.055*sin(48.*lat)+.034*sin(124.*lat);
          col=clouds*(.094+pow(light,.47)) + vec3(.018,.033,.073);
          col+=vec3(.21,.17,.105)*pow(1.-max(0.,dot(n,-d)),4.);
        }
        float t=dot(planet,pole)/dot(d,pole);
        if(t>0. && t<surface){
          vec3 p=t*d-planet;
          float r=length(p)*60268.;
          if(r>74658. && r<136775.){
            float opacity=r<92000.?.28:r<117580.?.93:r<122170.?.09:.69;
            float shadow=dot(p,solar)<0. && length(cross(p,solar))<1.?.15:1.;
            vec3 ice=vec3(.98,.85,.68)*(.88+.07*sin(r*.0015)+.05*sin(r*.009));
            col=mix(col,ice*shadow,opacity);
          }
        }
        gl_FragColor=vec4(col,1.);
      }`,
  });
  const sphere = new Mesh(new SphereGeometry(30, 48, 24), material);
  sphere.renderOrder = -1;
  return {
    mesh: sphere,
    advance(seconds, camera) {
      for (const [index, burst] of bursts.entries()) {
        if (seconds >= burst.next) {
          // Pick an upper corner of the current view, away from Sophia.
          // Once lit, the star stays anchored in the sky as the camera moves.
          const side = Math.random() < 0.5 ? -1 : 1;
          burst.direction.set(side * (0.53 + Math.random() * 0.27), 0.42 + Math.random() * 0.37, 0.5)
            .unproject(camera).sub(camera.position).normalize();
          burst.started = seconds;
          burst.next = seconds + 5.5 + Math.random() * 6.5;
        }
        ages[index] = seconds - burst.started;
      }
    },
  };
}
