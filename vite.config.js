import { defineConfig } from 'vite'
export default defineConfig({
  optimizeDeps: {
    include: [
      'three',
      'three/examples/jsm/loaders/GLTFLoader.js',
      'three/examples/jsm/libs/meshopt_decoder.module.js',
      'gsap',
      'gsap/ScrollTrigger',
    ],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/')) return 'three'
          if (id.includes('/three/examples/')) return 'gltf'
        },
      },
    },
  },
})
