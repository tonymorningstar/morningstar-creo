const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const Lenis = window.Lenis;

if (!gsap || !ScrollTrigger) {
  throw new Error('GSAP or ScrollTrigger not loaded — check script tags in index.html');
}

if (!Lenis) {
  throw new Error('Lenis not loaded — check script tags in index.html');
}

gsap.registerPlugin(ScrollTrigger);

export class ScrollController {
  constructor(sceneManager, audioEngine) {
    this.sceneManager = sceneManager;
    this.audio = audioEngine;
    this.lenis = null;
    this.sections = {
      hero: 0,
      portal: 0,
      software: 0,
      static: 0,
      mirror: 0,
      deepfake: 0,
      contact: 0,
    };
    this.totalProgress = 0;
  }

  init() {
    this.lenis = new Lenis({
      duration: 1.4,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: 'vertical',
      smoothWheel: true,
    });

    this.lenis.on('scroll', ScrollTrigger.update);

    gsap.ticker.add((time) => {
      this.lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    this._setupSections();
    this._setupOverlays();
    this._setupGalleryAnimations();
  }

  _setupSections() {
    const container = document.getElementById('scroll-container');
    const totalHeight = container.scrollHeight - window.innerHeight;

    ScrollTrigger.create({
      trigger: container,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.5,
      onUpdate: (self) => {
        this.totalProgress = self.progress;
        this._calculateSectionProgress();
        this.sceneManager.setScrollProgress(this.totalProgress, this.sections);

        const scrollFill = document.getElementById('scroll-fill');
        if (scrollFill) scrollFill.style.height = `${self.progress * 100}%`;

        if (this.audio) {
          this.audio.setDepth(self.progress);
        }
      },
    });

    ScrollTrigger.create({
      trigger: '#section-software',
      start: 'top center',
      end: 'bottom center',
      scrub: true,
      onUpdate: (self) => {
        this.sections.software = self.progress;
      },
    });

    ScrollTrigger.create({
      trigger: '#section-static',
      start: 'top bottom',
      end: 'bottom top',
      scrub: true,
      onUpdate: (self) => {
        this.sections.static = self.progress;
      },
    });

    ScrollTrigger.create({
      trigger: '#section-mirror',
      start: 'top center',
      end: 'bottom center',
      scrub: true,
      onUpdate: (self) => {
        this.sections.mirror = self.progress;
      },
    });

    ScrollTrigger.create({
      trigger: '#section-deepfake',
      start: 'top bottom',
      end: 'bottom top',
      scrub: true,
      onUpdate: (self) => {
        this.sections.deepfake = self.progress;
      },
    });

    ScrollTrigger.create({
      trigger: '#section-contact',
      start: 'top bottom',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        this.sections.contact = self.progress;
        const hint = document.getElementById('contact-hint');
        if (hint) {
          hint.classList.toggle('visible', self.progress > 0.3);
        }
      },
    });
  }

  _calculateSectionProgress() {
    const p = this.totalProgress;

    this.sections.hero = Math.min(p / 0.12, 1);
    this.sections.portal = p > 0.12 ? Math.min((p - 0.12) / 0.1, 1) : 0;

    if (p > 0.22 && p < 0.48) {
      this.sections.software = (p - 0.22) / 0.26;
    } else if (p >= 0.48) {
      this.sections.software = 1;
    } else {
      this.sections.software = 0;
    }

    if (p > 0.42 && p < 0.65) {
      this.sections.static = (p - 0.42) / 0.23;
    } else if (p >= 0.65) {
      this.sections.static = 1;
    } else {
      this.sections.static = 0;
    }

    if (p > 0.62 && p < 0.72) {
      this.sections.mirror = (p - 0.62) / 0.1;
    } else if (p >= 0.72) {
      this.sections.mirror = 1;
    } else {
      this.sections.mirror = 0;
    }

    if (p > 0.68 && p < 0.88) {
      this.sections.deepfake = (p - 0.68) / 0.2;
    } else if (p >= 0.88) {
      this.sections.deepfake = 1;
    } else {
      this.sections.deepfake = 0;
    }

    if (p > 0.84) {
      this.sections.contact = (p - 0.84) / 0.16;
    } else {
      this.sections.contact = 0;
    }
  }

  _setupOverlays() {
    ScrollTrigger.create({
      trigger: '#section-hero',
      start: 'top top',
      end: '30% top',
      scrub: true,
      onUpdate: (self) => {
        const overlay = document.querySelector('.hero-overlay');
        if (overlay) overlay.style.opacity = 1 - self.progress;
      },
    });

    ScrollTrigger.create({
      trigger: '#section-software',
      start: 'top 80%',
      end: 'top 40%',
      scrub: true,
      onEnter: () => {},
      onUpdate: (self) => {
        const overlay = document.querySelector('.software-overlay');
        if (overlay) overlay.style.opacity = self.progress;
      },
    });
  }

  _setupGalleryAnimations() {
    const cards = document.querySelectorAll('.gallery-card');
    cards.forEach((card, i) => {
      gsap.fromTo(
        card,
        { opacity: 0, y: 60 },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 90%',
            end: 'top 60%',
            scrub: 1,
          },
          delay: (i % 3) * 0.1,
        }
      );
    });
  }

  destroy() {
    if (this.lenis) this.lenis.destroy();
    ScrollTrigger.getAll().forEach((st) => st.kill());
  }
}
