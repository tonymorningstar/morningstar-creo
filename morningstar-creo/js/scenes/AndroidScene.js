import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import {
  createWeldedMetalMaterial,
  createChromeMaterial,
  createEnergyMaterial,
  createGlowLight,
} from '../utils/Materials.js';
import { DeviceDetector } from '../utils/DeviceDetector.js';

export class AndroidScene {
  constructor(scene, envMap, fontUrl) {
    this.scene = scene;
    this.envMap = envMap;
    this.fontUrl = fontUrl;
    this.group = new THREE.Group();
    this.signGroup = new THREE.Group();
    this.breathPhase = 0;
    this.signHovered = false;
    this.loaded = false;
    this.scene.add(this.group);
    this._build();
  }

  _build() {
    this._buildAndroid();
    this._loadSign();
    this._addLights();
    this.group.position.set(0, -2, -75);
    this.loaded = true;
  }

  _buildAndroid() {
    const titanium = createWeldedMetalMaterial(this.envMap, { color: 0x1a1a22, roughness: 0.25 });
    const chrome = createChromeMaterial(this.envMap);
    const cyanEnergy = createEnergyMaterial(0x00e5ff);
    const purpleEnergy = createEnergyMaterial(0xa855f7);

    // Head
    const headGeo = new THREE.SphereGeometry(0.55, 32, 32);
    headGeo.scale(1, 1.15, 0.9);
    this.head = new THREE.Mesh(headGeo, titanium.clone());
    this.head.position.y = 2.8;
    this.group.add(this.head);

    // Face plate
    const faceGeo = new THREE.SphereGeometry(0.48, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const face = new THREE.Mesh(faceGeo, chrome);
    face.position.copy(this.head.position);
    face.position.z = 0.05;
    this.group.add(face);

    // Eyes
    [-0.18, 0.18].forEach((x) => {
      const eyeGeo = new THREE.SphereGeometry(0.06, 16, 16);
      const eye = new THREE.Mesh(eyeGeo, cyanEnergy.clone());
      eye.position.set(x, 2.85, 0.42);
      this.group.add(eye);
      this.eyes = this.eyes || [];
      this.eyes.push(eye);
    });

    // Neck
    const neckGeo = new THREE.CylinderGeometry(0.2, 0.25, 0.4, 16);
    const neck = new THREE.Mesh(neckGeo, titanium.clone());
    neck.position.y = 2.2;
    this.group.add(neck);

    // Torso
    const torsoGeo = new THREE.BoxGeometry(1.4, 1.8, 0.7, 1, 1, 1);
    const torso = new THREE.Mesh(torsoGeo, titanium.clone());
    torso.position.y = 1.1;
    this.torso = torso;
    this.group.add(torso);

    // Chest energy lines
    for (let i = 0; i < 3; i++) {
      const lineGeo = new THREE.BoxGeometry(0.02, 0.6 - i * 0.1, 0.02);
      const line = new THREE.Mesh(lineGeo, (i % 2 === 0 ? cyanEnergy : purpleEnergy).clone());
      line.position.set(0, 1.2 - i * 0.15, 0.36);
      this.group.add(line);
    }

    // Shoulders
    [-0.85, 0.85].forEach((x, i) => {
      const shoulderGeo = new THREE.SphereGeometry(0.3, 16, 16);
      const shoulder = new THREE.Mesh(shoulderGeo, chrome);
      shoulder.position.set(x, 1.9, 0);
      shoulder.userData.shoulderIndex = i;
      this.shoulders = this.shoulders || [];
      this.shoulders.push(shoulder);
      this.group.add(shoulder);
    });

    // Arms
    [-0.9, 0.9].forEach((x) => {
      const upperArmGeo = new THREE.CylinderGeometry(0.12, 0.14, 0.9, 12);
      const upperArm = new THREE.Mesh(upperArmGeo, titanium.clone());
      upperArm.position.set(x, 1.2, 0.1);
      upperArm.rotation.z = x > 0 ? -0.3 : 0.3;
      this.group.add(upperArm);

      const forearmGeo = new THREE.CylinderGeometry(0.1, 0.12, 0.8, 12);
      const forearm = new THREE.Mesh(forearmGeo, titanium.clone());
      forearm.position.set(x > 0 ? 1.1 : -1.1, 0.7, 0.3);
      forearm.rotation.z = x > 0 ? -0.5 : 0.5;
      this.group.add(forearm);

      if (x > 0) {
        this.rightForearm = forearm;
      }
    });

    // Hand holding sign (right hand)
    const handGeo = new THREE.SphereGeometry(0.14, 12, 12);
    const hand = new THREE.Mesh(handGeo, chrome);
    hand.position.set(1.3, 0.3, 0.5);
    this.hand = hand;
    this.group.add(hand);

    this.signGroup.position.set(1.6, 0.1, 0.8);
    this.signGroup.rotation.y = -0.3;
    this.group.add(this.signGroup);
  }

  _loadSign() {
    const loader = new FontLoader();
    loader.load(
      this.fontUrl,
      (font) => {
        const size = DeviceDetector.isMobile() ? 0.18 : 0.25;
        const geo = new TextGeometry('CONTACT ME', {
          font,
          size,
          depth: 0.12,
          curveSegments: 6,
          bevelEnabled: true,
          bevelThickness: 0.03,
          bevelSize: 0.02,
          bevelSegments: 2,
        });
        geo.center();

        const mat = createWeldedMetalMaterial(this.envMap, {
          color: 0x2a2a35,
          emissive: 0x00e5ff,
          emissiveIntensity: 0.1,
        });

        this.signMesh = new THREE.Mesh(geo, mat);
        this.signGroup.add(this.signMesh);

        const frameGeo = new THREE.BoxGeometry(3.2, 0.9, 0.08);
        const frameMat = createChromeMaterial(this.envMap);
        const frame = new THREE.Mesh(frameGeo, frameMat);
        frame.position.z = -0.08;
        this.signGroup.add(frame);

        const glowCyan = createGlowLight(0x00e5ff, 0.5, 5);
        glowCyan.position.set(0, 0, 0.5);
        this.signGlowCyan = glowCyan;
        this.signGroup.add(glowCyan);

        const glowPurple = createGlowLight(0xa855f7, 0.3, 5);
        glowPurple.position.set(0, 0, 0.3);
        this.signGlowPurple = glowPurple;
        this.signGroup.add(glowPurple);
      }
    );
  }

  _addLights() {
    const key = createGlowLight(0x00e5ff, 1.5, 20);
    key.position.set(3, 4, 5);
    this.group.add(key);

    const rim = createGlowLight(0xa855f7, 1, 15);
    rim.position.set(-3, 2, 3);
    this.group.add(rim);

    const under = createGlowLight(0x001133, 0.5, 10);
    under.position.set(0, -1, 2);
    this.group.add(under);
  }

  setSignHover(hovered) {
    this.signHovered = hovered;
    if (this.signMesh) {
      this.signMesh.material.emissiveIntensity = hovered ? 0.6 : 0.1;
    }
    if (this.signGlowCyan) {
      this.signGlowCyan.intensity = hovered ? 2 : 0.5;
    }
    if (this.signGlowPurple) {
      this.signGlowPurple.intensity = hovered ? 1.5 : 0.3;
    }
  }

  getSignScreenPosition(camera) {
    if (!this.signGroup) return null;
    const pos = new THREE.Vector3();
    this.signGroup.getWorldPosition(pos);
    pos.project(camera);
    return {
      x: (pos.x * 0.5 + 0.5) * window.innerWidth,
      y: (-pos.y * 0.5 + 0.5) * window.innerHeight,
      visible: pos.z < 1,
    };
  }

  update(time, sectionProgress) {
    if (!this.loaded) return;

    const emerge = THREE.MathUtils.clamp(sectionProgress * 2, 0, 1);
    this.group.visible = emerge > 0.01;

    this.group.position.y = -4 + emerge * 2;
    this.group.children.forEach((child) => {
      if (child.material) {
        child.material.opacity = emerge;
        child.material.transparent = emerge < 1;
      }
    });

    this.breathPhase = time;

    if (this.head) {
      this.head.position.y = 2.8 + Math.sin(time * 1.2) * 0.02;
      this.head.rotation.y = Math.sin(time * 0.4) * 0.08;
      this.head.rotation.x = Math.sin(time * 0.3) * 0.03;
    }

    if (this.torso) {
      this.torso.scale.y = 1 + Math.sin(time * 1.2) * 0.01;
    }

    if (this.shoulders) {
      this.shoulders.forEach((s, i) => {
        s.position.y = 1.9 + Math.sin(time * 0.8 + i) * 0.015;
        s.rotation.z = Math.sin(time * 0.5 + i * 1.5) * 0.03 * (i === 0 ? -1 : 1);
      });
    }

    if (this.eyes) {
      this.eyes.forEach((eye) => {
        eye.material.opacity = 0.7 + Math.sin(time * 2) * 0.3;
      });
    }

    if (this.signGroup) {
      this.signGroup.rotation.y = -0.3 + Math.sin(time * 0.5) * 0.05;
      if (this.signHovered) {
        this.signGroup.position.z = 0.8 + Math.sin(time * 3) * 0.05;
      }
    }
  }

  setVisibility(visible) {
    this.group.visible = visible;
  }
}
