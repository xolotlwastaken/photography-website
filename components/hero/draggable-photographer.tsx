"use client";

import { CuboidCollider, RapierRigidBody, RigidBody } from "@react-three/rapier";
import { RigidBodyType } from "@dimforge/rapier3d-compat";
import { ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useRef } from "react";
import * as THREE from "three";

type DraggablePhotographerProps = {
  reactionSignal: number;
  reducedMotion: boolean;
  onFlash: () => void;
  onInteraction: () => void;
  onReact: () => void;
  onDraggingChange: (dragging: boolean) => void;
};

type Reaction = "idle" | "wave" | "surprise" | "photo" | "celebrate" | "land";

const HOME = new THREE.Vector3(0.7, 2.25, 0.15);
const SAFE_X = 3.25;
const SAFE_Y = 4.6;

/**
 * Intentional procedural stand-in. A production model can replace this group at
 * /public/models/photographer.glb. Semantic clips supported by the wrapper:
 * Idle, TakePhoto, Wave, Surprised, LookAround, PickedUp, Land, Celebrate.
 */
function EditorialPhotographer({
  head,
  camera,
  leftArm,
  rightArm,
  body,
  flashMaterial,
}: {
  head: React.RefObject<THREE.Group | null>;
  camera: React.RefObject<THREE.Group | null>;
  leftArm: React.RefObject<THREE.Group | null>;
  rightArm: React.RefObject<THREE.Group | null>;
  body: React.RefObject<THREE.Group | null>;
  flashMaterial: React.RefObject<THREE.MeshStandardMaterial | null>;
}) {
  const charcoal = "#171716";
  const bone = "#d9d4c7";
  const skin = "#8f6b55";
  const black = "#090909";

  return (
    <group ref={body} rotation={[0, -0.1, 0]}>
      <group ref={head} position={[0, 1.18, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.32, 24, 18]} />
          <meshStandardMaterial color={skin} roughness={0.92} />
        </mesh>
        <mesh castShadow position={[0, 0.19, -0.025]} scale={[1.02, 0.45, 1.03]}>
          <sphereGeometry args={[0.32, 20, 12]} />
          <meshStandardMaterial color={black} roughness={0.8} />
        </mesh>
        <mesh position={[-0.105, 0.035, 0.292]}>
          <sphereGeometry args={[0.025, 10, 10]} />
          <meshStandardMaterial color="#16100d" />
        </mesh>
        <mesh position={[0.105, 0.035, 0.292]}>
          <sphereGeometry args={[0.025, 10, 10]} />
          <meshStandardMaterial color="#16100d" />
        </mesh>
      </group>

      <mesh castShadow position={[0, 0.28, 0]} scale={[0.82, 1.15, 0.46]}>
        <capsuleGeometry args={[0.48, 0.86, 8, 18]} />
        <meshStandardMaterial color={bone} roughness={0.86} />
      </mesh>
      <mesh castShadow position={[0, 0.43, 0.43]} scale={[0.82, 0.5, 0.14]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={charcoal} roughness={0.76} />
      </mesh>

      <group ref={leftArm} position={[-0.5, 0.55, 0.06]} rotation={[0.15, 0.05, -0.55]}>
        <mesh castShadow position={[0, -0.38, 0]}>
          <capsuleGeometry args={[0.13, 0.58, 6, 12]} />
          <meshStandardMaterial color={bone} roughness={0.86} />
        </mesh>
      </group>
      <group ref={rightArm} position={[0.5, 0.55, 0.06]} rotation={[0.15, -0.05, 0.55]}>
        <mesh castShadow position={[0, -0.38, 0]}>
          <capsuleGeometry args={[0.13, 0.58, 6, 12]} />
          <meshStandardMaterial color={bone} roughness={0.86} />
        </mesh>
      </group>

      <group ref={camera} position={[0, 0.35, 0.58]} rotation={[0, 0, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.68, 0.42, 0.34]} />
          <meshStandardMaterial color={black} roughness={0.62} metalness={0.18} />
        </mesh>
        <mesh castShadow position={[0, 0, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.17, 0.2, 0.28, 24]} />
          <meshStandardMaterial color="#232321" roughness={0.35} metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.402]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.125, 24]} />
          <meshStandardMaterial color="#2d3838" roughness={0.15} metalness={0.64} />
        </mesh>
        <mesh position={[0.23, 0.24, 0.05]}>
          <boxGeometry args={[0.16, 0.09, 0.14]} />
          <meshStandardMaterial
            ref={flashMaterial}
            color="#fff3d2"
            emissive="#ffc96b"
            emissiveIntensity={0.1}
          />
        </mesh>
      </group>

      <mesh castShadow position={[-0.28, -0.92, 0]} rotation={[0, 0, -0.025]}>
        <capsuleGeometry args={[0.19, 1.05, 7, 14]} />
        <meshStandardMaterial color={charcoal} roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0.28, -0.92, 0]} rotation={[0, 0, 0.025]}>
        <capsuleGeometry args={[0.19, 1.05, 7, 14]} />
        <meshStandardMaterial color={charcoal} roughness={0.9} />
      </mesh>
      <mesh castShadow position={[-0.28, -1.57, 0.12]} scale={[0.32, 0.16, 0.52]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={black} roughness={0.8} />
      </mesh>
      <mesh castShadow position={[0.28, -1.57, 0.12]} scale={[0.32, 0.16, 0.52]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={black} roughness={0.8} />
      </mesh>
    </group>
  );
}

export function DraggablePhotographer({
  reactionSignal,
  reducedMotion,
  onFlash,
  onInteraction,
  onReact,
  onDraggingChange,
}: DraggablePhotographerProps) {
  const rigidBody = useRef<RapierRigidBody>(null);
  const visual = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const cameraProp = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const flashMaterial = useRef<THREE.MeshStandardMaterial>(null);
  const dragging = useRef(false);
  const hovered = useRef(false);
  const pointerDown = useRef({ x: 0, y: 0, at: 0 });
  const lastDrag = useRef({ point: new THREE.Vector3(), at: 0 });
  const releaseVelocity = useRef(new THREE.Vector3());
  const dragPlane = useRef(new THREE.Plane());
  const dragOffset = useRef(new THREE.Vector3());
  const reaction = useRef<Reaction>("idle");
  const reactionStarted = useRef(0);
  const lastReaction = useRef<Reaction>("idle");
  const lastInteractionAt = useRef(0);
  const nextIdlePhoto = useRef(7.5);
  const droppedFrom = useRef(0);
  const flashUntil = useRef(0);
  const flashTimer = useRef<number | null>(null);
  const { camera, pointer, clock } = useThree();
  const scratch = useRef({
      point: new THREE.Vector3(),
      normal: new THREE.Vector3(),
      current: new THREE.Vector3(),
  });

  const triggerFlash = useCallback((now: number) => {
    flashUntil.current = now + 0.16;
    onFlash();
  }, [onFlash]);

  const queueFlash = useCallback((delay: number) => {
    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => triggerFlash(clock.elapsedTime), delay);
  }, [clock, triggerFlash]);

  useEffect(() => {
    if (reactionSignal === 0) return;
    const options: Reaction[] = ["wave", "surprise", "photo", "celebrate"];
    const available = options.filter((item) => item !== lastReaction.current);
    const next = available[reactionSignal % available.length];
    reaction.current = next;
    lastReaction.current = next;
    reactionStarted.current = clock.elapsedTime;
    if (next === "photo" || reactionSignal % 3 === 0) {
      queueFlash(reducedMotion ? 0 : 260);
    }
  }, [clock, queueFlash, reactionSignal, reducedMotion]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    };
  }, []);

  const release = (event?: ThreeEvent<PointerEvent>) => {
    if (!dragging.current || !rigidBody.current) return;
    dragging.current = false;
    onDraggingChange(false);
    document.body.style.cursor = hovered.current ? "grab" : "";
    rigidBody.current.setBodyType(RigidBodyType.Dynamic, true);
    rigidBody.current.setLinvel(
      {
        x: THREE.MathUtils.clamp(releaseVelocity.current.x, -4, 4),
        y: THREE.MathUtils.clamp(releaseVelocity.current.y, -2, 4),
        z: THREE.MathUtils.clamp(releaseVelocity.current.z, -1, 1),
      },
      true,
    );
    droppedFrom.current = rigidBody.current.translation().y;
    if (event) {
      const target = event.target as unknown as Element;
      if ("releasePointerCapture" in target) {
        try {
          (target as Element & { releasePointerCapture: (id: number) => void }).releasePointerCapture(
            event.pointerId,
          );
        } catch {
          // Capture can already be released when the pointer exits the canvas.
        }
      }
    }
  };

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    if (!rigidBody.current) return;
    onInteraction();
    const target = event.target as unknown as Element & { setPointerCapture: (id: number) => void };
    target.setPointerCapture(event.pointerId);
    pointerDown.current = { x: event.clientX, y: event.clientY, at: performance.now() };
    lastDrag.current = { point: event.point.clone(), at: performance.now() };
    releaseVelocity.current.set(0, 0, 0);
    camera.getWorldDirection(scratch.current.normal);
    dragPlane.current.setFromNormalAndCoplanarPoint(scratch.current.normal, event.point);
    const translation = rigidBody.current.translation();
    dragOffset.current.set(
      translation.x - event.point.x,
      translation.y - event.point.y,
      translation.z - event.point.z,
    );
    dragging.current = true;
    onDraggingChange(true);
    rigidBody.current.setBodyType(RigidBodyType.KinematicPositionBased, true);
    document.body.style.cursor = "grabbing";
  };

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (!dragging.current || !rigidBody.current) return;
    event.stopPropagation();
    const dragPoint = scratch.current.point;
    if (!event.ray.intersectPlane(dragPlane.current, dragPoint)) return;
    dragPoint.add(dragOffset.current);
    dragPoint.set(
      THREE.MathUtils.clamp(dragPoint.x, -SAFE_X, SAFE_X),
      THREE.MathUtils.clamp(dragPoint.y, 0.45, SAFE_Y),
      THREE.MathUtils.clamp(dragPoint.z, -0.65, 0.65),
    );
    rigidBody.current.setNextKinematicTranslation(dragPoint);

    const now = performance.now();
    const delta = Math.max((now - lastDrag.current.at) / 1000, 0.016);
    releaseVelocity.current.copy(dragPoint).sub(lastDrag.current.point).divideScalar(delta);
    lastDrag.current.point.copy(dragPoint);
    lastDrag.current.at = now;
  };

  const handlePointerUp = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    const distance = Math.hypot(
      event.clientX - pointerDown.current.x,
      event.clientY - pointerDown.current.y,
    );
    const duration = performance.now() - pointerDown.current.at;
    const now = performance.now();
    const isClick = distance < 7 && duration < 500 && now - lastInteractionAt.current > 380;
    release(event);
    if (isClick) {
      onReact();
      lastInteractionAt.current = now;
    }
  };

  useFrame((state, delta) => {
    const rb = rigidBody.current;
    if (!rb) return;
    const now = state.clock.elapsedTime;
    const elapsed = now - reactionStarted.current;

    if (flashMaterial.current) {
      const active = now < flashUntil.current;
      flashMaterial.current.emissiveIntensity = THREE.MathUtils.damp(
        flashMaterial.current.emissiveIntensity,
        active ? 8 : 0.1,
        active ? 30 : 10,
        delta,
      );
    }

    if (!dragging.current && !reducedMotion && now > nextIdlePhoto.current) {
      reaction.current = "photo";
      reactionStarted.current = now;
      nextIdlePhoto.current = now + 9 + Math.random() * 5;
      queueFlash(650);
    }

    if (elapsed > 1.65 && reaction.current !== "idle") reaction.current = "idle";
    const activeReaction = reaction.current;
    const pulse = Math.sin(Math.min(elapsed / 1.3, 1) * Math.PI);
    const idle = reducedMotion ? 0 : Math.sin(now * 1.25) * 0.018;

    if (visual.current) {
      const dragTilt = dragging.current
        ? THREE.MathUtils.clamp(releaseVelocity.current.x * -0.018, -0.18, 0.18)
        : 0;
      visual.current.rotation.z = THREE.MathUtils.damp(
        visual.current.rotation.z,
        activeReaction === "surprise" ? pulse * -0.15 : dragTilt,
        8,
        delta,
      );
      visual.current.rotation.y = THREE.MathUtils.damp(
        visual.current.rotation.y,
        activeReaction === "celebrate" ? pulse * 0.34 : 0,
        7,
        delta,
      );
      visual.current.position.y = THREE.MathUtils.damp(
        visual.current.position.y,
        (activeReaction === "celebrate" ? pulse * 0.18 : 0) + idle,
        8,
        delta,
      );
    }

    if (head.current) {
      const targetY = activeReaction === "surprise" ? -0.28 * pulse : pointer.x * 0.22;
      const targetX = activeReaction === "surprise" ? -0.14 : -pointer.y * 0.08;
      head.current.rotation.y = THREE.MathUtils.damp(head.current.rotation.y, targetY, 5, delta);
      head.current.rotation.x = THREE.MathUtils.damp(head.current.rotation.x, targetX, 5, delta);
    }

    const photoPose = activeReaction === "photo" ? Math.sin(Math.min(elapsed / 1.25, 1) * Math.PI) : 0;
    if (cameraProp.current) {
      cameraProp.current.position.y = THREE.MathUtils.damp(
        cameraProp.current.position.y,
        0.35 + photoPose * 0.55,
        10,
        delta,
      );
      cameraProp.current.position.z = THREE.MathUtils.damp(
        cameraProp.current.position.z,
        0.58 + photoPose * 0.1,
        10,
        delta,
      );
    }
    if (leftArm.current && rightArm.current) {
      const wave = activeReaction === "wave" ? Math.sin(elapsed * 12) * 0.35 + 1.15 : 0;
      leftArm.current.rotation.z = THREE.MathUtils.damp(leftArm.current.rotation.z, -0.55, 9, delta);
      rightArm.current.rotation.z = THREE.MathUtils.damp(
        rightArm.current.rotation.z,
        activeReaction === "wave" ? wave : 0.55,
        9,
        delta,
      );
      rightArm.current.rotation.x = THREE.MathUtils.damp(
        rightArm.current.rotation.x,
        activeReaction === "wave" ? -1.15 : 0.15,
        9,
        delta,
      );
    }

    if (!dragging.current && performance.now() - lastInteractionAt.current > 4800) {
      const position = rb.translation();
      if (Math.abs(position.x - HOME.x) > 1.8 || Math.abs(position.z) > 0.8) {
        const velocity = rb.linvel();
        rb.setLinvel(
          {
            x: THREE.MathUtils.damp(velocity.x, (HOME.x - position.x) * 0.8, 1.8, delta),
            y: velocity.y,
            z: THREE.MathUtils.damp(velocity.z, -position.z * 0.8, 1.8, delta),
          },
          true,
        );
      }
    }
  });

  return (
    <RigidBody
      ref={rigidBody}
      colliders={false}
      position={[HOME.x, HOME.y, HOME.z]}
      enabledRotations={[false, false, false]}
      linearDamping={2.1}
      angularDamping={10}
      ccd
      canSleep
      onCollisionEnter={() => {
        if (droppedFrom.current > 2.7) {
          reaction.current = "land";
          reactionStarted.current = clock.elapsedTime;
          droppedFrom.current = 0;
        }
      }}
    >
      <CuboidCollider args={[0.53, 1.58, 0.38]} friction={1.1} restitution={0.05} />
      <group
        ref={visual}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={(event) => release(event)}
        onPointerOver={(event) => {
          event.stopPropagation();
          hovered.current = true;
          if (!dragging.current) document.body.style.cursor = "grab";
        }}
        onPointerOut={() => {
          hovered.current = false;
          if (!dragging.current) document.body.style.cursor = "";
        }}
      >
        <EditorialPhotographer
          head={head}
          camera={cameraProp}
          leftArm={leftArm}
          rightArm={rightArm}
          body={body}
          flashMaterial={flashMaterial}
        />
      </group>
    </RigidBody>
  );
}
