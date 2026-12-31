import * as THREE from 'three';
import { SculptBrushType } from '../types/studio';
import { subdivideAndSmooth } from './geometryBuilder';

export interface VertexCluster {
  id: number;
  position: THREE.Vector3;
  indices: number[]; // vertex indices in BufferGeometry position attribute
}

/**
 * Groups coincident vertices (same 3D coordinate within epsilon) so Edit Mode
 * manipulates manifold corners rather than tearing apart cube/cylinder seams.
 */
export function buildVertexClusters(geo: THREE.BufferGeometry): VertexCluster[] {
  const pos = geo.attributes.position;
  const map = new Map<string, VertexCluster>();
  const clusters: VertexCluster[] = [];

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 1000)}_${Math.round(y * 1000)}_${Math.round(z * 1000)}`;
    let cluster = map.get(key);
    if (!cluster) {
      cluster = {
        id: clusters.length,
        position: new THREE.Vector3(x, y, z),
        indices: [],
      };
      map.set(key, cluster);
      clusters.push(cluster);
    }
    cluster.indices.push(i);
  }
  return clusters;
}

export function translateSelectedClusters(
  geo: THREE.BufferGeometry,
  clusters: VertexCluster[],
  selectedClusterIds: Set<number>,
  delta: THREE.Vector3,
): THREE.BufferGeometry {
  const next = geo.clone();
  const pos = next.attributes.position;
  selectedClusterIds.forEach((cid) => {
    const c = clusters[cid];
    if (!c) return;
    c.indices.forEach((idx) => {
      pos.setXYZ(
        idx,
        pos.getX(idx) + delta.x,
        pos.getY(idx) + delta.y,
        pos.getZ(idx) + delta.z,
      );
    });
  });
  pos.needsUpdate = true;
  next.computeVertexNormals();
  next.computeBoundingBox();
  next.computeBoundingSphere();
  return next;
}

export function scaleSelectedClusters(
  geo: THREE.BufferGeometry,
  clusters: VertexCluster[],
  selectedClusterIds: Set<number>,
  factor: number,
): THREE.BufferGeometry {
  if (selectedClusterIds.size === 0) return geo;
  const next = geo.clone();
  const pos = next.attributes.position;
  const centroid = new THREE.Vector3();
  let count = 0;
  selectedClusterIds.forEach((cid) => {
    const c = clusters[cid];
    if (c) {
      centroid.add(c.position);
      count++;
    }
  });
  if (count === 0) return geo;
  centroid.divideScalar(count);

  const v = new THREE.Vector3();
  selectedClusterIds.forEach((cid) => {
    const c = clusters[cid];
    if (!c) return;
    c.indices.forEach((idx) => {
      v.fromBufferAttribute(pos, idx);
      v.sub(centroid).multiplyScalar(factor).add(centroid);
      pos.setXYZ(idx, v.x, v.y, v.z);
    });
  });
  pos.needsUpdate = true;
  next.computeVertexNormals();
  next.computeBoundingBox();
  next.computeBoundingSphere();
  return next;
}

/**
 * Extrudes selected vertices/clusters along their average surface normal.
 */
export function extrudeSelectedClusters(
  geo: THREE.BufferGeometry,
  clusters: VertexCluster[],
  selectedClusterIds: Set<number>,
  distance = 0.35,
): THREE.BufferGeometry {
  if (selectedClusterIds.size === 0) return geo;
  const next = geo.clone();
  if (!next.attributes.normal) next.computeVertexNormals();
  const pos = next.attributes.position;
  const norm = next.attributes.normal;

  const avgNormal = new THREE.Vector3();
  let nCount = 0;
  selectedClusterIds.forEach((cid) => {
    const c = clusters[cid];
    if (!c) return;
    c.indices.forEach((idx) => {
      avgNormal.x += norm.getX(idx);
      avgNormal.y += norm.getY(idx);
      avgNormal.z += norm.getZ(idx);
      nCount++;
    });
  });
  if (nCount === 0) return geo;
  avgNormal.normalize().multiplyScalar(distance);

  selectedClusterIds.forEach((cid) => {
    const c = clusters[cid];
    if (!c) return;
    c.indices.forEach((idx) => {
      pos.setXYZ(
        idx,
        pos.getX(idx) + avgNormal.x,
        pos.getY(idx) + avgNormal.y,
        pos.getZ(idx) + avgNormal.z,
      );
    });
  });
  pos.needsUpdate = true;
  next.computeVertexNormals();
  next.computeBoundingBox();
  next.computeBoundingSphere();
  return next;
}

export function smoothGeometryVertices(
  geo: THREE.BufferGeometry,
  iterations = 1,
  factor = 0.35,
): THREE.BufferGeometry {
  let current = geo.index ? geo.toNonIndexed() : geo.clone();
  for (let it = 0; it < iterations; it++) {
    const pos = current.attributes.position;
    const clusters = buildVertexClusters(current);
    const neighbors = new Map<number, Set<number>>();
    for (let i = 0; i < clusters.length; i++) neighbors.set(i, new Set());

    // Map each vertex index to cluster id
    const vertToCluster = new Int32Array(pos.count);
    clusters.forEach((c) => {
      c.indices.forEach((vi) => {
        vertToCluster[vi] = c.id;
      });
    });

    const triCount = Math.floor(pos.count / 3);
    for (let t = 0; t < triCount; t++) {
      const a = vertToCluster[t * 3];
      const b = vertToCluster[t * 3 + 1];
      const c = vertToCluster[t * 3 + 2];
      neighbors.get(a)!.add(b).add(c);
      neighbors.get(b)!.add(a).add(c);
      neighbors.get(c)!.add(a).add(b);
    }

    const newPositions = clusters.map((c) => {
      const nSet = neighbors.get(c.id)!;
      if (nSet.size === 0) return c.position.clone();
      const avg = new THREE.Vector3();
      nSet.forEach((nid) => avg.add(clusters[nid].position));
      avg.divideScalar(nSet.size);
      return c.position.clone().lerp(avg, factor);
    });

    clusters.forEach((c, cid) => {
      const np = newPositions[cid];
      c.indices.forEach((vi) => {
        pos.setXYZ(vi, np.x, np.y, np.z);
      });
    });
    pos.needsUpdate = true;
    current.computeVertexNormals();
  }
  current.computeBoundingBox();
  current.computeBoundingSphere();
  return current;
}

export function subdivideEditMesh(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  return subdivideAndSmooth(geo);
}

/**
 * Applies a single 3D Sculpt Brush stroke in local mesh space.
 */
export function applySculptStroke(
  geo: THREE.BufferGeometry,
  localHitPoint: THREE.Vector3,
  localHitNormal: THREE.Vector3,
  brush: SculptBrushType,
  radius: number,
  strength: number,
  invert: boolean,
  symmetryX: boolean,
  grabDeltaLocal?: THREE.Vector3,
): boolean {
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const dirSign = invert ? -1 : 1;

  const applyAtPoint = (center: THREE.Vector3, hitNormal: THREE.Vector3, gDelta?: THREE.Vector3) => {
    let modified = false;
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();

    // Compute average position for flatten/smooth brushes
    const avgPos = new THREE.Vector3();
    let avgCount = 0;
    if (brush === 'smooth' || brush === 'flatten') {
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        if (v.distanceTo(center) < radius) {
          avgPos.add(v);
          avgCount++;
        }
      }
      if (avgCount > 0) avgPos.divideScalar(avgCount);
    }

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const dist = v.distanceTo(center);
      if (dist >= radius) continue;

      modified = true;
      const t = 1 - dist / radius;
      const falloff = t * t * (3 - 2 * t); // smoothstep falloff
      const amt = strength * falloff * 0.08 * dirSign;

      if (brush === 'draw' || brush === 'inflate') {
        n.fromBufferAttribute(norm, i);
        const dir = brush === 'inflate' ? n : hitNormal;
        v.addScaledVector(dir, amt);
      } else if (brush === 'clay') {
        n.copy(hitNormal);
        v.addScaledVector(n, amt * 0.75);
      } else if (brush === 'pinch') {
        const toCenter = center.clone().sub(v);
        v.addScaledVector(toCenter, Math.min(0.45, strength * falloff * 0.16 * dirSign));
      } else if (brush === 'smooth' && avgCount > 0) {
        v.lerp(avgPos, Math.min(0.5, strength * falloff * 0.25));
      } else if (brush === 'flatten' && avgCount > 0) {
        const planeOffset = v.clone().sub(avgPos).dot(hitNormal);
        v.addScaledVector(hitNormal, -planeOffset * Math.min(0.6, strength * falloff * 0.35));
      } else if (brush === 'grab' && gDelta) {
        v.addScaledVector(gDelta, falloff * Math.min(1, strength));
      }

      pos.setXYZ(i, v.x, v.y, v.z);
    }
    return modified;
  };

  let changed = applyAtPoint(localHitPoint, localHitNormal, grabDeltaLocal);

  if (symmetryX && Math.abs(localHitPoint.x) > 0.005) {
    const mirrorPt = new THREE.Vector3(-localHitPoint.x, localHitPoint.y, localHitPoint.z);
    const mirrorNorm = new THREE.Vector3(-localHitNormal.x, localHitNormal.y, localHitNormal.z);
    const mirrorGrab = grabDeltaLocal
      ? new THREE.Vector3(-grabDeltaLocal.x, grabDeltaLocal.y, grabDeltaLocal.z)
      : undefined;
    if (applyAtPoint(mirrorPt, mirrorNorm, mirrorGrab)) {
      changed = true;
    }
  }

  if (changed) {
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  }
  return changed;
}
