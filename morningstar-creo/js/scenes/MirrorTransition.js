import * as THREE from 'three';
import { createMirrorShardMaterial } from '../utils/Materials.js';
import { DeviceDetector } from '../utils/DeviceDetector.js';

export class MirrorTransition {
  constructor(scene, envMap) {
    this.scene = scene;
    this.envMap = envMap;
    this.group = new THREE.Group();
    this.shards = [];
    this.scene.add(this.group);
    this._build();
  }

  _build() {
    const count = DeviceDetector.getParticleCount(150, 80, 30);
    const mat = createMirrorShardMaterial(this.envMap);

    for (let i = 0; i < count; i++) {
      const w = 0.1 + Math.random() * 0.4;
      const h = 0.1 + Math.random() * 0.3;
      const geo = new THREE.PlaneGeometry(w, h);
      const shard = new THREE.Mesh(geo, mat.clone());
      shard.position.set(
        (Math.random() - 0.5) * 30,
        (Math.random() - 0.5) * 20,
        -38 - Math.random() * 10
      );
      shard.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      shard.userData = {
        speed: 0.5 + Math.random(),
        phase: Math.random() * Math.PI * 2,
        origin: shard.position.clone(),
      };
      this.shards.push(shard);
      this.group.add(shard);
    }

    this.group.visible = false;
  }

  update(time, progress) {
    const active = progress > 0 && progress < 1;
    this.group.visible = active;
    if (!active) return;

    const intensity = Math.sin(progress * Math.PI);

    this.shards.forEach((shard) => {
      const d = shard.userData;
      shard.position.x = d.origin.x + Math.sin(time * d.speed + d.phase) * intensity * 2;
      shard.position.y = d.origin.y + Math.cos(time * d.speed * 0.7 + d.phase) * intensity;
      shard.rotation.x += 0.005 * intensity;
      shard.rotation.y += 0.008 * intensity;
      shard.material.opacity = intensity;
      shard.material.transparent = true;
    });
  }

  setVisibility(visible) {
    this.group.visible = visible;
  }
}
