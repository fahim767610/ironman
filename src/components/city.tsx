import { useRef, useMemo, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../store';

/* ── Window texture ── */
function makeWindowTex(cols = 8, rows = 14): THREE.CanvasTexture {
  const W = 256, H = 512;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const cx = cv.getContext('2d')!;
  cx.fillStyle = '#0a0f18';
  cx.fillRect(0, 0, W, H);
  const cw = W / cols, ch = H / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit  = Math.random() > 0.28;
      const warm = Math.random() > 0.6;
      cx.fillStyle = lit
        ? (warm ? `rgba(255,215,140,${0.55 + Math.random() * 0.4})`
                : `rgba(180,220,255,${0.45 + Math.random() * 0.4})`)
        : 'rgba(8,12,20,0.9)';
      cx.fillRect(c * cw + 3, r * ch + 3, cw - 6, ch - 6);
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* ── Single Building ── */
interface BProps {
  id: number; pos: [number,number,number];
  w: number; h: number; d: number;
  color: string; style: 'tower'|'flat'|'spire'|'skyscraper';
}

function Building({ id, pos, w, h, d, color, style }: BProps) {
  const { destroyedBuildings, destroyBuilding, addExplosion, addScore, beamShots } = useGameStore();
  const [hp, setHp] = useState(100);
  const [falling, setFalling] = useState(false);
  const fallProgress = useRef(0);
  const meshRef = useRef<THREE.Mesh>(null);
  const lastBeam = useRef(-1);

  const winTex = useMemo(() => makeWindowTex(), []);

  const destroyed = destroyedBuildings.has(id);

  /* ── Beam hit detection ── */
  useFrame((_, dt) => {
    // Animate fall
    if (falling) {
      fallProgress.current = Math.min(1, fallProgress.current + dt * 1.2);
      if (meshRef.current) {
        meshRef.current.scale.y = Math.max(0.001, 1 - fallProgress.current);
        meshRef.current.position.y = (h * (1 - fallProgress.current)) / 2;
      }
      if (fallProgress.current >= 1 && !destroyed) destroyBuilding(id);
      return;
    }

    if (destroyed || beamShots.length === 0 || !meshRef.current) return;
    const shot = beamShots[beamShots.length - 1];
    if (shot.id === lastBeam.current) return;
    lastBeam.current = shot.id;

    const origin = new THREE.Vector3(...shot.origin);
    const dir    = new THREE.Vector3(...shot.direction).normalize();
    const ray    = new THREE.Raycaster(origin, dir, 0, 180);
    const hits   = ray.intersectObject(meshRef.current);
    if (hits.length > 0) {
      const newHp = hp - 38;
      setHp(newHp);
      addScore(120);
      const p = hits[0].point;
      addExplosion([p.x, p.y, p.z], 1.0);
      if (newHp <= 0 && !falling) {
        setFalling(true);
        // Debris explosions
        for (let i = 0; i < 4; i++) {
          setTimeout(() => addExplosion([
            pos[0] + (Math.random()-0.5)*w*0.8,
            pos[1] + Math.random()*h*0.6,
            pos[2] + (Math.random()-0.5)*d*0.8,
          ], 0.8), i * 200);
        }
      }
    }
  });

  if (destroyed) return null;

  return (
    <group position={pos}>
      {/* Main body */}
      <mesh ref={meshRef} position={[0, h/2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={color}
          metalness={0.65}
          roughness={0.25}
          map={winTex}
          emissiveMap={winTex}
          emissive={new THREE.Color(color).multiplyScalar(0.5)}
          emissiveIntensity={hp < 70 ? 0.4 : 0.12}
        />
      </mesh>

      {/* Spire */}
      {style === 'spire' && !falling && (
        <mesh position={[0, h + h*0.18, 0]} castShadow>
          <coneGeometry args={[w * 0.12, h * 0.36, 6]} />
          <meshStandardMaterial color="#aabbcc" metalness={0.85} roughness={0.1} />
        </mesh>
      )}
      {/* Skyscraper setbacks */}
      {style === 'skyscraper' && !falling && (
        <>
          <mesh position={[0, h + 4, 0]} castShadow>
            <boxGeometry args={[w*0.65, 8, d*0.65]} />
            <meshStandardMaterial color={color} metalness={0.7} roughness={0.2} map={winTex} emissiveMap={winTex} emissive={new THREE.Color(color).multiplyScalar(0.4)} emissiveIntensity={0.15} />
          </mesh>
          <mesh position={[0, h + 10, 0]} castShadow>
            <boxGeometry args={[w*0.35, 10, d*0.35]} />
            <meshStandardMaterial color={color} metalness={0.75} roughness={0.18} />
          </mesh>
          <mesh position={[0, h + 16, 0]} castShadow>
            <cylinderGeometry args={[w*0.08, w*0.12, 20, 8]} />
            <meshStandardMaterial color="#8899aa" metalness={0.9} roughness={0.1} />
          </mesh>
          {/* Spire light */}
          <pointLight position={[0, h + 26, 0]} color="#ff4444" intensity={2} distance={8} decay={2} />
        </>
      )}

      {/* Roof detail */}
      {!falling && (
        <mesh position={[0, h + 0.6, 0]} castShadow>
          <boxGeometry args={[w*0.5, 1.2, d*0.5]} />
          <meshStandardMaterial color="#1a2233" roughness={0.9} />
        </mesh>
      )}

      {/* Damage red flash */}
      {hp < 65 && !destroyed && (
        <mesh position={[0, h/2, d/2 + 0.1]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial
            color="#ff2200"
            transparent
            opacity={Math.max(0, (65 - hp) / 130)}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

function useCityLayout() {
  return useMemo(() => {
    const bs: BProps[] = [];
    const cols = ['#1c2d40','#1a2535','#22303f','#1e2c3b','#243040','#192538','#2a3845','#17232f'];
    let id = 0;

    for (let xi = 0; xi < 20; xi++) {
      for (let zi = 0; zi < 20; zi++) {
        // River gap
        if (xi >= 8 && xi <= 11) continue;

        const px = (xi - 10) * 44 + (Math.random()*10 - 5);
        const pz = (zi - 10) * 44 + (Math.random()*10 - 5);
        const rng = Math.random();

        let style: BProps['style'] = 'flat';
        if (rng > 0.88) style = 'skyscraper';
        else if (rng > 0.65) style = 'tower';
        else if (rng > 0.5)  style = 'spire';

        const baseH = style === 'skyscraper' ? 80 + Math.random()*120
                    : style === 'tower'       ? 40 + Math.random()*60
                    : style === 'spire'       ? 30 + Math.random()*45
                    :                           12 + Math.random()*25;
        const bw = 10 + Math.random()*12;
        const bd = 10 + Math.random()*12;

        bs.push({ id: id++, pos:[px,0,pz], w:bw, h:baseH, d:bd, color:cols[Math.floor(Math.random()*cols.length)], style });
      }
    }
    return bs;
  }, []);
}

import { Traffic } from './Traffic';

export function City() {
  const layout = useCityLayout();
  return (
    <group>
      <Traffic />
      {layout.map(b => <Building key={b.id} {...b} />)}
      {/* Ground asphalt */}
      <mesh rotation={[-Math.PI/2,0,0]} position={[0,0.05,0]} receiveShadow>
        <planeGeometry args={[1000,1000,2,2]} />
        <meshStandardMaterial color="#111318" roughness={0.95} metalness={0.08} />
      </mesh>
      {/* Grid road lines */}
      {Array.from({length:20},(_,i)=>(i-10)*44).map((p,i)=>(
        <group key={i}>
          <mesh rotation={[-Math.PI/2,0,0]} position={[p,0.08,0]}>
            <planeGeometry args={[2,900]} />
            <meshStandardMaterial color="#1f2535" roughness={0.9} />
          </mesh>
          <mesh rotation={[-Math.PI/2,0,Math.PI/2]} position={[0,0.08,p]}>
            <planeGeometry args={[2,900]} />
            <meshStandardMaterial color="#1f2535" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
