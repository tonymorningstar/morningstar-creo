import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';

const DEFAULT_FONT = './assets/fonts/helvetiker_bold.typeface.json';

export class Preloader {
  constructor(audioEngine, onComplete, fontUrl = DEFAULT_FONT) {
    this.audio = audioEngine;
    this.onComplete = onComplete;
    this.fontUrl = fontUrl;
    this.el = document.getElementById('preloader');
    this.canvas = document.getElementById('preloader-canvas');
    this.progressBar = document.getElementById('preloader-progress');
    this.label = document.getElementById('preloader-label');
    this.progress = 0;
    this.complete = false;

    this._initThree();
    this._initSparks();
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.z = 8;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
      });
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.setClearColor(0x000000, 1);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    } catch (err) {
      console.warn('[MORNINGSTAR CREO] WebGL preloader unavailable:', err);
      this.fallbackMode = true;
    }

    if (this.fallbackMode) {
      this._loadFont();
      return;
    }

    const ambient = new THREE.AmbientLight(0x111122, 0.3);
    this.scene.add(ambient);

    this.weldLight = new THREE.PointLight(0x00e5ff, 0, 20);
    this.weldLight.position.set(0, 0, 2);
    this.scene.add(this.weldLight);

    this.glowLight = new THREE.PointLight(0xff6600, 0, 15);
    this.glowLight.position.set(0, 0, 1);
    this.scene.add(this.glowLight);

    this.logoGroup = new THREE.Group();
    this.logoGroup.visible = false;
    this.scene.add(this.logoGroup);

    this._loadFont();
  }

  _loadFont() {
    const loader = new FontLoader();
    loader.load(
      this.fontUrl,
      (font) => {
        this.font = font;
        if (this.fallbackMode) {
          this.logoGroup = { children: [], visible: true };
          this.start();
        } else {
          this._createLogoPieces();
          this.start();
        }
      },
      undefined,
      (err) => {
        console.error('[MORNINGSTAR CREO] Font load failed:', err);
        this.label.textContent = 'FONT LOAD FAILED';
        setTimeout(() => {
          if (this.onComplete) this.onComplete();
        }, 800);
      }
    );
  }

  _createLogoPieces() {
    const line1 = 'MORNINGSTAR';
    const line2 = 'CREO';
    const size = 0.35;
    const depth = 0.3;
    const lines = [line1, line2];

    lines.forEach((text, lineIdx) => {
      const geo = new TextGeometry(text, {
        font: this.font,
        size,
        depth,
        curveSegments: 8,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.04,
        bevelSegments: 3,
      });
      geo.center();

      const mat = new THREE.MeshStandardMaterial({
        color: 0x1a1a22,
        metalness: 0.9,
        roughness: 0.5,
        emissive: 0xff4400,
        emissiveIntensity: 0,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = lineIdx === 0 ? 0.5 : -0.5;
      mesh.scale.set(0.01, 0.01, 0.01);

      const pieceCount = 12;
      for (let i = 0; i < pieceCount; i++) {
        const pieceGeo = geo.clone();
        const piece = new THREE.Mesh(pieceGeo, mat.clone());
        piece.position.copy(mesh.position);
        piece.position.x += (Math.random() - 0.5) * 6;
        piece.position.y += (Math.random() - 0.5) * 4 + (lineIdx === 0 ? 0.5 : -0.5);
        piece.position.z += (Math.random() - 0.5) * 4;
        piece.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        );
        piece.scale.set(0.005, 0.005, 0.005);
        piece.userData = {
          targetPos: mesh.position.clone(),
          targetRot: new THREE.Euler(0, 0, 0),
          targetScale: 1,
          delay: i * 0.08 + lineIdx * 0.5,
          assembled: false,
          lineIdx,
          isMain: i === 0,
        };
        this.logoGroup.add(piece);
      }
    });

    this.logoGroup.visible = true;
  }

  _initSparks() {
    this.sparks = [];
    this.sparkCanvas = document.createElement('canvas');
    this.sparkCanvas.className = 'preloader-sparks';
    this.sparkCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:1;';
    this.sparkCtx = this.sparkCanvas.getContext('2d');
    this.el.appendChild(this.sparkCanvas);
  }

  _emitSpark() {
    const spark = {
      x: (Math.random() - 0.5) * window.innerWidth * 0.3 + window.innerWidth * 0.5,
      y: (Math.random() - 0.5) * window.innerHeight * 0.3 + window.innerHeight * 0.5,
      vx: (Math.random() - 0.5) * 4,
      vy: (Math.random() - 0.5) * 4,
      life: 1,
      color: Math.random() > 0.5 ? '#00e5ff' : '#ff6600',
      size: Math.random() * 3 + 1,
    };
    this.sparks.push(spark);
    if (this.audio) this.audio.playSparkSound();
  }

  _updateSparks() {
    const ctx = this.sparkCtx;
    this.sparkCanvas.width = window.innerWidth;
    this.sparkCanvas.height = window.innerHeight;

    ctx.clearRect(0, 0, this.sparkCanvas.width, this.sparkCanvas.height);

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.life -= 0.03;
      s.vy += 0.05;

      if (s.life <= 0) {
        this.sparks.splice(i, 1);
        continue;
      }

      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size * s.life, 0, Math.PI * 2);
      ctx.fillStyle = s.color;
      ctx.globalAlpha = s.life;
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 3, s.y - s.vy * 3);
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = s.life * 0.5;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  start() {
    this.startTime = performance.now();
    if (this.fallbackMode) {
      this.phase = 'push';
      this.pushStart = performance.now() - 1500;
      this.logoGroup = { children: [] };
      this._animate();
      return;
    }
    this.phase = 'sparks';
    this._animate();
  }

  setProgress(value, label) {
    this.progress = value;
    this.progressBar.style.width = `${value * 100}%`;
    if (label) this.label.textContent = label;
  }

  _animate() {
    if (this.complete) return;
    requestAnimationFrame(() => this._animate());

    const elapsed = (performance.now() - this.startTime) / 1000;

    if (this.phase === 'sparks' && elapsed < 2) {
      if (Math.random() < 0.3) this._emitSpark();
      this.weldLight.intensity = Math.sin(elapsed * 10) * 0.5 + 0.5;
      this.setProgress(elapsed / 8, 'FORGING');
    } else if (this.phase === 'sparks') {
      this.phase = 'assemble';
      this.assembleStart = performance.now();
    }

    if (this.phase === 'assemble') {
      const aElapsed = (performance.now() - this.assembleStart) / 1000;

      this.logoGroup.children.forEach((piece) => {
        const d = piece.userData;
        if (aElapsed < d.delay) return;

        const t = Math.min((aElapsed - d.delay) / 1.2, 1);
        const ease = 1 - Math.pow(1 - t, 3);

        piece.position.lerp(d.targetPos, ease * 0.08);
        piece.rotation.x *= 0.95;
        piece.rotation.y *= 0.95;
        piece.rotation.z *= 0.95;

        const s = 0.005 + ease * 0.995;
        piece.scale.set(s, s, s);

        if (t > 0.5 && !d.assembled) {
          d.assembled = true;
          if (this.audio) this.audio.playWeldingSound();
          piece.material.emissiveIntensity = 2;
          setTimeout(() => {
            piece.material.emissiveIntensity = 0;
            piece.material.emissive.set(0x000000);
            piece.material.color.set(0x2a2a35);
            piece.material.metalness = 0.95;
            piece.material.roughness = 0.3;
          }, 300);
        }

        if (t >= 1) {
          piece.position.copy(d.targetPos);
          piece.rotation.set(0, 0, 0);
          piece.scale.set(1, 1, 1);
        }
      });

      this.glowLight.intensity = Math.sin(aElapsed * 5) * 2;
      this.weldLight.intensity = 3;

      if (Math.random() < 0.15) this._emitSpark();
      this.setProgress(0.3 + aElapsed / 8, 'ASSEMBLING');

      if (aElapsed > 4) {
        this.phase = 'cool';
        this.coolStart = performance.now();
      }
    }

    if (this.phase === 'cool') {
      const cElapsed = (performance.now() - this.coolStart) / 1000;
      this.weldLight.intensity = Math.max(0, 3 - cElapsed * 2);
      this.glowLight.intensity = Math.max(0, 2 - cElapsed * 1.5);

      const coolMat = 0x2a2a35;
      this.logoGroup.children.forEach((piece) => {
        piece.material.emissiveIntensity = Math.max(0, 0.5 - cElapsed);
      });

      this.camera.position.z = 8 - cElapsed * 0.8;
      this.setProgress(0.7 + cElapsed / 6, 'COOLING');

      if (cElapsed > 2.5) {
        this.phase = 'push';
        this.pushStart = performance.now();
      }
    }

    if (this.phase === 'push') {
      const pElapsed = (performance.now() - this.pushStart) / 1000;
      this.camera.position.z = 6.8 - pElapsed * 1.5;
      this.setProgress(0.9 + pElapsed / 5, 'ENTERING');

      if (pElapsed > 2) {
        this.complete = true;
        this.setProgress(1, 'READY');
        this._finish();
      }
    }

    this._updateSparks();
    if (this.renderer) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  _finish() {
    this.el.classList.add('hidden');
    if (this.onComplete) this.onComplete();
    setTimeout(() => {
      if (this.renderer) this.renderer.dispose();
    }, 1500);
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
