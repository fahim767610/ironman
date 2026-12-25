import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store';

function Drone({ id, initPos, health, alive }: {
  id: number;
  initPos: [number, number, number];
  health: number;
  alive: boolean;
}) {
  const ref      = useRef<THREE.Group>(null);
  const pos      = useRef(new THREE.Vector3(...initPos));
  const vel      = useRef(new THREE.Vector3(
    (Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2,
  ));
  const propRef  = useRef<THREE.Mesh>(null);
  const propRef2 = useRef<THREE.Mesh>(null);

  const lastHitBeam = useRef(-1);
  const lastShot    = useRef(Date.now() + 5000); // 5s grace period

  useFrame(({ clock }, dt) => {
    if (!ref.current || !alive) return;
    const t = clock.getElapsedTime();

    const { damageDrone, beamShots, takeDamage, playerPos, altitude: playerAlt } = useGameStore.getState();

    // Figure-8 patrol around spawn
    const radius = 25 + Math.abs(initPos[0] % 15);
    const targetX = initPos[0] + Math.sin(t * 0.35 + id) * radius;
    const targetY = initPos[1] + Math.sin(t * 0.6 + id * 2) * 10;
    const targetZ = initPos[2] + Math.cos(t * 0.35 + id) * radius;

    pos.current.lerp(new THREE.Vector3(targetX, targetY, targetZ), dt * 0.7);
    ref.current.position.copy(pos.current);

    // Face direction of travel
    const v = vel.current;
    v.lerp(new THREE.Vector3(targetX - pos.current.x, 0, targetZ - pos.current.z), 0.08);
    if (v.lengthSq() > 0.01) {
      ref.current.rotation.y = Math.atan2(v.x, v.z);
    }

    // Spin propellers
    if (propRef.current) propRef.current.rotation.y += dt * 30;
    if (propRef2.current) propRef2.current.rotation.y -= dt * 30;

    // Damage tilt based on health
    if (health < 50) {
      ref.current.rotation.z = Math.sin(t * 8) * 0.3 * (1 - health / 50);
    }

    // Check beam hits
    if (beamShots.length > 0) {
      const shot = beamShots[beamShots.length - 1];
      if (shot.id !== lastHitBeam.current) {
        lastHitBeam.current = shot.id;
        const origin = new THREE.Vector3(...shot.origin);
        const dir    = new THREE.Vector3(...shot.direction).normalize();
        const toMe   = pos.current.clone().sub(origin);
        const proj   = toMe.dot(dir);
        if (proj > 0 && proj < 170) {
          const closest = origin.clone().addScaledVector(dir, proj);
          if (closest.distanceTo(pos.current) < 5) {
            damageDrone(id, 35);
          }
        }
      }
    }

    // Drone attacks player — only within range
    const nowTs = Date.now();
    const playerWorld = new THREE.Vector3(playerPos.x, playerAlt, playerPos.z);
    const dist = pos.current.distanceTo(playerWorld);
    if (dist < 80 && nowTs - lastShot.current > 4000) {
      lastShot.current = nowTs;
      takeDamage(3);
    }
  });

  if (!alive) return null;

  const dmgColor = health > 60 ? '#445566' : health > 30 ? '#664433' : '#661111';
  const armPositions: [number, number, number][] = [
    [-1.4, 0, -1.4], [1.4, 0, -1.4],
    [-1.4, 0, 1.4],  [1.4, 0, 1.4],
  ];

  return (
    <group ref={ref} position={initPos}>
      {/* Body */}
      <mesh castShadow>
        <boxGeometry args={[2.5, 0.6, 2.5]} />
        <meshStandardMaterial color={dmgColor} metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Center dome */}
      <mesh position={[0, 0.4, 0]} castShadow>
        <sphereGeometry args={[0.6, 10, 10]} />
        <meshStandardMaterial color="#223344" metalness={0.9} roughness={0.1} />
      </mesh>
      {/* Red eye */}
      <mesh position={[0, 0.4, 0.55]}>
        <circleGeometry args={[0.18, 12]} />
        <meshBasicMaterial color="#ff2200" />
      </mesh>
      <pointLight position={[0, 0.4, 0.6]} color="#ff2200" intensity={2} distance={5} decay={2} />
      {/* Arms & Propellers */}
      {armPositions.map((p, i) => (
        <group key={i}>
          <mesh position={p} rotation={[0, 0, Math.PI / 4]} castShadow>
            <cylinderGeometry args={[0.08, 0.08, 1.8, 6]} />
            <meshStandardMaterial color="#334455" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh
            ref={i === 0 ? propRef : i === 2 ? propRef2 : undefined}
            position={p}
          >
            <boxGeometry args={[1.4, 0.05, 0.18]} />
            <meshStandardMaterial color="#112233" metalness={0.7} />
          </mesh>
          <pointLight position={p} color="#00aaff" intensity={0.5} distance={3} decay={2} />
        </group>
      ))}
      {/* Health bar */}
      <mesh position={[0, 1.5, 0]}>
        <boxGeometry args={[health / 50, 0.1, 0.1]} />
        <meshBasicMaterial color={health > 60 ? '#00ff88' : health > 30 ? '#ffaa00' : '#ff2200'} />
      </mesh>
    </group>
  );
}

export function EnemyDrones() {
  const { drones, spawnDrones } = useGameStore();

  useEffect(() => {
    const positions: [number, number, number][] = [
      [80, 55, -60],  [-90, 70, -40],  [60, 45, 80],
      [-50, 80, 100], [120, 60, 20],   [-80, 65, -120],
      [150, 50, -80], [-140, 75, 60],
    ];
    spawnDrones(positions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {drones.map(d => (
        <Drone key={d.id} id={d.id} initPos={d.position} health={d.health} alive={d.alive} />
      ))}
    </>
  );
}
