/* Use a losslessly compressed MindAR file when the browser supports it. */
AFRAME.registerComponent('ar-tracking-loader', {
  init() {
    this.el.addEventListener('renderstart', () => this.start(), {once: true});
  },

  async start() {
    const scene = this.el;
    const system = scene.systems['mindar-image-system'];
    const original = system.imageTargetSrc;
    const status = document.getElementById('ar-loading-status');
    let blobUrl;
    const finish = event => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
      performance.mark(event.type === 'arReady' ? 'AR tracking ready' : 'AR tracking failed');
    };
    scene.addEventListener('arReady', finish, {once: true});
    scene.addEventListener('arError', finish, {once: true});

    if (typeof DecompressionStream !== 'undefined') {
      try {
        status.textContent = 'Preparing image tracking…';
        status.hidden = false;
        const response = await fetch(original + '.gz');
        if (!response.ok || !response.body) throw new Error('Compressed targets unavailable');
        const unpacked = response.body.pipeThrough(new DecompressionStream('gzip'));
        blobUrl = URL.createObjectURL(await new Response(unpacked).blob());
        system.imageTargetSrc = blobUrl;
      } catch (error) {
        console.warn('Using original image targets:', error);
        system.imageTargetSrc = original;
      }
    }

    status.hidden = true;
    status.textContent = '';
    system.start();
  }
});
