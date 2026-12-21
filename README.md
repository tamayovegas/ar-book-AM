# ar-book-AM
AR Book Amazon Region


## Mobile AR asset optimization

The live page references local regional assets and loads models only when a
printed image is recognized. Original GLBs and tracking files are retained as
runtime fallbacks. Shared character models are hosted by the Galápagos region.

- Original model payload: 150.35 MB.
- Optimized unique model and texture payload: 20.64 MB (86.3% reduction).
- Original tracking file: 17.41 MB.
- Losslessly compressed tracking file: 9.28 MB.
- Khronos glTF Validator: zero errors in 20 original and optimized pairs.

The models were already Draco-compressed. Optimized variants retain the source
geometry bytes and share content-addressed external textures. Opaque base-color
textures use full-resolution, high-quality JPEG only when the measured PSNR
is at least 42 dB and file size falls. Other textures retain their original PNG.
No source file contains an embedded animation clip.

Browser fallback, model-cache eviction and retries were tested with synthetic
events. Physical-book acceptance testing and representative iOS/Android
performance measurements remain necessary before production deployment.

Per-model sizes and texture measurements are in
[asset-report.json](optimized-v1/asset-report.json).

A local headless Chrome run with a synthetic camera frame from the compiled
tracking data successfully recognized target 3 (macaw1) and rendered its
optimized model. Observed tracking readiness was 7.88 s and
recognition-to-model display was 1.15 s. These desktop measurements
were collected locally and are not representative mobile benchmarks.

For the same target, the optimized and original rendered screenshots had
a PSNR of 66.3 dB. The repaired pre-optimization page requested all 22
regional/shared GLBs. The optimized page requested just the recognized
model and its textures.
