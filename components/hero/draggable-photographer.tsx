"use client";

import { useAnimations, useGLTF } from "@react-three/drei";
import { type ThreeEvent, useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

type Props = {
  reactionSignal: number;
  reducedMotion: boolean;
  modelPosition: [number, number, number];
  modelScale: number;
  onFlash: () => void;
  onInteraction: () => void;
  onDraggingChange: (dragging: boolean) => void;
  obstacles: NavigationObstacle[];
  navigationBounds: NavigationBounds;
};

export type NavigationBounds = {
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
};

export type NavigationObstacle = {
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
};

type ActorState = "idle" | "dragging" | "falling" | "landing" | "reaction";

const REACTIONS = ["TakePhoto", "Wave", "TakePhoto", "Surprised"] as const;
const FLOOR_Y = 0;
const CHARACTER_RADIUS = 0.72;
const TAKE_PHOTO_FLASH_MS = 2000;
const TAKE_PHOTO_DURATION_MS = 3250;

function prepareModel(root: THREE.Object3D) {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return root;
}

export function DraggablePhotographer({
  reactionSignal,
  reducedMotion,
  modelPosition,
  modelScale,
  onFlash,
  onInteraction,
  onDraggingChange,
  obstacles,
  navigationBounds,
}: Props) {
  const photographer = useGLTF("/models/hero/photographer.glb?v=6");
  const cameraAsset = useGLTF("/models/hero/camera.glb");
  const actor = useRef<THREE.Group>(null);
  const state = useRef<ActorState>("idle");
  const pointerId = useRef<number | null>(null);
  const pointerStart = useRef(new THREE.Vector2());
  const dragStartPosition = useRef(new THREE.Vector3());
  const depthStart = useRef(0);
  const target = useRef(new THREE.Vector3(0, FLOOR_Y, 0));
  const velocity = useRef(new THREE.Vector3());
  const ambientMode = useRef<"none" | "walk">("none");
  const ambientTarget = useRef(new THREE.Vector3());
  const ambientStep = useRef(0);
  const ambientWalkStartedAt = useRef(0);
  const nextAmbientAt = useRef(4.5);
  const lastElapsed = useRef(0);
  const reactionIndex = useRef(0);
  const reactionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const landingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentAction = useRef<THREE.AnimationAction | null>(null);
  const turningToCamera = useRef(false);
  const ambientSide = useRef(1);
  const lastSignal = useRef(reactionSignal);
  const [hovered, setHovered] = useState(false);

  const photographerScene = useMemo(
    () => prepareModel(clone(photographer.scene)),
    [photographer.scene],
  );
  const handCamera = useMemo(() => prepareModel(clone(cameraAsset.scene)), [cameraAsset.scene]);
  const cameraMount = useMemo(() => new THREE.Group(), []);
  const { actions } = useAnimations(photographer.animations, actor);

  const clampToIsland = useCallback((position: THREE.Vector3) => {
    const normalizedX = (position.x - navigationBounds.centerX) / navigationBounds.radiusX;
    const normalizedZ = (position.z - navigationBounds.centerZ) / navigationBounds.radiusZ;
    const distance = Math.hypot(normalizedX, normalizedZ);
    if (distance > 1) {
      position.x = navigationBounds.centerX + (normalizedX / distance) * navigationBounds.radiusX;
      position.z = navigationBounds.centerZ + (normalizedZ / distance) * navigationBounds.radiusZ;
    }
    return position;
  }, [navigationBounds]);

  const obstacleAt = useCallback((position: THREE.Vector3, respectHeight = true) => {
    return obstacles.find((obstacle) => {
      if (respectHeight && position.y > obstacle.topY + 0.5) return false;
      return position.x > obstacle.minX - CHARACTER_RADIUS
        && position.x < obstacle.maxX + CHARACTER_RADIUS
        && position.z > obstacle.minZ - CHARACTER_RADIUS
        && position.z < obstacle.maxZ + CHARACTER_RADIUS;
    });
  }, [obstacles]);

  const pushOutsideObstacle = useCallback((position: THREE.Vector3, respectHeight = true) => {
    let collision = obstacleAt(position, respectHeight);
    let guard = 0;
    while (collision && guard < obstacles.length + 1) {
      const minX = collision.minX - CHARACTER_RADIUS;
      const maxX = collision.maxX + CHARACTER_RADIUS;
      const minZ = collision.minZ - CHARACTER_RADIUS;
      const maxZ = collision.maxZ + CHARACTER_RADIUS;
      const exits = [
        { distance: Math.abs(position.x - minX), axis: "x" as const, value: minX },
        { distance: Math.abs(maxX - position.x), axis: "x" as const, value: maxX },
        { distance: Math.abs(position.z - minZ), axis: "z" as const, value: minZ },
        { distance: Math.abs(maxZ - position.z), axis: "z" as const, value: maxZ },
      ].sort((a, b) => a.distance - b.distance);
      position[exits[0].axis] = exits[0].value;
      collision = obstacleAt(position, respectHeight);
      guard += 1;
    }
    return position;
  }, [obstacleAt, obstacles.length]);

  const constrainMove = useCallback((from: THREE.Vector3, desired: THREE.Vector3) => {
    const delta = desired.clone().sub(from);
    const steps = THREE.MathUtils.clamp(Math.ceil(delta.length() / 0.35), 1, 48);
    const result = from.clone();
    const increment = delta.divideScalar(steps);
    for (let step = 0; step < steps; step += 1) {
      const candidate = result.clone().add(increment);
      clampToIsland(candidate);
      pushOutsideObstacle(candidate);
      clampToIsland(candidate);
      result.copy(candidate);
    }
    desired.copy(result);
    return desired;
  }, [clampToIsland, pushOutsideObstacle]);

  const clearTimers = useCallback(() => {
    if (reactionTimer.current) clearTimeout(reactionTimer.current);
    if (flashTimer.current) clearTimeout(flashTimer.current);
    if (landingTimer.current) clearTimeout(landingTimer.current);
  }, []);

  const playAction = useCallback((name: string, loop = false) => {
    const next = actions[name];
    if (!next) return;
    currentAction.current?.fadeOut(0.16);
    next
      .reset()
      .setEffectiveTimeScale(reducedMotion ? 1.35 : 1)
      .setEffectiveWeight(1)
      .setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = !loop;
    next.fadeIn(0.16).play();
    currentAction.current = next;
  }, [actions, reducedMotion]);

  const settleIdle = useCallback(() => {
    clearTimers();
    state.current = "idle";
    turningToCamera.current = false;
    ambientMode.current = "none";
    nextAmbientAt.current = lastElapsed.current + (reducedMotion ? 8 : 2.2);
    playAction("Idle", true);
  }, [clearTimers, playAction, reducedMotion]);

  const triggerReaction = useCallback(() => {
    if (state.current === "dragging" || state.current === "falling" || state.current === "landing") return;
    clearTimers();
    onInteraction();
    ambientMode.current = "none";
    nextAmbientAt.current = lastElapsed.current + 5;
    state.current = "reaction";
    const action = REACTIONS[reactionIndex.current % REACTIONS.length];
    reactionIndex.current += 1;
    turningToCamera.current = action === "TakePhoto";
    playAction(action);
    if (action === "TakePhoto") {
      flashTimer.current = setTimeout(onFlash, reducedMotion ? 1450 : TAKE_PHOTO_FLASH_MS);
    }
    reactionTimer.current = setTimeout(
      settleIdle,
      reducedMotion ? (action === "TakePhoto" ? 2450 : 520) : action === "TakePhoto" ? TAKE_PHOTO_DURATION_MS : 1450,
    );
  }, [clearTimers, onFlash, onInteraction, playAction, reducedMotion, settleIdle]);

  useEffect(() => {
    playAction("Idle", true);
    return clearTimers;
  }, [clearTimers, playAction]);

  useEffect(() => {
    if (lastSignal.current === reactionSignal) return;
    lastSignal.current = reactionSignal;
    triggerReaction();
  }, [reactionSignal, triggerReaction]);

  useEffect(() => {
    const attachment = photographerScene.getObjectByName("ATTACH_Camera_Hand")
      ?? photographerScene.getObjectByName("Camera.Hand");
    if (!attachment) return;

    handCamera.position.set(0, 0, 0);
    handCamera.quaternion.identity();
    handCamera.scale.setScalar(1);
    handCamera.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(handCamera);
    const center = box.getCenter(new THREE.Vector3());
    handCamera.position.copy(center).multiplyScalar(-1);

    cameraMount.clear();
    cameraMount.position.set(0, 0, 0);
    cameraMount.rotation.set(0, 0, 0);
    cameraMount.scale.setScalar(0.74);
    cameraMount.add(handCamera);

    photographerScene.updateMatrixWorld(true);
    const attachmentRotation = attachment.getWorldQuaternion(new THREE.Quaternion());
    cameraMount.quaternion.copy(attachmentRotation.invert());
    attachment.add(cameraMount);
    return () => {
      attachment.remove(cameraMount);
      cameraMount.remove(handCamera);
    };
  }, [cameraMount, handCamera, photographerScene]);

  useEffect(() => {
    document.body.style.cursor = hovered ? "grab" : "";
    return () => { document.body.style.cursor = ""; };
  }, [hovered]);

  const onPointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (state.current === "falling" || state.current === "landing") return;
    event.stopPropagation();
    clearTimers();
    onInteraction();
    pointerId.current = event.pointerId;
    pointerStart.current.set(event.clientX, event.clientY);
    depthStart.current = actor.current?.position.z ?? 0;
    if (actor.current) dragStartPosition.current.copy(actor.current.position);
    event.target.setPointerCapture(event.pointerId);
    ambientMode.current = "none";
    turningToCamera.current = false;
    velocity.current.set(0, 0, 0);
    state.current = "dragging";
    playAction("PickedUp");
    onDraggingChange(true);
  };

  const onPointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (state.current !== "dragging" || event.pointerId !== pointerId.current) return;
    event.stopPropagation();
    const dx = event.clientX - pointerStart.current.x;
    const dy = event.clientY - pointerStart.current.y;
    const start = dragStartPosition.current;

    target.current.x = start.x + dx * 0.052;
    if (event.shiftKey || event.altKey) {
      target.current.y = start.y;
      target.current.z = depthStart.current - dy * 0.05;
    } else {
      target.current.y = THREE.MathUtils.clamp(start.y - dy * 0.035, FLOOR_Y, 12);
      const depthSensitivity = event.pointerType === "touch" ? 0.035 : 0.014;
      target.current.z = depthStart.current + dx * 0.006 + dy * depthSensitivity;
    }
    clampToIsland(target.current);
    if (actor.current) constrainMove(actor.current.position, target.current);
  };

  const release = (event: ThreeEvent<PointerEvent>) => {
    if (state.current !== "dragging" || event.pointerId !== pointerId.current) return;
    event.stopPropagation();
    event.target.releasePointerCapture(event.pointerId);
    pointerId.current = null;
    onDraggingChange(false);

    const distance = pointerStart.current.distanceTo(new THREE.Vector2(event.clientX, event.clientY));
    if (distance < 7) {
      target.current.set(0, FLOOR_Y, 0);
      actor.current?.position.set(0, FLOOR_Y, 0);
      settleIdle();
      requestAnimationFrame(triggerReaction);
      return;
    }

    pushOutsideObstacle(target.current, false);
    clampToIsland(target.current);
    if (actor.current) {
      actor.current.position.x = target.current.x;
      actor.current.position.z = target.current.z;
    }
    state.current = "falling";
    velocity.current.y = Math.min(1.1, Math.max(-1.4, velocity.current.y));
    velocity.current.x = THREE.MathUtils.clamp(velocity.current.x, -5, 5);
    velocity.current.z = THREE.MathUtils.clamp(velocity.current.z, -4, 4);
  };

  const onWheel = (event: ThreeEvent<WheelEvent>) => {
    event.stopPropagation();
    const group = actor.current;
    if (!group) return;
    const wheelTarget = (state.current === "dragging" ? target.current : group.position).clone();
    wheelTarget.z = (state.current === "dragging" ? target.current.z : group.position.z)
      + event.deltaY * 0.012;
    clampToIsland(wheelTarget);
    pushOutsideObstacle(wheelTarget);
    target.current.copy(wheelTarget);
    if (state.current !== "dragging") group.position.copy(wheelTarget);
    onInteraction();
  };

  useFrame((frame, delta) => {
    const group = actor.current;
    if (!group) return;
    const dt = Math.min(delta, 0.034);
    const elapsed = frame.clock.elapsedTime;
    lastElapsed.current = elapsed;

    if (state.current === "dragging") {
      const previous = group.position.clone();
      group.position.lerp(target.current, reducedMotion ? 1 : 1 - Math.exp(-dt * 18));
      velocity.current.copy(group.position).sub(previous).divideScalar(Math.max(dt, 0.001));
      group.rotation.z = THREE.MathUtils.damp(group.rotation.z, THREE.MathUtils.clamp(-velocity.current.x * 0.018, -0.12, 0.12), 10, dt);
    } else if (state.current === "falling") {
      velocity.current.y -= 10.5 * dt;
      velocity.current.x *= Math.exp(-dt * 2.4);
      velocity.current.z *= Math.exp(-dt * 2.4);
      const fallingTarget = group.position.clone().addScaledVector(velocity.current, dt);
      constrainMove(group.position, fallingTarget);
      group.position.copy(fallingTarget);
      group.rotation.z = THREE.MathUtils.damp(group.rotation.z, 0, 8, dt);
      if (group.position.y <= FLOOR_Y) {
        group.position.y = FLOOR_Y;
        velocity.current.set(0, 0, 0);
        state.current = "landing";
        playAction("Land");
        landingTimer.current = setTimeout(settleIdle, reducedMotion ? 180 : 720);
      }
    } else if (state.current === "idle") {
      group.rotation.z = THREE.MathUtils.damp(group.rotation.z, 0, 6, dt);
      if (!reducedMotion && ambientMode.current === "walk") {
        const toTarget = ambientTarget.current.clone().sub(group.position);
        toTarget.y = 0;
        const distance = toTarget.length();
        if (distance > 0.12 && elapsed - ambientWalkStartedAt.current < 5.5) {
          const direction = toTarget.normalize();
          const stride = Math.min(distance, dt * 2.15);
          const forward = group.position.clone().addScaledVector(direction, stride);
          if (obstacleAt(forward)) {
            const side = new THREE.Vector3(-direction.z, 0, direction.x).multiplyScalar(ambientSide.current);
            const detour = group.position.clone().addScaledVector(side, stride);
            if (obstacleAt(detour)) {
              ambientSide.current *= -1;
              detour.copy(group.position).addScaledVector(side.multiplyScalar(-1), stride);
            }
            constrainMove(group.position, detour);
            group.position.copy(detour);
          } else {
            constrainMove(group.position, forward);
            group.position.copy(forward);
          }
          group.position.y = FLOOR_Y + Math.abs(Math.sin(elapsed * 7.5)) * 0.035;
          const desiredRotation = Math.atan2(direction.x, direction.z);
          group.rotation.y = THREE.MathUtils.damp(group.rotation.y, desiredRotation, 7, dt);
        } else {
          if (distance <= 0.12) group.position.copy(ambientTarget.current);
          ambientMode.current = "none";
          state.current = "reaction";
          turningToCamera.current = true;
          playAction("TakePhoto");
          flashTimer.current = setTimeout(onFlash, TAKE_PHOTO_FLASH_MS);
          reactionTimer.current = setTimeout(settleIdle, TAKE_PHOTO_DURATION_MS);
        }
      } else if (!reducedMotion && ambientMode.current === "none" && elapsed >= nextAmbientAt.current) {
        const step = ambientStep.current++;
        const destinations = [
          new THREE.Vector3(
            navigationBounds.centerX - navigationBounds.radiusX * 0.62,
            FLOOR_Y,
            navigationBounds.centerZ - navigationBounds.radiusZ * 0.2,
          ),
          new THREE.Vector3(
            navigationBounds.centerX + navigationBounds.radiusX * 0.58,
            FLOOR_Y,
            navigationBounds.centerZ + navigationBounds.radiusZ * 0.22,
          ),
          new THREE.Vector3(
            navigationBounds.centerX + navigationBounds.radiusX * 0.12,
            FLOOR_Y,
            navigationBounds.centerZ - navigationBounds.radiusZ * 0.62,
          ),
          new THREE.Vector3(
            navigationBounds.centerX - navigationBounds.radiusX * 0.34,
            FLOOR_Y,
            navigationBounds.centerZ + navigationBounds.radiusZ * 0.58,
          ),
        ];
        ambientTarget.current.copy(destinations[step % destinations.length]);
        clampToIsland(ambientTarget.current);
        pushOutsideObstacle(ambientTarget.current, false);
        ambientSide.current = step % 2 === 0 ? 1 : -1;
        ambientWalkStartedAt.current = elapsed;
        ambientMode.current = "walk";
        playAction("Walk", true);
      }
    } else if (state.current === "reaction" && turningToCamera.current) {
      group.rotation.y = THREE.MathUtils.damp(
        group.rotation.y,
        0,
        reducedMotion ? 18 : 6.5,
        dt,
      );
      group.rotation.z = THREE.MathUtils.damp(group.rotation.z, 0, 8, dt);
    }

  });

  return (
    <group position={modelPosition} scale={modelScale}>
      <group
        ref={actor}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={release}
        onPointerCancel={release}
        onWheel={onWheel}
        onPointerOver={(event) => { event.stopPropagation(); setHovered(true); }}
        onPointerOut={() => setHovered(false)}
      >
        <primitive object={photographerScene} />
      </group>
    </group>
  );
}
