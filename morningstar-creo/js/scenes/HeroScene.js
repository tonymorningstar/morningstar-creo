import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import {
  createWeldedMetalMaterial,
  addWeldingSeams,
  createGlowLight,
} from '../utils/Materials.js';
import { DeviceDetector } from '../utils/DeviceDetector.js';

export class HeroScene {
  constructor(scene, envMap, fontUrl) {
    this.scene = scene;
    this.envMap = envMap;
    this.fontUrl = fontUrl;
    this.group = new THREE.Group();
    this.letters = [];
    this.particles = null;
    this.loaded = false;
    this.mouse = { x: 0, y: 0 };
    this.scene.add(this.group);
    this._load();
  }

  _load() {
    const loader = new FontLoader();
    loader.load(
      this.fontUrl,
      (font) => {
        this._buildLogo(font);
        this._createParticles();
        this._addLights();
        this.loaded = true;
      }
    );
  }

  _buildLogo(font) {
    const line1 = 'MORNINGSTAR';
    const line2 = 'CREO';
    const size = DeviceDetector.isMobile() ? 0.55 : 0.75;
    const depth = 0.45;
    const bevelThickness = 0.18;
    const bevelSize = 0.12;
    const spacing = size * 0.06;
    const lines = [
      { text: line1, y: 0.85 },
      { text: line2, y: -0.85 },
    ];

    const textOpts = {
      font,
      size,
      depth,
      curveSegments: DeviceDetector.isMobile() ? 6 : 12,
      bevelEnabled: true,
      bevelThickness,
      bevelSize,
      bevelOffset: 0,
      bevelSegments: 5,
    };

    lines.forEach(({ text, y }) => {
      const charWidths = [];
      let totalWidth = 0;

      for (const char of text) {
        const tmpGeo = new TextGeometry(char, textOpts);
        tmpGeo.computeBoundingBox();
        const w = tmpGeo.boundingBox.max.x - tmpGeo.boundingBox.min.x;
        charWidths.push(w);
        totalWidth += w + spacing;
        tmpGeo.dispose();
      }
      totalWidth -= spacing;

      let cursorX = -totalWidth / 2;

      for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const charWidth = charWidths[i];

        const geo = new TextGeometry(char, textOpts);
        geo.computeBoundingBox();

        const mat = createWeldedMetalMaterial(this.envMap, {
          color: 0x2a2a35 + Math.floor(Math.random() * 0x050505),
          roughness: 0.28 + Math.random() * 0.12,
        });

        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.position.set(cursorX + charWidth / 2, y, 0);
        mesh.userData.basePosition = mesh.position.clone();
        cursorX += charWidth + spacing;

        addWeldingSeams(mesh);

        const imperfection = new THREE.Mesh(
          new THREE.SphereGeometry(0.02, 4, 4),
          new THREE.MeshStandardMaterial({
            color: 0x1a1a20,
            metalness: 0.8,
            roughness: 0.6,
          })
        );
        imperfection.position.set(
          (Math.random() - 0.5) * charWidth,
          (Math.random() - 0.5) * size,
          depth / 2
        );
        mesh.add(imperfection);

        this.letters.push(mesh);
        this.group.add(mesh);
      }
    });

    this.group.position.y = 0.2;
  }

  _createParticles() {
    const count = DeviceDetector.getParticleCount(800, 400, 150);
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 40;
      positions[i * 3 + 2] = -5 - Math.random() * 30;
      sizes[i] = Math.random() * 2 + 0.5;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.PointsMaterial({
      color: 0x00e5ff,
      size: 0.04,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.particles = new THREE.Points(geo, mat);
    this.scene.add(this.particles);
  }

  _addLights() {
    const cyan = createGlowLight(0x00e5ff, 2, 30);
    cyan.position.set(5, 5, 8);
    this.group.add(cyan);

    const purple = createGlowLight(0xa855f7, 1.5, 25);
    purple.position.set(-5, -3, 6);
    this.group.add(purple);

    const rim = createGlowLight(0xffffff, 0.8, 40);
    rim.position.set(0, 8, -5);
    this.group.add(rim);
  }

  onMouseMove(x, y) {
    this.mouse.x = x;
    this.mouse.y = y;
  }

  update(time, scrollProgress) {
    if (!this.loaded) return;

    const parallaxX = this.mouse.x * 0.15;
    const parallaxY = this.mouse.y * 0.1;
    this.group.rotation.y = parallaxX;
    this.group.rotation.x = parallaxY;

    this.letters.forEach((letter, i) => {
      letter.position.z = Math.sin(time * 0.5 + i * 0.3) * 0.02;
      if (letter.material.envMapIntensity !== undefined) {
        letter.material.envMapIntensity = 1.8 + Math.sin(time + i) * 0.2;
      }
    });

    if (this.particles) {
      const pos = this.particles.geometry.attributes.position.array;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i + 1] += Math.sin(time * 0.3 + i) * 0.001;
      }
      this.particles.geometry.attributes.position.needsUpdate = true;
      this.particles.rotation.y = time * 0.02;
    }

    const heroOpacity = 1 - Math.max(0, (scrollProgress - 0.08) / 0.12);
    this.group.visible = heroOpacity > 0.01;
    this.group.children.forEach((child) => {
      if (child.isLight) return;
      child.traverse((obj) => {
        if (obj.material) {
          obj.material.opacity = heroOpacity;
          obj.material.transparent = heroOpacity < 1;
        }
      });
    });
  }

  getPortalProgress(scrollProgress) {
    const start = 0.12;
    const end = 0.22;
    return THREE.MathUtils.clamp((scrollProgress - start) / (end - start), 0, 1);
  }

  applyPortalEffect(portalProgress) {
    if (!this.loaded) return;
    const scale = 1 + portalProgress * 3;
    this.group.scale.set(scale, scale, scale);
    this.group.position.z = portalProgress * 8;

    this.letters.forEach((letter, i) => {
      const base = letter.userData.basePosition;
      if (base) {
        letter.position.x = base.x + Math.sin(i + portalProgress * 10) * portalProgress * 0.3;
        letter.position.y = base.y + portalProgress * 0.2;
      }
      letter.material.opacity = 1 - portalProgress * 0.8;
      letter.material.transparent = true;
    });
  }

  setVisibility(visible) {
    this.group.visible = visible;
    if (this.particles) this.particles.visible = visible;
  }
}
