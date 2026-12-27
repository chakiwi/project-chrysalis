import { Component, ReactNode, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { TestGymScene } from './components/world/TestGymScene';
import { DebugHudAndHotbar } from './components/ui/DebugHudAndHotbar';
import { InspectModal } from './components/ui/InspectModal';
import { RadioModal } from './components/ui/RadioModal';

class SceneErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950 p-6 text-zinc-100">
          <div className="max-w-lg rounded-xl border border-red-500/40 bg-zinc-900 p-5">
            <h2 className="text-sm font-bold text-red-400">Lỗi khởi tạo khung cảnh 3D</h2>
            <pre className="mt-2 whitespace-pre-wrap font-mono text-xs text-zinc-300">
              {this.state.error.message}
            </pre>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function App() {
  return (
    <SceneErrorBoundary>
      <div className="relative h-screen w-screen overflow-hidden bg-zinc-900">
        <Canvas
          shadows="soft"
          dpr={[1, 1.25]}
          camera={{ fov: 68, near: 0.1, far: 75, position: [0, 2, 6] }}
          gl={{
            antialias: true,
            powerPreference: 'default',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.1,
          }}
        >
          <color attach="background" args={['#949ea8']} />
          <Suspense fallback={null}>
            <TestGymScene />
          </Suspense>
        </Canvas>

        <DebugHudAndHotbar />
        <InspectModal />
        <RadioModal />
      </div>
    </SceneErrorBoundary>
  );
}

export default App;
