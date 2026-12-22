import { Component, Suspense, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { Bounds, Center, Environment, useAnimations, useGLTF } from "@react-three/drei";
import type { Group } from "three";

function VeraModel() {
  const gltf = useGLTF("/models/vera-avatar.glb");
  const { actions } = useAnimations(gltf.animations, gltf.scene as Group);

  useEffect(() => {
    const firstAnimation = Object.values(actions)[0];
    firstAnimation?.reset().fadeIn(0.35).play();
    return () => {
      firstAnimation?.fadeOut(0.2);
    };
  }, [actions]);

  return (
    <Bounds fit clip observe margin={1.25}>
      <Center>
        <primitive object={gltf.scene} />
      </Center>
    </Bounds>
  );
}

class ModelErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

export default function Avatar3D() {
  const [modelAvailable, setModelAvailable] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/models/vera-avatar.glb", {
      method: "HEAD",
      signal: controller.signal
    })
      .then(response => setModelAvailable(response.ok))
      .catch(() => setModelAvailable(false));

    return () => controller.abort();
  }, []);

  if (!modelAvailable) return null;

  return (
    <ModelErrorBoundary>
      <div className="avatar-3d-canvas" aria-label="VERA 3D avatar preview">
        <Canvas camera={{ position: [0, 1.1, 3.8], fov: 34 }} dpr={[1, 1.7]}>
          <ambientLight intensity={1.4} />
          <directionalLight position={[3, 5, 4]} intensity={2.1} />
          <directionalLight position={[-3, 2, -2]} intensity={1.1} color="#c28aff" />
          <Suspense fallback={null}>
            <VeraModel />
            <Environment preset="studio" />
          </Suspense>
        </Canvas>
      </div>
    </ModelErrorBoundary>
  );
}
