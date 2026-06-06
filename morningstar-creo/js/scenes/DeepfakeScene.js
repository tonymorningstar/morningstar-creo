import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import { createMirrorShardMaterial } from '../utils/Materials.js';
import { DeviceDetector } from '../utils/DeviceDetector.js';

export class DeepfakeScene {
  constructor(scene, envMap, fontUrl) {
    this.scene = scene;
    this.envMap = envMap;
    this.fontUrl = fontUrl;
    this.group = new THREE.Group();
    this.shards = [];
    this.loaded = false;
    this.scene.add(this.group);
    this._load();
  }

  _load() {
    const loader = new FontLoader();
    loader.load(
      this.fontUrl,
      (font) => {
        this._buildShardTitle(font);
        this._addAmbientShards();
        this.loaded = true;
      }
    );
  }

  _buildShardTitle(font) {
    const size = DeviceDetector.isMobile() ? 0.9 : 1.5;
    const geo = new TextGeometry('DEEPFAKE', {
      font,
      size,
      depth: 0.4,
      curveSegments: DeviceDetector.isMobile() ? 4 : 8,
      bevelEnabled: false,
    });
    geo.center();

    const pos = geo.attributes.position;
    const shardCount = DeviceDetector.getShardCount();
    const mat = createMirrorShardMaterial(this.envMap);

    const used = new Set();

    for (let i = 0; i < shardCount; i++) {
      const idx = Math.floor(Math.random() * pos.count);
      if (used.has(idx)) continue;
      used.add(idx);

      const x = pos.getX(idx);
      const y = pos.getY(idx);
      const z = pos.getZ(idx);

      const w = 0.02 + Math.random() * 0.06;
      const h = 0.02 + Math.random() * 0.08;
      const shardGeo = new THREE.PlaneGeometry(w, h);

      const shard = new THREE.Mesh(shardGeo, mat.clone());
      shard.position.set(x, y, z);
      shard.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );

      shard.userData = {
        origin: new THREE.Vector3(x, y, z),
        offset: new THREE.Vector3(
          (Math.random() - 0.5) * 0.8,
          (Math.random() - 0.5) * 0.8,
          (Math.random() - 0.5) * 0.5
        ),
        rotSpeed: (Math.random() - 0.5) * 0.02,
        phase: Math.random() * Math.PI * 2,
      };

      this.shards.push(shard);
      this.group.add(shard);
    }

    geo.dispose();
    this.group.position.set(0, 2, -55);
  }

  _addAmbientShards() {
    const count = DeviceDetector.getParticleCount(100, 50, 20);
    const mat = createMirrorShardMaterial(this.envMap);

    for (let i = 0; i < count; i++) {
      const shardGeo = new THREE.PlaneGeometry(
        0.05 + Math.random() * 0.1,
        0.05 + Math.random() * 0.1
      );
      const shard = new THREE.Mesh(shardGeo, mat.clone());
      shard.position.set(
        (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10
      );
      shard.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      shard.userData = {
        isAmbient: true,
        rotSpeed: (Math.random() - 0.5) * 0.01,
        floatSpeed: 0.5 + Math.random(),
        phase: Math.random() * Math.PI * 2,
      };
      this.shards.push(shard);
      this.group.add(shard);
    }
  }

  update(time, sectionProgress) {
    if (!this.loaded) return;

    const fadeIn = THREE.MathUtils.clamp((sectionProgress - 0.05) * 4, 0, 1);
    const fadeOut = THREE.MathUtils.clamp(1 - (sectionProgress - 0.85) / 0.15, 0, 1);
    const opacity = fadeIn * fadeOut;
    this.group.visible = opacity > 0.01;

    const separation = Math.sin(sectionProgress * Math.PI * 4) * 0.3;

    this.shards.forEach((shard) => {
      const d = shard.userData;

      if (d.isAmbient) {
        shard.rotation.x += d.rotSpeed;
        shard.rotation.y += d.rotSpeed * 0.7;
        shard.position.y += Math.sin(time * d.floatSpeed + d.phase) * 0.002;
        return;
      }

      const sepAmount = separation * (0.5 + Math.sin(d.phase) * 0.5);
      shard.position.set(
        d.origin.x + d.offset.x * sepAmount,
        d.origin.y + d.offset.y * sepAmount,
        d.origin.z + d.offset.z * sepAmount
      );

      shard.rotation.x += d.rotSpeed;
      shard.rotation.y += d.rotSpeed * 1.3;
      shard.rotation.z += Math.sin(time + d.phase) * 0.005;

      if (shard.material.envMapIntensity !== undefined) {
        shard.material.envMapIntensity = 2.5 + Math.sin(time * 2 + d.phase) * 0.8;
      }
    });

    this.group.rotation.y = Math.sin(time * 0.15) * 0.08;
    this.group.position.y = 2 + sectionProgress * -1;
  }

  setVisibility(visible) {
    this.group.visible = visible;
  }
}
