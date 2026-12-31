import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { evaluateObjectAtFrame } from '../engine/animationEvaluator';
import { buildCharacterRig } from '../engine/characterBuilder';
import { focalLengthToFov } from '../engine/cinemaPresets';
import {
  applyModifiersToGeometry,
  buildBaseMeshGeometry,
  buildCompositePropGroup,
  buildCustomCompositeGroup,
} from '../engine/geometryBuilder';
import {
  applySculptStroke,
  buildVertexClusters,
  extrudeSelectedClusters,
  scaleSelectedClusters,
  smoothGeometryVertices,
  subdivideEditMesh,
  translateSelectedClusters,
  VertexCluster,
} from '../engine/meshOps';
import { getProceduralTexturePair } from '../engine/proceduralTextures';
import {
  BonePoseMap,
  CinemaShot,
  InteractionMode,
  SceneObjectData,
  SceneStats,
  SculptSettings,
  TransformSpace,
  TransformTool,
  ViewportSettings,
  WorldSettings,
} from '../types/studio';

export type CameraViewPreset =
  | 'front'
  | 'back'
  | 'right'
  | 'left'
  | 'top'
  | 'bottom'
  | 'camera'
  | 'frame';

export type EditCommand =
  | 'selectAll'
  | 'deselect'
  | 'extrude'
  | 'scaleUp'
  | 'scaleDown'
  | 'subdivide'
  | 'smooth'
  | 'resetMesh';

export interface ViewportHandle {
  setCameraView: (preset: CameraViewPreset) => void;
  setCinemaCamera: (
    pos: [number, number, number],
    target: [number, number, number],
    focalLengthMm?: number,
    immediate?: boolean,
  ) => void;
  getCurrentCameraState: () => {
    position: [number, number, number];
    target: [number, number, number];
  } | null;
  renderStill: (width: number, height: number) => string;
  beginVideoRender: (width: number, height: number) => boolean;
  renderVideoFrame: (frame: number, shot: CinemaShot | null) => HTMLCanvasElement | null;
  endVideoRender: () => void;
  getExportGroup: () => THREE.Group;
  runEditCommand: (cmd: EditCommand) => void;
}

interface Viewport3DProps {
  objects: SceneObjectData[];
  selectedId: string | null;
  selectedBone: string | null;
  interactionMode: InteractionMode;
  transformTool: TransformTool;
  transformSpace: TransformSpace;
  viewportSettings: ViewportSettings;
  worldSettings: WorldSettings;
  sculptSettings: SculptSettings;
  focalLength: number;
  currentFrame: number;
  isPlaying: boolean;
  onSelectObject: (id: string | null) => void;
  onSelectBone: (boneName: string | null) => void;
  onCommitTransform: (
    id: string,
    pos: [number, number, number],
    rot: [number, number, number],
    scale: [number, number, number],
  ) => void;
  onCommitBonePose: (id: string, boneName: string, rx: number, ry: number, rz: number) => void;
  onCommitMeshGeometry: (id: string, positions: number[], normals: number[]) => void;
  onStatsUpdate: (stats: SceneStats) => void;
  onEditSelectionCountChange?: (count: number) => void;
}

interface BuiltRuntimeNode {
  data: SceneObjectData;
  group: THREE.Group;
  baseGeo?: THREE.BufferGeometry;
  mainMesh?: THREE.Mesh;
  wireOverlay?: THREE.LineSegments;
  selectionBox?: THREE.BoxHelper;
  bones?: Record<string, THREE.Object3D>;
  lightObj?: THREE.Light;
  lightHelper?: THREE.Object3D;
  cameraHelper?: THREE.LineSegments;
  solidMat?: THREE.MeshStandardMaterial;
  pbrMat?: THREE.MeshPhysicalMaterial;
  wireMat?: THREE.MeshBasicMaterial;
  structuralKey: string;
}

// Reusable module-scope math objects (zero GC in loops)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _box = new THREE.Box3();
const _mat4 = new THREE.Matrix4();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function makeStructuralKey(obj: SceneObjectData): string {
  const posKey = obj.customPositions ? `c_${obj.customPositions.length}_${obj.customPositions[0]?.toFixed(3) ?? 0}` : 'base';
  const compKey = obj.compositeParts ? `comp_${obj.compositeParts.length}_${JSON.stringify(obj.compositeParts).length}` : '';
  const modKey = obj.modifiers.map((m) => `${m.id}:${m.enabled}:${m.type}:${m.levels}:${m.count}:${m.axisX}:${m.axisY}:${m.axisZ}:${m.strength}:${m.frequency}:${m.angle}:${m.factor}:${m.offsetX}:${m.offsetY}:${m.offsetZ}`).join('|');
  const lightKey = obj.lightProps ? `${obj.lightProps.lightKind}_${obj.lightProps.width}_${obj.lightProps.height}` : '';
  return `${obj.kind}_${obj.primitive ?? ''}_${obj.rigPreset ?? ''}_${posKey}_${compKey}_${modKey}_${lightKey}`;
}

export const Viewport3D = forwardRef<ViewportHandle, Viewport3DProps>(function Viewport3D(
  props,
  ref,
) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Latest props ref for imperative & event callbacks without tearing down WebGL
  const propsRef = useRef(props);
  propsRef.current = props;

  // Engine refs
  const engineRef = useRef<{
    scene: THREE.Scene;
    perspCamera: THREE.PerspectiveCamera;
    orthoCamera: THREE.OrthographicCamera;
    activeCamera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
    renderer: THREE.WebGLRenderer;
    orbit: OrbitControls;
    transform: TransformControls;
    isSoftwareGl: boolean;
    rootObjectsGroup: THREE.Group;
    gridHelper: THREE.GridHelper;
    axesHelper: THREE.AxesHelper;
    cursorMesh: THREE.Group;
    hemiLight: THREE.HemisphereLight;
    studioKeyLight: THREE.DirectionalLight;
    nodes: Map<string, BuiltRuntimeNode>;
    editClusters: VertexCluster[];
    editSelectedClusterIds: Set<number>;
    editHandleMesh: THREE.InstancedMesh | null;
    editProxy: THREE.Object3D;
    editProxyStartPos: THREE.Vector3;
    sculptBrushRing: THREE.Mesh;
    requestRender: () => void;
    camTransition: {
      active: boolean;
      targetPos: THREE.Vector3;
      targetLook: THREE.Vector3;
    };
    videoSnapshot?: {
      prevW: number;
      prevH: number;
      prevGrid: boolean;
      prevAxes: boolean;
      prevCursor: boolean;
      prevGizmo: boolean;
      prevCamPos: THREE.Vector3;
      prevTarget: THREE.Vector3;
      prevFov: number;
    };
  } | null>(null);

  // Rebuild PBR material from PrincipledMaterial config
  const buildPbrMaterial = (
    m: SceneObjectData['material'],
    maxAniso: number,
    isSoftwareGl: boolean,
  ): THREE.MeshPhysicalMaterial => {
    const texPair = getProceduralTexturePair(m.textureType, m.textureScale, maxAniso);
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(m.baseColor),
      metalness: m.metallic,
      roughness: m.roughness,
      ior: m.ior,
      transmission: isSoftwareGl ? 0 : m.transmission,
      thickness: m.transmission > 0 ? 1.2 : 0,
      clearcoat: m.clearcoat,
      clearcoatRoughness: m.clearcoatRoughness,
      sheen: m.sheen,
      sheenColor: new THREE.Color(m.sheenColor),
      emissive: new THREE.Color(m.emissionColor),
      emissiveIntensity: m.emissionStrength,
      transparent: m.opacity < 1 || (isSoftwareGl && m.transmission > 0.2),
      opacity: isSoftwareGl && m.transmission > 0.2 ? Math.max(0.35, 1 - m.transmission * 0.65) : m.opacity,
      flatShading: m.flatShading,
      wireframe: m.wireframe,
      map: texPair?.map ?? null,
      bumpMap: texPair?.bumpMap ?? null,
      bumpScale: texPair ? m.bumpScale : 0,
      side: THREE.DoubleSide,
    });
    return mat;
  };

  // Expose imperative actions
  useImperativeHandle(ref, () => ({
    setCameraView: (preset: CameraViewPreset) => {
      const eng = engineRef.current;
      if (!eng) return;

      const lookTarget = new THREE.Vector3(0, 0.9, 0);
      const selNode = propsRef.current.selectedId
        ? eng.nodes.get(propsRef.current.selectedId)
        : undefined;

      if (preset === 'frame' && selNode) {
        _box.setFromObject(selNode.group);
        if (!_box.isEmpty()) {
          _box.getCenter(lookTarget);
          const size = _box.getSize(_vec3A).length();
          const dist = Math.max(2.6, size * 1.45);
          const dir = eng.activeCamera.position.clone().sub(eng.orbit.target).normalize();
          eng.camTransition.targetLook.copy(lookTarget);
          eng.camTransition.targetPos.copy(lookTarget).addScaledVector(dir, dist);
          eng.camTransition.active = true;
          eng.requestRender();
          return;
        }
      }

      if (preset === 'camera') {
        const camObj = propsRef.current.objects.find((o) => o.kind === 'camera');
        if (camObj) {
          eng.camTransition.targetPos.set(...camObj.position);
          eng.camTransition.targetLook.set(0, 0.9, 0);
          eng.camTransition.active = true;
          eng.requestRender();
          return;
        }
      }

      const dist = eng.activeCamera.position.distanceTo(eng.orbit.target) || 8;
      const offsetMap: Record<Exclude<CameraViewPreset, 'camera' | 'frame'>, [number, number, number]> = {
        front: [0, 0, dist],
        back: [0, 0, -dist],
        right: [dist, 0, 0],
        left: [-dist, 0, 0],
        top: [0, dist, 0.01],
        bottom: [0, -dist, 0.01],
      };

      if (preset in offsetMap) {
        const off = offsetMap[preset as keyof typeof offsetMap];
        eng.camTransition.targetLook.copy(eng.orbit.target);
        eng.camTransition.targetPos.set(
          eng.orbit.target.x + off[0],
          eng.orbit.target.y + off[1],
          eng.orbit.target.z + off[2],
        );
        eng.camTransition.active = true;
        eng.requestRender();
      }
    },

    setCinemaCamera: (
      pos: [number, number, number],
      target: [number, number, number],
      focalLengthMm?: number,
      immediate?: boolean,
    ) => {
      const eng = engineRef.current;
      if (!eng) return;
      if (typeof focalLengthMm === 'number') {
        eng.perspCamera.fov = focalLengthToFov(focalLengthMm);
        eng.perspCamera.updateProjectionMatrix();
      }
      if (immediate) {
        eng.camTransition.active = false;
        eng.activeCamera.position.set(...pos);
        eng.orbit.target.set(...target);
        eng.orbit.update();
      } else {
        eng.camTransition.targetPos.set(...pos);
        eng.camTransition.targetLook.set(...target);
        eng.camTransition.active = true;
      }
      eng.requestRender();
    },

    getCurrentCameraState: () => {
      const eng = engineRef.current;
      if (!eng) return null;
      return {
        position: [
          Number(eng.activeCamera.position.x.toFixed(2)),
          Number(eng.activeCamera.position.y.toFixed(2)),
          Number(eng.activeCamera.position.z.toFixed(2)),
        ],
        target: [
          Number(eng.orbit.target.x.toFixed(2)),
          Number(eng.orbit.target.y.toFixed(2)),
          Number(eng.orbit.target.z.toFixed(2)),
        ],
      };
    },

    renderStill: (width: number, height: number) => {
      const eng = engineRef.current;
      if (!eng) return '';
      const prevW = mountRef.current?.clientWidth ?? 1280;
      const prevH = mountRef.current?.clientHeight ?? 720;

      // Temporarily hide viewport helpers for clean render
      const prevGrid = eng.gridHelper.visible;
      const prevAxes = eng.axesHelper.visible;
      const prevCursor = eng.cursorMesh.visible;
      const prevGizmo = eng.transform.getHelper().visible;

      eng.gridHelper.visible = false;
      eng.axesHelper.visible = false;
      eng.cursorMesh.visible = false;
      eng.transform.getHelper().visible = false;

      eng.nodes.forEach((n) => {
        if (n.selectionBox) n.selectionBox.visible = false;
        if (n.lightHelper) n.lightHelper.visible = false;
        if (n.cameraHelper) n.cameraHelper.visible = false;
        if (n.wireOverlay) n.wireOverlay.visible = false;
        n.group.visible = n.data.renderVisible;
        n.group.traverse((c) => {
          if (c.userData.isRenderHiddenGizmo || c.userData.isBoneHelper) {
            c.visible = false;
          }
        });
      });

      const targetW = Math.min(width, 1920);
      const targetH = Math.min(height, 1080);
      eng.renderer.setSize(targetW, targetH, false);
      if (eng.activeCamera instanceof THREE.PerspectiveCamera) {
        eng.activeCamera.aspect = targetW / targetH;
        eng.activeCamera.updateProjectionMatrix();
      }
      eng.renderer.render(eng.scene, eng.activeCamera);
      const dataUrl = eng.renderer.domElement.toDataURL('image/png');

      // Restore viewport state
      eng.renderer.setSize(prevW, prevH, false);
      if (eng.activeCamera instanceof THREE.PerspectiveCamera) {
        eng.activeCamera.aspect = prevW / Math.max(1, prevH);
        eng.activeCamera.updateProjectionMatrix();
      }
      eng.gridHelper.visible = prevGrid;
      eng.axesHelper.visible = prevAxes;
      eng.cursorMesh.visible = prevCursor;
      eng.transform.getHelper().visible = prevGizmo;

      eng.nodes.forEach((n) => {
        n.group.visible = n.data.visible;
        if (n.lightHelper) n.lightHelper.visible = propsRef.current.viewportSettings.showGizmos;
        if (n.cameraHelper) n.cameraHelper.visible = propsRef.current.viewportSettings.showGizmos;
        if (n.wireOverlay) n.wireOverlay.visible = propsRef.current.viewportSettings.showWireframeOverlay;
        n.group.traverse((c) => {
          if (c.userData.isRenderHiddenGizmo) {
            c.visible = propsRef.current.viewportSettings.showGizmos;
          }
          if (c.userData.isBoneHelper) {
            c.visible =
              propsRef.current.viewportSettings.showBones &&
              (propsRef.current.interactionMode === 'pose' ||
                n.data.id === propsRef.current.selectedId);
          }
        });
      });

      eng.requestRender();
      return dataUrl;
    },

    beginVideoRender: (width: number, height: number) => {
      const eng = engineRef.current;
      if (!eng) return false;

      const prevW = mountRef.current?.clientWidth ?? 1280;
      const prevH = mountRef.current?.clientHeight ?? 720;

      eng.videoSnapshot = {
        prevW,
        prevH,
        prevGrid: eng.gridHelper.visible,
        prevAxes: eng.axesHelper.visible,
        prevCursor: eng.cursorMesh.visible,
        prevGizmo: eng.transform.getHelper().visible,
        prevCamPos: eng.perspCamera.position.clone(),
        prevTarget: eng.orbit.target.clone(),
        prevFov: eng.perspCamera.fov,
      };

      eng.camTransition.active = false;
      eng.gridHelper.visible = false;
      eng.axesHelper.visible = false;
      eng.cursorMesh.visible = false;
      eng.transform.getHelper().visible = false;

      eng.nodes.forEach((n) => {
        if (n.selectionBox) n.selectionBox.visible = false;
        if (n.lightHelper) n.lightHelper.visible = false;
        if (n.cameraHelper) n.cameraHelper.visible = false;
        if (n.wireOverlay) n.wireOverlay.visible = false;
        n.group.visible = n.data.renderVisible;
        n.group.traverse((c) => {
          if (c.userData.isRenderHiddenGizmo || c.userData.isBoneHelper) {
            c.visible = false;
          }
        });
      });

      const targetW = Math.min(width, 1920);
      const targetH = Math.min(height, 1080);
      eng.renderer.setSize(targetW, targetH, false);
      eng.perspCamera.aspect = targetW / targetH;
      eng.perspCamera.updateProjectionMatrix();
      return true;
    },

    renderVideoFrame: (frame: number, shot: CinemaShot | null) => {
      const eng = engineRef.current;
      if (!eng) return null;

      // Evaluate all objects & bone rigs at this exact frame
      eng.nodes.forEach((node) => {
        const evalT = evaluateObjectAtFrame(node.data, frame);
        node.group.position.set(...evalT.position);
        node.group.rotation.set(
          THREE.MathUtils.degToRad(evalT.rotation[0]),
          THREE.MathUtils.degToRad(evalT.rotation[1]),
          THREE.MathUtils.degToRad(evalT.rotation[2]),
        );
        node.group.scale.set(...evalT.scale);

        if (node.bones) {
          const poseMap: BonePoseMap = evalT.bonePoses ?? node.data.bonePoses ?? {};
          Object.entries(node.bones).forEach(([bName, boneObj]) => {
            const p = poseMap[bName];
            if (p) {
              boneObj.rotation.set(
                THREE.MathUtils.degToRad(p.rx),
                THREE.MathUtils.degToRad(p.ry),
                THREE.MathUtils.degToRad(p.rz),
              );
            } else {
              boneObj.rotation.set(0, 0, 0);
            }
          });
        }
      });

      // Position cinema camera with subtle organic Pixar-style dolly push across the shot
      if (shot) {
        const span = Math.max(1, shot.endFrame - shot.startFrame);
        const t = Math.min(1, Math.max(0, (frame - shot.startFrame) / span));
        _vec3A.set(...shot.cameraPosition);
        _vec3B.set(...shot.cameraTarget);
        // Subtle 6% push-in toward target + gentle lateral drift for cinema motion
        _vec3A.lerp(_vec3B, t * 0.06);
        _vec3A.x += Math.sin(t * Math.PI) * 0.14;

        eng.perspCamera.position.copy(_vec3A);
        eng.perspCamera.fov = focalLengthToFov(shot.focalLength);
        eng.perspCamera.updateProjectionMatrix();
        eng.perspCamera.lookAt(_vec3B);
      }

      eng.renderer.render(eng.scene, eng.perspCamera);
      return eng.renderer.domElement;
    },

    endVideoRender: () => {
      const eng = engineRef.current;
      if (!eng) return;
      const snap = eng.videoSnapshot;
      if (snap) {
        eng.renderer.setSize(snap.prevW, snap.prevH, false);
        eng.perspCamera.position.copy(snap.prevCamPos);
        eng.orbit.target.copy(snap.prevTarget);
        eng.perspCamera.fov = snap.prevFov;
        eng.perspCamera.aspect = snap.prevW / Math.max(1, snap.prevH);
        eng.perspCamera.updateProjectionMatrix();
        eng.orbit.update();

        eng.gridHelper.visible = snap.prevGrid;
        eng.axesHelper.visible = snap.prevAxes;
        eng.cursorMesh.visible = snap.prevCursor;
        eng.transform.getHelper().visible = snap.prevGizmo;
        eng.videoSnapshot = undefined;
      }

      eng.nodes.forEach((n) => {
        n.group.visible = n.data.visible;
        if (n.lightHelper) n.lightHelper.visible = propsRef.current.viewportSettings.showGizmos;
        if (n.cameraHelper) n.cameraHelper.visible = propsRef.current.viewportSettings.showGizmos;
        if (n.wireOverlay) n.wireOverlay.visible = propsRef.current.viewportSettings.showWireframeOverlay;
        n.group.traverse((c) => {
          if (c.userData.isRenderHiddenGizmo) {
            c.visible = propsRef.current.viewportSettings.showGizmos;
          }
          if (c.userData.isBoneHelper) {
            c.visible =
              propsRef.current.viewportSettings.showBones &&
              (propsRef.current.interactionMode === 'pose' ||
                n.data.id === propsRef.current.selectedId);
          }
        });
      });

      eng.requestRender();
    },

    getExportGroup: () => {
      const eng = engineRef.current;
      const exportGroup = new THREE.Group();
      if (!eng) return exportGroup;
      eng.nodes.forEach((node) => {
        if (node.data.kind === 'mesh' || node.data.kind === 'rig') {
          exportGroup.add(node.group.clone(true));
        }
      });
      return exportGroup;
    },

    runEditCommand: (cmd: EditCommand) => {
      const eng = engineRef.current;
      const { selectedId, onCommitMeshGeometry } = propsRef.current;
      if (!eng || !selectedId) return;
      const node = eng.nodes.get(selectedId);
      if (!node || !node.mainMesh || !node.baseGeo) return;

      if (cmd === 'selectAll') {
        eng.editSelectedClusterIds = new Set(eng.editClusters.map((c) => c.id));
        syncEditHandles();
        propsRef.current.onEditSelectionCountChange?.(eng.editSelectedClusterIds.size);
        eng.requestRender();
        return;
      }
      if (cmd === 'deselect') {
        eng.editSelectedClusterIds.clear();
        syncEditHandles();
        propsRef.current.onEditSelectionCountChange?.(0);
        eng.requestRender();
        return;
      }
      if (cmd === 'resetMesh') {
        const fresh = buildBaseMeshGeometry(node.data.primitive ?? 'cube');
        const posArr = Array.from(fresh.attributes.position.array as Float32Array);
        const normArr = Array.from(fresh.attributes.normal.array as Float32Array);
        onCommitMeshGeometry(selectedId, posArr, normArr);
        return;
      }

      let nextGeo: THREE.BufferGeometry | null = null;
      if (cmd === 'extrude') {
        nextGeo = extrudeSelectedClusters(node.baseGeo, eng.editClusters, eng.editSelectedClusterIds, 0.35);
      } else if (cmd === 'scaleUp') {
        nextGeo = scaleSelectedClusters(node.baseGeo, eng.editClusters, eng.editSelectedClusterIds, 1.18);
      } else if (cmd === 'scaleDown') {
        nextGeo = scaleSelectedClusters(node.baseGeo, eng.editClusters, eng.editSelectedClusterIds, 0.84);
      } else if (cmd === 'subdivide') {
        nextGeo = subdivideEditMesh(node.baseGeo);
        eng.editSelectedClusterIds.clear();
      } else if (cmd === 'smooth') {
        nextGeo = smoothGeometryVertices(node.baseGeo, 1, 0.4);
      }

      if (nextGeo) {
        const posArr = Array.from(nextGeo.attributes.position.array as Float32Array);
        if (!nextGeo.attributes.normal) nextGeo.computeVertexNormals();
        const normArr = Array.from(nextGeo.attributes.normal.array as Float32Array);
        onCommitMeshGeometry(selectedId, posArr, normArr);
      }
    },
  }));

  function syncEditHandles() {
    const eng = engineRef.current;
    if (!eng) return;

    if (eng.editHandleMesh) {
      eng.scene.remove(eng.editHandleMesh);
      eng.editHandleMesh.geometry.dispose();
      (eng.editHandleMesh.material as THREE.Material).dispose();
      eng.editHandleMesh = null;
    }

    const { interactionMode, selectedId } = propsRef.current;
    if (interactionMode !== 'edit' || !selectedId) {
      if (eng.transform.object === eng.editProxy) {
        eng.transform.detach();
      }
      return;
    }

    const node = eng.nodes.get(selectedId);
    if (!node || !node.baseGeo || !node.mainMesh) return;

    eng.editClusters = buildVertexClusters(node.baseGeo);
    const count = eng.editClusters.length;
    if (count === 0) return;

    const handleGeo = new THREE.SphereGeometry(0.032, 8, 8);
    const handleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      depthTest: false,
    });
    const inst = new THREE.InstancedMesh(handleGeo, handleMat, count);
    inst.renderOrder = 995;
    inst.frustumCulled = false;

    node.group.updateMatrixWorld(true);
    const colNormal = new THREE.Color(0x1f2937);
    const colSelected = new THREE.Color(0xf97316);

    for (let i = 0; i < count; i++) {
      _vec3A.copy(eng.editClusters[i].position).applyMatrix4(node.group.matrixWorld);
      _mat4.makeTranslation(_vec3A.x, _vec3A.y, _vec3A.z);
      inst.setMatrixAt(i, _mat4);
      inst.setColorAt(i, eng.editSelectedClusterIds.has(i) ? colSelected : colNormal);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();

    eng.editHandleMesh = inst;
    eng.scene.add(inst);

    // Position editProxy at centroid of selected clusters
    if (eng.editSelectedClusterIds.size > 0) {
      const centroid = new THREE.Vector3();
      let n = 0;
      eng.editSelectedClusterIds.forEach((cid) => {
        const c = eng.editClusters[cid];
        if (c) {
          _vec3A.copy(c.position).applyMatrix4(node.group.matrixWorld);
          centroid.add(_vec3A);
          n++;
        }
      });
      if (n > 0) {
        centroid.divideScalar(n);
        eng.editProxy.position.copy(centroid);
        eng.editProxyStartPos.copy(centroid);
        eng.transform.setMode('translate');
        eng.transform.attach(eng.editProxy);
      }
    } else if (eng.transform.object === eng.editProxy) {
      eng.transform.detach();
    }
  }

  // Initialize Three.js WebGLRenderer, Scene, RoomEnvironment, OrbitControls, TransformControls ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    RectAreaLightUniformsLib.init();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = propsRef.current.worldSettings.exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 1000;
    const height = container.clientHeight || 650;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(propsRef.current.worldSettings.backgroundColor);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const perspCamera = new THREE.PerspectiveCamera(45, width / height, 0.1, 400);
    perspCamera.position.set(5.8, 3.8, 6.8);

    const aspect = width / height;
    const frustum = 7.5;
    const orthoCamera = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      400,
    );
    orthoCamera.position.copy(perspCamera.position);

    const activeCamera: THREE.PerspectiveCamera | THREE.OrthographicCamera = perspCamera;

    const orbit = new OrbitControls(activeCamera, renderer.domElement);
    orbit.target.set(0, 0.9, 0);
    orbit.enableDamping = !isSoftwareGl;
    orbit.dampingFactor = 0.08;
    orbit.minDistance = 1.0;
    orbit.maxDistance = 120;
    orbit.update();

    const transform = new TransformControls(activeCamera, renderer.domElement);
    transform.setSize(0.85);
    scene.add(transform.getHelper());

    // Studio Grid & Axes
    const gridHelper = new THREE.GridHelper(24, 24, 0x4b5563, 0x32363e);
    (gridHelper.material as THREE.Material).polygonOffset = true;
    (gridHelper.material as THREE.Material).polygonOffsetFactor = -1;
    (gridHelper.material as THREE.Material).polygonOffsetUnits = -1;
    scene.add(gridHelper);

    const axesHelper = new THREE.AxesHelper(12);
    axesHelper.position.y = 0.004;
    scene.add(axesHelper);

    // Blender 3D Cursor
    const cursorMesh = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(0.14, 0.18, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide });
    cursorMesh.add(new THREE.Mesh(ringGeo, ringMat));
    const crossGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-0.24, 0.01, 0),
      new THREE.Vector3(0.24, 0.01, 0),
      new THREE.Vector3(0, 0.01, -0.24),
      new THREE.Vector3(0, 0.01, 0.24),
    ]);
    cursorMesh.add(new THREE.LineSegments(crossGeo, new THREE.LineBasicMaterial({ color: 0xffffff })));
    scene.add(cursorMesh);

    // Sculpt Brush 3D Ring Cursor
    const sculptBrushGeo = new THREE.RingGeometry(0.92, 1.0, 32);
    const sculptBrushMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      side: THREE.DoubleSide,
      depthTest: false,
      transparent: true,
      opacity: 0.85,
    });
    const sculptBrushRing = new THREE.Mesh(sculptBrushGeo, sculptBrushMat);
    sculptBrushRing.visible = false;
    sculptBrushRing.renderOrder = 998;
    scene.add(sculptBrushRing);

    // Base Studio Fill Lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x262626, 0.55);
    scene.add(hemiLight);

    const studioKeyLight = new THREE.DirectionalLight(0xfff5e4, 0.7);
    studioKeyLight.position.set(6, 10, 6);
    scene.add(studioKeyLight);

    const rootObjectsGroup = new THREE.Group();
    scene.add(rootObjectsGroup);

    const editProxy = new THREE.Object3D();
    scene.add(editProxy);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const camTransition = {
      active: false,
      targetPos: new THREE.Vector3(),
      targetLook: new THREE.Vector3(),
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;

        if (camTransition.active) {
          const alpha = isSoftwareGl ? 0.45 : 0.2;
          eng.activeCamera.position.lerp(camTransition.targetPos, alpha);
          orbit.target.lerp(camTransition.targetLook, alpha);
          if (
            eng.activeCamera.position.distanceTo(camTransition.targetPos) < 0.02 &&
            orbit.target.distanceTo(camTransition.targetLook) < 0.02
          ) {
            eng.activeCamera.position.copy(camTransition.targetPos);
            orbit.target.copy(camTransition.targetLook);
            camTransition.active = false;
          } else {
            renderDirty = true;
          }
        }

        orbit.update();
        renderer.render(scene, eng.activeCamera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    const eng = {
      scene,
      perspCamera,
      orthoCamera,
      activeCamera,
      renderer,
      orbit,
      transform,
      isSoftwareGl,
      rootObjectsGroup,
      gridHelper,
      axesHelper,
      cursorMesh,
      hemiLight,
      studioKeyLight,
      nodes: new Map<string, BuiltRuntimeNode>(),
      editClusters: [] as VertexCluster[],
      editSelectedClusterIds: new Set<number>(),
      editHandleMesh: null as THREE.InstancedMesh | null,
      editProxy,
      editProxyStartPos: new THREE.Vector3(),
      sculptBrushRing,
      requestRender,
      camTransition,
    };
    engineRef.current = eng;

    // OrbitControls events
    orbit.addEventListener('start', () => {
      camTransition.active = false;
    });
    orbit.addEventListener('change', () => {
      requestRender();
    });

    // TransformControls dragging & commit
    transform.addEventListener('dragging-changed', (event) => {
      orbit.enabled = !event.value;
      if (!event.value) {
        const mode = propsRef.current.interactionMode;
        const selId = propsRef.current.selectedId;
        if (!selId) return;

        if (mode === 'object') {
          const node = eng.nodes.get(selId);
          if (node) {
            propsRef.current.onCommitTransform(
              selId,
              [
                Number(node.group.position.x.toFixed(3)),
                Number(node.group.position.y.toFixed(3)),
                Number(node.group.position.z.toFixed(3)),
              ],
              [
                Number(THREE.MathUtils.radToDeg(node.group.rotation.x).toFixed(2)),
                Number(THREE.MathUtils.radToDeg(node.group.rotation.y).toFixed(2)),
                Number(THREE.MathUtils.radToDeg(node.group.rotation.z).toFixed(2)),
              ],
              [
                Number(node.group.scale.x.toFixed(3)),
                Number(node.group.scale.y.toFixed(3)),
                Number(node.group.scale.z.toFixed(3)),
              ],
            );
          }
        } else if (mode === 'pose' && propsRef.current.selectedBone) {
          const node = eng.nodes.get(selId);
          const bone = node?.bones?.[propsRef.current.selectedBone];
          if (bone) {
            propsRef.current.onCommitBonePose(
              selId,
              propsRef.current.selectedBone,
              Number(THREE.MathUtils.radToDeg(bone.rotation.x).toFixed(1)),
              Number(THREE.MathUtils.radToDeg(bone.rotation.y).toFixed(1)),
              Number(THREE.MathUtils.radToDeg(bone.rotation.z).toFixed(1)),
            );
          }
        } else if (mode === 'edit' && transform.object === eng.editProxy) {
          const node = eng.nodes.get(selId);
          if (node && node.baseGeo) {
            const worldDelta = eng.editProxy.position.clone().sub(eng.editProxyStartPos);
            if (worldDelta.lengthSq() > 1e-6) {
              node.group.updateMatrixWorld(true);
              const invQuat = node.group.getWorldQuaternion(_quat).invert();
              const localDelta = worldDelta.clone().applyQuaternion(invQuat);
              localDelta.x /= node.group.scale.x || 1;
              localDelta.y /= node.group.scale.y || 1;
              localDelta.z /= node.group.scale.z || 1;

              const updated = translateSelectedClusters(
                node.baseGeo,
                eng.editClusters,
                eng.editSelectedClusterIds,
                localDelta,
              );
              const posArr = Array.from(updated.attributes.position.array as Float32Array);
              const normArr = Array.from(updated.attributes.normal.array as Float32Array);
              propsRef.current.onCommitMeshGeometry(selId, posArr, normArr);
            }
          }
        }
      }
      requestRender();
    });

    transform.addEventListener('change', () => {
      requestRender();
    });

    // Raycaster & Pointer Interactions (Select, Edit Vertex Select, Sculpt Brush)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownXY = { x: 0, y: 0 };
    let isSculpting = false;
    let sculptDirty = false;
    let lastSculptWorldPoint = new THREE.Vector3();

    const updateNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      pointerDownXY = { x: e.clientX, y: e.clientY };

      // Sculpt stroke start
      if (propsRef.current.interactionMode === 'sculpt' && propsRef.current.selectedId) {
        const node = eng.nodes.get(propsRef.current.selectedId);
        if (node && node.mainMesh && node.baseGeo) {
          updateNdc(e);
          raycaster.setFromCamera(pointerNdc, eng.activeCamera);
          const hits = raycaster.intersectObject(node.mainMesh, false);
          if (hits.length > 0) {
            orbit.enabled = false;
            isSculpting = true;
            sculptDirty = false;
            lastSculptWorldPoint.copy(hits[0].point);
            applySculptAtHit(node, hits[0]);
          }
        }
      }
    };

    const applySculptAtHit = (
      node: BuiltRuntimeNode,
      hit: THREE.Intersection,
      worldDelta?: THREE.Vector3,
    ) => {
      if (!node.mainMesh || !node.baseGeo) return;
      const { sculptSettings } = propsRef.current;

      node.group.updateMatrixWorld(true);
      const invMat = _mat4.copy(node.group.matrixWorld).invert();
      const localPt = hit.point.clone().applyMatrix4(invMat);
      const localNorm = hit.face
        ? hit.face.normal.clone().normalize()
        : new THREE.Vector3(0, 1, 0);

      let grabLocal: THREE.Vector3 | undefined;
      if (worldDelta) {
        const invQ = node.group.getWorldQuaternion(_quat).invert();
        grabLocal = worldDelta.clone().applyQuaternion(invQ);
      }

      const modified = applySculptStroke(
        node.baseGeo,
        localPt,
        localNorm,
        sculptSettings.brush,
        sculptSettings.radius,
        sculptSettings.strength,
        sculptSettings.invert,
        sculptSettings.symmetryX,
        grabLocal,
      );
      if (modified) {
        sculptDirty = true;
        node.mainMesh.geometry.dispose();
        node.mainMesh.geometry = applyModifiersToGeometry(node.baseGeo, node.data.modifiers);
        eng.requestRender();
      }
    };

    let lastHoverTime = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.interactionMode === 'sculpt' && propsRef.current.selectedId) {
        const node = eng.nodes.get(propsRef.current.selectedId);
        if (!node || !node.mainMesh) return;

        if (isSculpting) {
          updateNdc(e);
          raycaster.setFromCamera(pointerNdc, eng.activeCamera);
          const hits = raycaster.intersectObject(node.mainMesh, false);
          if (hits.length > 0) {
            const worldDelta = hits[0].point.clone().sub(lastSculptWorldPoint);
            lastSculptWorldPoint.copy(hits[0].point);
            applySculptAtHit(node, hits[0], worldDelta);
          }
          return;
        }

        // Hover sculpt ring preview (throttled)
        const now = performance.now();
        if (now - lastHoverTime < 28) return;
        lastHoverTime = now;
        updateNdc(e);
        raycaster.setFromCamera(pointerNdc, eng.activeCamera);
        const hits = raycaster.intersectObject(node.mainMesh, false);
        if (hits.length > 0 && hits[0].face) {
          const r = propsRef.current.sculptSettings.radius;
          eng.sculptBrushRing.visible = true;
          eng.sculptBrushRing.scale.setScalar(r);
          eng.sculptBrushRing.position.copy(hits[0].point);
          const worldNorm = hits[0].face.normal
            .clone()
            .transformDirection(node.group.matrixWorld)
            .normalize();
          eng.sculptBrushRing.position.addScaledVector(worldNorm, 0.015);
          eng.sculptBrushRing.lookAt(eng.sculptBrushRing.position.clone().add(worldNorm));
        } else {
          eng.sculptBrushRing.visible = false;
        }
        eng.requestRender();
      } else if (eng.sculptBrushRing.visible) {
        eng.sculptBrushRing.visible = false;
        eng.requestRender();
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isSculpting) {
        isSculpting = false;
        orbit.enabled = true;
        const selId = propsRef.current.selectedId;
        if (sculptDirty && selId) {
          const node = eng.nodes.get(selId);
          if (node?.baseGeo) {
            const posArr = Array.from(node.baseGeo.attributes.position.array as Float32Array);
            const normArr = Array.from(node.baseGeo.attributes.normal.array as Float32Array);
            propsRef.current.onCommitMeshGeometry(selId, posArr, normArr);
          }
        }
        return;
      }

      if (e.button !== 0) return;
      const moveDist = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y);
      if (moveDist > 5 || eng.transform.dragging) return;

      updateNdc(e);
      raycaster.setFromCamera(pointerNdc, eng.activeCamera);

      // 3D Cursor placement tool
      if (propsRef.current.transformTool === 'cursor') {
        const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
        const pt = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(ground, pt)) {
          eng.cursorMesh.position.copy(pt);
          eng.requestRender();
        }
        return;
      }

      // Edit Mode vertex picking
      if (propsRef.current.interactionMode === 'edit' && eng.editHandleMesh) {
        const hits = raycaster.intersectObject(eng.editHandleMesh, false);
        if (hits.length > 0 && hits[0].instanceId !== undefined) {
          const cid = hits[0].instanceId;
          if (e.shiftKey) {
            if (eng.editSelectedClusterIds.has(cid)) eng.editSelectedClusterIds.delete(cid);
            else eng.editSelectedClusterIds.add(cid);
          } else {
            eng.editSelectedClusterIds.clear();
            eng.editSelectedClusterIds.add(cid);
          }
          syncEditHandles();
          propsRef.current.onEditSelectionCountChange?.(eng.editSelectedClusterIds.size);
          eng.requestRender();
          return;
        }
      }

      // Pose Mode bone picking
      if (propsRef.current.interactionMode === 'pose' && propsRef.current.selectedId) {
        const node = eng.nodes.get(propsRef.current.selectedId);
        if (node && node.bones) {
          const hits = raycaster.intersectObjects(node.group.children, true);
          const boneHit = hits.find((h) => h.object.userData.boneName);
          if (boneHit) {
            propsRef.current.onSelectBone(boneHit.object.userData.boneName);
            return;
          }
        }
      }

      // Standard Object Picking
      const hits = raycaster.intersectObjects(eng.rootObjectsGroup.children, true);
      const validHit = hits.find((h) => h.object.userData.studioId);
      if (validHit) {
        propsRef.current.onSelectObject(validHit.object.userData.studioId);
      } else if (propsRef.current.interactionMode === 'object') {
        propsRef.current.onSelectObject(null);
      }
    };

    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('pointerdown', onPointerDown);
    canvasEl.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      requestRender();
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(100, Math.floor(entry.contentRect.width));
      const h = Math.max(100, Math.floor(entry.contentRect.height));
      perspCamera.aspect = w / h;
      perspCamera.updateProjectionMatrix();

      const asp = w / h;
      orthoCamera.left = (-frustum * asp) / 2;
      orthoCamera.right = (frustum * asp) / 2;
      orthoCamera.top = frustum / 2;
      orthoCamera.bottom = -frustum / 2;
      orthoCamera.updateProjectionMatrix();

      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      canvasEl.removeEventListener('pointerdown', onPointerDown);
      canvasEl.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      orbit.dispose();
      transform.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, []);

  // Sync Scene Objects, Materials, Lights, Rigs, World, Viewport & Animation Frame
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;

    const {
      objects,
      selectedId,
      selectedBone,
      interactionMode,
      transformTool,
      transformSpace,
      viewportSettings,
      worldSettings,
      currentFrame,
      onStatsUpdate,
    } = props;

    // 1. World & Renderer settings
    eng.renderer.toneMappingExposure = worldSettings.exposure;
    eng.renderer.shadowMap.enabled = !eng.isSoftwareGl && worldSettings.shadowsEnabled;
    eng.scene.background = new THREE.Color(worldSettings.backgroundColor);
    eng.scene.environmentIntensity = worldSettings.environmentIntensity;
    eng.hemiLight.intensity = worldSettings.ambientIntensity;
    if (worldSettings.fogEnabled) {
      eng.scene.fog = new THREE.FogExp2(worldSettings.backgroundColor, worldSettings.fogDensity);
    } else {
      eng.scene.fog = null;
    }

    // 2. Camera Ortho vs Perspective & Cinema Focal Length
    const targetFov = focalLengthToFov(props.focalLength ?? 35);
    if (Math.abs(eng.perspCamera.fov - targetFov) > 0.05) {
      eng.perspCamera.fov = targetFov;
      eng.perspCamera.updateProjectionMatrix();
    }
    const targetCam = viewportSettings.isOrthographic ? eng.orthoCamera : eng.perspCamera;
    if (eng.activeCamera !== targetCam) {
      targetCam.position.copy(eng.activeCamera.position);
      targetCam.quaternion.copy(eng.activeCamera.quaternion);
      eng.activeCamera = targetCam;
      eng.orbit.object = targetCam;
      eng.transform.camera = targetCam;
      eng.orbit.update();
    }

    // 3. Viewport helpers
    eng.gridHelper.visible = viewportSettings.showGrid;
    eng.axesHelper.visible = viewportSettings.showAxes;
    eng.cursorMesh.visible = viewportSettings.showGizmos;

    // 4. Reconcile SceneObjectData -> Three.js Nodes
    const activeIds = new Set(objects.map((o) => o.id));
    for (const [id, node] of eng.nodes.entries()) {
      if (!activeIds.has(id)) {
        if (eng.transform.object === node.group || (node.bones && Object.values(node.bones).includes(eng.transform.object as THREE.Object3D))) {
          eng.transform.detach();
        }
        eng.rootObjectsGroup.remove(node.group);
        if (node.lightHelper) eng.scene.remove(node.lightHelper);
        if (node.cameraHelper) eng.scene.remove(node.cameraHelper);
        if (node.selectionBox) eng.scene.remove(node.selectionBox);
        eng.nodes.delete(id);
      }
    }

    const maxAniso = eng.renderer.capabilities.getMaxAnisotropy();
    let totalVertices = 0;
    let totalTriangles = 0;
    let meshCount = 0;

    for (const obj of objects) {
      const sKey = makeStructuralKey(obj);
      let node = eng.nodes.get(obj.id);

      if (!node || node.structuralKey !== sKey) {
        // Remove previous node if structural rebuild needed
        if (node) {
          if (eng.transform.object === node.group) eng.transform.detach();
          eng.rootObjectsGroup.remove(node.group);
          if (node.lightHelper) eng.scene.remove(node.lightHelper);
          if (node.cameraHelper) eng.scene.remove(node.cameraHelper);
          if (node.selectionBox) eng.scene.remove(node.selectionBox);
        }

        const group = new THREE.Group();
        group.name = obj.name;
        group.userData.studioId = obj.id;
        const pbrMat = buildPbrMaterial(obj.material, maxAniso, eng.isSoftwareGl);
        const solidMat = new THREE.MeshStandardMaterial({
          color: 0x9aa3af,
          roughness: 0.55,
          metalness: 0.08,
          flatShading: obj.material.flatShading,
          side: THREE.DoubleSide,
        });
        const wireMat = new THREE.MeshBasicMaterial({
          color: 0xe2e8f0,
          wireframe: true,
        });

        node = {
          data: obj,
          group,
          pbrMat,
          solidMat,
          wireMat,
          structuralKey: sKey,
        };

        if (obj.kind === 'mesh') {
          if (obj.primitive === 'composite' && obj.compositeParts && obj.compositeParts.length > 0) {
            const compGroup = buildCustomCompositeGroup(obj.compositeParts);
            compGroup.traverse((c) => {
              c.userData.studioId = obj.id;
            });
            group.add(compGroup);
          } else if (obj.primitive === 'tree' || obj.primitive === 'car' || obj.primitive === 'lamp') {
            const propGroup = buildCompositePropGroup(obj.primitive, pbrMat);
            propGroup.traverse((c) => {
              c.userData.studioId = obj.id;
            });
            group.add(propGroup);
          } else {
            let baseGeo: THREE.BufferGeometry;
            if (obj.customPositions && obj.customPositions.length > 0) {
              baseGeo = new THREE.BufferGeometry();
              baseGeo.setAttribute(
                'position',
                new THREE.BufferAttribute(new Float32Array(obj.customPositions), 3),
              );
              if (obj.customNormals && obj.customNormals.length === obj.customPositions.length) {
                baseGeo.setAttribute(
                  'normal',
                  new THREE.BufferAttribute(new Float32Array(obj.customNormals), 3),
                );
              } else {
                baseGeo.computeVertexNormals();
              }
              const vCount = baseGeo.attributes.position.count;
              baseGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vCount * 2), 2));
            } else {
              baseGeo = buildBaseMeshGeometry(obj.primitive ?? 'cube');
            }

            const finalGeo = applyModifiersToGeometry(baseGeo, obj.modifiers);
            const mainMesh = new THREE.Mesh(finalGeo, pbrMat);
            mainMesh.castShadow = true;
            mainMesh.receiveShadow = true;
            mainMesh.userData.studioId = obj.id;
            group.add(mainMesh);

            const wireOverlay = new THREE.LineSegments(
              new THREE.WireframeGeometry(finalGeo),
              new THREE.LineBasicMaterial({ color: 0x111827, transparent: true, opacity: 0.35 }),
            );
            wireOverlay.userData.isWireOverlay = true;
            group.add(wireOverlay);

            node.baseGeo = baseGeo;
            node.mainMesh = mainMesh;
            node.wireOverlay = wireOverlay;
          }
        } else if (obj.kind === 'rig') {
          const rig = buildCharacterRig(obj.rigPreset ?? 'humanoid', pbrMat, obj.id);
          group.add(rig.root);
          node.bones = rig.bones;
        } else if (obj.kind === 'light' && obj.lightProps) {
          const lp = obj.lightProps;
          let light: THREE.Light;
          if (lp.lightKind === 'directional') {
            const dl = new THREE.DirectionalLight(lp.color, lp.intensity);
            dl.castShadow = !eng.isSoftwareGl && lp.castShadow;
            dl.shadow.mapSize.set(1024, 1024);
            dl.shadow.camera.near = 0.5;
            dl.shadow.camera.far = 35;
            const d = 10;
            dl.shadow.camera.left = -d;
            dl.shadow.camera.right = d;
            dl.shadow.camera.top = d;
            dl.shadow.camera.bottom = -d;
            dl.shadow.bias = -0.0005;
            dl.shadow.normalBias = 0.02;
            light = dl;
          } else if (lp.lightKind === 'spot') {
            const sl = new THREE.SpotLight(
              lp.color,
              lp.intensity,
              lp.distance,
              THREE.MathUtils.degToRad(lp.angle),
              lp.penumbra,
              1.5,
            );
            sl.castShadow = !eng.isSoftwareGl && lp.castShadow;
            light = sl;
          } else if (lp.lightKind === 'area' && !eng.isSoftwareGl) {
            light = new THREE.RectAreaLight(lp.color, lp.intensity, lp.width, lp.height);
          } else {
            const pl = new THREE.PointLight(lp.color, lp.intensity, lp.distance, 1.5);
            pl.castShadow = !eng.isSoftwareGl && lp.castShadow;
            light = pl;
          }
          group.add(light);
          node.lightObj = light;

          // Light gizmo proxy sphere for clicking
          const bulb = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 12, 10),
            new THREE.MeshBasicMaterial({ color: lp.color, wireframe: true }),
          );
          bulb.userData.studioId = obj.id;
          bulb.userData.isRenderHiddenGizmo = true;
          group.add(bulb);
        } else if (obj.kind === 'camera') {
          const camGizmo = new THREE.Mesh(
            new THREE.ConeGeometry(0.28, 0.48, 4),
            new THREE.MeshBasicMaterial({ color: 0x60a5fa, wireframe: true }),
          );
          camGizmo.rotation.x = Math.PI / 2;
          camGizmo.userData.studioId = obj.id;
          camGizmo.userData.isRenderHiddenGizmo = true;
          group.add(camGizmo);
        } else if (obj.kind === 'empty') {
          const emptyGizmo = new THREE.AxesHelper(0.75);
          emptyGizmo.userData.studioId = obj.id;
          emptyGizmo.userData.isRenderHiddenGizmo = true;
          group.add(emptyGizmo);
        }

        const selBox = new THREE.BoxHelper(group, 0xf97316);
        selBox.visible = false;
        eng.scene.add(selBox);
        node.selectionBox = selBox;

        eng.rootObjectsGroup.add(group);
        eng.nodes.set(obj.id, node);
      }

      // Update live properties without rebuilding geometry
      node.data = obj;
      node.group.visible = obj.visible;

      // Evaluate animation keyframes at currentFrame
      const evalT = evaluateObjectAtFrame(obj, currentFrame);
      node.group.position.set(...evalT.position);
      node.group.rotation.set(
        THREE.MathUtils.degToRad(evalT.rotation[0]),
        THREE.MathUtils.degToRad(evalT.rotation[1]),
        THREE.MathUtils.degToRad(evalT.rotation[2]),
      );
      node.group.scale.set(...evalT.scale);

      // Update character bone poses
      if (node.bones) {
        const poseMap: BonePoseMap = evalT.bonePoses ?? obj.bonePoses ?? {};
        Object.entries(node.bones).forEach(([bName, boneObj]) => {
          const p = poseMap[bName];
          if (p) {
            boneObj.rotation.set(
              THREE.MathUtils.degToRad(p.rx),
              THREE.MathUtils.degToRad(p.ry),
              THREE.MathUtils.degToRad(p.rz),
            );
          } else {
            boneObj.rotation.set(0, 0, 0);
          }
          boneObj.traverse((c) => {
            if (c.userData.isBoneHelper) {
              c.visible = viewportSettings.showBones && (interactionMode === 'pose' || obj.id === selectedId);
              const mat = (c as THREE.Mesh).material as THREE.MeshBasicMaterial;
              mat.color.setHex(obj.id === selectedId && bName === selectedBone ? 0x38bdf8 : 0xf59e0b);
            }
          });
        });
      }

      // Update PBR material properties live
      if (node.pbrMat) {
        const m = obj.material;
        node.pbrMat.color.set(m.baseColor);
        node.pbrMat.metalness = m.metallic;
        node.pbrMat.roughness = m.roughness;
        node.pbrMat.ior = m.ior;
        node.pbrMat.transmission = eng.isSoftwareGl ? 0 : m.transmission;
        node.pbrMat.clearcoat = m.clearcoat;
        node.pbrMat.clearcoatRoughness = m.clearcoatRoughness;
        node.pbrMat.sheen = m.sheen;
        node.pbrMat.sheenColor.set(m.sheenColor);
        node.pbrMat.emissive.set(m.emissionColor);
        node.pbrMat.emissiveIntensity = m.emissionStrength;
        node.pbrMat.flatShading = m.flatShading;
        node.pbrMat.wireframe = m.wireframe;
        node.pbrMat.opacity = m.opacity;
        node.pbrMat.transparent = m.opacity < 1 || (eng.isSoftwareGl && m.transmission > 0.2);

        const texPair = getProceduralTexturePair(m.textureType, m.textureScale, maxAniso);
        node.pbrMat.map = texPair?.map ?? null;
        node.pbrMat.bumpMap = texPair?.bumpMap ?? null;
        node.pbrMat.bumpScale = texPair ? m.bumpScale : 0;
        node.pbrMat.needsUpdate = true;
      }

      // Shading Mode overrides on mainMesh
      if (node.mainMesh && node.pbrMat && node.solidMat && node.wireMat) {
        if (viewportSettings.shading === 'wireframe') {
          node.mainMesh.material = node.wireMat;
        } else if (viewportSettings.shading === 'solid') {
          node.solidMat.flatShading = obj.material.flatShading;
          node.mainMesh.material = node.solidMat;
        } else {
          node.mainMesh.material = node.pbrMat;
        }
      }

      if (node.wireOverlay) {
        node.wireOverlay.visible =
          viewportSettings.showWireframeOverlay ||
          (interactionMode === 'edit' && obj.id === selectedId);
      }

      // Update light props live
      if (node.lightObj && obj.lightProps) {
        node.lightObj.color.set(obj.lightProps.color);
        node.lightObj.intensity = obj.lightProps.intensity;
        if (node.lightObj instanceof THREE.SpotLight) {
          node.lightObj.angle = THREE.MathUtils.degToRad(obj.lightProps.angle);
          node.lightObj.penumbra = obj.lightProps.penumbra;
          node.lightObj.distance = obj.lightProps.distance;
        } else if (node.lightObj instanceof THREE.PointLight) {
          node.lightObj.distance = obj.lightProps.distance;
        }
      }

      // Selection highlight box
      if (node.selectionBox) {
        if (obj.id === selectedId && viewportSettings.showGizmos && interactionMode !== 'sculpt') {
          node.selectionBox.setFromObject(node.group);
          node.selectionBox.visible = true;
        } else {
          node.selectionBox.visible = false;
        }
      }

      // Gather stats
      if (obj.kind === 'mesh' || obj.kind === 'rig') {
        meshCount += 1;
        node.group.traverse((c) => {
          if ((c as THREE.Mesh).isMesh && !c.userData.isBoneHelper) {
            const g = (c as THREE.Mesh).geometry;
            const vc = g.attributes.position?.count ?? 0;
            totalVertices += vc;
            totalTriangles += g.index ? Math.floor(g.index.count / 3) : Math.floor(vc / 3);
          }
        });
      }
    }

    onStatsUpdate({
      objects: objects.length,
      meshes: meshCount,
      vertices: totalVertices,
      triangles: totalTriangles,
    });

    // 5. TransformControls attachment & snapping
    eng.transform.setSpace(transformSpace === 'global' ? 'world' : 'local');
    if (viewportSettings.snapToGrid) {
      eng.transform.setTranslationSnap(viewportSettings.snapIncrement);
      eng.transform.setRotationSnap(THREE.MathUtils.degToRad(15));
      eng.transform.setScaleSnap(0.1);
    } else {
      eng.transform.setTranslationSnap(null);
      eng.transform.setRotationSnap(null);
      eng.transform.setScaleSnap(null);
    }

    const selectedNode = selectedId ? eng.nodes.get(selectedId) : undefined;
    if (interactionMode === 'object' && selectedNode && (transformTool === 'move' || transformTool === 'rotate' || transformTool === 'scale')) {
      const modeMap = { move: 'translate', rotate: 'rotate', scale: 'scale' } as const;
      eng.transform.setMode(modeMap[transformTool]);
      eng.transform.attach(selectedNode.group);
      eng.transform.getHelper().visible = viewportSettings.showGizmos;
    } else if (interactionMode === 'pose' && selectedNode?.bones && selectedBone && selectedNode.bones[selectedBone]) {
      eng.transform.setMode('rotate');
      eng.transform.attach(selectedNode.bones[selectedBone]);
      eng.transform.getHelper().visible = true;
    } else if (interactionMode === 'edit') {
      syncEditHandles();
    } else {
      eng.transform.detach();
    }

    if (interactionMode !== 'edit' && eng.editHandleMesh) {
      syncEditHandles();
    }

    eng.requestRender();
  }, [
    props.objects,
    props.selectedId,
    props.selectedBone,
    props.interactionMode,
    props.transformTool,
    props.transformSpace,
    props.viewportSettings,
    props.worldSettings,
    props.currentFrame,
  ]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#1b1d22]">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#181818]/90 text-center p-6 z-30">
          <p className="text-sm font-semibold text-[#e6e6e6] mb-1">WebGL Context Suspended</p>
          <p className="text-xs text-[#9ca3af]">
            Waiting for graphics hardware to restore the 3D viewport.
          </p>
        </div>
      )}
    </div>
  );
});
