import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RigidBody, RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { useGameStore } from '../store';
import { IronManSuit } from './IronManSuit';

const MOVE_FORCE   = 3000;
const BOOST_FORCE  = 9000;
const LIFT_FORCE   = 2800;
const GRAVITY      = 9.81;
const MASS         = 100;
const LINEAR_DAMP  = 1.4;

export function Player() {
  const bodyRef  = useRef<RapierRigidBody>(null);
  const groupRef = useRef<THREE.Group>(null);
  const yawRef   = useRef(0);
  const pitchRef = useRef(0);

  const { camera } = useThree();

  const store = useGameStore;
  const {
    setSpeed, setAltitude, isBoosting, isHovering,
    setEnergy, fireBeam, firePulse, fireMissile,
    setFlightMode, setBeamActive, addExplosion,
  } = store();

  const keys = useRef({
    w: false, a: false, s: false, d: false,
    q: false, e: false,
    shift: false, space: false,
    f: false, g: false, r: false,
  });
  const mouse        = useRef({ dx: 0, dy: 0 });
  const beaming      = useRef(false);
  const lastBeam     = useRef(0);
  const lastPulse    = useRef(0);
  const lastMissile  = useRef(0);

  // Barrel Roll
  const lastTapA   = useRef(0);
  const lastTapD   = useRef(0);
  const barrelRoll = useRef(0);
  const rollTimer  = useRef(0);

  const camYaw    = useRef(Math.PI);
  const camPitch  = useRef(-0.18);
  const camDist   = useRef(14);
  const camTarget = useRef(new THREE.Vector3());
  const velSmooth = useRef(new THREE.Vector3());
  const velRef    = useRef(new THREE.Vector3());
  const speedRef  = useRef(0);

  /* ── Keyboard ── */
  useEffect(() => {
    const dn = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const now = Date.now();
      if (k === 'w') keys.current.w = true;
      if (k === 'a') {
        if (!keys.current.a && now - lastTapA.current < 280 && barrelRoll.current === 0) {
          barrelRoll.current = -1; rollTimer.current = 0;
        }
        lastTapA.current = now;
        keys.current.a = true;
      }
      if (k === 's') keys.current.s = true;
      if (k === 'd') {
        if (!keys.current.d && now - lastTapD.current < 280 && barrelRoll.current === 0) {
          barrelRoll.current = 1; rollTimer.current = 0;
        }
        lastTapD.current = now;
        keys.current.d = true;
      }
      if (k === 'q') keys.current.q = true;
      if (k === 'e') keys.current.e = true;
      if (k === 'f') { beaming.current = true; setBeamActive(true); }
      if (k === 'g') keys.current.g = true;
      if (k === 'r') keys.current.r = true;
      if (e.shiftKey) keys.current.shift = true;
      if (e.code === 'Space') { keys.current.space = true; e.preventDefault(); }
    };
    const up = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w') keys.current.w = false;
      if (k === 'a') keys.current.a = false;
      if (k === 's') keys.current.s = false;
      if (k === 'd') keys.current.d = false;
      if (k === 'q') keys.current.q = false;
      if (k === 'e') keys.current.e = false;
      if (k === 'f') { beaming.current = false; setBeamActive(false); }
      if (k === 'g') keys.current.g = false;
      if (k === 'r') keys.current.r = false;
      if (!e.shiftKey) keys.current.shift = false;
      if (e.code === 'Space') keys.current.space = false;
    };
    window.addEventListener('keydown', dn);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up); };
  }, [setBeamActive]);

  /* ── Mouse look ── */
  useEffect(() => {
    const mv = (e: MouseEvent) => { mouse.current.dx += e.movementX; mouse.current.dy += e.movementY; };
    const lk = () => document.body.requestPointerLock?.();
    document.addEventListener('mousemove', mv);
    document.body.addEventListener('click', lk);
    return () => { document.removeEventListener('mousemove', mv); document.body.removeEventListener('click', lk); };
  }, []);

  /* ── Scroll = zoom ── */
  useEffect(() => {
    const wh = (e: WheelEvent) => { camDist.current = THREE.MathUtils.clamp(camDist.current + e.deltaY * 0.02, 5, 35); };
    window.addEventListener('wheel', wh, { passive: true });
    return () => window.removeEventListener('wheel', wh);
  }, []);

  useFrame((state, delta) => {
    if (!bodyRef.current || !groupRef.current) return;
    if (store.getState().paused) return;

    const pos = bodyRef.current.translation();
    const vel = bodyRef.current.linvel();
    const now = Date.now();

    // Smooth velocity for animations
    velSmooth.current.lerp(new THREE.Vector3(vel.x, vel.y, vel.z), 0.15);
    velRef.current.set(vel.x, vel.y, vel.z);

    /* ── Mouse look ── */
    camYaw.current   -= mouse.current.dx * 0.0022;
    camPitch.current -= mouse.current.dy * 0.0022;
    camPitch.current  = THREE.MathUtils.clamp(camPitch.current, -0.65, 0.55);
    mouse.current.dx = mouse.current.dy = 0;

    /* ── Stats ── */
    const spd = Math.sqrt(vel.x ** 2 + vel.y ** 2 + vel.z ** 2);
    speedRef.current = spd * 3.6;
    setSpeed(Math.round(speedRef.current));
    setAltitude(Math.max(0, Math.round(pos.y)));

    // Throttle player pos update for minimap
    if (Math.random() < 0.25) store.getState().setPlayerPos(pos.x, pos.z, camYaw.current);

    /* ── Forces ── */
    const isBst = isBoosting || keys.current.shift;
    const fMag  = isBst ? BOOST_FORCE : MOVE_FORCE;
    const camQ  = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, camYaw.current, 0));
    const fwd   = new THREE.Vector3(0, 0, -1).applyQuaternion(camQ);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camQ);
    const force = new THREE.Vector3();

    if (keys.current.w) force.addScaledVector(fwd, fMag);
    if (keys.current.s) force.addScaledVector(fwd, -fMag * 0.55);
    if (keys.current.a) force.addScaledVector(right, -fMag * 0.72);
    if (keys.current.d) force.addScaledVector(right, fMag * 0.72);
    if (keys.current.q) force.y += LIFT_FORCE;
    if (keys.current.e) force.y -= LIFT_FORCE * 0.8;
    if (keys.current.space || isHovering) force.y += GRAVITY * MASS * 1.06;

    /* Barrel Roll — lateral dodge burst */
    if (barrelRoll.current !== 0) {
      rollTimer.current += delta * 3.5;
      if (rollTimer.current < 0.15) {
        const dodge = new THREE.Vector3();
        dodge.addScaledVector(right, barrelRoll.current * 18000);
        bodyRef.current.addForce({ x: dodge.x, y: 0, z: dodge.z }, true);
      }
      if (rollTimer.current >= 1) barrelRoll.current = 0;
    }

    bodyRef.current.addForce({ x: force.x, y: force.y, z: force.z }, true);

    /* ── Suit orientation ── */
    const travelXZ = new THREE.Vector3(velSmooth.current.x, 0, velSmooth.current.z);
    if (travelXZ.lengthSq() > 0.3) {
      const targetYaw = Math.atan2(travelXZ.x, travelXZ.z);
      yawRef.current = THREE.MathUtils.lerp(yawRef.current, targetYaw, 0.07);
    }
    pitchRef.current = THREE.MathUtils.lerp(
      pitchRef.current,
      THREE.MathUtils.clamp(-velSmooth.current.y * 0.018, -0.65, 0.4),
      0.06,
    );
    const sideComp = velSmooth.current.x * Math.cos(yawRef.current) - velSmooth.current.z * Math.sin(yawRef.current);
    let roll = THREE.MathUtils.clamp(-sideComp * 0.028, -0.55, 0.55);

    // Barrel roll visual
    if (barrelRoll.current !== 0) {
      roll += Math.sin(rollTimer.current * Math.PI) * Math.PI * 2 * -barrelRoll.current;
    }

    groupRef.current.rotation.set(pitchRef.current, yawRef.current, roll);

    /* ── Weapons ── */
    const camFwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);

    // Beam
    if (beaming.current && now - lastBeam.current > 300) {
      lastBeam.current = now;
      fireBeam([pos.x, pos.y + 1.2, pos.z], [camFwd.x, camFwd.y, camFwd.z]);
    }

    // Pulse
    if (keys.current.g && now - lastPulse.current > 2500) {
      lastPulse.current = now;
      firePulse([pos.x, pos.y, pos.z]);
    }

    // Missile
    if (keys.current.r && now - lastMissile.current > 1500) {
      lastMissile.current = now;
      fireMissile([pos.x, pos.y + 1, pos.z], [camFwd.x, camFwd.y, camFwd.z]);
    }

    /* ── Energy regen ── */
    const curEnergy = store.getState().energy;
    if (!beaming.current) {
      setEnergy(Math.min(100, curEnergy + delta * 12));
    } else {
      setEnergy(curEnergy - delta * 8);
    }

    /* ── Flight mode ── */
    if (isBst)                                 setFlightMode('BOOST');
    else if (keys.current.e)                   setFlightMode('DIVE');
    else if (isHovering || keys.current.space)  setFlightMode('HOVER');
    else                                       setFlightMode('FLIGHT');

    /* ── Camera ── */
    const cx = pos.x + Math.sin(camYaw.current) * Math.cos(camPitch.current) * camDist.current;
    const cy = pos.y - Math.sin(camPitch.current) * camDist.current + 2.5;
    const cz = pos.z + Math.cos(camYaw.current) * Math.cos(camPitch.current) * camDist.current;
    state.camera.position.lerp(new THREE.Vector3(cx, cy, cz), 0.1);
    camTarget.current.lerp(new THREE.Vector3(pos.x, pos.y + 1.6, pos.z), 0.1);
    state.camera.lookAt(camTarget.current);
  });

  return (
    <RigidBody
      ref={bodyRef}
      position={[0, 65, 0]}
      mass={MASS}
      lockRotations
      linearDamping={LINEAR_DAMP}
      colliders="hull"
    >
      <group ref={groupRef} scale={1.7}>
        <IronManSuit
          isBoosting={isBoosting || keys.current.shift}
          isHovering={isHovering}
          velocity={velSmooth.current}
          beamFiring={beaming.current}
          speed={speedRef.current}
        />
      </group>
      <mesh visible={false}>
        <capsuleGeometry args={[0.9, 1.8, 4, 8]} />
      </mesh>
    </RigidBody>
  );
}
