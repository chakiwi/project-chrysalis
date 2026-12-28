import { Component, ReactNode, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { TestGymScene } from './components/world/TestGymScene';
import { GroceryStoreScene } from './components/world/buildings/GroceryStore';
import { HardwareStoreScene } from './components/world/buildings/HardwareStore';
import { PharmacyStoreScene } from './components/world/buildings/PharmacyStore';
import { MiniMartScene } from './components/world/buildings/MiniMart';
import { ChestModal } from './components/ui/ChestModal';
import { DebugHudAndHotbar } from './components/ui/DebugHudAndHotbar';
import { InspectModal } from './components/ui/InspectModal';
import { RadioModal } from './components/ui/RadioModal';
import { useGameStore } from './store/useGameStore';
import { useSceneLootStore } from './store/useSceneLootStore';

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

function ActiveWorldScene() {
  const activeScene = useSceneLootStore((s) => s.activeScene);
  switch (activeScene) {
    case 'test_gym':
      return <TestGymScene key="test_gym" />;
    case 'hardware_store':
      return <HardwareStoreScene key="hardware_store" />;
    case 'pharmacy_store':
      return <PharmacyStoreScene key="pharmacy_store" />;
    case 'mini_mart':
      return <MiniMartScene key="mini_mart" />;
    case 'grocery_store':
    default:
      return <GroceryStoreScene key="grocery_store" />;
  }
}

export function App() {
  const chestOpenId = useGameStore((s) => s.chestOpenId);

  return (
    <SceneErrorBoundary>
      <div className="relative h-screen w-screen overflow-hidden bg-zinc-900">
        <Canvas
          shadows="soft"
          dpr={[1, 1.25]}
          camera={{ fov: 68, near: 0.1, far: 80, position: [0, 2, 10] }}
          gl={{
            antialias: true,
            powerPreference: 'default',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.1,
          }}
        >
          <color attach="background" args={['#949ea8']} />
          <Suspense fallback={null}>
            <ActiveWorldScene />
          </Suspense>
        </Canvas>

        <DebugHudAndHotbar />
        <InspectModal />
        <RadioModal />
        {chestOpenId && <ChestModal chestId={chestOpenId} />}
      </div>
    </SceneErrorBoundary>
  );
}

export default App;
