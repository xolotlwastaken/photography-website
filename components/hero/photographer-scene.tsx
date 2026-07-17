"use client";

import { useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useMemo, useRef } from "react";
import * as THREE from "three";
import {
  DraggablePhotographer,
  type NavigationBounds,
  type NavigationObstacle,
} from "./draggable-photographer";
import type { TimeOfDay } from "./time-of-day";

type PhotographerSceneProps = {
  reactionSignal: number;
  flashSignal: number;
  reducedMotion: boolean;
  onFlash: () => void;
  onInteraction: () => void;
  onDraggingChange: (dragging: boolean) => void;
  timeOfDay: TimeOfDay;
};

const TIME_LIGHTING: Record<TimeOfDay, {
  fog: string;
  exposure: number;
  ambientColor: string;
  ambientIntensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  sunsetIntensity: number;
  practicalIntensity: number;
}> = {
  morning: {
    fog: "#8fa9a8", exposure: 0.88,
    ambientColor: "#bfd3d3", ambientIntensity: 0.72,
    keyColor: "#f7dfaa", keyIntensity: 5.1, keyPosition: [-8, 11, 5],
    fillColor: "#82aeb9", fillIntensity: 1.05, sunsetIntensity: 1.2, practicalIntensity: 0,
  },
  afternoon: {
    fog: "#829496", exposure: 0.98,
    ambientColor: "#afc6c8", ambientIntensity: 0.9,
    keyColor: "#ffd190", keyIntensity: 7.2, keyPosition: [7, 9, 1],
    fillColor: "#7fa5b1", fillIntensity: 1.55, sunsetIntensity: 14, practicalIntensity: 1.5,
  },
  evening: {
    fog: "#0a151c", exposure: 0.82,
    ambientColor: "#6d7f88", ambientIntensity: 0.42,
    keyColor: "#ffb66e", keyIntensity: 6.8, keyPosition: [9, 7, -2],
    fillColor: "#7b98a8", fillIntensity: 1.15, sunsetIntensity: 34, practicalIntensity: 5,
  },
  night: {
    fog: "#06101c", exposure: 0.64,
    ambientColor: "#233958", ambientIntensity: 0.28,
    keyColor: "#9dc6ff", keyIntensity: 2.7, keyPosition: [-7, 10, 5],
    fillColor: "#36577a", fillIntensity: 0.7, sunsetIntensity: 2, practicalIntensity: 20,
  },
};

const WORLD_ROOT: [number, number, number] = [-3, -1.2, -0.45];
const WORLD_SCALE = 1.55;
const PHOTOGRAPHER_ROOT: [number, number, number] = [-1.88, -0.82, -0.1];
const PHOTOGRAPHER_SCALE = 0.38;

const OBSTACLE_GROUPS = [
  { name: "house", nodes: ["ISL_Cabin_Base", "ISL_Cabin_Door", "ISL_Cabin_Roof", "ISL_Cabin_Roof_Ridge"] },
  { name: "ridge", nodes: ["ISL_Ridge_Left", "ISL_Ridge_Main", "ISL_Ridge_Right"] },
  ...Array.from({ length: 6 }, (_, index) => ({
    name: `grass-mound-${index + 1}`,
    nodes: [`ISL_GrassMound_${index + 1}`],
  })),
  { name: "utility-pole-1", nodes: ["ISL_UtilityPole_1"] },
  { name: "utility-pole-2", nodes: ["ISL_UtilityPole_2"] },
  { name: "utility-pole-3", nodes: ["ISL_UtilityPole_3"] },
  { name: "tree", nodes: ["PROP_Tree_Trunk"] },
  { name: "rocks", nodes: ["PROP_Rock_01", "PROP_Rock_02", "PROP_Rock_03"] },
  { name: "portfolio-frame", nodes: ["PROP_Portfolio_Frame", "PROP_Frame_Inset"] },
  { name: "tripod-camera", nodes: ["PHOTO_Tripod_Leg_A", "PHOTO_Tripod_Leg_B", "PHOTO_Tripod_Leg_C", "PHOTO_Tripod_Column"] },
  { name: "light-station", nodes: ["PHOTO_LightStand_Pole", "PHOTO_LightStand_Foot_A", "PHOTO_LightStand_Foot_B", "PHOTO_LightStand_Foot_C"] },
  { name: "hard-cases", nodes: ["PHOTO_HardCase_Large", "PHOTO_HardCase_Small"] },
  { name: "lens-station", nodes: ["PHOTO_LensCrate"] },
  { name: "field-kit", nodes: ["PHOTO_FieldBag", "PHOTO_RolledReflector"] },
  { name: "backup-camera", nodes: ["PHOTO_BackupCrate"] },
];

function toActorCoordinate(value: number, axis: 0 | 1 | 2) {
  return (WORLD_ROOT[axis] + value * WORLD_SCALE - PHOTOGRAPHER_ROOT[axis]) / PHOTOGRAPHER_SCALE;
}

function buildNavigationObstacles(island: THREE.Object3D, props: THREE.Object3D) {
  island.updateMatrixWorld(true);
  props.updateMatrixWorld(true);
  return OBSTACLE_GROUPS.flatMap<NavigationObstacle>((group) => {
    const objects = group.nodes
      .map((name) => island.getObjectByName(name) ?? props.getObjectByName(name))
      .filter((object): object is THREE.Object3D => Boolean(object));
    if (objects.length === 0) return [];

    const bounds = new THREE.Box3();
    objects.forEach((object) => bounds.union(new THREE.Box3().setFromObject(object)));
    return [{
      name: group.name,
      minX: toActorCoordinate(bounds.min.x, 0),
      maxX: toActorCoordinate(bounds.max.x, 0),
      minZ: toActorCoordinate(bounds.min.z, 2),
      maxZ: toActorCoordinate(bounds.max.z, 2),
      topY: toActorCoordinate(bounds.max.y, 1),
    }];
  });
}

function buildNavigationBounds(island: THREE.Object3D): NavigationBounds {
  island.updateMatrixWorld(true);
  const plateau = island.getObjectByName("ISL_Grass_Plateau");
  if (!plateau) return { centerX: 0, centerZ: 0, radiusX: 24, radiusZ: 15 };

  const bounds = new THREE.Box3().setFromObject(plateau);
  const minX = toActorCoordinate(bounds.min.x, 0);
  const maxX = toActorCoordinate(bounds.max.x, 0);
  const minZ = toActorCoordinate(bounds.min.z, 2);
  const maxZ = toActorCoordinate(bounds.max.z, 2);
  return {
    centerX: (minX + maxX) / 2,
    centerZ: (minZ + maxZ) / 2,
    radiusX: (maxX - minX) * 0.46,
    radiusZ: (maxZ - minZ) * 0.46,
  };
}

function prepareAsset(root: THREE.Object3D) {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.frustumCulled = true;
    }
  });
  return root;
}

const CLOUD_BANKS = [
  { position: [-13, 1.2, -4] as const, scale: 0.85, speed: 0.62, phase: 0 },
  { position: [-5, -0.35, -8] as const, scale: 1.25, speed: 0.38, phase: 2.1 },
  { position: [6, 2.15, -11] as const, scale: 1.55, speed: 0.24, phase: 4.4 },
];

function MovingClouds({ source, reducedMotion }: { source: THREE.Object3D; reducedMotion: boolean }) {
  const refs = useRef<Array<THREE.Group | null>>([]);
  const banks = useMemo(() => CLOUD_BANKS.map((config) => {
    const object = prepareAsset(source.clone(true));
    const materials: THREE.Material[] = [];
    object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const originals = Array.isArray(child.material) ? child.material : [child.material];
      const clones = originals.map((material) => {
        const cloned = material.clone();
        cloned.transparent = true;
        cloned.depthWrite = false;
        materials.push(cloned);
        return cloned;
      });
      child.material = Array.isArray(child.material) ? clones : clones[0];
    });
    return { ...config, object, materials };
  }), [source]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const elapsed = state.clock.elapsedTime;
    banks.forEach((bank, index) => {
      const group = refs.current[index];
      if (!group) return;
      group.position.x += bank.speed * Math.min(delta, 0.05);
      if (group.position.x > 14) group.position.x = -14;
      group.position.y = bank.position[1] + Math.sin(elapsed * 0.28 + bank.phase) * 0.35;
      group.position.z = bank.position[2] + Math.sin(elapsed * 0.12 + bank.phase) * 0.55;
      const edgeFade = THREE.MathUtils.smoothstep(14 - Math.abs(group.position.x), 0, 3.5);
      bank.materials.forEach((material) => {
        material.opacity = 0.82 * edgeFade;
      });
    });
  });

  return banks.map((bank, index) => (
    <group
      key={bank.phase}
      ref={(node) => { refs.current[index] = node; }}
      position={bank.position}
      scale={bank.scale}
    >
      <primitive object={bank.object} />
    </group>
  ));
}

function WorldAssets({ reducedMotion }: { reducedMotion: boolean }) {
  const island = useGLTF("/models/hero/floating-island.glb?v=4");
  const clouds = useGLTF("/models/hero/clouds.glb");
  const props = useGLTF("/models/hero/props.glb?v=3");

  const islandScene = useMemo(() => prepareAsset(island.scene.clone(true)), [island.scene]);
  const propScene = useMemo(() => prepareAsset(props.scene.clone(true)), [props.scene]);

  return (
    <group position={WORLD_ROOT} scale={WORLD_SCALE}>
      <primitive object={islandScene} />
      <primitive object={propScene} />
      <MovingClouds source={clouds.scene} reducedMotion={reducedMotion} />
    </group>
  );
}

function TimeAtmosphere({ timeOfDay }: { timeOfDay: TimeOfDay }) {
  const { scene, gl } = useThree();
  const target = TIME_LIGHTING[timeOfDay];
  const fogColor = useMemo(() => new THREE.Color(target.fog), [target.fog]);

  useFrame((_, delta) => {
    const blend = 1 - Math.exp(-delta * 2.4);
    if (scene.fog instanceof THREE.Fog) scene.fog.color.lerp(fogColor, blend);
    gl.toneMappingExposure = THREE.MathUtils.damp(gl.toneMappingExposure, target.exposure, 2.4, delta);
  });

  return null;
}

function EditorialLighting({
  flashSignal,
  reducedMotion,
  timeOfDay,
}: {
  flashSignal: number;
  reducedMotion: boolean;
  timeOfDay: TimeOfDay;
}) {
  const rig = useRef<THREE.Group>(null);
  const flash = useRef<THREE.PointLight>(null);
  const ambient = useRef<THREE.AmbientLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const sunset = useRef<THREE.PointLight>(null);
  const cabinPractical = useRef<THREE.PointLight>(null);
  const equipmentPractical = useRef<THREE.PointLight>(null);
  const flashAt = useRef(-10);
  const seenSignal = useRef(flashSignal);
  const { pointer } = useThree();
  const target = TIME_LIGHTING[timeOfDay];
  const targetColors = useMemo(() => ({
    ambient: new THREE.Color(target.ambientColor),
    key: new THREE.Color(target.keyColor),
    fill: new THREE.Color(target.fillColor),
  }), [target.ambientColor, target.fillColor, target.keyColor]);
  const keyPosition = useMemo(() => new THREE.Vector3(...target.keyPosition), [target.keyPosition]);

  useFrame((state, delta) => {
    if (seenSignal.current !== flashSignal) {
      seenSignal.current = flashSignal;
      flashAt.current = state.clock.elapsedTime;
    }

    if (rig.current && !reducedMotion) {
      rig.current.rotation.y = THREE.MathUtils.damp(rig.current.rotation.y, pointer.x * 0.018, 3, delta);
      rig.current.rotation.x = THREE.MathUtils.damp(rig.current.rotation.x, -pointer.y * 0.008, 3, delta);
    }

    if (ambient.current) {
      ambient.current.intensity = THREE.MathUtils.damp(ambient.current.intensity, target.ambientIntensity, 2.6, delta);
      ambient.current.color.lerp(targetColors.ambient, 1 - Math.exp(-delta * 2.6));
    }
    if (key.current) {
      key.current.intensity = THREE.MathUtils.damp(key.current.intensity, target.keyIntensity, 2.6, delta);
      key.current.color.lerp(targetColors.key, 1 - Math.exp(-delta * 2.6));
      key.current.position.lerp(keyPosition, 1 - Math.exp(-delta * 2.1));
    }
    if (fill.current) {
      fill.current.intensity = THREE.MathUtils.damp(fill.current.intensity, target.fillIntensity, 2.6, delta);
      fill.current.color.lerp(targetColors.fill, 1 - Math.exp(-delta * 2.6));
    }
    if (sunset.current) {
      sunset.current.intensity = THREE.MathUtils.damp(sunset.current.intensity, target.sunsetIntensity, 2.6, delta);
    }
    for (const practical of [cabinPractical.current, equipmentPractical.current]) {
      if (practical) {
        practical.intensity = THREE.MathUtils.damp(practical.intensity, target.practicalIntensity, 2.8, delta);
      }
    }

    if (flash.current) {
      const elapsed = state.clock.elapsedTime - flashAt.current;
      flash.current.intensity = elapsed >= 0 && elapsed < 0.14 ? 16 * (1 - elapsed / 0.14) : 0;
    }
  });

  return (
    <group ref={rig}>
      <ambientLight ref={ambient} intensity={target.ambientIntensity} color={target.ambientColor} />
      <directionalLight
        ref={key}
        castShadow
        position={target.keyPosition}
        intensity={target.keyIntensity}
        color={target.keyColor}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00025}
      />
      <directionalLight ref={fill} position={[-7, 5, 6]} intensity={target.fillIntensity} color={target.fillColor} />
      <pointLight ref={sunset} position={[8, 1, -5]} intensity={target.sunsetIntensity} distance={24} color="#e67f3f" />
      <pointLight position={[-7, 2, 3]} intensity={7} distance={18} color="#234457" />
      <pointLight
        ref={cabinPractical}
        position={[-6.5, 1.1, -1.3]}
        intensity={target.practicalIntensity}
        distance={8}
        decay={2}
        color="#ffb05f"
      />
      <pointLight
        ref={equipmentPractical}
        position={[-4.6, 2.7, -4]}
        intensity={target.practicalIntensity}
        distance={9}
        decay={2}
        color="#ffe2ad"
      />
      <pointLight ref={flash} position={[0.45, 0.85, 1.2]} distance={5} color="#fff4d8" intensity={0} />
    </group>
  );
}

function FloatingWorld(props: PhotographerSceneProps) {
  const world = useRef<THREE.Group>(null);
  const { pointer } = useThree();
  const island = useGLTF("/models/hero/floating-island.glb?v=4");
  const environmentProps = useGLTF("/models/hero/props.glb?v=3");
  const obstacles = useMemo(
    () => buildNavigationObstacles(island.scene, environmentProps.scene),
    [environmentProps.scene, island.scene],
  );
  const navigationBounds = useMemo(() => buildNavigationBounds(island.scene), [island.scene]);

  useFrame((_, delta) => {
    if (!world.current || props.reducedMotion) return;
    world.current.rotation.y = THREE.MathUtils.damp(world.current.rotation.y, pointer.x * 0.025, 3, delta);
    world.current.rotation.x = THREE.MathUtils.damp(world.current.rotation.x, -pointer.y * 0.012, 3, delta);
  });

  return (
    <group ref={world}>
      <WorldAssets reducedMotion={props.reducedMotion} />
      <DraggablePhotographer
        reactionSignal={props.reactionSignal}
        reducedMotion={props.reducedMotion}
        modelPosition={PHOTOGRAPHER_ROOT}
        modelScale={PHOTOGRAPHER_SCALE}
        onFlash={props.onFlash}
        onInteraction={props.onInteraction}
        onDraggingChange={props.onDraggingChange}
        obstacles={obstacles}
        navigationBounds={navigationBounds}
      />
    </group>
  );
}

export default function PhotographerScene(props: PhotographerSceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, typeof window !== "undefined" && window.innerWidth < 640 ? 1.25 : 1.65]}
      camera={{ position: [3.8, 8.4, 18], fov: 38, near: 0.1, far: 70 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      aria-label="Interactive low-poly floating island with a draggable photographer"
      role="img"
      onCreated={({ gl, camera }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.82;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        gl.setClearColor(0x000000, 0);
        camera.lookAt(2, 1.35, 0);
        camera.rotateZ(-0.045);
      }}
    >
      <fog attach="fog" args={["#0a151c", 14, 30]} />
      <Suspense fallback={null}>
        <TimeAtmosphere timeOfDay={props.timeOfDay} />
        <EditorialLighting
          flashSignal={props.flashSignal}
          reducedMotion={props.reducedMotion}
          timeOfDay={props.timeOfDay}
        />
        <FloatingWorld {...props} />
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload("/models/hero/photographer.glb?v=6");
useGLTF.preload("/models/hero/camera.glb");
useGLTF.preload("/models/hero/floating-island.glb?v=4");
useGLTF.preload("/models/hero/clouds.glb");
useGLTF.preload("/models/hero/props.glb?v=3");
