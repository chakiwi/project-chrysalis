import { RefObject, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { CATALOG_BY_ID } from './lootSpawner';
import { CatalogItemDefinition, HotbarItem } from '../types/game';
import { CatalogItemVisual } from '../components/world/modular/CatalogItemVisual';

interface PlayerVisualRigProps {
  spotLightRef: RefObject<THREE.SpotLight>;
  spotTarget: THREE.Object3D;
  fpsLeftHandRef: RefObject<THREE.Group>;
  fpsRightHandRef: RefObject<THREE.Group>;
  avatarRef: RefObject<THREE.Group>;
}

/** Chuyển đổi cả vật phẩm Step 1 lẫn Catalog Item sang định dạng hiển thị 3D trên tay phải */
function resolveHeldCatalogDef(item: HotbarItem | null): CatalogItemDefinition | null {
  if (!item) return null;
  if (CATALOG_BY_ID[item.defId]) return CATALOG_BY_ID[item.defId];
  return {
    id: item.defId,
    name: item.name,
    category: 'food',
    rarity: 'common',
    slotSize: 1,
    visualShape: 'tin_can',
    dimensions: [0.14, 0.16, 0.14],
    color: item.color,
    accentColor: item.accentColor ?? '#dfd0b0',
    iconLabel: item.iconLabel,
    labelText: item.iconLabel,
    description: item.name,
  };
}

export function PlayerVisualRig({
  spotLightRef,
  spotTarget,
  fpsLeftHandRef,
  fpsRightHandRef,
  avatarRef,
}: PlayerVisualRigProps) {
  const cameraMode = useGameStore((s) => s.cameraMode);
  const lightingMode = useGameStore((s) => s.lightingMode);
  const flashlightOn = useGameStore((s) => s.flashlightOn);
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const hotbar = useGameStore((s) => s.hotbar);
  const selectedSlot = useGameStore((s) => s.selectedSlot);
  const heldDynamicId = useGameStore((s) => s.heldDynamicId);

  // Chỉ hiện vật phẩm ở tay phải khi ô đang chọn có đồ và không đang bê thùng lớn 2 tay
  const equippedDef = useMemo(() => {
    if (heldDynamicId) return null;
    return resolveHeldCatalogDef(hotbar[selectedSlot]);
  }, [hotbar, selectedSlot, heldDynamicId]);

  useEffect(() => {
    if (spotLightRef.current) {
      spotLightRef.current.target = spotTarget;
    }
  }, [spotLightRef, spotTarget]);

  return (
    <>
      <primitive object={spotTarget} />

      {/* Đèn pin nhân vật (chiếu từ phía tay trái) */}
      <spotLight
        ref={spotLightRef}
        visible={flashlightOn}
        color="#fff1d0"
        intensity={lightingMode === 'night_neon' ? 34 : 12}
        distance={17}
        angle={0.54}
        penumbra={0.65}
        decay={1.7}
        castShadow={flashlightOn && lightingMode === 'night_neon' && graphicsQuality !== 'low'}
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-bias={-0.0003}
        shadow-normalBias={0.03}
      />

      {/* CHẾ ĐỘ FPS — TAY TRÁI (TAY PHỤ): Luôn cầm Đèn Pin ở góc dưới bên trái */}
      <group ref={fpsLeftHandRef}>
        <mesh position={[0, -0.04, 0.09]} rotation={[0.15, -0.08, 0]}>
          <boxGeometry args={[0.075, 0.075, 0.25]} />
          <meshStandardMaterial color="#3b424c" roughness={0.88} />
        </mesh>
        <mesh position={[0.01, -0.015, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.032, 0.028, 0.18, 12]} />
          <meshStandardMaterial color="#25282c" roughness={0.6} metalness={0.45} />
        </mesh>
        <mesh position={[0.01, -0.015, -0.152]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.01, 12]} />
          <meshStandardMaterial
            color="#fff3d1"
            emissive={flashlightOn ? '#ffd98e' : '#111111'}
            emissiveIntensity={flashlightOn ? 1.6 : 0}
          />
        </mesh>
      </group>

      {/* CHẾ ĐỘ FPS — TAY PHẢI (TAY CHÍNH): Hiện mô hình món đồ đang chọn trên Hotbar */}
      <group ref={fpsRightHandRef}>
        {equippedDef && (
          <group>
            <mesh position={[0.02, -0.06, 0.1]} rotation={[0.2, 0.1, 0]}>
              <boxGeometry args={[0.075, 0.075, 0.24]} />
              <meshStandardMaterial color="#3b424c" roughness={0.88} />
            </mesh>
            <mesh position={[0, -0.035, -0.02]}>
              <sphereGeometry args={[0.042, 10, 10]} />
              <meshStandardMaterial color="#d8bea8" roughness={0.85} />
            </mesh>
            <group
              position={[-0.01, -0.02, -0.06]}
              rotation={[0.12, -0.35, 0.08]}
              scale={[0.82, 0.82, 0.82]}
            >
              <CatalogItemVisual def={equippedDef} isHovered={false} />
            </group>
          </group>
        )}
      </group>

      {/* CHẾ ĐỘ 3/4 (GÓC NHÌN THỨ 3): Nhân vật cầm Đèn Pin Tay Trái (+X) & Vật Phẩm Tay Phải (-X) */}
      <group ref={avatarRef} visible={cameraMode === 'low_angle'}>
        {lightingMode === 'night_neon' && (
          <pointLight position={[0, 1.5, 0]} color="#9bb0c9" intensity={1.1} distance={3.8} />
        )}
        {/* Thân áo khoác, Đầu, Mắt kính định hướng mặt (+Z) & Balo sau lưng (-Z) */}
        <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.27, 0.66, 8, 14]} />
          <meshStandardMaterial color="#3d4c59" roughness={0.88} />
        </mesh>
        <mesh position={[0, 1.44, 0]} castShadow>
          <sphereGeometry args={[0.2, 14, 14]} />
          <meshStandardMaterial color="#d8bea8" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.46, 0.17]}>
          <boxGeometry args={[0.22, 0.06, 0.06]} />
          <meshStandardMaterial color="#23272e" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.95, -0.22]} castShadow>
          <boxGeometry args={[0.36, 0.44, 0.18]} />
          <meshStandardMaterial color="#594636" roughness={0.9} />
        </mesh>

        {/* TAY TRÁI (+X khi nhân vật hướng +Z): Đưa ra trước cầm Đèn Pin phụ */}
        <group position={[0.31, 1.02, 0.16]}>
          <mesh position={[0, 0.02, -0.08]} rotation={[0.25, 0, 0]} castShadow>
            <boxGeometry args={[0.1, 0.1, 0.26]} />
            <meshStandardMaterial color="#35424d" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.034, 0.03, 0.21, 10]} />
            <meshStandardMaterial color="#23262b" roughness={0.62} metalness={0.42} />
          </mesh>
          <mesh position={[0, 0, 0.21]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.012, 10]} />
            <meshStandardMaterial
              color="#fff3d1"
              emissive={flashlightOn ? '#ffd98e' : '#111111'}
              emissiveIntensity={flashlightOn ? 1.8 : 0}
            />
          </mesh>
        </group>

        {/* TAY PHẢI (-X khi nhân vật hướng +Z): Hạ xuôi khi tay không, đưa ra cầm đồ khi chọn Hotbar */}
        {equippedDef ? (
          <group position={[-0.32, 0.98, 0.18]}>
            <mesh position={[0, 0.03, -0.09]} rotation={[0.3, 0, 0]} castShadow>
              <boxGeometry args={[0.1, 0.1, 0.26]} />
              <meshStandardMaterial color="#35424d" roughness={0.88} />
            </mesh>
            <mesh position={[0, 0.01, 0.05]}>
              <sphereGeometry args={[0.05, 10, 10]} />
              <meshStandardMaterial color="#d8bea8" roughness={0.85} />
            </mesh>
            <group position={[0, 0.01, 0.1]} scale={[0.92, 0.92, 0.92]}>
              <CatalogItemVisual def={equippedDef} isHovered={false} />
            </group>
          </group>
        ) : (
          <mesh position={[-0.32, 0.88, 0.02]} rotation={[0.1, 0, 0.08]} castShadow>
            <boxGeometry args={[0.1, 0.32, 0.11]} />
            <meshStandardMaterial color="#35424d" roughness={0.88} />
          </mesh>
        )}
      </group>
    </>
  );
}
