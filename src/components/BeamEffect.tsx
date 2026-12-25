import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BeamShot } from '../store';

export function BeamEffect({ shot }: { shot: BeamShot }) {
  const coreRef  = useRef<THREE.Mesh>(null);
  const glowRef  = useRef<THREE.Mesh>(null);
  const sparkRef = useRef<THREE.Points>(null);
  const age      = useRef(0);
  const length   = 160;

  const dir = useMemo(() => new THREE.Vector3(...shot.direction).normalize(), [shot]);
  const mid = useMemo(() => new THREE.Vector3(
    shot.origin[0] + dir.x * length / 2,
    shot.origin[1] + dir.y * length / 2,
    shot.origin[2] + dir.z * length / 2,
  ), [shot, dir]);

  const quaternion = useMemo(() => {
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    return q;
  }, [dir]);

  // Spark particles along beam
  const sparkPos = useMemo(() => {
    const p = new Float32Array(60 * 3);
    for (let i = 0; i < 60; i++) {
      p[i*3]   = (Math.random() - 0.5) * 1.2;
      p[i*3+1] = (Math.random() - 0.5) * length;
      p[i*3+2] = (Math.random() - 0.5) * 1.2;
    }
    return p;
  }, [length]);

  useFrame((_, dt) => {
    age.current += dt;
    const alpha = Math.max(0, 1 - age.current / 0.4);
    if (coreRef.current)  (coreRef.current.material  as THREE.MeshBasicMaterial).opacity = alpha;
    if (glowRef.current)  (glowRef.current.material  as THREE.MeshBasicMaterial).opacity = alpha * 0.35;
    if (sparkRef.current) (sparkRef.current.material as THREE.PointsMaterial).opacity     = alpha * 0.7;
  });

  return (
    <group position={mid} quaternion={quaternion}>
      {/* Bright core */}
      <mesh ref={coreRef}>
        <cylinderGeometry args={[0.07, 0.07, length, 8]} />
        <meshBasicMaterial color="#aaffff" transparent opacity={1} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Mid glow */}
      <mesh>
        <cylinderGeometry args={[0.22, 0.22, length, 8]} />
        <meshBasicMaterial color="#00cfff" transparent opacity={0.25} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.BackSide} />
      </mesh>
      {/* Wide outer glow */}
      <mesh ref={glowRef}>
        <cylinderGeometry args={[0.6, 0.6, length, 8]} />
        <meshBasicMaterial color="#0044ff" transparent opacity={0.12} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.BackSide} />
      </mesh>
      {/* Sparks */}
      <points ref={sparkRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[sparkPos, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.4} color="#ffffff" transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} />
      </points>
      <pointLight color="#00cfff" intensity={10} distance={18} decay={2} />
    </group>
  );
}
