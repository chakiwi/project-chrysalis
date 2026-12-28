import { ReactNode, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useGameStore } from '../store/useGameStore';
import { GraphicsQuality } from '../types/game';
import { playerRuntime } from './interactionRegistry';
import { getSharedStandardMaterial, NOOP_RAYCAST } from './sharedAssets';

const CHUNK_SIZE = 8; // 8m x 8m spatial chunks (kiểu Minecraft Chunk)
const MIN_SHADOW_RADIUS = 0.24; // Chi tiết nhỏ < 24cm không đổ bóng 512px để tiết kiệm GPU pass

const RENDER_DISTANCE_BY_QUALITY: Record<GraphicsQuality, number> = {
  low: 24,
  balanced: 38,
  high: 62,
};

/**
 * Đánh dấu một nhánh mesh tĩnh để WorldChunkOptimizer tự động gộp thành Chunk 8m x 8m
 * (giảm 70–90% WebGL Draw Calls mà không đụng tới collider, cửa xoay, ngăn kéo hay cutaway).
 */
export function StaticChunk({ children }: { children: ReactNode }) {
  return <group userData={{ staticChunkRoot: true }}>{children}</group>;
}

interface SourceMeshBackup {
  mesh: THREE.Mesh;
  visible: boolean;
  castShadow: boolean;
  receiveShadow: boolean;
  matrixAutoUpdate: boolean;
  raycast: THREE.Object3D['raycast'];
}

interface ChunkBucket {
  chunkX: number;
  chunkZ: number;
  castShadow: boolean;
  receiveShadow: boolean;
  mat: THREE.MeshStandardMaterial;
  geos: THREE.BufferGeometry[];
  sources: THREE.Mesh[];
}

function normalizeGeometryForMerge(
  srcGeo: THREE.BufferGeometry,
  worldMatrix: THREE.Matrix4
): THREE.BufferGeometry | null {
  const posAttr = srcGeo.getAttribute('position');
  if (!posAttr || posAttr.count === 0) return null;

  const g = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();

  for (const attrName of Object.keys(g.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
      g.deleteAttribute(attrName);
    }
  }

  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }
  const count = g.getAttribute('position').count;
  if (!g.getAttribute('uv')) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }

  g.applyMatrix4(worldMatrix);
  return g;
}

const _bbox = new THREE.Box3();
const _center = new THREE.Vector3();
const _sphere = new THREE.Sphere();

/**
 * Bộ Tối Ưu Hóa Scene kiểu Minecraft:
 * 1. Spatial Chunk Mesh Merging (8m x 8m) bằng BufferGeometryUtils.mergeGeometries.
 * 2. Material Flyweight Pooling + Matrix Freeze (matrixAutoUpdate = false).
 * 3. Smart Shadow Culling (bỏ bóng trên chi tiết nhỏ < 24cm hoặc khi chọn Đồ họa Thấp).
 * 4. View-Distance Chunk Culling (10 Hz, 0 cấp phát bộ nhớ) + đo Draw Calls/Triangles thực tế lên HUD.
 */
export function WorldChunkOptimizer({ activeScene }: { activeScene: string }) {
  const { scene, gl } = useThree();
  const graphicsQuality = useGameStore((s) => s.graphicsQuality);
  const lightingMode = useGameStore((s) => s.lightingMode);

  const mergedRootRef = useRef<THREE.Group>(null);
  const backupsRef = useRef<SourceMeshBackup[]>([]);
  const mergedMeshesCountRef = useRef(0);
  const chunkCountRef = useRef(0);
  const cullClockRef = useRef(0);
  const statsClockRef = useRef(0);
  const shadowClockRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;
    const createdGeos: THREE.BufferGeometry[] = [];

    const runBatching = () => {
      if (cancelled) return;
      const mergedRoot = mergedRootRef.current;
      if (!mergedRoot) return;

      while (mergedRoot.children.length > 0) {
        mergedRoot.remove(mergedRoot.children[0]);
      }

      const buckets = new Map<string, ChunkBucket>();
      const staticRoots: THREE.Object3D[] = [];

      scene.updateMatrixWorld(true);
      scene.traverse((obj) => {
        if (obj.userData?.staticChunkRoot) {
          staticRoots.push(obj);
        }
      });

      const collectFromSubtree = (node: THREE.Object3D) => {
        if (!node.visible) return;
        if (node.userData?.noBatch || node.userData?.interactTarget || node.userData?.isMergedChunk) {
          return;
        }

        if ((node as THREE.Mesh).isMesh) {
          const mesh = node as THREE.Mesh;
          const mat = mesh.material;
          if (
            mesh.geometry &&
            mat &&
            !Array.isArray(mat) &&
            (mat as THREE.MeshStandardMaterial).isMeshStandardMaterial
          ) {
            const stdMat = mat as THREE.MeshStandardMaterial;
            if (!stdMat.transparent && stdMat.emissiveIntensity === 0) {
              mesh.updateWorldMatrix(true, false);
              if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
              if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();

              if (mesh.geometry.boundingBox && mesh.geometry.boundingSphere) {
                _bbox.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
                _bbox.getCenter(_center);

                _sphere.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld);
                const shouldCast = mesh.castShadow && _sphere.radius >= MIN_SHADOW_RADIUS;

                const chunkX = Math.floor(_center.x / CHUNK_SIZE);
                const chunkZ = Math.floor(_center.z / CHUNK_SIZE);

                const sharedMat = getSharedStandardMaterial({
                  color: stdMat.color.getHex(),
                  map: stdMat.map,
                  bumpMap: stdMat.bumpMap,
                  bumpScale: stdMat.bumpScale,
                  roughness: stdMat.roughness,
                  metalness: stdMat.metalness,
                  side: stdMat.side,
                });

                const key = `${chunkX},${chunkZ}|${sharedMat.uuid}|${shouldCast ? 1 : 0}|${mesh.receiveShadow ? 1 : 0}`;
                const normGeo = normalizeGeometryForMerge(mesh.geometry, mesh.matrixWorld);
                if (normGeo) {
                  let bucket = buckets.get(key);
                  if (!bucket) {
                    bucket = {
                      chunkX,
                      chunkZ,
                      castShadow: shouldCast,
                      receiveShadow: mesh.receiveShadow,
                      mat: sharedMat,
                      geos: [],
                      sources: [],
                    };
                    buckets.set(key, bucket);
                  }
                  bucket.geos.push(normGeo);
                  bucket.sources.push(mesh);
                }
              }
            }
          }
        }

        for (let i = 0; i < node.children.length; i++) {
          collectFromSubtree(node.children[i]);
        }
      };

      for (const root of staticRoots) {
        collectFromSubtree(root);
      }

      const currentQuality = useGameStore.getState().graphicsQuality;
      const backups: SourceMeshBackup[] = [];
      let totalMergedSources = 0;
      let totalChunkMeshes = 0;

      buckets.forEach((bucket) => {
        if (bucket.geos.length < 2) {
          const src = bucket.sources[0];
          src.material = bucket.mat;
          if (!bucket.castShadow) src.castShadow = false;
          bucket.geos.forEach((g) => g.dispose());
          return;
        }

        const mergedGeo = mergeGeometries(bucket.geos, false);
        bucket.geos.forEach((g) => g.dispose());
        if (!mergedGeo) return;

        mergedGeo.computeBoundingBox();
        mergedGeo.computeBoundingSphere();
        createdGeos.push(mergedGeo);

        const chunkMesh = new THREE.Mesh(mergedGeo, bucket.mat);
        chunkMesh.castShadow = bucket.castShadow && currentQuality !== 'low';
        chunkMesh.receiveShadow = bucket.receiveShadow;
        chunkMesh.frustumCulled = true;
        chunkMesh.matrixAutoUpdate = false;
        chunkMesh.updateMatrix();
        chunkMesh.raycast = NOOP_RAYCAST;
        chunkMesh.userData = {
          isMergedChunk: true,
          baseCastShadow: bucket.castShadow,
          chunkCenterX: (bucket.chunkX + 0.5) * CHUNK_SIZE,
          chunkCenterZ: (bucket.chunkZ + 0.5) * CHUNK_SIZE,
        };

        mergedRoot.add(chunkMesh);
        totalChunkMeshes += 1;

        for (const src of bucket.sources) {
          backups.push({
            mesh: src,
            visible: src.visible,
            castShadow: src.castShadow,
            receiveShadow: src.receiveShadow,
            matrixAutoUpdate: src.matrixAutoUpdate,
            raycast: src.raycast,
          });
          src.visible = false;
          src.castShadow = false;
          src.receiveShadow = false;
          src.matrixAutoUpdate = false;
          src.raycast = NOOP_RAYCAST;
          totalMergedSources += 1;
        }
      });

      backupsRef.current = backups;
      mergedMeshesCountRef.current = totalMergedSources;
      chunkCountRef.current = totalChunkMeshes;
      gl.shadowMap.needsUpdate = true;
    };

    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(runBatching);
    });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);

      for (const b of backupsRef.current) {
        b.mesh.visible = b.visible;
        b.mesh.castShadow = b.castShadow;
        b.mesh.receiveShadow = b.receiveShadow;
        b.mesh.matrixAutoUpdate = b.matrixAutoUpdate;
        b.mesh.raycast = b.raycast;
      }
      backupsRef.current = [];
      mergedMeshesCountRef.current = 0;
      chunkCountRef.current = 0;

      const mergedRoot = mergedRootRef.current;
      if (mergedRoot) {
        while (mergedRoot.children.length > 0) {
          mergedRoot.remove(mergedRoot.children[0]);
        }
      }
      for (const g of createdGeos) {
        g.dispose();
      }
    };
  }, [activeScene, scene]);

  // Điều khiển Shadow Map thông minh: giữ PCFSoftShadowMap mịn, nhưng giảm tần suất render bóng (20Hz ở Cân bằng -> giảm ~66% GPU bóng)
  useEffect(() => {
    const allowShadow = graphicsQuality !== 'low';
    gl.shadowMap.enabled = allowShadow;
    gl.shadowMap.autoUpdate = graphicsQuality === 'high';
    gl.shadowMap.needsUpdate = true;

    const mergedRoot = mergedRootRef.current;
    if (!mergedRoot) return;
    for (let i = 0; i < mergedRoot.children.length; i++) {
      const m = mergedRoot.children[i] as THREE.Mesh;
      m.castShadow = Boolean(m.userData?.baseCastShadow) && allowShadow;
    }
  }, [graphicsQuality, lightingMode, activeScene, gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);

    // Ở chế độ Cân bằng: chỉ cập nhật lại Shadow Map ~20 lần/giây thay vì 60 lần/giây (mịn như cũ nhưng nhẹ GPU gấp 3)
    const curQuality = useGameStore.getState().graphicsQuality;
    if (curQuality === 'balanced') {
      shadowClockRef.current += dt;
      if (shadowClockRef.current >= 0.05) {
        shadowClockRef.current = 0;
        gl.shadowMap.needsUpdate = true;
      }
    }

    cullClockRef.current += dt;
    if (cullClockRef.current >= 0.1) {
      cullClockRef.current = 0;
      const mergedRoot = mergedRootRef.current;
      if (mergedRoot && mergedRoot.children.length > 0) {
        const quality = useGameStore.getState().graphicsQuality;
        const maxDist = RENDER_DISTANCE_BY_QUALITY[quality] + CHUNK_SIZE * 0.75;
        const maxDistSq = maxDist * maxDist;
        const px = playerRuntime.position.x;
        const pz = playerRuntime.position.z;

        for (let i = 0; i < mergedRoot.children.length; i++) {
          const child = mergedRoot.children[i];
          const dx = (child.userData.chunkCenterX as number) - px;
          const dz = (child.userData.chunkCenterZ as number) - pz;
          child.visible = dx * dx + dz * dz <= maxDistSq;
        }
      }
    }

    statsClockRef.current += dt;
    if (statsClockRef.current >= 0.5) {
      statsClockRef.current = 0;
      const store = useGameStore.getState();
      const nextCalls = gl.info.render.calls;
      const nextTris = gl.info.render.triangles;
      const nextGeos = gl.info.memory.geometries;
      const prev = store.perfStats;
      if (
        prev.calls !== nextCalls ||
        prev.triangles !== nextTris ||
        prev.geometries !== nextGeos ||
        prev.mergedMeshes !== mergedMeshesCountRef.current ||
        prev.chunkMeshes !== chunkCountRef.current
      ) {
        store.setPerfStats({
          calls: nextCalls,
          triangles: nextTris,
          geometries: nextGeos,
          mergedMeshes: mergedMeshesCountRef.current,
          chunkMeshes: chunkCountRef.current,
        });
      }
    }
  });

  return <group ref={mergedRootRef} name="minecraft_static_chunks" />;
}
