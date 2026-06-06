import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { createCrystalMaterial, createGlowLight } from '../utils/Materials.js';
import { DeviceDetector } from '../utils/DeviceDetector.js';

export class StaticScene {
  constructor(scene, envMap, fontUrl) {
    this.scene = scene;
    this.envMap = envMap;
    this.fontUrl = fontUrl;
    this.group = new THREE.Group();
    this.crystals = [];
    this.titleMesh = null;
    this.loaded = false;
    this.scene.add(this.group);
    this._load();
  }

  _load() {
    const loader = new FontLoader();
    loader.load(
      this.fontUrl,
      (font) => {
        this._buildTitle(font);
        this._addCrystalFormations();
        this._addLights();
        this.loaded = true;
      }
    );
  }

  _buildTitle(font) {
    const size = DeviceDetector.isMobile() ? 1.2 : 2;
    const geo = new TextGeometry('STATIC', {
      font,
      size,
      depth: 0.6,
      curveSegments: DeviceDetector.isMobile() ? 6 : 12,
      bevelEnabled: true,
      bevelThickness: 0.15,
      bevelSize: 0.08,
      bevelSegments: 4,
    });
    geo.center();

    const mat = createCrystalMaterial(this.envMap);
    this.titleMesh = new THREE.Mesh(geo, mat);
    this.titleMesh.castShadow = true;

    const crystalNoise = this._generateCrystalNoise(geo, mat);
    this.titleMesh.add(crystalNoise);

    this.group.add(this.titleMesh);
    this.group.position.set(0, 3, -35);
  }

  _generateCrystalNoise(baseGeo, baseMat) {
    const group = new THREE.Group();
    const pos = baseGeo.attributes.position;
    const count = DeviceDetector.getParticleCount(200, 100, 40);

    for (let i = 0; i < count; i++) {
      const idx = Math.floor(Math.random() * pos.count);
      const x = pos.getX(idx) + (Math.random() - 0.5) * 0.3;
      const y = pos.getY(idx) + (Math.random() - 0.5) * 0.3;
      const z = pos.getZ(idx) + (Math.random() - 0.5) * 0.2;

      const crystalGeo = new THREE.OctahedronGeometry(0.03 + Math.random() * 0.08, 0);
      const crystalMat = baseMat.clone();
      crystalMat.roughness = 0.3 + Math.random() * 0.4;
      crystalMat.metalness = 0.85 + Math.random() * 0.15;

      const crystal = new THREE.Mesh(crystalGeo, crystalMat);
      crystal.position.set(x, y, z);
      crystal.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      group.add(crystal);
      this.crystals.push(crystal);
    }

    return group;
  }

  _addCrystalFormations() {
    const formationCount = DeviceDetector.getParticleCount(8, 5, 3);
    for (let i = 0; i < formationCount; i++) {
      const cluster = new THREE.Group();
      const shards = 3 + Math.floor(Math.random() * 5);

      for (let j = 0; j < shards; j++) {
        const h = 0.3 + Math.random() * 1.5;
        const geo = new THREE.ConeGeometry(0.1 + Math.random() * 0.15, h, 4);
        const mat = createCrystalMaterial(this.envMap);
        mat.roughness = 0.4 + Math.random() * 0.3;
        const shard = new THREE.Mesh(geo, mat);
        shard.position.set(
          (Math.random() - 0.5) * 2,
          (Math.random() - 0.5) * 1,
          (Math.random() - 0.5) * 0.5
        );
        shard.rotation.set(
          Math.random() * 0.5,
          Math.random() * Math.PI,
          Math.random() * 0.5
        );
        cluster.add(shard);
      }

      cluster.position.set(
        (Math.random() - 0.5) * 12,
        -2 + (Math.random() - 0.5) * 4,
        (Math.random() - 0.5) * 4
      );
      this.group.add(cluster);
    }
  }

  _addLights() {
    const key = createGlowLight(0xffffff, 3, 30);
    key.position.set(5, 8, 10);
    this.group.add(key);

    const fill = createGlowLight(0x00e5ff, 1.5, 20);
    fill.position.set(-6, 2, 8);
    this.group.add(fill);

    const rim = createGlowLight(0xa855f7, 1, 25);
    rim.position.set(0, -5, 12);
    this.group.add(rim);
  }

  update(time, sectionProgress) {
    if (!this.loaded) return;

    const fadeIn = THREE.MathUtils.clamp(sectionProgress * 3, 0, 1);
    const fadeOut = THREE.MathUtils.clamp(1 - (sectionProgress - 0.85) / 0.15, 0, 1);
    const opacity = fadeIn * fadeOut;

    this.group.visible = opacity > 0.01;

    if (this.titleMesh) {
      this.titleMesh.material.envMapIntensity = 2 + Math.sin(time * 0.8) * 0.5;
      this.titleMesh.rotation.y = Math.sin(time * 0.2) * 0.05;
    }

    this.crystals.forEach((c, i) => {
      c.rotation.y += 0.002;
      c.position.y += Math.sin(time + i) * 0.0005;
    });

    this.group.position.y = 3 + sectionProgress * -2;
  }

  setVisibility(visible) {
    this.group.visible = visible;
  }
}
