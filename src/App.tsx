import { Suspense, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette, ChromaticAberration } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import { Scene } from './components/Scene';
import { Player } from './components/Player';
import { UI } from './components/UI';
import * as THREE from 'three';

/* ── Animated loading screen ── */
const LOAD_STEPS = [
  { pct:  8, msg:'BOOTING JARVIS AI...' },
  { pct: 18, msg:'CALIBRATING ARC REACTOR...' },
  { pct: 30, msg:'CHARGING REPULSOR ARRAYS...' },
  { pct: 44, msg:'MAPPING CITY GRID...' },
  { pct: 55, msg:'LOADING FLIGHT DYNAMICS...' },
  { pct: 67, msg:'ARMING WEAPON SYSTEMS...' },
  { pct: 78, msg:'SPAWNING ENEMY DRONES...' },
  { pct: 88, msg:'ENGAGING THRUSTERS...' },
  { pct: 96, msg:'LOCKING SUIT INTEGRITY...' },
  { pct:100, msg:'SUIT ONLINE. MARK L READY.' },
];

function LoadingScreen({ onDone }: { onDone: ()=>void }) {
  const [step, setStep] = useState(0);
  const [fade, setFade] = useState(false);

  useEffect(() => {
    const iv = setInterval(() => {
      setStep(s => {
        if (s >= LOAD_STEPS.length - 1) {
          clearInterval(iv);
          setTimeout(() => { setFade(true); setTimeout(onDone, 600); }, 400);
          return s;
        }
        return s + 1;
      });
    }, 320);
    return () => clearInterval(iv);
  }, [onDone]);

  const { pct, msg } = LOAD_STEPS[step];

  return (
    <div className={`fixed inset-0 bg-black z-50 flex flex-col items-center justify-center transition-opacity duration-500 ${fade ? 'opacity-0' : 'opacity-100'}`}
      style={{fontFamily:"'Orbitron',sans-serif"}}>

      {/* Grid bg */}
      <div className="absolute inset-0 opacity-[0.07]" style={{
        backgroundImage:'linear-gradient(#00cfff 1px,transparent 1px),linear-gradient(90deg,#00cfff 1px,transparent 1px)',
        backgroundSize:'55px 55px'
      }}/>

      {/* Scan line */}
      <div className="absolute left-0 right-0 h-px bg-cyan-400/30 animate-bounce" style={{animationDuration:'3s'}}/>

      {/* Hexagon logo */}
      <div className="relative mb-10">
        <svg width="140" height="140" viewBox="0 0 140 140" className="text-cyan-400">
          <polygon points="70,4 132,36 132,104 70,136 8,104 8,36"
            fill="none" stroke="currentColor" strokeWidth="2" opacity="0.6"/>
          <polygon points="70,22 112,44 112,96 70,118 28,96 28,44"
            fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.35"/>
          <polygon points="70,40 94,53 94,87 70,100 46,87 46,53"
            fill="currentColor" opacity="0.12"/>
          {/* Iron Man face */}
          <ellipse cx="70" cy="72" rx="20" ry="24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.5"/>
          <rect x="58" y="63" width="11" height="5" rx="2" fill="currentColor" opacity="0.8"/>
          <rect x="71" y="63" width="11" height="5" rx="2" fill="currentColor" opacity="0.8"/>
          <path d="M55,82 Q70,92 85,82" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.5"/>
        </svg>
        {/* Spinning rings */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-40 h-40 rounded-full border border-cyan-400/15 animate-spin" style={{animationDuration:'4s'}}/>
        </div>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-48 h-48 rounded-full border border-cyan-400/08 animate-spin" style={{animationDuration:'7s',animationDirection:'reverse'}}/>
        </div>
      </div>

      <div className="text-cyan-400 text-5xl font-black tracking-[0.5em] mb-1" style={{textShadow:'0 0 25px rgba(0,200,255,0.7)'}}>TITAN</div>
      <div className="text-slate-500 text-xs tracking-[0.5em] mb-12">IRON FLIGHT SIMULATOR · MK.L</div>

      {/* Progress */}
      <div className="w-80 mb-3">
        <div className="h-[2px] bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full bg-cyan-400 rounded-full transition-all duration-300"
            style={{width:`${pct}%`, boxShadow:'0 0 10px rgba(0,200,255,0.9)'}}/>
        </div>
      </div>
      <div className="text-cyan-400/60 text-[10px] tracking-widest">{msg}</div>
      <div className="text-slate-700 text-[10px] mt-1">{pct}%</div>

      {/* Corner brackets */}
      {['top-6 left-6 border-l-2 border-t-2','top-6 right-6 border-r-2 border-t-2',
        'bottom-6 left-6 border-l-2 border-b-2','bottom-6 right-6 border-r-2 border-b-2']
        .map((c,i)=><div key={i} className={`absolute w-14 h-14 border-cyan-400/35 ${c}`}/>)}
    </div>
  );
}

function GameCanvas() {
  return (
    <Canvas
      shadows
      gl={{ antialias:true, toneMapping:THREE.ACESFilmicToneMapping, toneMappingExposure:1.15 }}
      onCreated={({ gl })=>{ gl.shadowMap.type = THREE.PCFSoftShadowMap; }}
      camera={{ position:[0,65,20], fov:58, near:0.1, far:2500 }}
      dpr={[1,Math.min(2,window.devicePixelRatio)]}
    >
      <Suspense fallback={null}>
        <Scene>
          <Player />
        </Scene>

        <EffectComposer>
          <Bloom
            luminanceThreshold={0.55}
            luminanceSmoothing={0.35}
            mipmapBlur
            intensity={2.2}
          />
          <ChromaticAberration
            blendFunction={BlendFunction.NORMAL}
            offset={new THREE.Vector2(0.0006, 0.0006)}
          />
          <Vignette eskil={false} offset={0.18} darkness={0.8} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
}

export default function App() {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="w-full h-screen bg-black select-none overflow-hidden touch-none"
      style={{fontFamily:"'Rajdhani','Orbitron',sans-serif"}}>
      {!loaded && <LoadingScreen onDone={() => setLoaded(true)} />}
      {loaded && (
        <>
          <GameCanvas />
          <UI />
        </>
      )}
    </div>
  );
}
