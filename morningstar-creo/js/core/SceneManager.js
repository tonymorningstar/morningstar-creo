import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createEnvMap } from '../utils/Materials.js';
import { DeviceDetector } from '../utils/DeviceDetector.js';
import { HeroScene } from '../scenes/HeroScene.js';
import { SoftwareScene } from '../scenes/SoftwareScene.js';
import { StaticScene } from '../scenes/StaticScene.js';
import { DeepfakeScene } from '../scenes/DeepfakeScene.js';
import { AndroidScene } from '../scenes/AndroidScene.js';
import { MirrorTransition } from '../scenes/MirrorTransition.js';

export class SceneManager {
  constructor(canvas, fontUrl) {
    this.canvas = canvas;
    this.fontUrl = fontUrl;
    this.clock = new THREE.Clock();
    this.scrollProgress = 0;
    this.sectionProgress = {
      hero: 0,
      portal: 0,
      software: 0,
      static: 0,
      mirror: 0,
      deepfake: 0,
      contact: 0,
    };

    this._initRenderer();
    this._initScene();
    this._initCamera();
    this._initPostProcessing();
    this._initScenes();
    this._initFog();
    this._initBackgroundParticles();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !DeviceDetector.isMobile(),
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(DeviceDetector.getPixelRatio());
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    if (!DeviceDetector.isMobile()) {
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.envMap = createEnvMap(this.renderer);

    const ambient = new THREE.AmbientLight(0x0a0a12, 0.4);
    this.scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.3);
    dirLight.position.set(5, 10, 5);
    this.scene.add(dirLight);
  }

  _initCamera() {
    this.camera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );
    this.camera.position.set(0, 0, 12);
    this.baseCameraZ = 12;
  }

  _initPostProcessing() {
    if (DeviceDetector.isMobile()) {
      this.composer = null;
      return;
    }

    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(renderPass);

    const bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      DeviceDetector.isTablet() ? 0.4 : 0.6,
      0.4,
      0.85
    );
    this.composer.addPass(bloom);
  }

  _initScenes() {
    const font = this.fontUrl;
    this.hero = new HeroScene(this.scene, this.envMap, font);
    this.software = new SoftwareScene(this.scene, this.envMap);
    this.static = new StaticScene(this.scene, this.envMap, font);
    this.deepfake = new DeepfakeScene(this.scene, this.envMap, font);
    this.android = new AndroidScene(this.scene, this.envMap, font);
    this.mirror = new MirrorTransition(this.scene, this.envMap);
  }

  _initFog() {
    this.scene.fog = new THREE.FogExp2(0x000000, DeviceDetector.isMobile() ? 0.02 : 0.015);
  }

  _initBackgroundParticles() {
    const count = DeviceDetector.getParticleCount(300, 150, 60);
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 60;
      positions[i * 3 + 2] = -10 - Math.random() * 80;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0x334455,
      size: 0.03,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.bgParticles = new THREE.Points(geo, mat);
    this.scene.add(this.bgParticles);
  }

  setScrollProgress(progress, sections) {
    this.scrollProgress = progress;
    this.sectionProgress = sections;
  }

  update() {
    const time = this.clock.getElapsedTime();
    const sp = this.sectionProgress;

    this._updateCamera(sp);
    this._updateSceneVisibility(sp);

    this.hero.update(time, this.scrollProgress);
    const portalP = this.hero.getPortalProgress(this.scrollProgress);
    this.hero.applyPortalEffect(portalP);

    this.software.update(time, sp.software);
    this.static.update(time, sp.static);
    this.deepfake.update(time, sp.deepfake);
    this.mirror.update(time, sp.mirror);
    this.android.update(time, sp.contact);

    if (this.bgParticles) {
      this.bgParticles.rotation.y = time * 0.01;
    }

    this._render();
  }

  _updateCamera(sp) {
    const p = this.scrollProgress;

    let targetZ = this.baseCameraZ;
    let targetY = 0;
    let targetX = 0;

    if (p < 0.12) {
      targetZ = 12 - p * 5;
    } else if (p < 0.22) {
      const t = (p - 0.12) / 0.1;
      targetZ = 7 - t * 12;
      targetY = t * 2;
    } else if (p < 0.45) {
      const t = sp.software;
      targetZ = -5 - t * 10;
      targetY = 2 - t * 3;
      targetX = Math.sin(t * Math.PI) * 2;
    } else if (p < 0.65) {
      const t = sp.static;
      targetZ = -15 - t * 15;
      targetY = -1 + t * 2;
    } else if (p < 0.72) {
      const t = sp.mirror;
      targetZ = -30 - t * 10;
      targetY = 1;
    } else if (p < 0.88) {
      const t = sp.deepfake;
      targetZ = -40 - t * 15;
      targetY = 1.5 - t * 0.5;
      targetX = Math.sin(t * Math.PI * 2) * 1;
    } else {
      const t = sp.contact;
      targetZ = -55 - t * 8;
      targetY = -0.5 + t * 0.5;
    }

    const lerp = DeviceDetector.isMobile() ? 0.08 : 0.05;
    this.camera.position.x += (targetX - this.camera.position.x) * lerp;
    this.camera.position.y += (targetY - this.camera.position.y) * lerp;
    this.camera.position.z += (targetZ - this.camera.position.z) * lerp;

    this.camera.lookAt(
      this.camera.position.x * 0.3,
      this.camera.position.y * 0.5,
      this.camera.position.z - 20
    );
  }

  _updateSceneVisibility(sp) {
    const p = this.scrollProgress;
    this.hero.setVisibility(p < 0.25);
    this.software.setVisibility(p > 0.18 && p < 0.52);
    this.static.setVisibility(p > 0.38 && p < 0.68);
    this.deepfake.setVisibility(p > 0.62 && p < 0.92);
    this.mirror.setVisibility(p > 0.58 && p < 0.76);
    this.android.setVisibility(p > 0.82);
  }

  _render() {
    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(DeviceDetector.getPixelRatio());
    if (this.composer) {
      this.composer.setSize(w, h);
    }
  }

  onMouseMove(x, y) {
    this.hero.onMouseMove(x, y);
  }

  getAndroidScene() {
    return this.android;
  }

  getCamera() {
    return this.camera;
  }
}
