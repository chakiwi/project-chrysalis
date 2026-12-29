import { memo, useMemo } from 'react';
import { CatalogItemDefinition } from '../../../types/game';
import { getItemTagTexture, getMatteSurfaceTexture } from '../../../engine/proceduralTextures';
import {
  getSharedStandardMaterial,
  UNIT_BOX_GEO,
  UNIT_CONE_NECK_GEO,
  UNIT_CYL_10_GEO,
  UNIT_CYL_10_OPEN_GEO,
  UNIT_CYL_12_GEO,
  UNIT_CYL_12_OPEN_GEO,
  UNIT_PLANE_GEO,
} from '../../../engine/sharedAssets';

/**
 * Hiển thị vật phẩm trên kệ bằng Geometry & Material dùng chung (Flyweight Pattern):
 * - 100+ món đồ trên kệ chỉ dùng 6 BufferGeometry gốc (scale theo kích thước) thay vì cấp phát 500+ geometry.
 * - Tắt castShadow trên vật phẩm nhỏ (<20cm) để cắt 100–200 shadow draw calls mỗi frame.
 */
export const CatalogItemVisual = memo(function CatalogItemVisual({
  def,
  isHovered,
}: {
  def: CatalogItemDefinition;
  isHovered: boolean;
}) {
  const [w, h, d] = def.dimensions;
  const woodTex = useMemo(() => getMatteSurfaceTexture('wood'), []);
  const metalTex = useMemo(() => getMatteSurfaceTexture('metal'), []);
  const cardTex = useMemo(() => getMatteSurfaceTexture('cardboard'), []);
  const plasticTex = useMemo(() => getMatteSurfaceTexture('plastic_matte'), []);
  const tagTex = useMemo(
    () => getItemTagTexture(def.labelText ?? def.iconLabel, def.accentColor ?? '#d9a441'),
    [def.labelText, def.iconLabel, def.accentColor]
  );

  const emColor = isHovered ? '#66522e' : '#000000';
  const emInt = isHovered ? 0.58 : 0;

  const mats = useMemo(() => {
    const tagMat = getSharedStandardMaterial({ map: tagTex, roughness: 0.88 });
    const rimTopMat = getSharedStandardMaterial({
      map: metalTex,
      color: '#9aa1a8',
      roughness: 0.52,
      metalness: 0.54,
    });
    const rimBotMat = getSharedStandardMaterial({
      map: metalTex,
      color: '#828a92',
      roughness: 0.54,
      metalness: 0.5,
    });
    const pullTabMat = getSharedStandardMaterial({
      map: metalTex,
      color: '#b2bac2',
      roughness: 0.5,
      metalness: 0.56,
    });
    const darkHoleMat = getSharedStandardMaterial({ color: '#23262b', roughness: 0.94 });
    const gripMat = getSharedStandardMaterial({ color: '#272b30', roughness: 0.9 });
    const clipMat = getSharedStandardMaterial({
      map: metalTex,
      color: '#586068',
      roughness: 0.58,
      metalness: 0.46,
    });

    return { tagMat, rimTopMat, rimBotMat, pullTabMat, darkHoleMat, gripMat, clipMat };
  }, [tagTex, metalTex]);

  switch (def.visualShape) {
    case 'bottle': {
      const bodyMat = getSharedStandardMaterial({
        map: plasticTex,
        color: def.color,
        roughness: 0.75,
        emissive: emColor,
        emissiveIntensity: emInt,
      });
      const capMat = getSharedStandardMaterial({
        color: def.accentColor ?? '#2b6e96',
        roughness: 0.74,
      });
      return (
        <group position={[0, h / 2, 0]}>
          <mesh
            geometry={UNIT_CYL_10_GEO}
            material={bodyMat}
            position={[0, -h * 0.06, 0]}
            scale={[w * 0.92, h * 0.72, w * 0.92]}
            receiveShadow
          />
          <mesh
            geometry={UNIT_CYL_10_OPEN_GEO}
            material={mats.tagMat}
            position={[0, -h * 0.06, 0]}
            scale={[w * 0.97, h * 0.34, w * 0.97]}
          />
          <mesh
            geometry={UNIT_CONE_NECK_GEO}
            material={bodyMat}
            position={[0, h * 0.34, 0]}
            scale={[w * 0.92, h * 0.12, w * 0.92]}
          />
          <mesh
            geometry={UNIT_CYL_10_GEO}
            material={capMat}
            position={[0, h * 0.45, 0]}
            scale={[w * 0.46, h * 0.11, w * 0.46]}
          />
        </group>
      );
    }

    case 'tin_can':
    case 'tin_can_low':
    case 'soda_can': {
      const canMat = getSharedStandardMaterial({
        color: def.color,
        roughness: def.visualShape === 'soda_can' ? 0.56 : 0.8,
        metalness: def.visualShape === 'soda_can' ? 0.36 : 0.12,
        emissive: emColor,
        emissiveIntensity: emInt,
      });
      return (
        <group position={[0, h / 2, 0]}>
          <mesh
            geometry={UNIT_CYL_12_GEO}
            material={canMat}
            scale={[w * 0.92, h * 0.9, w * 0.92]}
            receiveShadow
          />
          <mesh
            geometry={UNIT_CYL_12_OPEN_GEO}
            material={mats.tagMat}
            scale={[w * 0.95, h * 0.54, w * 0.95]}
          />
          <mesh
            geometry={UNIT_CYL_12_GEO}
            material={mats.rimTopMat}
            position={[0, h * 0.46, 0]}
            scale={[w * 0.95, 0.01, w * 0.95]}
          />
          <mesh
            geometry={UNIT_CYL_12_GEO}
            material={mats.rimBotMat}
            position={[0, -h * 0.46, 0]}
            scale={[w * 0.95, 0.01, w * 0.95]}
          />
          <mesh
            geometry={UNIT_BOX_GEO}
            material={mats.pullTabMat}
            position={[w * 0.12, h * 0.472, 0]}
            scale={[w * 0.28, 0.005, w * 0.18]}
          />
        </group>
      );
    }

    case 'tape_roll': {
      const rollMat = getSharedStandardMaterial({
        map: plasticTex,
        color: def.color,
        roughness: 0.76,
        emissive: emColor,
        emissiveIntensity: emInt,
      });
      const coreMat = getSharedStandardMaterial({
        map: cardTex,
        color: def.accentColor ?? '#c8bfa8',
        roughness: 0.92,
      });
      return (
        <group position={[0, h / 2, 0]}>
          <mesh
            geometry={UNIT_CYL_12_GEO}
            material={rollMat}
            scale={[w * 0.96, h, w * 0.96]}
            receiveShadow
          />
          <mesh
            geometry={UNIT_CYL_10_GEO}
            material={coreMat}
            position={[0, 0.002, 0]}
            scale={[w * 0.56, h + 0.004, w * 0.56]}
          />
          <mesh
            geometry={UNIT_CYL_10_GEO}
            material={mats.darkHoleMat}
            position={[0, 0.004, 0]}
            scale={[w * 0.4, h + 0.007, w * 0.4]}
          />
        </group>
      );
    }

    case 'plank':
    case 'tool_bar':
    case 'flashlight_prop': {
      const isPlank = def.visualShape === 'plank';
      const mainMat = getSharedStandardMaterial({
        map: isPlank ? woodTex : metalTex,
        color: def.color,
        roughness: isPlank ? 0.88 : 0.64,
        metalness: isPlank ? 0.05 : 0.42,
        emissive: emColor,
        emissiveIntensity: emInt,
      });
      const headMat = getSharedStandardMaterial({
        map: metalTex,
        color: def.accentColor ?? '#525860',
        roughness: 0.55,
        metalness: 0.54,
      });
      const seamMat = getSharedStandardMaterial({ color: '#423123', roughness: 0.94 });
      return (
        <group position={[0, h / 2, 0]}>
          <mesh
            geometry={UNIT_BOX_GEO}
            material={mainMat}
            scale={[w, h, d * 0.65]}
            receiveShadow
          />
          {isPlank ? (
            <mesh
              geometry={UNIT_BOX_GEO}
              material={seamMat}
              position={[0, h / 2 + 0.002, 0]}
              scale={[w - 0.02, 0.002, 0.008]}
            />
          ) : (
            <>
              <mesh
                geometry={UNIT_BOX_GEO}
                material={headMat}
                position={[w * 0.36, 0, 0]}
                scale={[w * 0.26, h * 1.18, d]}
              />
              <mesh
                geometry={UNIT_BOX_GEO}
                material={mats.gripMat}
                position={[-w * 0.22, 0, 0]}
                scale={[w * 0.34, h * 1.08, d * 0.74]}
              />
            </>
          )}
        </group>
      );
    }

    case 'note_sheet': {
      const paperMat = getSharedStandardMaterial({
        color: def.color,
        roughness: 0.94,
        emissive: emColor,
        emissiveIntensity: emInt,
      });
      return (
        <group position={[0, 0.012, 0]}>
          <mesh
            geometry={UNIT_BOX_GEO}
            material={paperMat}
            scale={[w, 0.016, d]}
            receiveShadow
          />
          <mesh
            geometry={UNIT_PLANE_GEO}
            material={mats.tagMat}
            position={[0, 0.01, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[w * 0.82, d * 0.68, 1]}
          />
          <mesh
            geometry={UNIT_BOX_GEO}
            material={mats.clipMat}
            position={[0, 0.012, -d * 0.42]}
            scale={[w * 0.32, 0.006, 0.018]}
          />
        </group>
      );
    }

    default: {
      const boxMat = getSharedStandardMaterial({
        map: cardTex,
        color: def.color,
        roughness: 0.86,
        emissive: emColor,
        emissiveIntensity: emInt,
      });
      const lidMat = getSharedStandardMaterial({
        color: def.accentColor ?? '#6e523d',
        roughness: 0.84,
      });
      return (
        <group position={[0, h / 2, 0]}>
          <mesh
            geometry={UNIT_BOX_GEO}
            material={boxMat}
            scale={[w, h, d]}
            receiveShadow
          />
          <mesh
            geometry={UNIT_BOX_GEO}
            material={lidMat}
            position={[0, h / 2 + 0.003, 0]}
            scale={[w * 0.96, 0.005, d * 0.96]}
          />
          <mesh
            geometry={UNIT_PLANE_GEO}
            material={mats.tagMat}
            position={[0, 0, d / 2 + 0.002]}
            scale={[w * 0.84, h * 0.68, 1]}
          />
        </group>
      );
    }
  }
});
