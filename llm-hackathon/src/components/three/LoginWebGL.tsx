import { Canvas, useFrame } from '@react-three/fiber'
import { Float, Sparkles, Stars } from '@react-three/drei'
import { Suspense, useRef } from 'react'
import type { Group } from 'three'

function RotatingCluster() {
  const group = useRef<Group>(null)
  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    g.rotation.y += dt * 0.11
    g.rotation.x = Math.sin(performance.now() * 0.0004) * 0.15
  })
  return (
    <group ref={group}>
      <Float speed={2} rotationIntensity={0.55} floatIntensity={0.85}>
        <mesh>
          <icosahedronGeometry args={[1.15, 1]} />
          <meshStandardMaterial
            color="#0ea5e9"
            emissive="#075985"
            emissiveIntensity={0.45}
            wireframe
          />
        </mesh>
      </Float>
      <Float speed={1.4} rotationIntensity={0.45} floatIntensity={0.55}>
        <mesh position={[2.1, 0.4, -1.2]} rotation={[0.5, 0.9, 0]}>
          <torusKnotGeometry args={[0.48, 0.13, 96, 12]} />
          <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.35} />
        </mesh>
      </Float>
      <Float speed={1.1} rotationIntensity={0.35} floatIntensity={0.4}>
        <mesh position={[-1.8, -0.6, 0.5]}>
          <octahedronGeometry args={[0.55, 0]} />
          <meshStandardMaterial color="#6366f1" emissive="#312e81" emissiveIntensity={0.25} />
        </mesh>
      </Float>
    </group>
  )
}

export function LoginWebGL() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0">
      <Canvas
        camera={{ position: [0, 0, 6.2], fov: 42 }}
        dpr={[1, 1.75]}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
        }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.4} />
          <pointLight position={[8, 6, 8]} intensity={1.15} color="#38bdf8" />
          <pointLight position={[-7, -4, -5]} intensity={0.65} color="#a78bfa" />
          <directionalLight position={[0, 8, 4]} intensity={0.35} color="#f8fafc" />
          <RotatingCluster />
          <Stars radius={70} depth={40} count={1000} factor={2.8} saturation={0} fade speed={0.35} />
          <Sparkles count={70} scale={9} size={2.8} speed={0.22} opacity={0.42} color="#38bdf8" />
        </Suspense>
      </Canvas>
    </div>
  )
}
