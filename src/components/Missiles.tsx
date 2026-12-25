import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore, Missile } from '../store';

function MissileInstance({ missile }: { missile: Missile }) {
  const ref = useRef<THREE.Group>(null);
  const trailRef = useRef<THREE.InstancedMesh>(null);
  const trailIdx = useRef(0);
  const trailCount = 50;
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const startPos = useRef(new THREE.Vector3(...missile.position));
  const flameRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!ref.current || !missile.alive) return;

    const { destroyMissile, addExplosion, damageDrone, drones } = useGameStore.getState();

    // Position
    ref.current.position.set(...missile.position);
    const dir = new THREE.Vector3(...missile.direction);
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
    ref.current.quaternion.copy(q);

    // Flame flicker
    if (flameRef.current) {
      const t = clock.getElapsedTime();
      flameRef.current.scale.set(
        1 + Math.sin(t * 40) * 0.15,
        1 + Math.sin(t * 35) * 0.1,
        1 + Math.cos(t * 30) * 0.15,
      );
    }

    // Smoke trail
    if (trailRef.current) {
      dummy.position.copy(ref.current.position);
      dummy.scale.setScalar(0.4 + Math.random() * 0.4);
      dummy.rotation.set(Math.random() * 6, Math.random() * 6, 0);
      dummy.updateMatrix();
      trailRef.current.setMatrixAt(trailIdx.current, dummy.matrix);
      trailRef.current.instanceMatrix.needsUpdate = true;
      trailIdx.current = (trailIdx.current + 1) % trailCount;
    }

    // Ground collision
    if (ref.current.position.y < 2) {
      addExplosion([...missile.position], 2.5);
      destroyMissile(missile.id);
      return;
    }

    // Max range check
    const dist = startPos.current.distanceTo(ref.current.position);
    if (dist > 300) {
      addExplosion([...missile.position], 1.5);
      destroyMissile(missile.id);
      return;
    }

    // Drone collision
    for (const d of drones) {
      if (!d.alive) continue;
      const dDist = ref.current.position.distanceTo(new THREE.Vector3(...d.position));
      if (dDist < 6) {
        damageDrone(d.id, 100);
        addExplosion([...missile.position], 2.5);
        destroyMissile(missile.id);
        return;
      }
    }
  });

  if (!missile.alive) return null;

  return (
    <>
      <group ref={ref}>
        {/* Body */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.15, 1.4, 8]} />
          <meshStandardMaterial color="#8a8a8a" metalness={0.85} roughness={0.15} />
        </mesh>
        {/* Nose cone */}
        <mesh position={[0, 0, 0.75]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.12, 0.35, 8]} />
          <meshStandardMaterial color="#cc2200" />
        </mesh>
        {/* Fins */}
        {[0, Math.PI/2, Math.PI, Math.PI*1.5].map((a, i) => (
          <mesh key={i} position={[Math.cos(a)*0.2, Math.sin(a)*0.2, -0.4]} rotation={[0, 0, a]}>
            <boxGeometry args={[0.02, 0.2, 0.3]} />
            <meshStandardMaterial color="#555555" metalness={0.8} />
          </mesh>
        ))}
        {/* Exhaust flame */}
        <mesh ref={flameRef} position={[0, 0, -0.9]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.18, 0.9, 8]} />
          <meshBasicMaterial color="#ffaa22" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <mesh position={[0, 0, -0.7]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.08, 0.5, 8]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
        <pointLight position={[0, 0, -0.9]} color="#ff7700" intensity={6} distance={10} decay={2} />
      </group>

      {/* Smoke Trail */}
      <instancedMesh ref={trailRef} args={[undefined, undefined, trailCount]}>
        <sphereGeometry args={[0.3, 5, 5]} />
        <meshBasicMaterial color="#aaaaaa" transparent opacity={0.2} depthWrite={false} />
      </instancedMesh>
    </>
  );
}

export function MissilesSystem() {
  const missiles = useGameStore(s => s.missiles);
  const updateMissiles = useGameStore(s => s.updateMissiles);

  useFrame((_, dt) => {
    updateMissiles(dt);
  });

  return (
    <>
      {missiles.filter(m => m.alive).map(m => (
        <MissileInstance key={m.id} missile={m} />
      ))}
    </>
  );
}
