import { AudioEngine } from './audio/AudioEngine.js';
import { Preloader } from './preloader/Preloader.js';
import { DeviceDetector } from './utils/DeviceDetector.js';
import { FONT_URL } from './utils/constants.js';

class MorningstarCreo {
  constructor() {
    this.canvas = document.getElementById('webgl-canvas');
    this.audio = new AudioEngine();
    this.sceneManager = null;
    this.scrollController = null;
    this.preloader = null;
    this.running = false;
    this.contactLink = document.getElementById('contact-link');
  }

  init() {
    this._setupAudioToggle();
    this._setupMouseTracking();
    this._initGalleryImages();

    this.preloader = new Preloader(this.audio, () => {
      this._onPreloaderComplete();
    }, FONT_URL);

    this._setupResize();
  }

  async _onPreloaderComplete() {
    try {
      const [{ SceneManager }, { ScrollController }] = await Promise.all([
        import('./core/SceneManager.js'),
        import('./core/ScrollController.js'),
      ]);
      this.sceneManager = new SceneManager(this.canvas, FONT_URL);
      this.scrollController = new ScrollController(this.sceneManager, this.audio);
      this.scrollController.init();
    } catch (err) {
      reportError(err?.stack || err);
      document.getElementById('preloader-label').textContent = 'LOAD ERROR — CHECK CONSOLE';
      return;
    }

    this.running = true;
    this._animate();
    this._setupContactInteraction();

    if (!DeviceDetector.prefersReducedMotion()) {
      setTimeout(() => {
        const btn = document.getElementById('audio-toggle');
        if (btn && !btn.classList.contains('active')) {
          btn.click();
        }
      }, 500);
    }
  }

  _animate() {
    if (!this.running) return;
    requestAnimationFrame(() => this._animate());
    this.sceneManager.update();
    this._updateContactLink();
  }

  _setupAudioToggle() {
    const btn = document.getElementById('audio-toggle');
    btn.addEventListener('click', async () => {
      await this.audio.init();
      const active = this.audio.toggle();
      btn.classList.toggle('active', active);
    });
  }

  _setupMouseTracking() {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;

    window.addEventListener('mousemove', (e) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    const smoothMouse = () => {
      currentX += (targetX - currentX) * 0.05;
      currentY += (targetY - currentY) * 0.05;
      if (this.sceneManager) {
        this.sceneManager.onMouseMove(currentX, currentY);
      }
      requestAnimationFrame(smoothMouse);
    };
    smoothMouse();
  }

  _setupContactInteraction() {
    const link = this.contactLink;
    if (!link) return;

    link.addEventListener('mouseenter', () => {
      const android = this.sceneManager.getAndroidScene();
      if (android) android.setSignHover(true);
    });

    link.addEventListener('mouseleave', () => {
      const android = this.sceneManager.getAndroidScene();
      if (android) android.setSignHover(false);
    });

    link.addEventListener('click', () => {
      if (this.audio) this.audio.playMechanicalPulse();
    });
  }

  _updateContactLink() {
    if (!this.sceneManager || !this.contactLink) return;

    const android = this.sceneManager.getAndroidScene();
    const camera = this.sceneManager.getCamera();
    const screenPos = android.getSignScreenPosition(camera);

    if (!screenPos || !screenPos.visible) {
      this.contactLink.classList.remove('active');
      return;
    }

    const w = window.innerWidth <= 640 ? 160 : 220;
    const h = window.innerWidth <= 640 ? 60 : 80;

    this.contactLink.style.left = `${screenPos.x - w / 2}px`;
    this.contactLink.style.top = `${screenPos.y - h / 2}px`;
    this.contactLink.style.width = `${w}px`;
    this.contactLink.style.height = `${h}px`;
    this.contactLink.classList.add('active');
  }

  _initGalleryImages() {
    document.querySelectorAll('.card-inner').forEach((inner) => {
      const img = inner.querySelector('.card-image');
      if (!img) return;
      const src = img.dataset.src || img.getAttribute('src');
      if (src && src.length > 0) {
        img.addEventListener('load', () => img.classList.add('loaded'));
        img.src = src;
        img.removeAttribute('hidden');
      }
    });
  }

  _setupResize() {
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (this.preloader) this.preloader.onResize();
        if (this.sceneManager) this.sceneManager.onResize();
      }, 200);
    });
  }
}

function reportError(msg) {
  console.error('[MORNINGSTAR CREO]', msg);
  document.body.dataset.lastError = String(msg);
  const label = document.getElementById('preloader-label');
  if (label) label.textContent = 'ERROR — SEE CONSOLE';
}

window.addEventListener('error', (e) => {
  reportError(e.error?.stack || e.message);
});

window.addEventListener('unhandledrejection', (e) => {
  reportError(e.reason?.stack || e.reason);
});

const app = new MorningstarCreo();
try {
  app.init();
} catch (err) {
  console.error('[MORNINGSTAR CREO] Init failed:', err);
  const label = document.getElementById('preloader-label');
  if (label) label.textContent = 'INIT FAILED — SEE CONSOLE';
}
