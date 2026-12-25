import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Explosion } from '../store';

export function ExplosionParticles({ explosion }: { explosion: Explosion }) {
  const ref     = useRef<THREE.Points>(null);
  const lightRef= useRef<THREE.PointLight>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const age     = useRef(0);
  const count   = 100;
  const sc      = explosion.scale ?? 1;

  const [pos, vel, col] = useMemo(() => {
    const p = new Float32Array(count * 3);
    const v = new Float32Array(count * 3);
    const c = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const th  = Math.random() * Math.PI * 2;
      const ph  = Math.random() * Math.PI;
      const spd = (3 + Math.random() * 12) * sc;
      v[i*3]   = Math.sin(ph) * Math.cos(th) * spd;
      v[i*3+1] = Math.abs(Math.cos(ph)) * spd * 1.6 + Math.random() * 4;
      v[i*3+2] = Math.sin(ph) * Math.sin(th) * spd;
      // Fire gradient colours
      const hot = Math.random();
      c[i*3]   = 1;
      c[i*3+1] = hot * 0.45;
      c[i*3+2] = hot > 0.8 ? 0.3 : 0;
    }
    return [p, v, c];
  }, [sc]);

  useFrame((_, dt) => {
    if (!ref.current) return;
    age.current += dt;
    const prog = age.current / 2.0;
    const arr  = ref.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < count; i++) {
      arr[i*3]   += vel[i*3]   * dt * (1 - prog * 0.6);
      arr[i*3+1] += (vel[i*3+1] - 9.81 * age.current * 0.6) * dt;
      arr[i*3+2] += vel[i*3+2] * dt * (1 - prog * 0.6);
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
    const mat = ref.current.material as THREE.PointsMaterial;
    mat.opacity = Math.max(0, 1 - prog);
    mat.size    = sc * (2.5 + prog * 3);

    if (lightRef.current) lightRef.current.intensity = Math.max(0, 30 * sc * (1 - prog * 2.2));
    if (ringRef.current) {
      const rs = sc * prog * 25;
      ringRef.current.scale.set(rs, rs, rs);
      (ringRef.current.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.4 * (1 - prog * 2));
    }
  });

  return (
    <group position={explosion.position}>
      {/* Particle burst */}
      <points ref={ref}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[pos, 3]} />
          <bufferAttribute attach="attributes-color"    args={[col, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={2.5 * sc}
          vertexColors
          transparent
          opacity={1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* Shockwave disc */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0, 1, 32]} />
        <meshBasicMaterial
          color="#ff5500"
          transparent
          opacity={0.4}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Fireball glow sphere */}
      <mesh>
        <sphereGeometry args={[2.5 * sc, 10, 10]} />
        <meshBasicMaterial color="#ff3300" transparent opacity={0.18} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* Light flash */}
      <pointLight ref={lightRef} color="#ff7700" intensity={30 * sc} distance={40 * sc} decay={2} />
    </group>
  );
}
