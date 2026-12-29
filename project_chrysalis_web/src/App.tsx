import { Component, ReactNode, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { TestGymScene } from './components/world/TestGymScene';
import { GroceryStoreScene } from './components/world/buildings/GroceryStore';
import { HardwareStoreScene } from './components/world/buildings/HardwareStore';
import { PharmacyStoreScene } from './components/world/buildings/PharmacyStore';
import { MiniMartScene } from './components/world/buildings/MiniMart';
import { GasStationScene } from './components/world/buildings/GasStation';
import { ChestModal } from './components/ui/ChestModal';
import { DebugHudAndHotbar } from './components/ui/DebugHudAndHotbar';
import { InspectModal } from './components/ui/InspectModal';
import { RadioModal } from './components/ui/RadioModal';
import { WorldChunkOptimizer } from './engine/WorldChunkManager';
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
  let sceneNode: ReactNode;
  switch (activeScene) {
    case 'test_gym':
      sceneNode = <TestGymScene key="test_gym" />;
      break;
    case 'hardware_store':
      sceneNode = <HardwareStoreScene key="hardware_store" />;
      break;
    case 'pharmacy_store':
      sceneNode = <PharmacyStoreScene key="pharmacy_store" />;
      break;
    case 'mini_mart':
      sceneNode = <MiniMartScene key="mini_mart" />;
      break;
    case 'gas_station':
      sceneNode = <GasStationScene key="gas_station" />;
      break;
    case 'grocery_store':
    default:
      sceneNode = <GroceryStoreScene key="grocery_store" />;
      break;
  }

  return (
    <>
      {sceneNode}
      <WorldChunkOptimizer activeScene={activeScene} />
    </>
  );
}

export function App() {
  const chestOpenId = useGameStore((s) => s.chestOpenId);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);

  const dprSetting: [number, number] =
    graphicsQuality === 'low'
      ? [0.75, 0.9]
      : graphicsQuality === 'balanced'
        ? [1, 1.1]
        : [1, 1.35];

  return (
    <SceneErrorBoundary>
      <div className="relative h-screen w-screen overflow-hidden bg-zinc-900">
        <Canvas
          shadows="soft"
          dpr={dprSetting}
          camera={{ fov: 68, near: 0.1, far: 80, position: [0, 2, 10] }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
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
