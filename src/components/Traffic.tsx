import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function Traffic() {
  const count = 150;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Store position and speed for each car
  const cars = useMemo(() => {
    const data = [];
    const roadZ = [-44, 0, 44, 88]; // specific roads
    const roadX = [-44, 0, 44, 88];
    for (let i = 0; i < count; i++) {
      const isX = Math.random() > 0.5;
      const road = isX ? roadZ[Math.floor(Math.random() * roadZ.length)] : roadX[Math.floor(Math.random() * roadX.length)];
      data.push({
        isX,
        pos: isX ? (Math.random() - 0.5) * 800 : road,
        zPos: !isX ? (Math.random() - 0.5) * 800 : road,
        speed: (20 + Math.random() * 20) * (Math.random() > 0.5 ? 1 : -1),
        laneOffset: (Math.random() > 0.5 ? 1.5 : -1.5),
        color: new THREE.Color().setHSL(Math.random(), 0.8, 0.4),
      });
    }
    return data;
  }, []);

  useFrame((_, dt) => {
    if (!meshRef.current) return;
    for (let i = 0; i < count; i++) {
      const car = cars[i];
      if (car.isX) {
        car.pos += car.speed * dt;
        if (car.pos > 400) car.pos = -400;
        if (car.pos < -400) car.pos = 400;
        dummy.position.set(car.pos, 0.4, car.zPos + car.laneOffset);
        dummy.rotation.set(0, car.speed > 0 ? Math.PI / 2 : -Math.PI / 2, 0);
      } else {
        car.zPos += car.speed * dt;
        if (car.zPos > 400) car.zPos = -400;
        if (car.zPos < -400) car.zPos = 400;
        dummy.position.set(car.pos + car.laneOffset, 0.4, car.zPos);
        dummy.rotation.set(0, car.speed > 0 ? 0 : Math.PI, 0);
      }
      dummy.scale.set(1.5, 0.8, 3.5); // L x H x W basically
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
      meshRef.current.setColorAt(i, car.color);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} castShadow receiveShadow>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial metalness={0.6} roughness={0.3} />
    </instancedMesh>
  );
}
