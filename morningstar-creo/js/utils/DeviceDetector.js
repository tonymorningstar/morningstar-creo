export const DeviceDetector = {
  isMobile: () => window.innerWidth <= 640,
  isTablet: () => window.innerWidth > 640 && window.innerWidth <= 1024,
  isDesktop: () => window.innerWidth > 1024,

  getPixelRatio: () => {
    const dpr = window.devicePixelRatio || 1;
    if (DeviceDetector.isMobile()) return Math.min(dpr, 1.5);
    if (DeviceDetector.isTablet()) return Math.min(dpr, 1.75);
    return Math.min(dpr, 2);
  },

  getParticleCount: (desktop, tablet, mobile) => {
    if (DeviceDetector.isMobile()) return mobile;
    if (DeviceDetector.isTablet()) return tablet;
    return desktop;
  },

  getShardCount: () => {
    if (DeviceDetector.isMobile()) return 400;
    if (DeviceDetector.isTablet()) return 800;
    return 2000;
  },

  prefersReducedMotion: () =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
};
