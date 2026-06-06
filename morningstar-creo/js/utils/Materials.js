import * as THREE from 'three';

export function createEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const scene = new THREE.Scene();
  const geo = new THREE.IcosahedronGeometry(1, 4);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x111118,
    side: THREE.BackSide,
  });
  scene.add(new THREE.Mesh(geo, mat));

  const lights = [
    { color: 0x00e5ff, intensity: 2, pos: [10, 10, 10] },
    { color: 0xa855f7, intensity: 1.5, pos: [-10, 5, -10] },
    { color: 0xffffff, intensity: 0.5, pos: [0, -10, 5] },
  ];
  lights.forEach((l) => {
    const light = new THREE.PointLight(l.color, l.intensity);
    light.position.set(...l.pos);
    scene.add(light);
  });

  const envMap = pmrem.fromScene(scene, 0.04).texture;
  pmrem.dispose();
  return envMap;
}

export function createWeldedMetalMaterial(envMap, options = {}) {
  const {
    color = 0x2a2a35,
    metalness = 0.95,
    roughness = 0.35,
    emissive = 0x000000,
    emissiveIntensity = 0,
  } = options;

  return new THREE.MeshPhysicalMaterial({
    color,
    metalness,
    roughness,
    envMap,
    envMapIntensity: 1.8,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
    emissive,
    emissiveIntensity,
    reflectivity: 1,
  });
}

export function createChromeMaterial(envMap) {
  return new THREE.MeshPhysicalMaterial({
    color: 0x3a3a48,
    metalness: 1,
    roughness: 0.08,
    envMap,
    envMapIntensity: 2.5,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
}

export function createGlassMaterial(envMap, tint = 0x00e5ff) {
  return new THREE.MeshPhysicalMaterial({
    color: 0x111118,
    metalness: 0.1,
    roughness: 0.05,
    transmission: 0.85,
    thickness: 0.5,
    envMap,
    envMapIntensity: 1.5,
    transparent: true,
    opacity: 0.7,
    emissive: tint,
    emissiveIntensity: 0.05,
  });
}

export function createCrystalMaterial(envMap) {
  return new THREE.MeshPhysicalMaterial({
    color: 0x3a3a45,
    metalness: 0.9,
    roughness: 0.55,
    envMap,
    envMapIntensity: 2,
    clearcoat: 0.3,
    clearcoatRoughness: 0.4,
    bumpScale: 0.3,
  });
}

export function createMirrorShardMaterial(envMap) {
  return new THREE.MeshPhysicalMaterial({
    color: 0x888899,
    metalness: 1,
    roughness: 0.02,
    envMap,
    envMapIntensity: 3,
    side: THREE.DoubleSide,
  });
}

export function createEnergyMaterial(color = 0x00e5ff) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
  });
}

export function addWeldingSeams(mesh, seamColor = 0x1a1a22) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, 15);
  const seamMat = new THREE.LineBasicMaterial({
    color: seamColor,
    transparent: true,
    opacity: 0.4,
  });
  const seams = new THREE.LineSegments(edges, seamMat);
  mesh.add(seams);
  return seams;
}

export function createGlowLight(color, intensity, distance) {
  const light = new THREE.PointLight(color, intensity, distance);
  light.decay = 2;
  return light;
}
