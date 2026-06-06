import * as THREE from 'three';
import {
  createGlassMaterial,
  createChromeMaterial,
  createEnergyMaterial,
} from '../utils/Materials.js';
import { DeviceDetector } from '../utils/DeviceDetector.js';

const SOFTWARE_APPS = [
  {
    name: 'Photoshop',
    primary: 0x31a8ff,
    secondary: 0x001e36,
    shape: 'roundedSquare',
    letter: 'Ps',
  },
  {
    name: 'Lightroom',
    primary: 0x31a8ff,
    secondary: 0x0d2b4a,
    shape: 'roundedSquare',
    letter: 'Lr',
  },
  {
    name: 'After Effects',
    primary: 0x9999ff,
    secondary: 0x1a1040,
    shape: 'roundedSquare',
    letter: 'Ae',
  },
  {
    name: 'Premiere Pro',
    primary: 0xea77ff,
    secondary: 0x2d1040,
    shape: 'roundedSquare',
    letter: 'Pr',
  },
  {
    name: 'DaVinci Resolve',
    primary: 0xff6b35,
    secondary: 0x1a0a05,
    shape: 'circle',
    letter: 'Dv',
  },
];

export class SoftwareScene {
  constructor(scene, envMap) {
    this.scene = scene;
    this.envMap = envMap;
    this.group = new THREE.Group();
    this.apps = [];
    this.scene.add(this.group);
    this._build();
  }

  _build() {
    SOFTWARE_APPS.forEach((app, i) => {
      const appGroup = new THREE.Group();
      const scale = DeviceDetector.isMobile() ? 0.8 : 1.2;

      const baseGeo = app.shape === 'circle'
        ? new THREE.CylinderGeometry(1.2, 1.2, 0.3, 32)
        : new THREE.BoxGeometry(2.4, 2.4, 0.3, 1, 1, 1);

      if (app.shape === 'roundedSquare') {
        baseGeo.dispose();
      }

      const shape = app.shape === 'circle'
        ? this._createCircleIcon(app, scale)
        : this._createSquareIcon(app, scale);

      shape.userData = {
        index: i,
        speed: 0.6 + i * 0.15,
        offsetY: -15 - i * 8,
        offsetZ: -5 - i * 3,
        rotSpeed: 0.2 + i * 0.05,
        name: app.name,
      };

      appGroup.add(shape);
      this.apps.push(shape);
      this.group.add(appGroup);
    });

    this.group.position.set(0, 0, -20);
  }

  _createSquareIcon(app, scale) {
    const group = new THREE.Group();

    const roundedShape = new THREE.Shape();
    const w = 1.2, h = 1.2, r = 0.2;
    roundedShape.moveTo(-w + r, -h);
    roundedShape.lineTo(w - r, -h);
    roundedShape.quadraticCurveTo(w, -h, w, -h + r);
    roundedShape.lineTo(w, h - r);
    roundedShape.quadraticCurveTo(w, h, w - r, h);
    roundedShape.lineTo(-w + r, h);
    roundedShape.quadraticCurveTo(-w, h, -w, h - r);
    roundedShape.lineTo(-w, -h + r);
    roundedShape.quadraticCurveTo(-w, -h, -w + r, -h);

    const extrudeSettings = {
      depth: 0.25,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.03,
      bevelSegments: 3,
    };

    const bodyGeo = new THREE.ExtrudeGeometry(roundedShape, extrudeSettings);
    const bodyMat = createGlassMaterial(this.envMap, app.primary);
    bodyMat.color.setHex(app.secondary);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    group.add(body);

    const edgeGeo = new THREE.EdgesGeometry(bodyGeo, 20);
    const edgeMat = createEnergyMaterial(app.primary);
    const edges = new THREE.LineSegments(edgeGeo, edgeMat);
    group.add(edges);

    const frameGeo = new THREE.TorusGeometry(1.5, 0.03, 8, 32);
    const frameMat = createChromeMaterial(this.envMap);
    const frame = new THREE.Mesh(frameGeo, frameMat);
    frame.rotation.x = Math.PI / 2;
    frame.position.z = -0.2;
    group.add(frame);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = `#${app.primary.toString(16).padStart(6, '0')}`;
    ctx.font = 'bold 100px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(app.letter, 128, 140);

    const tex = new THREE.CanvasTexture(canvas);
    const labelGeo = new THREE.PlaneGeometry(1.6, 1.6);
    const labelMat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      blending: THREE.AdditiveBlending,
    });
    const label = new THREE.Mesh(labelGeo, labelMat);
    label.position.z = 0.16;
    group.add(label);

    const glow = new THREE.PointLight(app.primary, 1.5, 8);
    glow.position.z = 1;
    group.add(glow);

    group.scale.setScalar(scale);
    return group;
  }

  _createCircleIcon(app, scale) {
    const group = new THREE.Group();

    const bodyGeo = new THREE.CylinderGeometry(1.2, 1.2, 0.3, 32);
    const bodyMat = createGlassMaterial(this.envMap, app.primary);
    bodyMat.color.setHex(app.secondary);
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.rotation.x = Math.PI / 2;
    group.add(body);

    const ringGeo = new THREE.TorusGeometry(1.35, 0.04, 8, 48);
    const ringMat = createChromeMaterial(this.envMap);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    group.add(ring);

    const innerRingGeo = new THREE.TorusGeometry(0.8, 0.02, 8, 32);
    const innerRing = new THREE.Mesh(innerRingGeo, createEnergyMaterial(app.primary));
    group.add(innerRing);

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = `#${app.primary.toString(16).padStart(6, '0')}`;
    ctx.font = 'bold 90px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(app.letter, 128, 140);

    const tex = new THREE.CanvasTexture(canvas);
    const label = new THREE.Mesh(
      new THREE.CircleGeometry(0.9, 32),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending })
    );
    label.position.z = 0.16;
    group.add(label);

    const glow = new THREE.PointLight(app.primary, 2, 10);
    glow.position.z = 1;
    group.add(glow);

    group.scale.setScalar(scale);
    return group;
  }

  update(time, sectionProgress) {
    this.apps.forEach((app) => {
      const d = app.userData;
      const t = sectionProgress * d.speed;

      app.position.y = d.offsetY + t * 25;
      app.position.z = d.offsetZ + t * 8;
      app.position.x = Math.sin(t * 0.5 + d.index) * 3;

      app.rotation.y = t * d.rotSpeed;
      app.rotation.x = Math.sin(t * 0.3) * 0.2;
      app.rotation.z = Math.cos(t * 0.2 + d.index) * 0.1;

      const dist = Math.abs(app.position.z);
      const opacity = THREE.MathUtils.clamp(1 - (dist - 2) / 15, 0, 1);
      app.traverse((child) => {
        if (child.material) {
          child.material.opacity = opacity;
          child.material.transparent = opacity < 1;
        }
      });
    });

    const visibility = sectionProgress > 0 && sectionProgress < 1.05 ? 1 : 0;
    this.group.visible = visibility > 0;
  }

  setVisibility(visible) {
    this.group.visible = visible;
  }
}
