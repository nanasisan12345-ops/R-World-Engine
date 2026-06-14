(() => {
  "use strict";

  const canvas = document.getElementById("renderCanvas");
  const titleScreen = document.getElementById("titleScreen");
  const modeList = document.getElementById("modeList");
  const startButton = document.getElementById("startButton");
  const randomSeedButton = document.getElementById("randomSeed");
  const seedInput = document.getElementById("seedInput");
  const worldSizeInput = document.getElementById("worldSize");
  const difficultyInput = document.getElementById("difficulty");
  const viewModeInput = document.getElementById("viewMode");
  const hudMode = document.getElementById("hudMode");
  const hudRenderer = document.getElementById("hudRenderer");
  const hudFps = document.getElementById("hudFps");
  const hudCoords = document.getElementById("hudCoords");
  const hudChunks = document.getElementById("hudChunks");
  const minimap = document.getElementById("minimap");
  const minimapContext = minimap.getContext("2d");

  const CHUNK_SIZE = 64;
  const WATER_LEVEL = 3.4;
  const CAMERA_EYE_HEIGHT = 2.25;
  const MAX_PITCH = Math.PI * 0.46;

  const modes = {
    natural: {
      name: "Natural Explorer",
      label: "自然探索",
      chips: ["山", "森", "湖", "洞窟"],
      color: "rgba(47, 126, 82, 0.42)",
      terrain: {
        base: [0.25, 0.36, 0.19],
        high: [0.43, 0.44, 0.35],
        peak: [0.74, 0.76, 0.71],
        shore: [0.55, 0.48, 0.34],
      },
      fog: [0.62, 0.74, 0.75],
      sky: [0.49, 0.67, 0.82],
      propDensity: 1.0,
      amplitude: 18,
      roughness: 0.9,
    },
    zombie: {
      name: "Zombie Survival",
      label: "ゾンビサバイバル",
      chips: ["廃墟", "街", "病院", "スーパー"],
      color: "rgba(105, 117, 103, 0.42)",
      terrain: {
        base: [0.31, 0.38, 0.29],
        high: [0.42, 0.43, 0.39],
        peak: [0.58, 0.58, 0.55],
        shore: [0.48, 0.45, 0.35],
      },
      fog: [0.5, 0.55, 0.48],
      sky: [0.5, 0.55, 0.52],
      propDensity: 0.55,
      amplitude: 10,
      roughness: 0.55,
      structures: "ruins",
    },
    fantasy: {
      name: "Fantasy Kingdom",
      label: "中世ファンタジー",
      chips: ["城", "村", "ダンジョン", "魔物"],
      color: "rgba(83, 76, 145, 0.42)",
      terrain: {
        base: [0.28, 0.48, 0.25],
        high: [0.46, 0.44, 0.37],
        peak: [0.78, 0.76, 0.73],
        shore: [0.62, 0.51, 0.32],
      },
      fog: [0.6, 0.62, 0.82],
      sky: [0.54, 0.68, 0.92],
      propDensity: 0.9,
      amplitude: 16,
      roughness: 0.82,
      structures: "kingdom",
    },
    space: {
      name: "Space Frontier",
      label: "宇宙探索",
      chips: ["惑星", "基地", "異星環境"],
      color: "rgba(49, 108, 157, 0.42)",
      terrain: {
        base: [0.39, 0.35, 0.42],
        high: [0.55, 0.47, 0.48],
        peak: [0.76, 0.71, 0.67],
        shore: [0.31, 0.42, 0.49],
      },
      fog: [0.39, 0.44, 0.62],
      sky: [0.23, 0.3, 0.48],
      propDensity: 0.34,
      amplitude: 13,
      roughness: 1.05,
      structures: "space",
    },
    block: {
      name: "Block World",
      label: "ボクセルワールド",
      chips: ["採掘", "建築", "クラフト"],
      color: "rgba(163, 121, 55, 0.42)",
      terrain: {
        base: [0.43, 0.51, 0.28],
        high: [0.54, 0.43, 0.28],
        peak: [0.67, 0.66, 0.6],
        shore: [0.68, 0.56, 0.31],
      },
      fog: [0.67, 0.72, 0.66],
      sky: [0.55, 0.75, 0.86],
      propDensity: 0.72,
      amplitude: 14,
      roughness: 0.7,
      blocky: true,
      structures: "blocks",
    },
    city: {
      name: "AI Living City",
      label: "AI住民都市",
      chips: ["街", "店舗", "住宅", "AI住民"],
      color: "rgba(58, 123, 134, 0.42)",
      terrain: {
        base: [0.31, 0.43, 0.37],
        high: [0.43, 0.45, 0.43],
        peak: [0.62, 0.63, 0.6],
        shore: [0.55, 0.52, 0.43],
      },
      fog: [0.58, 0.72, 0.74],
      sky: [0.52, 0.72, 0.83],
      propDensity: 0.48,
      amplitude: 8,
      roughness: 0.42,
      structures: "city",
    },
  };

  const sizeSettings = {
    small: { renderRadius: 1, propMultiplier: 0.78 },
    medium: { renderRadius: 2, propMultiplier: 1 },
    large: { renderRadius: 3, propMultiplier: 1.08 },
    infinite: { renderRadius: 3, propMultiplier: 1.16 },
  };

  let selectedModeKey = "natural";
  let app = null;

  function safeRequestPointerLock() {
    try {
      if (window.top !== window.self) return;
      if (document.pointerLockElement === canvas) return;
      const result = canvas.requestPointerLock?.();
      if (result && typeof result.catch === "function") {
        result.catch(() => {});
      }
    } catch {
      // Some embedded browser surfaces reject pointer lock even for user clicks.
    }
  }

  function buildModeCards() {
    const fragment = document.createDocumentFragment();
    Object.entries(modes).forEach(([key, mode]) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "modeCard";
      card.dataset.mode = key;
      card.style.setProperty("--mode-color", mode.color);
      card.innerHTML = `
        <span class="modeCard__name">${mode.name}</span>
        <span class="modeCard__label">${mode.label}</span>
        <span class="modeCard__chips">${mode.chips.map((chip) => `<span>${chip}</span>`).join("")}</span>
      `;
      card.addEventListener("click", () => {
        selectedModeKey = key;
        [...modeList.children].forEach((item) => item.classList.toggle("is-selected", item === card));
      });
      if (key === selectedModeKey) {
        card.classList.add("is-selected");
      }
      fragment.appendChild(card);
    });
    modeList.appendChild(fragment);
  }

  function makeSeed() {
    const words = ["ridge", "lake", "orbit", "crown", "ruin", "river", "nova", "green"];
    const word = words[Math.floor(Math.random() * words.length)];
    return `${word}-${Math.floor(Math.random() * 999999).toString(36)}`;
  }

  function hashString(value) {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i += 1) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function mulberry32(seed) {
    return () => {
      let t = (seed += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function chunkRandom(seed, cx, cz, salt = 0) {
    const key = hashString(`${seed}:${cx}:${cz}:${salt}`);
    return mulberry32(key);
  }

  class PerlinNoise {
    constructor(seed) {
      const random = mulberry32(seed);
      const p = Array.from({ length: 256 }, (_, index) => index);
      for (let i = p.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [p[i], p[j]] = [p[j], p[i]];
      }
      this.permutation = new Array(512);
      for (let i = 0; i < 512; i += 1) {
        this.permutation[i] = p[i & 255];
      }
    }

    fade(t) {
      return t * t * t * (t * (t * 6 - 15) + 10);
    }

    lerp(a, b, t) {
      return a + t * (b - a);
    }

    grad(hash, x, y) {
      switch (hash & 7) {
        case 0:
          return x + y;
        case 1:
          return -x + y;
        case 2:
          return x - y;
        case 3:
          return -x - y;
        case 4:
          return x;
        case 5:
          return -x;
        case 6:
          return y;
        default:
          return -y;
      }
    }

    noise2D(x, y) {
      const xi = Math.floor(x) & 255;
      const yi = Math.floor(y) & 255;
      const xf = x - Math.floor(x);
      const yf = y - Math.floor(y);
      const u = this.fade(xf);
      const v = this.fade(yf);
      const aa = this.permutation[this.permutation[xi] + yi];
      const ab = this.permutation[this.permutation[xi] + yi + 1];
      const ba = this.permutation[this.permutation[xi + 1] + yi];
      const bb = this.permutation[this.permutation[xi + 1] + yi + 1];
      const x1 = this.lerp(this.grad(aa, xf, yf), this.grad(ba, xf - 1, yf), u);
      const x2 = this.lerp(this.grad(ab, xf, yf - 1), this.grad(bb, xf - 1, yf - 1), u);
      return this.lerp(x1, x2, v);
    }

    fractal(x, y, octaves = 4, lacunarity = 2, gain = 0.5) {
      let value = 0;
      let amplitude = 1;
      let frequency = 1;
      let max = 0;
      for (let i = 0; i < octaves; i += 1) {
        value += this.noise2D(x * frequency, y * frequency) * amplitude;
        max += amplitude;
        amplitude *= gain;
        frequency *= lacunarity;
      }
      return value / max;
    }
  }

  function makeColor(values) {
    return new BABYLON.Color3(values[0], values[1], values[2]);
  }

  function clamp(value, min = 0, max = 1) {
    return Math.max(min, Math.min(max, value));
  }

  function mixColor(a, b, t) {
    const amount = clamp(t);
    return new BABYLON.Color4(
      a[0] + (b[0] - a[0]) * amount,
      a[1] + (b[1] - a[1]) * amount,
      a[2] + (b[2] - a[2]) * amount,
      1,
    );
  }

  function createGrassBladeTexture(scene) {
    const texture = new BABYLON.DynamicTexture("grassBladeTexture", { width: 96, height: 192 }, scene, false);
    const ctx = texture.getContext();
    ctx.clearRect(0, 0, 96, 192);
    const gradient = ctx.createLinearGradient(0, 192, 0, 0);
    gradient.addColorStop(0, "rgba(34, 82, 34, 0.96)");
    gradient.addColorStop(0.55, "rgba(64, 128, 55, 0.9)");
    gradient.addColorStop(1, "rgba(138, 174, 88, 0.72)");
    ctx.fillStyle = gradient;
    for (let i = 0; i < 7; i += 1) {
      const baseX = 18 + i * 10 + (i % 2) * 3;
      const tipX = baseX + (i - 3) * 3;
      ctx.beginPath();
      ctx.moveTo(baseX - 3, 192);
      ctx.quadraticCurveTo(baseX - 10, 95, tipX, 8 + i * 5);
      ctx.quadraticCurveTo(baseX + 10, 98, baseX + 3, 192);
      ctx.closePath();
      ctx.fill();
    }
    texture.hasAlpha = true;
    texture.update();
    return texture;
  }

  function createSoftCloudMaterial(scene) {
    const material = new BABYLON.StandardMaterial("softCloudMaterial", scene);
    material.diffuseColor = new BABYLON.Color3(0.92, 0.96, 0.98);
    material.emissiveColor = new BABYLON.Color3(0.18, 0.2, 0.22);
    material.specularColor = BABYLON.Color3.Black();
    material.alpha = 0.54;
    return material;
  }

  function createSkyDome(scene, mode) {
    const texture = new BABYLON.DynamicTexture("skyGradientTexture", { width: 64, height: 512 }, scene, false);
    const ctx = texture.getContext();
    const sky = mode.sky.map((value) => Math.round(value * 255));
    const gradient = ctx.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, `rgb(${Math.max(16, sky[0] - 70)}, ${Math.max(28, sky[1] - 58)}, ${Math.max(46, sky[2] - 32)})`);
    gradient.addColorStop(0.45, `rgb(${sky[0]}, ${sky[1]}, ${sky[2]})`);
    gradient.addColorStop(0.72, "rgb(194, 219, 229)");
    gradient.addColorStop(1, "rgb(102, 128, 118)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 512);
    texture.update();

    const dome = BABYLON.MeshBuilder.CreateSphere("skyDome", {
      diameter: 1100,
      segments: 32,
      sideOrientation: BABYLON.Mesh.BACKSIDE,
    }, scene);
    const material = new BABYLON.StandardMaterial("skyDomeMaterial", scene);
    material.diffuseTexture = texture;
    material.emissiveTexture = texture;
    material.disableLighting = true;
    material.backFaceCulling = false;
    dome.material = material;
    dome.isPickable = false;
    dome.infiniteDistance = true;
    return dome;
  }

  async function createEngine() {
    if (navigator.gpu && BABYLON.WebGPUEngine) {
      try {
        const engine = new BABYLON.WebGPUEngine(canvas, {
          antialias: true,
          adaptToDeviceRatio: true,
          powerPreference: "high-performance",
        });
        await engine.initAsync();
        return { engine, renderer: "WebGPU" };
      } catch (error) {
        console.warn("WebGPU unavailable, falling back to WebGL2.", error);
      }
    }
    return {
      engine: new BABYLON.Engine(canvas, true, {
        antialias: true,
        stencil: true,
        preserveDrawingBuffer: false,
        powerPreference: "high-performance",
      }),
      renderer: "WebGL2",
    };
  }

  function createMaterials(scene, mode) {
    const terrain = new BABYLON.StandardMaterial("terrainVertexMaterial", scene);
    terrain.diffuseColor = new BABYLON.Color3(0.88, 0.91, 0.82);
    terrain.ambientColor = new BABYLON.Color3(0.22, 0.26, 0.2);
    terrain.specularColor = new BABYLON.Color3(0.035, 0.04, 0.03);
    terrain.specularPower = 18;

    const water = new BABYLON.StandardMaterial("waterMaterial", scene);
    water.diffuseColor = new BABYLON.Color3(0.06, 0.43, 0.56);
    water.emissiveColor = new BABYLON.Color3(0.0, 0.06, 0.08);
    water.specularColor = new BABYLON.Color3(0.65, 0.82, 0.88);
    water.specularPower = 110;
    water.alpha = 0.68;
    water.backFaceCulling = false;

    const grass = new BABYLON.StandardMaterial("grassMaterial", scene);
    const grassTexture = createGrassBladeTexture(scene);
    grass.diffuseTexture = grassTexture;
    grass.opacityTexture = grassTexture;
    grass.diffuseColor = new BABYLON.Color3(0.58, 0.72, 0.42);
    grass.emissiveColor = new BABYLON.Color3(0.015, 0.035, 0.01);
    grass.specularColor = BABYLON.Color3.Black();
    grass.backFaceCulling = false;

    const bark = new BABYLON.StandardMaterial("barkMaterial", scene);
    bark.diffuseColor = new BABYLON.Color3(0.29, 0.17, 0.09);
    bark.ambientColor = new BABYLON.Color3(0.1, 0.07, 0.04);
    bark.specularColor = new BABYLON.Color3(0.025, 0.02, 0.015);

    const leaves = new BABYLON.StandardMaterial("leavesMaterial", scene);
    leaves.diffuseColor = makeColor(mode.terrain.base).scale(1.18);
    leaves.emissiveColor = new BABYLON.Color3(0.015, 0.025, 0.01);
    leaves.specularColor = new BABYLON.Color3(0.025, 0.035, 0.02);
    leaves.specularPower = 14;

    const rock = new BABYLON.StandardMaterial("rockMaterial", scene);
    rock.diffuseColor = new BABYLON.Color3(0.36, 0.37, 0.34);
    rock.ambientColor = new BABYLON.Color3(0.15, 0.15, 0.14);
    rock.specularColor = new BABYLON.Color3(0.08, 0.08, 0.075);
    rock.specularPower = 22;

    const structure = new BABYLON.StandardMaterial("structureMaterial", scene);
    structure.diffuseColor = new BABYLON.Color3(0.42, 0.43, 0.41);
    structure.specularColor = new BABYLON.Color3(0.08, 0.08, 0.075);
    structure.specularPower = 26;

    const accent = new BABYLON.StandardMaterial("accentMaterial", scene);
    accent.diffuseColor = new BABYLON.Color3(0.32, 0.72, 0.9);
    accent.emissiveColor = new BABYLON.Color3(0.035, 0.13, 0.18);
    accent.specularColor = new BABYLON.Color3(0.22, 0.36, 0.42);

    return { terrain, water, grass, bark, leaves, rock, structure, accent };
  }

  function createSourceMeshes(scene, materials) {
    const sources = {};
    sources.grass = BABYLON.MeshBuilder.CreatePlane("sourceGrass", { width: 0.52, height: 1.15 }, scene);
    sources.grass.material = materials.grass;
    sources.grass.position.y = -1000;

    sources.grassCross = BABYLON.MeshBuilder.CreatePlane("sourceGrassCross", { width: 0.48, height: 1.05 }, scene);
    sources.grassCross.material = materials.grass;
    sources.grassCross.rotation.y = Math.PI / 2;
    sources.grassCross.position.y = -1000;

    sources.trunk = BABYLON.MeshBuilder.CreateCylinder("sourceTrunk", {
      height: 5.2,
      diameterTop: 0.26,
      diameterBottom: 0.62,
      tessellation: 9,
    }, scene);
    sources.trunk.material = materials.bark;
    sources.trunk.position.y = -1000;

    sources.crown = BABYLON.MeshBuilder.CreateSphere("sourceCrown", {
      diameter: 2.9,
      segments: 12,
    }, scene);
    sources.crown.material = materials.leaves;
    sources.crown.position.y = -1000;

    sources.bush = BABYLON.MeshBuilder.CreateSphere("sourceBush", {
      diameter: 1.5,
      segments: 10,
    }, scene);
    sources.bush.material = materials.leaves;
    sources.bush.position.y = -1000;

    sources.rock = BABYLON.MeshBuilder.CreateSphere("sourceRock", {
      diameter: 1,
      segments: 10,
    }, scene);
    sources.rock.material = materials.rock;
    sources.rock.position.y = -1000;

    return sources;
  }

  class World {
    constructor(scene, mode, options, seed, materials, sources, shadowGenerator) {
      this.scene = scene;
      this.mode = mode;
      this.options = options;
      this.seed = seed;
      this.seedNumber = hashString(`${seed}:${mode.name}`);
      this.noise = new PerlinNoise(this.seedNumber);
      this.detailNoise = new PerlinNoise(this.seedNumber ^ 0xa5a5a5a5);
      this.materials = materials;
      this.sources = sources;
      this.shadowGenerator = shadowGenerator;
      this.chunks = new Map();
      this.renderRadius = sizeSettings[options.worldSize].renderRadius;
      this.propMultiplier = sizeSettings[options.worldSize].propMultiplier;
      this.lastCenterKey = "";
      this.water = this.createWater();
    }

    createWater() {
      const water = BABYLON.MeshBuilder.CreateGround("water", {
        width: CHUNK_SIZE * (this.renderRadius * 2 + 4),
        height: CHUNK_SIZE * (this.renderRadius * 2 + 4),
        subdivisions: 72,
        updatable: true,
      }, this.scene);
      water.position.y = WATER_LEVEL;
      water.material = this.materials.water;
      water.isPickable = false;
      this.waterBasePositions = [...water.getVerticesData(BABYLON.VertexBuffer.PositionKind)];
      return water;
    }

    updateWater(time) {
      if (!this.waterBasePositions) return;
      const positions = this.water.getVerticesData(BABYLON.VertexBuffer.PositionKind);
      for (let i = 0; i < positions.length; i += 3) {
        const localX = this.waterBasePositions[i];
        const localZ = this.waterBasePositions[i + 2];
        const worldX = this.water.position.x + localX;
        const worldZ = this.water.position.z + localZ;
        positions[i + 1] =
          Math.sin(worldX * 0.08 + time * 0.9) * 0.07 +
          Math.sin(worldZ * 0.12 + time * 1.35) * 0.05 +
          Math.sin((worldX + worldZ) * 0.035 + time * 0.55) * 0.08;
      }
      this.water.setVerticesData(BABYLON.VertexBuffer.PositionKind, positions);
      const normals = [];
      BABYLON.VertexData.ComputeNormals(positions, this.water.getIndices(), normals);
      this.water.setVerticesData(BABYLON.VertexBuffer.NormalKind, normals);
    }

    chunkKey(cx, cz) {
      return `${cx},${cz}`;
    }

    heightAt(x, z) {
      const mode = this.mode;
      const broad = this.noise.fractal(x / 190, z / 190, 3, 2, 0.54);
      const ridges = Math.abs(this.noise.fractal((x + 600) / 88, (z - 240) / 88, 4, 2, 0.48));
      const detail = this.detailNoise.fractal(x / 28, z / 28, 3, 2.1, 0.48);
      const valley = this.noise.fractal((x - 300) / 260, (z + 410) / 260, 2, 2, 0.55);
      let height = 5 + broad * mode.amplitude + ridges * mode.amplitude * 0.68 + detail * 4.2 - Math.max(0, valley) * 3.8;

      if (mode.structures === "city" || mode.structures === "ruins") {
        height = height * 0.64 + 2.4;
      }
      if (mode.blocky) {
        height = Math.round(height / 1.6) * 1.6;
      }
      return height;
    }

    slopeAt(x, z) {
      const delta = 1.75;
      const h = this.heightAt(x, z);
      return Math.max(Math.abs(h - this.heightAt(x + delta, z)), Math.abs(h - this.heightAt(x, z + delta)));
    }

    findSpawnPoint() {
      let best = { x: 0, z: -12, height: this.heightAt(0, -12), score: -Infinity };
      const random = mulberry32(this.seedNumber ^ 0x7319f4);
      for (let ring = 0; ring < 10; ring += 1) {
        const radius = ring * 18;
        const samples = ring === 0 ? 1 : 18 + ring * 4;
        for (let i = 0; i < samples; i += 1) {
          const angle = (i / samples) * Math.PI * 2 + random() * 0.22;
          const distance = radius + random() * 10;
          const x = Math.cos(angle) * distance;
          const z = -12 + Math.sin(angle) * distance;
          const height = this.heightAt(x, z);
          const slope = this.slopeAt(x, z);
          const dryScore = height - WATER_LEVEL;
          const score = dryScore * 2.4 - slope * 8 - distance * 0.018;
          if (score > best.score) {
            best = { x, z, height, score };
          }
          if (height > WATER_LEVEL + 4.2 && slope < 1.8) {
            return new BABYLON.Vector3(x, height + CAMERA_EYE_HEIGHT + 0.2, z);
          }
        }
      }
      return new BABYLON.Vector3(best.x, Math.max(best.height, WATER_LEVEL + 4) + CAMERA_EYE_HEIGHT + 0.2, best.z);
    }

    update(playerPosition) {
      const cx = Math.floor(playerPosition.x / CHUNK_SIZE);
      const cz = Math.floor(playerPosition.z / CHUNK_SIZE);
      const centerKey = this.chunkKey(cx, cz);
      this.water.position.x = cx * CHUNK_SIZE;
      this.water.position.z = cz * CHUNK_SIZE;

      if (centerKey === this.lastCenterKey) {
        return;
      }
      this.lastCenterKey = centerKey;

      const needed = new Set();
      for (let z = cz - this.renderRadius; z <= cz + this.renderRadius; z += 1) {
        for (let x = cx - this.renderRadius; x <= cx + this.renderRadius; x += 1) {
          const distance = Math.max(Math.abs(x - cx), Math.abs(z - cz));
          const lod = distance <= 1 ? "near" : "far";
          const key = this.chunkKey(x, z);
          needed.add(key);
          const existing = this.chunks.get(key);
          if (!existing || existing.lod !== lod) {
            if (existing) {
              this.disposeChunk(existing);
            }
            this.chunks.set(key, this.createChunk(x, z, lod));
          }
        }
      }

      for (const [key, chunk] of this.chunks.entries()) {
        if (!needed.has(key)) {
          this.disposeChunk(chunk);
          this.chunks.delete(key);
        }
      }
    }

    disposeChunk(chunk) {
      chunk.mesh.dispose();
      chunk.objects.forEach((object) => object.dispose());
    }

    createChunk(cx, cz, lod) {
      const subdivisions = lod === "near" ? 56 : 24;
      const mesh = BABYLON.MeshBuilder.CreateGround(`chunk_${cx}_${cz}`, {
        width: CHUNK_SIZE,
        height: CHUNK_SIZE,
        subdivisions,
        updatable: true,
      }, this.scene);
      mesh.position.x = cx * CHUNK_SIZE + CHUNK_SIZE / 2;
      mesh.position.z = cz * CHUNK_SIZE + CHUNK_SIZE / 2;
      mesh.material = this.materials.terrain;
      mesh.receiveShadows = true;

      const positions = mesh.getVerticesData(BABYLON.VertexBuffer.PositionKind);
      const colors = [];
      for (let i = 0; i < positions.length; i += 3) {
        const worldX = mesh.position.x + positions[i];
        const worldZ = mesh.position.z + positions[i + 2];
        const height = this.heightAt(worldX, worldZ);
        positions[i + 1] = height;
        const terrainColor = this.colorForPoint(worldX, worldZ, height);
        colors.push(terrainColor.r, terrainColor.g, terrainColor.b, terrainColor.a);
      }

      mesh.setVerticesData(BABYLON.VertexBuffer.PositionKind, positions);
      mesh.setVerticesData(BABYLON.VertexBuffer.ColorKind, colors);
      const normals = [];
      BABYLON.VertexData.ComputeNormals(
        positions,
        mesh.getIndices(),
        normals,
      );
      mesh.setVerticesData(BABYLON.VertexBuffer.NormalKind, normals);
      mesh.freezeWorldMatrix();

      const objects = [];
      this.populateNature(cx, cz, objects);
      this.populateStructures(cx, cz, objects);
      return { cx, cz, lod, mesh, objects };
    }

    colorForPoint(x, z, height) {
      const terrain = this.mode.terrain;
      const slope = this.slopeAt(x, z);
      const moisture = (this.noise.fractal((x + 820) / 130, (z - 420) / 130, 3, 2, 0.52) + 1) * 0.5;
      const fine = this.detailNoise.fractal(x / 16, z / 16, 2, 2, 0.55) * 0.045;
      let color;
      if (height < WATER_LEVEL + 0.4) {
        color = mixColor([0.62, 0.52, 0.36], terrain.shore, 0.42);
      } else if (slope > 3.1) {
        color = mixColor(terrain.high, [0.34, 0.34, 0.32], clamp((slope - 3.1) / 3.2));
      } else if (height > 29) {
        color = mixColor(terrain.high, terrain.peak, clamp((height - 29) / 16));
      } else if (height > 15) {
        color = mixColor(terrain.base, terrain.high, clamp((height - 15) / 13));
      } else {
        const lush = [
          clamp(terrain.base[0] - 0.06),
          clamp(terrain.base[1] + 0.12),
          clamp(terrain.base[2] - 0.04),
        ];
        color = mixColor(terrain.shore, lush, clamp((height - WATER_LEVEL) / 9 + moisture * 0.18));
      }
      color.r = clamp(color.r + fine);
      color.g = clamp(color.g + fine);
      color.b = clamp(color.b + fine * 0.55);
      return color;
    }

    populateNature(cx, cz, objects) {
      const random = chunkRandom(this.seed, cx, cz, 10);
      const density = this.mode.propDensity * this.propMultiplier;
      const grassCount = Math.floor(56 * density);
      const treeCount = Math.floor(12 * density);
      const rockCount = Math.floor(9 * density);
      const bushCount = Math.floor(8 * density);
      this.spawnRepeated(cx, cz, grassCount, random, (x, z, height, slope, scale) => {
        if (height < WATER_LEVEL + 0.18 || slope > 4.2) return;
        const grass = this.sources.grass.createInstance("grass");
        const rotation = random() * Math.PI * 2;
        grass.position.set(x, height + 0.52 * scale, z);
        grass.rotation.y = rotation;
        grass.scaling.set(0.45 + scale * 0.42, 0.5 + scale * 0.58, 0.45 + scale * 0.42);
        const cross = this.sources.grassCross.createInstance("grassCross");
        cross.position.copyFrom(grass.position);
        cross.rotation.y = rotation + Math.PI / 2;
        cross.scaling.copyFrom(grass.scaling);
        objects.push(grass, cross);
      });

      this.spawnRepeated(cx, cz, bushCount, random, (x, z, height, slope, scale) => {
        if (height < WATER_LEVEL + 0.8 || slope > 3.1 || random() < 0.34) return;
        const bush = this.sources.bush.createInstance("bush");
        bush.position.set(x, height + 0.58 * scale, z);
        bush.rotation.y = random() * Math.PI * 2;
        bush.scaling.set(0.72 * scale, 0.34 * scale, 0.64 * scale);
        objects.push(bush);
        this.addShadowCaster(bush);
      });

      if (this.mode.structures !== "space") {
        this.spawnRepeated(cx, cz, treeCount, random, (x, z, height, slope, scale) => {
          if (height < WATER_LEVEL + 1.1 || slope > 2.9) return;
          const trunk = this.sources.trunk.createInstance("trunk");
          const rotation = random() * Math.PI * 2;
          trunk.position.set(x, height + 2.55 * scale, z);
          trunk.rotation.set(random() * 0.04, rotation, random() * 0.04);
          trunk.scaling.set(0.68 * scale, scale * 0.96, 0.68 * scale);
          objects.push(trunk);
          this.addShadowCaster(trunk);

          const crownOffsets = [
            [0, 0, 0, 1.0],
            [0.72, -0.12, 0.25, 0.72],
            [-0.68, -0.18, -0.18, 0.66],
            [0.16, 0.42, -0.52, 0.62],
          ];
          crownOffsets.forEach(([ox, oy, oz, size]) => {
            const crown = this.sources.crown.createInstance("crown");
            crown.position.set(x + ox * scale, height + (5.15 + oy) * scale, z + oz * scale);
            crown.rotation.set(random() * 0.25, rotation + random() * 0.8, random() * 0.25);
            crown.scaling.set((0.86 + random() * 0.16) * size * scale, (0.5 + random() * 0.12) * size * scale, (0.76 + random() * 0.16) * size * scale);
            objects.push(crown);
            this.addShadowCaster(crown);
          });
        });
      }

      this.spawnRepeated(cx, cz, rockCount, random, (x, z, height, slope, scale) => {
        if (height < WATER_LEVEL + 0.2) return;
        const rock = this.sources.rock.createInstance("rock");
        rock.position.set(x, height + 0.32 * scale, z);
        rock.rotation.set(random() * 0.5, random() * Math.PI * 2, random() * 0.5);
        rock.scaling.set(0.95 * scale, 0.38 * scale, 0.72 * scale);
        objects.push(rock);
        this.addShadowCaster(rock);
      });
    }

    addShadowCaster(mesh) {
      if (this.shadowGenerator) {
        this.shadowGenerator.addShadowCaster(mesh);
      }
    }

    spawnRepeated(cx, cz, count, random, spawn) {
      for (let i = 0; i < count; i += 1) {
        const x = cx * CHUNK_SIZE + random() * CHUNK_SIZE;
        const z = cz * CHUNK_SIZE + random() * CHUNK_SIZE;
        const height = this.heightAt(x, z);
        const slope = this.slopeAt(x, z);
        spawn(x, z, height, slope, 0.72 + random() * 0.9);
      }
    }

    populateStructures(cx, cz, objects) {
      const kind = this.mode.structures;
      if (!kind) return;
      const random = chunkRandom(this.seed, cx, cz, 30);
      const isRoadChunk = kind === "city" || kind === "ruins";
      if (isRoadChunk) {
        this.createRoadPatch(cx, cz, objects, random);
      }
      if (random() > 0.34) return;

      const x = cx * CHUNK_SIZE + 18 + random() * 28;
      const z = cz * CHUNK_SIZE + 18 + random() * 28;
      const height = this.heightAt(x, z);
      if (height < WATER_LEVEL + 1 || this.slopeAt(x, z) > 2.1) return;

      if (kind === "ruins") this.createRuin(x, z, height, objects, random);
      if (kind === "kingdom") this.createTower(x, z, height, objects, random);
      if (kind === "space") this.createOutpost(x, z, height, objects, random);
      if (kind === "blocks") this.createBlockPile(x, z, height, objects, random);
      if (kind === "city") this.createCityBlock(x, z, height, objects, random);
    }

    createRoadPatch(cx, cz, objects, random) {
      const road = BABYLON.MeshBuilder.CreateBox("roadPatch", {
        width: CHUNK_SIZE * 0.92,
        height: 0.08,
        depth: 5.2,
      }, this.scene);
      const x = cx * CHUNK_SIZE + CHUNK_SIZE / 2;
      const z = cz * CHUNK_SIZE + CHUNK_SIZE / 2;
      road.position.set(x, this.heightAt(x, z) + 0.08, z);
      road.rotation.y = random() > 0.5 ? 0 : Math.PI / 2;
      road.material = this.materials.structure;
      objects.push(road);
    }

    createRuin(x, z, height, objects, random) {
      const floors = 1 + Math.floor(random() * 3);
      for (let i = 0; i < floors; i += 1) {
        const wall = BABYLON.MeshBuilder.CreateBox("ruinWall", {
          width: 5 + random() * 5,
          height: 3 + random() * 2,
          depth: 0.42,
        }, this.scene);
        wall.position.set(x + random() * 5 - 2.5, height + wall.getBoundingInfo().boundingBox.extendSize.y, z + i * 3);
        wall.rotation.y = random() * Math.PI;
        wall.material = this.materials.structure;
        objects.push(wall);
      }
    }

    createTower(x, z, height, objects, random) {
      const tower = BABYLON.MeshBuilder.CreateCylinder("tower", {
        height: 8 + random() * 5,
        diameter: 4.5,
        tessellation: 10,
      }, this.scene);
      tower.position.set(x, height + tower.getBoundingInfo().boundingBox.extendSize.y, z);
      tower.material = this.materials.structure;
      const roof = BABYLON.MeshBuilder.CreateCylinder("towerRoof", {
        height: 3,
        diameterTop: 0.2,
        diameterBottom: 5.7,
        tessellation: 10,
      }, this.scene);
      roof.position.set(x, height + tower.getBoundingInfo().boundingBox.extendSize.y * 2 + 1.5, z);
      roof.material = this.materials.accent;
      objects.push(tower, roof);
    }

    createOutpost(x, z, height, objects, random) {
      const dome = BABYLON.MeshBuilder.CreateSphere("outpostDome", {
        diameter: 7,
        segments: 14,
      }, this.scene);
      dome.position.set(x, height + 2.2, z);
      dome.scaling.y = 0.42;
      dome.material = this.materials.accent;
      const mast = BABYLON.MeshBuilder.CreateCylinder("outpostMast", {
        height: 9 + random() * 4,
        diameter: 0.28,
        tessellation: 6,
      }, this.scene);
      mast.position.set(x + 4, height + 4.5, z - 2);
      mast.material = this.materials.structure;
      objects.push(dome, mast);
    }

    createBlockPile(x, z, height, objects, random) {
      const count = 5 + Math.floor(random() * 8);
      for (let i = 0; i < count; i += 1) {
        const block = BABYLON.MeshBuilder.CreateBox("worldBlock", { size: 2 }, this.scene);
        const ox = Math.round(random() * 4 - 2) * 2;
        const oz = Math.round(random() * 4 - 2) * 2;
        const stack = Math.floor(random() * 4);
        block.position.set(x + ox, height + 1 + stack * 2, z + oz);
        block.material = random() > 0.5 ? this.materials.structure : this.materials.rock;
        objects.push(block);
      }
    }

    createCityBlock(x, z, height, objects, random) {
      const count = 2 + Math.floor(random() * 4);
      for (let i = 0; i < count; i += 1) {
        const buildingHeight = 5 + random() * 12;
        const building = BABYLON.MeshBuilder.CreateBox("cityBuilding", {
          width: 4 + random() * 5,
          height: buildingHeight,
          depth: 4 + random() * 5,
        }, this.scene);
        building.position.set(x + random() * 18 - 9, height + buildingHeight / 2, z + random() * 18 - 9);
        building.material = this.materials.structure;
        objects.push(building);
      }
    }
  }

  class PlayerController {
    constructor(scene, camera, world, options, spawnPoint) {
      this.scene = scene;
      this.camera = camera;
      this.world = world;
      this.options = options;
      this.position = spawnPoint.clone();
      this.velocityY = 0;
      this.grounded = false;
      this.yaw = 0.15;
      this.pitch = -0.06;
      this.keys = new Set();
      this.avatar = this.createAvatar();
      this.avatar.setEnabled(options.viewMode === "third");
      this.bindInput();
    }

    createAvatar() {
      const avatar = new BABYLON.TransformNode("playerAvatar", this.scene);
      const bodyMaterial = new BABYLON.StandardMaterial("avatarMaterial", this.scene);
      bodyMaterial.diffuseColor = new BABYLON.Color3(0.94, 0.88, 0.65);
      const body = BABYLON.MeshBuilder.CreateCapsule("avatarBody", {
        height: 2.3,
        radius: 0.42,
        tessellation: 8,
      }, this.scene);
      body.material = bodyMaterial;
      body.parent = avatar;
      body.position.y = 1.05;
      return avatar;
    }

    bindInput() {
      window.addEventListener("keydown", (event) => {
        this.keys.add(event.code);
        if (event.code === "Space") {
          event.preventDefault();
        }
      });
      window.addEventListener("keyup", (event) => {
        this.keys.delete(event.code);
      });
      window.addEventListener("mousemove", (event) => {
        if (document.pointerLockElement !== canvas) return;
        this.yaw += event.movementX * 0.0022;
        this.pitch += event.movementY * 0.0019;
        this.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, this.pitch));
      });
      canvas.addEventListener("click", () => {
        if (!titleScreen.classList.contains("is-hidden")) return;
        safeRequestPointerLock();
      });
    }

    update(deltaSeconds) {
      const moveSpeed = this.speedForDifficulty();
      const input = new BABYLON.Vector3(0, 0, 0);
      if (this.keys.has("KeyW") || this.keys.has("ArrowUp")) input.z += 1;
      if (this.keys.has("KeyS") || this.keys.has("ArrowDown")) input.z -= 1;
      if (this.keys.has("KeyA") || this.keys.has("ArrowLeft")) input.x -= 1;
      if (this.keys.has("KeyD") || this.keys.has("ArrowRight")) input.x += 1;
      if (input.lengthSquared() > 0) input.normalize();

      const forward = new BABYLON.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      const right = new BABYLON.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const movement = forward.scale(input.z).addInPlace(right.scale(input.x));
      if (movement.lengthSquared() > 0) {
        movement.normalize().scaleInPlace(moveSpeed * deltaSeconds);
      }

      this.position.x += movement.x;
      this.position.z += movement.z;

      const groundHeight = this.world.heightAt(this.position.x, this.position.z);
      const floorY = groundHeight + CAMERA_EYE_HEIGHT;
      this.velocityY -= 24 * deltaSeconds;
      if (this.grounded && this.keys.has("Space")) {
        this.velocityY = 9.2;
        this.grounded = false;
      }
      this.position.y += this.velocityY * deltaSeconds;
      if (this.position.y < floorY) {
        this.position.y = floorY;
        this.velocityY = 0;
        this.grounded = true;
      }

      this.updateCamera();
      this.updateAvatar();
    }

    speedForDifficulty() {
      const base = 18;
      if (this.options.difficulty === "relaxed") return base * 0.92;
      if (this.options.difficulty === "survival") return base * 1.06;
      if (this.options.difficulty === "hardcore") return base * 1.12;
      return base;
    }

    updateCamera() {
      if (this.options.viewMode === "third") {
        const back = new BABYLON.Vector3(Math.sin(this.yaw + Math.PI), 0, Math.cos(this.yaw + Math.PI));
        const target = this.position.add(new BABYLON.Vector3(0, -0.55, 0));
        this.camera.position = target.add(back.scale(8.5)).add(new BABYLON.Vector3(0, 3.4 + this.pitch * 5, 0));
        this.camera.setTarget(target.add(new BABYLON.Vector3(0, 1.1, 0)));
        return;
      }
      this.camera.position.copyFrom(this.position);
      this.camera.rotation.x = this.pitch;
      this.camera.rotation.y = this.yaw;
      this.camera.rotation.z = 0;
    }

    updateAvatar() {
      this.avatar.position.set(this.position.x, this.position.y - CAMERA_EYE_HEIGHT, this.position.z);
      this.avatar.rotation.y = this.yaw;
    }
  }

  function createClouds(scene) {
    const cloudMaterial = createSoftCloudMaterial(scene);
    const clouds = [];
    for (let i = 0; i < 18; i += 1) {
      const root = new BABYLON.TransformNode(`cloud_${i}`, scene);
      root.position.set((Math.random() - 0.5) * 560, 68 + Math.random() * 34, (Math.random() - 0.5) * 560);
      const puffs = 4 + Math.floor(Math.random() * 4);
      for (let j = 0; j < puffs; j += 1) {
        const puff = BABYLON.MeshBuilder.CreateSphere(`cloudPuff_${i}_${j}`, {
          diameter: 1,
          segments: 10,
        }, scene);
        puff.position.set((Math.random() - 0.5) * 28, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 10);
        puff.scaling.set(8 + Math.random() * 13, 1.6 + Math.random() * 2.8, 4 + Math.random() * 8);
        puff.material = cloudMaterial;
        puff.parent = root;
        puff.isPickable = false;
      }
      clouds.push(root);
    }
    return clouds;
  }

  function updateClouds(clouds, playerPosition, deltaSeconds) {
    clouds.forEach((cloud, index) => {
      cloud.position.x += (0.5 + index * 0.006) * deltaSeconds;
      if (cloud.position.x - playerPosition.x > 280) cloud.position.x -= 560;
      if (cloud.position.x - playerPosition.x < -280) cloud.position.x += 560;
      if (cloud.position.z - playerPosition.z > 280) cloud.position.z -= 560;
      if (cloud.position.z - playerPosition.z < -280) cloud.position.z += 560;
    });
  }

  function updateLighting(scene, sun, hemi, mode, timeOfDay) {
    const angle = timeOfDay * Math.PI * 2;
    const sunHeight = Math.sin(angle) * 0.5 + 0.5;
    sun.direction = new BABYLON.Vector3(Math.cos(angle) * 0.72, -0.32 - sunHeight * 0.82, Math.sin(angle) * 0.48);
    sun.intensity = 0.24 + sunHeight * 1.18;
    hemi.intensity = 0.28 + sunHeight * 0.42;
    hemi.groundColor = new BABYLON.Color3(0.18, 0.22, 0.16);
    const baseSky = makeColor(mode.sky);
    const night = new BABYLON.Color3(0.03, 0.05, 0.09);
    scene.clearColor = BABYLON.Color4.FromColor3(BABYLON.Color3.Lerp(night, baseSky, 0.32 + sunHeight * 0.68), 1);
    scene.fogColor = BABYLON.Color3.Lerp(night, makeColor(mode.fog), 0.45 + sunHeight * 0.45);
  }

  function drawMinimap(world, player) {
    const ctx = minimapContext;
    const width = minimap.width;
    const height = minimap.height;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#071014";
    ctx.fillRect(0, 0, width, height);

    const scale = 2.2;
    const centerX = width / 2;
    const centerY = height / 2;
    for (const chunk of world.chunks.values()) {
      const x = (chunk.cx * CHUNK_SIZE - player.position.x) / scale + centerX;
      const y = (chunk.cz * CHUNK_SIZE - player.position.z) / scale + centerY;
      const size = CHUNK_SIZE / scale;
      ctx.fillStyle = chunk.lod === "near" ? "rgba(85, 214, 133, 0.34)" : "rgba(87, 199, 255, 0.18)";
      ctx.fillRect(x, y, size, size);
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.strokeRect(x, y, size, size);
    }

    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.beginPath();
    ctx.arc(centerX, centerY, 58, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(player.yaw);
    ctx.fillStyle = "#ffc65c";
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(6, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  async function startWorld() {
    titleScreen.classList.add("is-hidden");
    const selectedMode = modes[selectedModeKey];
    const options = {
      worldSize: worldSizeInput.value,
      difficulty: difficultyInput.value,
      viewMode: viewModeInput.value,
    };
    const seed = seedInput.value.trim() || makeSeed();
    seedInput.value = seed;

    if (app) {
      app.engine.stopRenderLoop();
      app.scene.dispose();
      app.engine.dispose();
      app = null;
    }

    const { engine, renderer } = await createEngine();
    const scene = new BABYLON.Scene(engine);
    scene.fogMode = BABYLON.Scene.FOGMODE_EXP2;
    scene.fogDensity = 0.0018;
    scene.skipPointerMovePicking = true;
    scene.blockMaterialDirtyMechanism = true;
    if (scene.imageProcessingConfiguration) {
      scene.imageProcessingConfiguration.toneMappingEnabled = true;
      scene.imageProcessingConfiguration.toneMappingType = BABYLON.ImageProcessingConfiguration.TONEMAPPING_ACES;
      scene.imageProcessingConfiguration.exposure = 1.12;
      scene.imageProcessingConfiguration.contrast = 1.18;
    }

    const camera = new BABYLON.FreeCamera("camera", new BABYLON.Vector3(0, 20, -18), scene);
    camera.minZ = 0.08;
    camera.maxZ = 1200;
    camera.fov = options.viewMode === "third" ? 0.88 : 1.0;
    scene.activeCamera = camera;

    const sun = new BABYLON.DirectionalLight("sun", new BABYLON.Vector3(-0.4, -1, -0.2), scene);
    sun.shadowMinZ = 1;
    sun.shadowMaxZ = 180;
    const hemi = new BABYLON.HemisphericLight("hemi", new BABYLON.Vector3(0, 1, 0), scene);
    const shadowGenerator = new BABYLON.ShadowGenerator(2048, sun);
    shadowGenerator.useBlurExponentialShadowMap = true;
    shadowGenerator.blurKernel = 28;
    shadowGenerator.depthScale = 60;
    const materials = createMaterials(scene, selectedMode);
    const sources = createSourceMeshes(scene, materials);
    const world = new World(scene, selectedMode, options, seed, materials, sources, shadowGenerator);
    const player = new PlayerController(scene, camera, world, options, world.findSpawnPoint());
    const skyDome = createSkyDome(scene, selectedMode);
    const clouds = createClouds(scene);
    let timeOfDay = 0.18;
    let elapsedTime = 0;
    let minimapTimer = 0;

    hudMode.textContent = selectedMode.name;
    hudRenderer.textContent = renderer;

    engine.runRenderLoop(() => {
      const deltaSeconds = Math.min(0.045, engine.getDeltaTime() / 1000);
      elapsedTime += deltaSeconds;
      player.update(deltaSeconds);
      world.update(player.position);
      world.updateWater(elapsedTime);
      skyDome.position.copyFrom(player.position);
      updateClouds(clouds, player.position, deltaSeconds);
      timeOfDay = (timeOfDay + deltaSeconds * 0.008) % 1;
      updateLighting(scene, sun, hemi, selectedMode, timeOfDay);
      hudFps.textContent = `${Math.round(engine.getFps())} FPS`;
      hudCoords.textContent = `X ${Math.round(player.position.x)} / Y ${Math.round(player.position.y)} / Z ${Math.round(player.position.z)}`;
      hudChunks.textContent = `Chunks ${world.chunks.size}`;
      minimapTimer += deltaSeconds;
      if (minimapTimer > 0.12) {
        drawMinimap(world, player);
        minimapTimer = 0;
      }
      scene.render();
    });

    window.addEventListener("resize", () => engine.resize());
    app = { engine, scene };
    canvas.focus();
    safeRequestPointerLock();
  }

  buildModeCards();
  seedInput.value = makeSeed();
  randomSeedButton.addEventListener("click", () => {
    seedInput.value = makeSeed();
  });
  startButton.addEventListener("click", () => {
    startWorld().catch((error) => {
      console.error(error);
      titleScreen.classList.remove("is-hidden");
      alert("R-World Engine failed to start. See browser console for details.");
    });
  });
})();
