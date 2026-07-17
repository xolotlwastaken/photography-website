"use client";

import { Float } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { CuboidCollider, Physics, RigidBody } from "@react-three/rapier";
import { Suspense, useRef } from "react";
import * as THREE from "three";
import { DraggablePhotographer } from "./draggable-photographer";

type PhotographerSceneProps = {
  reactionSignal: number;
  flashSignal: number;
  reducedMotion: boolean;
  onFlash: () => void;
  onInteraction: () => void;
  onReact: () => void;
  onDraggingChange: (dragging: boolean) => void;
};

const cloudPuffs = [
  [-2.2, 0.1, 0, 1.2], [-1.2, 0.35, 0.1, 1.55], [0, 0.15, 0, 1.8],
  [1.3, 0.42, 0.1, 1.45], [2.5, 0.05, 0, 1.15], [0.7, -0.3, 0.2, 1.5],
] as const;

function CloudBank({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      {cloudPuffs.map(([x, y, z, size], index) => (
        <mesh key={index} position={[x, y, z]} scale={[size * 1.25, size, size * 0.7]}>
          <icosahedronGeometry args={[1, 3]} />
          <meshStandardMaterial color="#d0aa83" roughness={1} emissive="#b36e3e" emissiveIntensity={0.08} />
        </mesh>
      ))}
    </group>
  );
}

function Rock({ position, scale, rotation = 0 }: { position: [number, number, number]; scale: [number, number, number]; rotation?: number }) {
  return (
    <mesh castShadow receiveShadow position={position} scale={scale} rotation={[0.1, rotation, -0.08]}>
      <dodecahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color="#5b493c" roughness={1} />
    </mesh>
  );
}

function FloatingWorld({ flashSignal, reducedMotion }: { flashSignal: number; reducedMotion: boolean }) {
  const rig = useRef<THREE.Group>(null);
  const flash = useRef<THREE.PointLight>(null);
  const { pointer } = useThree();
  const flashAt = useRef(0);
  const seenSignal = useRef(flashSignal);

  useFrame((state, delta) => {
    if (seenSignal.current !== flashSignal) {
      seenSignal.current = flashSignal;
      flashAt.current = state.clock.elapsedTime;
    }
    if (rig.current && !reducedMotion) {
      rig.current.rotation.y = THREE.MathUtils.damp(rig.current.rotation.y, pointer.x * 0.025, 3, delta);
      rig.current.rotation.x = THREE.MathUtils.damp(rig.current.rotation.x, -pointer.y * 0.012, 3, delta);
    }
    if (flash.current) {
      const elapsed = state.clock.elapsedTime - flashAt.current;
      flash.current.intensity = elapsed >= 0 && elapsed < 0.14 ? 18 * (1 - elapsed / 0.14) : 0;
    }
  });

  return (
    <group ref={rig}>
      <color attach="background" args={["#121b22"]} />
      <fog attach="fog" args={["#172027", 13, 27]} />
      <ambientLight intensity={0.72} color="#788b91" />
      <directionalLight castShadow position={[7, 9, 5]} intensity={5.5} color="#ffc47f" shadow-mapSize={[1024, 1024]} />
      <pointLight position={[8, 3, -5]} intensity={28} distance={22} color="#ee8c4b" />
      <pointLight ref={flash} position={[0.65, 2.2, 2]} distance={8} color="#fff2cb" intensity={0} />

      <mesh position={[0, 3, -15]}>
        <planeGeometry args={[38, 22]} />
        <shaderMaterial
          depthWrite={false}
          uniforms={{}}
          vertexShader={`varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`}
          fragmentShader={`varying vec2 vUv; void main(){ vec3 top=vec3(.035,.07,.095); vec3 bottom=vec3(.24,.20,.18); float glow=smoothstep(.75,.15,distance(vUv,vec2(.78,.42))); gl_FragColor=vec4(mix(bottom,top,vUv.y)+vec3(.22,.10,.035)*glow,1.); }`}
        />
      </mesh>

      <Float speed={reducedMotion ? 0 : 0.22} rotationIntensity={0.015} floatIntensity={0.12}>
        <CloudBank position={[-10, 1.6, -11]} scale={1.35} />
        <CloudBank position={[9.5, 2.1, -12]} scale={1.7} />
        <CloudBank position={[1, -3.8, -9]} scale={2.1} />
      </Float>

      <group position={[0, -0.48, 0]} rotation={[0, -0.08, 0]}>
        <mesh castShadow receiveShadow scale={[1, 0.9, 0.88]}>
          <cylinderGeometry args={[4.9, 3.15, 1.7, 11, 2]} />
          <meshStandardMaterial color="#3b3029" roughness={1} flatShading />
        </mesh>
        <mesh castShadow receiveShadow position={[0, 0.96, 0]} scale={[1, 0.72, 0.88]}>
          <cylinderGeometry args={[4.82, 4.48, 0.44, 12, 1]} />
          <meshStandardMaterial color="#45502d" roughness={1} flatShading />
        </mesh>

        <Rock position={[-1.8, 1.45, -1.1]} scale={[1.05, 0.7, 0.8]} rotation={0.2} />
        <Rock position={[-2.65, 1.2, -0.7]} scale={[0.55, 0.4, 0.5]} rotation={1.1} />
        <Rock position={[3.25, 1.15, -0.65]} scale={[0.62, 0.38, 0.48]} rotation={0.5} />

        <group position={[-3.15, 1.34, 0.55]} rotation={[0, 0.28, 0]}>
          <mesh castShadow position={[0, 0.55, 0]}>
            <boxGeometry args={[1.2, 1.1, 1.05]} />
            <meshStandardMaterial color="#211d19" roughness={1} />
          </mesh>
          <mesh castShadow position={[0, 1.18, 0]} rotation={[0, 0, Math.PI / 4]} scale={[0.92, 0.92, 1.12]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial color="#171513" roughness={1} />
          </mesh>
          <mesh position={[0.61, 0.58, 0.1]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.36, 0.48]} />
            <meshStandardMaterial color="#d99654" emissive="#d17e3f" emissiveIntensity={1.3} />
          </mesh>
        </group>

        {([[-4, 1.35, -1.1], [-2.8, 1.45, -1.35], [2.55, 1.35, -1.55]] as const).map((p, i) => (
          <group key={i} position={p}>
            <mesh castShadow position={[0, 0.75, 0]}><cylinderGeometry args={[0.055, 0.08, 1.5, 7]} /><meshStandardMaterial color="#26201b" /></mesh>
            <mesh castShadow position={[0, 1.52, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.64, 6]} /><meshStandardMaterial color="#26201b" /></mesh>
          </group>
        ))}
      </group>

      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[4.25, 0.16, 3.5]} position={[0, 0.48, 0]} friction={1.2} />
      </RigidBody>
    </group>
  );
}

export default function PhotographerScene({
  reactionSignal,
  flashSignal,
  reducedMotion,
  onFlash,
  onInteraction,
  onReact,
  onDraggingChange,
}: PhotographerSceneProps) {
  return (
    <Canvas
      shadows
      dpr={[1, typeof window !== "undefined" && window.innerWidth < 640 ? 1.25 : 1.65]}
      camera={{ position: [0, 3.4, 12.8], fov: 38, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      aria-label="Interactive floating island with a draggable photographer"
      role="img"
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.92;
        gl.outputColorSpace = THREE.SRGBColorSpace;
      }}
    >
      <Suspense fallback={null}>
        <Physics gravity={[0, -12, 0]} timeStep="vary">
          <FloatingWorld flashSignal={flashSignal} reducedMotion={reducedMotion} />
          <DraggablePhotographer
            reactionSignal={reactionSignal}
            reducedMotion={reducedMotion}
            onFlash={onFlash}
            onInteraction={onInteraction}
            onReact={onReact}
            onDraggingChange={onDraggingChange}
          />
        </Physics>
      </Suspense>
    </Canvas>
  );
}
