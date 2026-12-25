import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface Props {
  isBoosting: boolean;
  isHovering: boolean;
  velocity: { x: number; y: number; z: number };
  beamFiring: boolean;
  speed: number;
}

/* ─── Animated thruster flame ─── */
function ThrusterFlame({ scale = 1, color = '#00cfff', active = true }: {
  scale?: number; color?: string; active?: boolean;
}) {
  const inner = useRef<THREE.Mesh>(null);
  const outer = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const flicker = 0.85 + Math.sin(t * 28 + Math.random()) * 0.15;
    if (inner.current) {
      inner.current.scale.set(flicker, 1 + Math.sin(t * 20) * 0.2, flicker);
    }
    if (outer.current) {
      outer.current.scale.set(1 + Math.sin(t * 14) * 0.1, 1, 1 + Math.sin(t * 14) * 0.1);
      (outer.current.material as THREE.MeshBasicMaterial).opacity = active ? (0.35 + Math.sin(t * 10) * 0.1) : 0;
    }
  });
  if (!active) return null;
  return (
    <group rotation={[Math.PI, 0, 0]}>
      {/* Outer glow cone */}
      <mesh ref={outer}>
        <coneGeometry args={[0.13 * scale, 0.9 * scale, 10]} />
        <meshBasicMaterial color={color} transparent opacity={0.4} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Inner bright core */}
      <mesh ref={inner} position={[0, -0.1 * scale, 0]}>
        <coneGeometry args={[0.055 * scale, 0.6 * scale, 10]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Nozzle ring glow */}
      <mesh position={[0, 0.05 * scale, 0]}>
        <torusGeometry args={[0.09 * scale, 0.025 * scale, 8, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <pointLight color={color} intensity={3 * scale} distance={3.5 * scale} decay={2} />
    </group>
  );
}

/* ─── Supersonic Vapor Cone ─── */
function SonicBoom({ speed }: { speed: number }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const active = speed > 180;
    const targetScale = active ? 2.5 + Math.sin(clock.getElapsedTime() * 20) * 0.1 : 0.01;
    const targetOpacity = active ? 0.3 + Math.sin(clock.getElapsedTime() * 30) * 0.1 : 0;
    ref.current.scale.setScalar(THREE.MathUtils.lerp(ref.current.scale.x, targetScale, 0.15));
    (ref.current.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.lerp(
      (ref.current.material as THREE.MeshBasicMaterial).opacity, targetOpacity, 0.15
    );
  });
  return (
    <mesh ref={ref} position={[0, 0, -1]} rotation={[Math.PI / 2, 0, 0]}>
      <coneGeometry args={[1, 3, 32, 1, true]} />
      <meshBasicMaterial color="#ffffff" transparent opacity={0} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
    </mesh>
  );
}

/* ─── Repulsor palm glow ─── */
function Repulsor({ active }: { active: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const mat = ref.current.material as THREE.MeshBasicMaterial;
    mat.color.setHSL(0.55, 1, active ? 0.9 : 0.5 + Math.sin(clock.getElapsedTime() * 3) * 0.1);
  });
  return (
    <>
      <mesh ref={ref}>
        <circleGeometry args={[0.065, 16]} />
        <meshBasicMaterial color="#00cfff" />
      </mesh>
      {active && <pointLight color="#00cfff" intensity={6} distance={10} decay={2} />}
    </>
  );
}

export function IronManSuit({ isBoosting, isHovering, velocity, beamFiring, speed }: Props) {
  const suitGroup  = useRef<THREE.Group>(null);
  const reactorRef = useRef<THREE.Mesh>(null);
  const lArmRef    = useRef<THREE.Group>(null);
  const rArmRef    = useRef<THREE.Group>(null);
  const lLegRef    = useRef<THREE.Group>(null);
  const rLegRef    = useRef<THREE.Group>(null);
  const helmRef    = useRef<THREE.Group>(null);

  // Materials
  const red  = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c0150a', metalness: 0.95, roughness: 0.08, envMapIntensity: 1.5 }), []);
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c8820a', metalness: 0.98, roughness: 0.04, envMapIntensity: 2 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#0d1117', metalness: 0.9, roughness: 0.3 }), []);
  const eye  = useMemo(() => new THREE.MeshBasicMaterial({ color: '#00ffff' }), []);

  const thrusterScale = isBoosting ? 2.2 : (speed > 20 ? 1.4 : (speed > 5 ? 1.0 : 0.6));
  const hasThrust = speed > 1 || isBoosting || isHovering;

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();

    // Hover bob
    if (suitGroup.current) {
      suitGroup.current.position.y = isHovering ? Math.sin(t * 1.8) * 0.1 : 0;
    }

    // Reactor pulse
    if (reactorRef.current) {
      (reactorRef.current.material as THREE.MeshBasicMaterial).color
        .setHSL(0.56, 1, 0.55 + Math.sin(t * 5) * 0.25);
    }

    // Arm raise during beam
    const armTargetX = beamFiring ? -0.5 : (velocity.z < -2 ? -0.25 : -0.65);
    if (lArmRef.current) lArmRef.current.rotation.x = THREE.MathUtils.lerp(lArmRef.current.rotation.x, armTargetX, 0.12);
    if (rArmRef.current) rArmRef.current.rotation.x = THREE.MathUtils.lerp(rArmRef.current.rotation.x, armTargetX, 0.12);

    // Leg tuck in flight
    const legTargetX = speed > 10 ? 0.3 : 0;
    if (lLegRef.current) lLegRef.current.rotation.x = THREE.MathUtils.lerp(lLegRef.current.rotation.x, legTargetX, 0.08);
    if (rLegRef.current) rLegRef.current.rotation.x = THREE.MathUtils.lerp(rLegRef.current.rotation.x, legTargetX, 0.08);

    // Helmet micro-sway
    if (helmRef.current) {
      helmRef.current.rotation.z = Math.sin(t * 0.7) * 0.015;
    }
  });

  return (
    <group ref={suitGroup}>

      {/* ═══ HELMET ═══ */}
      <group ref={helmRef} position={[0, 1.95, 0]}>
        {/* Skull dome */}
        <mesh material={red} castShadow>
          <sphereGeometry args={[0.4, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
        </mesh>
        {/* Top crest */}
        <mesh material={gold} castShadow position={[0, 0.22, 0]}>
          <boxGeometry args={[0.08, 0.18, 0.5]} />
        </mesh>
        {/* Face plate */}
        <mesh material={gold} castShadow position={[0, -0.06, 0.26]}>
          <boxGeometry args={[0.52, 0.32, 0.07]} />
        </mesh>
        {/* Chin */}
        <mesh material={gold} castShadow position={[0, -0.26, 0.18]}>
          <boxGeometry args={[0.32, 0.12, 0.26]} />
        </mesh>
        {/* Eye L */}
        <mesh material={eye} position={[-0.13, 0.02, 0.33]}>
          <boxGeometry args={[0.16, 0.044, 0.01]} />
        </mesh>
        <pointLight position={[-0.13, 0.02, 0.4]} color="#00ffff" intensity={2} distance={1.8} decay={2} />
        {/* Eye R */}
        <mesh material={eye} position={[0.13, 0.02, 0.33]}>
          <boxGeometry args={[0.16, 0.044, 0.01]} />
        </mesh>
        <pointLight position={[0.13, 0.02, 0.4]} color="#00ffff" intensity={2} distance={1.8} decay={2} />
        {/* Side panels */}
        <mesh material={red} castShadow position={[-0.33, -0.05, 0.1]}>
          <boxGeometry args={[0.14, 0.42, 0.42]} />
        </mesh>
        <mesh material={red} castShadow position={[0.33, -0.05, 0.1]}>
          <boxGeometry args={[0.14, 0.42, 0.42]} />
        </mesh>
      </group>

      {/* ═══ NECK ═══ */}
      <mesh material={dark} castShadow position={[0, 1.56, 0]}>
        <cylinderGeometry args={[0.11, 0.14, 0.22, 10]} />
      </mesh>

      {/* ═══ TORSO ═══ */}
      <group position={[0, 0.95, 0]}>
        {/* Chest body */}
        <mesh material={red} castShadow>
          <boxGeometry args={[0.78, 0.8, 0.44]} />
        </mesh>
        {/* Chest center panel */}
        <mesh material={gold} castShadow position={[0, 0.06, 0.23]}>
          <boxGeometry args={[0.46, 0.44, 0.045]} />
        </mesh>
        {/* Arc Reactor */}
        <mesh ref={reactorRef} position={[0, 0.1, 0.27]}>
          <circleGeometry args={[0.095, 20]} />
          <meshBasicMaterial color="#00ffff" />
        </mesh>
        <pointLight position={[0, 0.1, 0.32]} color="#00cfff" intensity={5} distance={5} decay={2} />
        {/* Abs segments */}
        {[-0.18, -0.32].map((y, i) => (
          <mesh key={i} material={gold} castShadow position={[0, y, 0.14]}>
            <boxGeometry args={[0.6, 0.1, 0.32]} />
          </mesh>
        ))}
        {/* Side stripes */}
        <mesh material={gold} castShadow position={[-0.41, 0, 0]}>
          <boxGeometry args={[0.07, 0.65, 0.38]} />
        </mesh>
        <mesh material={gold} castShadow position={[0.41, 0, 0]}>
          <boxGeometry args={[0.07, 0.65, 0.38]} />
        </mesh>
        {/* Hip guards */}
        <mesh material={red} castShadow position={[-0.3, -0.5, 0]}>
          <boxGeometry args={[0.2, 0.12, 0.34]} />
        </mesh>
        <mesh material={red} castShadow position={[0.3, -0.5, 0]}>
          <boxGeometry args={[0.2, 0.12, 0.34]} />
        </mesh>
      </group>

      {/* ═══ PELVIS ═══ */}
      <mesh material={red} castShadow position={[0, 0.38, 0]}>
        <boxGeometry args={[0.62, 0.2, 0.4]} />
      </mesh>
      <mesh material={gold} castShadow position={[0, 0.38, 0.2]}>
        <boxGeometry args={[0.4, 0.14, 0.04]} />
      </mesh>

      {/* ═══ LEFT ARM ═══ */}
      <group ref={lArmRef} position={[-0.55, 1.2, 0]}>
        {/* Shoulder pad */}
        <mesh material={red} castShadow position={[0, 0.08, 0]}>
          <sphereGeometry args={[0.2, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.7]} />
        </mesh>
        {/* Shoulder detail */}
        <mesh material={gold} castShadow position={[-0.1, 0.1, 0]}>
          <boxGeometry args={[0.08, 0.18, 0.28]} />
        </mesh>
        {/* Upper arm */}
        <mesh material={red} castShadow position={[-0.06, -0.2, 0]}>
          <capsuleGeometry args={[0.1, 0.32, 4, 10]} />
        </mesh>
        {/* Elbow joint */}
        <mesh material={gold} castShadow position={[-0.1, -0.46, 0]}>
          <sphereGeometry args={[0.11, 12, 12]} />
        </mesh>
        {/* Forearm */}
        <mesh material={red} castShadow position={[-0.12, -0.68, 0.04]}>
          <capsuleGeometry args={[0.09, 0.3, 4, 10]} />
        </mesh>
        {/* Forearm stripe */}
        <mesh material={gold} castShadow position={[-0.1, -0.68, 0.1]}>
          <boxGeometry args={[0.04, 0.26, 0.1]} />
        </mesh>
        {/* Hand / Gauntlet */}
        <mesh material={gold} castShadow position={[-0.14, -0.98, 0.08]}>
          <boxGeometry args={[0.17, 0.12, 0.17]} />
        </mesh>
        {/* Repulsor */}
        <group position={[-0.14, -1.07, 0.16]}>
          <Repulsor active={beamFiring} />
        </group>
      </group>

      {/* ═══ RIGHT ARM ═══ */}
      <group ref={rArmRef} position={[0.55, 1.2, 0]}>
        <mesh material={red} castShadow position={[0, 0.08, 0]}>
          <sphereGeometry args={[0.2, 14, 14, 0, Math.PI * 2, 0, Math.PI * 0.7]} />
        </mesh>
        <mesh material={gold} castShadow position={[0.1, 0.1, 0]}>
          <boxGeometry args={[0.08, 0.18, 0.28]} />
        </mesh>
        <mesh material={red} castShadow position={[0.06, -0.2, 0]}>
          <capsuleGeometry args={[0.1, 0.32, 4, 10]} />
        </mesh>
        <mesh material={gold} castShadow position={[0.1, -0.46, 0]}>
          <sphereGeometry args={[0.11, 12, 12]} />
        </mesh>
        <mesh material={red} castShadow position={[0.12, -0.68, 0.04]}>
          <capsuleGeometry args={[0.09, 0.3, 4, 10]} />
        </mesh>
        <mesh material={gold} castShadow position={[0.1, -0.68, 0.1]}>
          <boxGeometry args={[0.04, 0.26, 0.1]} />
        </mesh>
        <mesh material={gold} castShadow position={[0.14, -0.98, 0.08]}>
          <boxGeometry args={[0.17, 0.12, 0.17]} />
        </mesh>
        <group position={[0.14, -1.07, 0.16]}>
          <Repulsor active={beamFiring} />
        </group>
      </group>

      {/* ═══ LEFT LEG ═══ */}
      <group ref={lLegRef} position={[-0.21, 0.08, 0]}>
        <mesh material={red} castShadow>
          <capsuleGeometry args={[0.135, 0.38, 4, 10]} />
        </mesh>
        {/* Thigh armor */}
        <mesh material={red} castShadow position={[0, 0, 0.09]}>
          <boxGeometry args={[0.22, 0.42, 0.08]} />
        </mesh>
        <mesh material={gold} castShadow position={[0, -0.45, 0]}>
          <sphereGeometry args={[0.13, 12, 12]} />
        </mesh>
        <mesh material={red} castShadow position={[0, -0.72, 0]}>
          <capsuleGeometry args={[0.11, 0.33, 4, 10]} />
        </mesh>
        {/* Shin plate */}
        <mesh material={gold} castShadow position={[0, -0.72, 0.1]}>
          <boxGeometry args={[0.18, 0.28, 0.07]} />
        </mesh>
        {/* Boot */}
        <mesh material={gold} castShadow position={[0, -1.1, 0.04]}>
          <boxGeometry args={[0.21, 0.2, 0.3]} />
        </mesh>
        {/* Boot thruster */}
        <group position={[0, -1.24, 0]}>
          <ThrusterFlame scale={thrusterScale * 0.75} active={hasThrust} />
        </group>
      </group>

      {/* ═══ RIGHT LEG ═══ */}
      <group ref={rLegRef} position={[0.21, 0.08, 0]}>
        <mesh material={red} castShadow>
          <capsuleGeometry args={[0.135, 0.38, 4, 10]} />
        </mesh>
        <mesh material={red} castShadow position={[0, 0, 0.09]}>
          <boxGeometry args={[0.22, 0.42, 0.08]} />
        </mesh>
        <mesh material={gold} castShadow position={[0, -0.45, 0]}>
          <sphereGeometry args={[0.13, 12, 12]} />
        </mesh>
        <mesh material={red} castShadow position={[0, -0.72, 0]}>
          <capsuleGeometry args={[0.11, 0.33, 4, 10]} />
        </mesh>
        <mesh material={gold} castShadow position={[0, -0.72, 0.1]}>
          <boxGeometry args={[0.18, 0.28, 0.07]} />
        </mesh>
        <mesh material={gold} castShadow position={[0, -1.1, 0.04]}>
          <boxGeometry args={[0.21, 0.2, 0.3]} />
        </mesh>
        <group position={[0, -1.24, 0]}>
          <ThrusterFlame scale={thrusterScale * 0.75} active={hasThrust} />
        </group>
      </group>

      {/* ═══ BACK / MAIN THRUSTERS ═══ */}
      <group position={[0, 1.0, -0.28]}>
        {/* Back pack detail */}
        <mesh material={dark} castShadow position={[0, 0, 0]}>
          <boxGeometry args={[0.55, 0.45, 0.14]} />
        </mesh>
        {/* Left thruster pod */}
        <group position={[-0.22, -0.05, 0]}>
          <mesh material={gold} castShadow>
            <cylinderGeometry args={[0.09, 0.07, 0.3, 8]} />
          </mesh>
          <group position={[0, -0.18, 0]}>
            <ThrusterFlame scale={thrusterScale} active={hasThrust} />
          </group>
        </group>
        {/* Right thruster pod */}
        <group position={[0.22, -0.05, 0]}>
          <mesh material={gold} castShadow>
            <cylinderGeometry args={[0.09, 0.07, 0.3, 8]} />
          </mesh>
          <group position={[0, -0.18, 0]}>
            <ThrusterFlame scale={thrusterScale} active={hasThrust} />
          </group>
        </group>
        {/* Boost center engine */}
        {isBoosting && (
          <group position={[0, -0.1, 0]}>
            <mesh material={gold} castShadow>
              <cylinderGeometry args={[0.14, 0.11, 0.35, 10]} />
            </mesh>
            <group position={[0, -0.26, 0]}>
              <ThrusterFlame scale={3.0} color="#ff5500" active />
            </group>
          </group>
        )}
      </group>

      {/* Global suit glow when boosting */}
      {isBoosting && (
        <pointLight color="#ff6600" intensity={8} distance={15} decay={2} position={[0, 0, -1]} />
      )}
      
      {/* Sonic Boom Effect */}
      <SonicBoom speed={speed} />
    </group>
  );
}
