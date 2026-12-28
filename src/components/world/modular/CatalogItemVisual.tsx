import { useMemo } from 'react';
import { CatalogItemDefinition } from '../../../types/game';
import { getItemTagTexture, getMatteSurfaceTexture } from '../../../engine/proceduralTextures';

export function CatalogItemVisual({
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

  switch (def.visualShape) {
    case 'bottle':
      return (
        <group position={[0, h / 2, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[w * 0.44, w * 0.48, h * 0.78, 12]} />
            <meshStandardMaterial
              map={plasticTex}
              color={def.color}
              roughness={0.74}
              emissive={emColor}
              emissiveIntensity={emInt}
            />
          </mesh>
          <mesh position={[0, -0.01, 0]}>
            <cylinderGeometry args={[w * 0.47, w * 0.49, h * 0.34, 14, 1, true]} />
            <meshStandardMaterial map={tagTex} roughness={0.88} />
          </mesh>
          <mesh position={[0, h * 0.45, 0]}>
            <cylinderGeometry args={[w * 0.22, w * 0.22, h * 0.12, 10]} />
            <meshStandardMaterial color={def.accentColor ?? '#2b6e96'} roughness={0.68} />
          </mesh>
        </group>
      );

    case 'tin_can':
    case 'tin_can_low':
    case 'soda_can':
      return (
        <group position={[0, h / 2, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[w * 0.46, w * 0.46, h * 0.9, 14]} />
            <meshStandardMaterial
              color={def.color}
              roughness={def.visualShape === 'soda_can' ? 0.55 : 0.8}
              metalness={def.visualShape === 'soda_can' ? 0.35 : 0.12}
              emissive={emColor}
              emissiveIntensity={emInt}
            />
          </mesh>
          <mesh>
            <cylinderGeometry args={[w * 0.475, w * 0.475, h * 0.52, 14, 1, true]} />
            <meshStandardMaterial map={tagTex} roughness={0.88} />
          </mesh>
          <mesh position={[0, h * 0.46, 0]}>
            <cylinderGeometry args={[w * 0.47, w * 0.47, 0.01, 14]} />
            <meshStandardMaterial map={metalTex} color="#9aa1a8" roughness={0.5} metalness={0.55} />
          </mesh>
        </group>
      );

    case 'tape_roll':
      return (
        <group position={[0, h / 2, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[w * 0.48, w * 0.48, h, 14]} />
            <meshStandardMaterial
              map={plasticTex}
              color={def.color}
              roughness={0.76}
              emissive={emColor}
              emissiveIntensity={emInt}
            />
          </mesh>
          <mesh position={[0, 0.002, 0]}>
            <cylinderGeometry args={[w * 0.26, w * 0.26, h + 0.006, 12]} />
            <meshStandardMaterial map={cardTex} color={def.accentColor ?? '#c8bfa8'} roughness={0.92} />
          </mesh>
        </group>
      );

    case 'plank':
    case 'tool_bar':
    case 'flashlight_prop':
      return (
        <group position={[0, h / 2, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[w, h, d * 0.65]} />
            <meshStandardMaterial
              map={def.visualShape === 'plank' ? woodTex : metalTex}
              color={def.color}
              roughness={def.visualShape === 'plank' ? 0.88 : 0.64}
              metalness={def.visualShape === 'plank' ? 0.05 : 0.42}
              emissive={emColor}
              emissiveIntensity={emInt}
            />
          </mesh>
          {def.visualShape !== 'plank' && (
            <mesh position={[w * 0.36, 0, 0]}>
              <boxGeometry args={[w * 0.26, h * 1.15, d]} />
              <meshStandardMaterial
                map={metalTex}
                color={def.accentColor ?? '#525860'}
                roughness={0.55}
                metalness={0.55}
              />
            </mesh>
          )}
        </group>
      );

    case 'note_sheet':
      return (
        <group position={[0, 0.012, 0]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[w, 0.016, d]} />
            <meshStandardMaterial
              color={def.color}
              roughness={0.94}
              emissive={emColor}
              emissiveIntensity={emInt}
            />
          </mesh>
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[w * 0.82, d * 0.68]} />
            <meshStandardMaterial map={tagTex} roughness={0.92} />
          </mesh>
        </group>
      );

    default:
      return (
        <group position={[0, h / 2, 0]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[w, h, d]} />
            <meshStandardMaterial
              map={cardTex}
              color={def.color}
              roughness={0.86}
              emissive={emColor}
              emissiveIntensity={emInt}
            />
          </mesh>
          <mesh position={[0, 0, d / 2 + 0.002]}>
            <planeGeometry args={[w * 0.84, h * 0.68]} />
            <meshStandardMaterial map={tagTex} roughness={0.88} />
          </mesh>
        </group>
      );
  }
}
