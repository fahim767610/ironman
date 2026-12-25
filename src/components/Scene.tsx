import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Physics, RigidBody } from '@react-three/rapier';
import { Sky, Stars, Cloud, Clouds } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore, WeatherMode } from '../store';
import { City } from './City';
import { EnemyDrones } from './EnemyDrones';
import { ExplosionParticles } from './ExplosionEffect';
import { BeamEffect } from './BeamEffect';
import { MissilesSystem } from './Missiles';

/* ── Rain ── */
function Rain({ intensity = 1 }: { intensity?: number }) {
  const ref   = useRef<THREE.Points>(null);
  const count = Math.floor(20000 * intensity);
  const [pos, vel] = useMemo(() => {
    const p = new Float32Array(count * 3);
    const v = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      p[i*3]   = (Math.random()-0.5)*700;
      p[i*3+1] = Math.random()*300;
      p[i*3+2] = (Math.random()-0.5)*700;
      v[i] = 1.8 + Math.random()*1.5;
    }
    return [p, v];
  }, [count]);

  useFrame((state) => {
    if (!ref.current) return;
    const cam = state.camera.position;
    const arr = ref.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      arr[i*3+1] -= vel[i] * 3;
      if (arr[i*3+1] < cam.y - 60) {
        arr[i*3]   = cam.x + (Math.random()-0.5)*500;
        arr[i*3+1] = cam.y + 260;
        arr[i*3+2] = cam.z + (Math.random()-0.5)*500;
      }
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos,3]} />
      </bufferGeometry>
      <pointsMaterial size={0.28} color="#8aabb5" transparent opacity={0.5} sizeAttenuation />
    </points>
  );
}

/* ── Animated water ── */
function Water() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t  = clock.getElapsedTime();
    const mat = ref.current.material as THREE.MeshStandardMaterial;
    mat.roughness = 0.08 + Math.abs(Math.sin(t * 0.4)) * 0.08;
    // gentle ripple via envmap intensity
    mat.envMapIntensity = 1.5 + Math.sin(t * 0.9) * 0.4;
  });
  return (
    <mesh ref={ref} rotation={[-Math.PI/2,0,0]} position={[0,-1.5,0]} receiveShadow>
      <planeGeometry args={[1400,1400,32,32]} />
      <meshStandardMaterial color="#091e30" metalness={0.98} roughness={0.1} envMapIntensity={1.8} />
    </mesh>
  );
}

/* ── Suspension Bridge ── */
function Bridge() {
  const tw   = { color:'#3a5a7c', metalness:0.75, roughness:0.25 };
  const deck = { color:'#1a222e', roughness:0.85 };
  const cab  = { color:'#c8daea', metalness:0.92, roughness:0.08 };
  const cables = useMemo(() => {
    const c: { x:number; h:number }[] = [];
    for (let x=-85; x<=85; x+=8) c.push({ x, h: 20 + (1-Math.abs(x)/85)*55 });
    return c;
  }, []);
  return (
    <RigidBody type="fixed" position={[0,0,-130]} colliders="trimesh">
      <group>
        {/* Left tower */}
        <mesh position={[-80,55,0]} castShadow receiveShadow>
          <boxGeometry args={[14,110,14]} />
          <meshStandardMaterial {...tw} />
        </mesh>
        {/* Right tower */}
        <mesh position={[80,55,0]} castShadow receiveShadow>
          <boxGeometry args={[14,110,14]} />
          <meshStandardMaterial {...tw} />
        </mesh>
        {/* Tower cross-beams */}
        {[22,55,82].flatMap((y,i)=>[
          <mesh key={`l${i}`} position={[-80,y,0]} castShadow><boxGeometry args={[20,5,18]}/><meshStandardMaterial {...tw}/></mesh>,
          <mesh key={`r${i}`} position={[80,y,0]} castShadow><boxGeometry args={[20,5,18]}/><meshStandardMaterial {...tw}/></mesh>,
        ])}
        {/* Deck */}
        <mesh position={[0,24,0]} castShadow receiveShadow>
          <boxGeometry args={[240,4,36]} />
          <meshStandardMaterial {...deck} />
        </mesh>
        {/* Road surface */}
        <mesh position={[0,27,0]} rotation={[-Math.PI/2,0,0]}>
          <planeGeometry args={[240,36]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.95} />
        </mesh>
        {/* Yellow center line */}
        <mesh position={[0,27.1,0]} rotation={[-Math.PI/2,0,0]}>
          <planeGeometry args={[240,0.6]} />
          <meshStandardMaterial color="#aaaa00" />
        </mesh>
        {/* Main catenary cables */}
        {[-14,14].map((z,i)=>(
          <mesh key={i} position={[0,97,z]}>
            <cylinderGeometry args={[0.9,0.9,320,8]}/>
            <meshStandardMaterial {...cab}/>
          </mesh>
        ))}
        {/* Hanger cables */}
        {cables.map((c,i)=>[-14,14].map((z,j)=>(
          <mesh key={`${i}-${j}`} position={[c.x, 24+c.h/2, z]}>
            <cylinderGeometry args={[0.22,0.22,c.h,4]}/>
            <meshStandardMaterial {...cab}/>
          </mesh>
        )))}
        {/* Tower lights */}
        {[-80,80].map((x,i)=>(
          <pointLight key={i} position={[x,112,0]} color="#ff4444" intensity={3} distance={20} decay={2}/>
        ))}
      </group>
    </RigidBody>
  );
}

/* ── Ground ── */
function Ground() {
  return (
    <RigidBody type="fixed">
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,0,0]} receiveShadow>
        <planeGeometry args={[1400,1400]} />
        <meshStandardMaterial color="#0a0d12" roughness={0.98} metalness={0.05} />
      </mesh>
    </RigidBody>
  );
}

/* ── Weather-dependent sky ── */
function WeatherSky({ weather }: { weather: WeatherMode }) {
  switch (weather) {
    case 'storm':
      return (
        <>
          <color attach="background" args={['#3a4a56']} />
          <fog attach="fog" args={['#4a5a6a',90,480]} />
          <Sky sunPosition={[60,8,80]} turbidity={14} rayleigh={1.2} azimuth={0.2} />
          <Clouds material={THREE.MeshStandardMaterial} limit={400}>
            <Cloud seed={1} segments={30} bounds={[300,30,300]} volume={150} color="#7a8a98" position={[0,180,0]} opacity={0.65}/>
            <Cloud seed={2} segments={22} bounds={[200,20,200]} volume={80}  color="#8a9aaa" position={[100,150,-60]} opacity={0.5}/>
            <Cloud seed={3} segments={25} bounds={[250,25,250]} volume={110} color="#6a7a88" position={[-90,165,70]} opacity={0.6}/>
          </Clouds>
          <Rain intensity={1.2} />
        </>
      );
    case 'clear':
      return (
        <>
          <color attach="background" args={['#1a2a4a']} />
          <fog attach="fog" args={['#1a2a4a',120,800]} />
          <Sky sunPosition={[100,30,100]} turbidity={4} rayleigh={0.5} />
          <Stars radius={300} depth={50} count={4000} factor={4} fade />
        </>
      );
    case 'fog':
      return (
        <>
          <color attach="background" args={['#8898a8']} />
          <fog attach="fog" args={['#8898a8',30,160]} />
          <Sky sunPosition={[80,20,80]} turbidity={18} rayleigh={3} />
          <Rain intensity={0.3} />
        </>
      );
    case 'sunset':
      return (
        <>
          <color attach="background" args={['#ff6630']} />
          <fog attach="fog" args={['#ff7744',100,500]} />
          <Sky sunPosition={[1,0.08,0]} turbidity={8} rayleigh={4} azimuth={0.15} />
          <Stars radius={300} depth={50} count={1500} factor={3} fade />
        </>
      );
  }
}

export function Scene({ children }: { children: React.ReactNode }) {
  const { explosions, beamShots, weather } = useGameStore();

  return (
    <>
      <WeatherSky weather={weather} />

      {/* Lighting */}
      <ambientLight intensity={0.12} color="#445566" />
      <directionalLight
        castShadow
        position={[100,220,80]}
        intensity={1.4}
        color="#c0cce0"
        shadow-mapSize={[2048,2048]}
        shadow-camera-left={-350}
        shadow-camera-right={350}
        shadow-camera-top={350}
        shadow-camera-bottom={-350}
        shadow-camera-far={700}
        shadow-bias={-0.0008}
      />
      <directionalLight position={[-120,60,-100]} intensity={0.35} color="#2233aa" />
      {/* City ambient up-light */}
      <pointLight position={[0,10,0]} color="#ff7722" intensity={3} distance={300} decay={1.5} />

      {/* Physics */}
      <Physics gravity={[0,-9.81,0]} timeStep="vary">
        {children}
        <City />
        <EnemyDrones />
        <Bridge />
        <Ground />
        <Water />
      </Physics>

      {/* FX */}
      {explosions.map(e => <ExplosionParticles key={e.id} explosion={e} />)}
      {beamShots.map(s  => <BeamEffect         key={s.id} shot={s} />)}
      <MissilesSystem />
    </>
  );
}
