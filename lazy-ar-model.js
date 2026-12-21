/* Load a page's model when MindAR recognizes its printed image. */
(() => {
  const cacheLimit = 3;
  const loaded = new Set();
  const status = new Map();

  function updateStatus(component, message) {
    if (message) status.set(component, message);
    else status.delete(component);
    const element = document.getElementById('ar-loading-status');
    if (element) {
      const messages = [...status.values()];
      element.textContent = messages[messages.length - 1] || '';
      element.hidden = status.size === 0;
    }
  }

  function releaseModel(model) {
    if (!model) return;
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    model.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      for (const material of [].concat(object.material || [])) {
        materials.add(material);
        for (const value of Object.values(material)) {
          if (value && value.isTexture) textures.add(value);
        }
      }
    });
    geometries.forEach(geometry => geometry.dispose());
    materials.forEach(material => material.dispose());
    textures.forEach(texture => texture.dispose());
  }

  function trimCache() {
    while (loaded.size > cacheLimit) {
      const inactive = [...loaded].filter(item => !item.tracking);
      if (!inactive.length) return;
      inactive.sort((a, b) => a.lastUsed - b.lastUsed);
      inactive[0].unload();
    }
  }

  AFRAME.registerComponent('lazy-ar-model', {
    schema: {
      src: {type: 'string'},
      fallback: {type: 'string'}
    },

    init() {
      this.target = this.el.parentEl;
      this.tracking = false;
      this.state = 'idle';
      this.lastUsed = 0;
      this.onFound = () => {
        this.tracking = true;
        this.lastUsed = performance.now();
        this.el.setAttribute('animation-mixer', 'timeScale', 1);
        if (this.state === 'loaded') return;
        if (this.state === 'loading') updateStatus(this, 'Loading 3D model…');
        else this.load(this.data.src);
      };
      this.onLost = () => {
        this.tracking = false;
        this.el.setAttribute('animation-mixer', 'timeScale', 0);
        updateStatus(this, '');
        trimCache();
      };
      this.onLoaded = event => {
        if (event.target !== this.el || this.state !== 'loading') return;
        this.state = 'loaded';
        this.lastUsed = performance.now();
        this.model = event.detail.model;
        loaded.add(this);
        updateStatus(this, '');
        const label = 'AR model: ' + this.target.getAttribute('mindar-image-target').targetIndex;
        try {
          performance.measure(label, {start: this.started, end: performance.now()});
        } catch (error) {
          console.debug(label, performance.now() - this.started, 'ms');
        }
        trimCache();
      };
      this.onError = event => {
        if (event.target !== this.el || this.state !== 'loading') return;
        if (this.currentUrl !== this.data.fallback && this.data.fallback) {
          this.el.removeAttribute('gltf-model');
          this.load(this.data.fallback);
        } else {
          this.state = 'error';
          this.el.removeAttribute('gltf-model');
          if (this.tracking) updateStatus(this, 'Model could not load. Move away and scan again to retry.');
        }
      };
      this.target.addEventListener('targetFound', this.onFound);
      this.target.addEventListener('targetLost', this.onLost);
      this.el.addEventListener('model-loaded', this.onLoaded);
      this.el.addEventListener('model-error', this.onError);
    },

    load(url) {
      this.currentUrl = url;
      this.started = performance.now();
      this.state = 'loading';
      if (this.tracking) updateStatus(this, 'Loading 3D model…');
      this.el.setAttribute('gltf-model', 'url(' + url + ')');
    },

    unload() {
      loaded.delete(this);
      const model = this.model;
      this.el.removeAttribute('gltf-model');
      releaseModel(model);
      this.model = null;
      this.state = 'idle';
    },

    remove() {
      this.target.removeEventListener('targetFound', this.onFound);
      this.target.removeEventListener('targetLost', this.onLost);
      this.el.removeEventListener('model-loaded', this.onLoaded);
      this.el.removeEventListener('model-error', this.onError);
      updateStatus(this, '');
      this.unload();
    }
  });
})();
