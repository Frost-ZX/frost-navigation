<template>
  <div class="tool-detail-page">

    <!-- 方块坐标 -> 区块信息 -->
    <n-card size="small" title="方块坐标 → 区块信息">
      <n-form
        class="form-no-feedback"
        label-align="right"
        label-placement="left"
        label-width="auto"
      >
        <n-form-item label="方块坐标：">
          <n-flex align="center">
            <span class="coord-label">X</span>
            <n-input-number
              v-model:value="blockCoord.x"
              class="coord-input"
              :min="-30000000"
              :max="30000000"
              :precision="0"
              :step="1"
              :show-button="false"
            ></n-input-number>
            <span class="coord-label">Z</span>
            <n-input-number
              v-model:value="blockCoord.z"
              class="coord-input"
              :min="-30000000"
              :max="30000000"
              :precision="0"
              :step="1"
              :show-button="false"
            ></n-input-number>
          </n-flex>
        </n-form-item>
      </n-form>

      <n-divider />

      <div class="result-list">
        <div class="result-row">
          <div class="result-label">区块坐标：</div>
          <div class="result-value">{{ blockResult.chunkX }}, {{ blockResult.chunkZ }}</div>
        </div>
        <div class="result-row">
          <div class="result-label">区块内坐标：</div>
          <div class="result-value">{{ blockResult.localX }}, {{ blockResult.localZ }}</div>
        </div>
        <div class="result-row">
          <div class="result-label">区块范围：</div>
          <div class="result-value">
            X：{{ blockResult.minX }} ~ {{ blockResult.maxX }}，Z：{{ blockResult.minZ }} ~ {{ blockResult.maxZ }}
          </div>
        </div>
        <div class="result-row">
          <div class="result-label">区域文件：</div>
          <div class="result-value">{{ blockResult.regionFileName }}</div>
        </div>
        <div class="result-row">
          <div class="result-label">区域内区块坐标：</div>
          <div class="result-value">{{ blockResult.regionBlockX }}, {{ blockResult.regionBlockZ }}</div>
        </div>
        <div class="result-row">
          <div class="result-label">区块序号（区域内）：</div>
          <div class="result-value">{{ blockResult.index }}</div>
        </div>
        <div class="result-row">
          <div class="result-label">头部记录位置：</div>
          <div class="result-value">{{ blockResult.headerOffset }} 字节</div>
        </div>
        <div class="result-row">
          <div class="result-label">时间戳记录位置：</div>
          <div class="result-value">{{ blockResult.timestampOffset }} 字节</div>
        </div>
      </div>
    </n-card>

    <!-- 区块坐标 -> 方块范围 -->
    <n-card size="small" title="区块坐标 → 方块范围">
      <n-form
        class="form-no-feedback"
        label-align="right"
        label-placement="left"
        label-width="auto"
      >
        <n-form-item label="区块坐标：">
          <n-flex align="center">
            <span class="coord-label">X</span>
            <n-input-number
              v-model:value="chunkCoord.x"
              class="coord-input"
              :min="-1875000"
              :max="1875000"
              :precision="0"
              :step="1"
              :show-button="false"
            ></n-input-number>
            <span class="coord-label">Z</span>
            <n-input-number
              v-model:value="chunkCoord.z"
              class="coord-input"
              :min="-1875000"
              :max="1875000"
              :precision="0"
              :step="1"
              :show-button="false"
            ></n-input-number>
          </n-flex>
        </n-form-item>
      </n-form>

      <n-divider />

      <div class="result-list">
        <div class="result-row">
          <div class="result-label">方块坐标范围：</div>
          <div class="result-value">
            X：{{ chunkResult.minX }} ~ {{ chunkResult.maxX }}，Z：{{ chunkResult.minZ }} ~ {{ chunkResult.maxZ }}
          </div>
        </div>
        <div class="result-row">
          <div class="result-label">起始方块坐标：</div>
          <div class="result-value">{{ chunkResult.minX }}, {{ chunkResult.minZ }}</div>
        </div>
        <div class="result-row">
          <div class="result-label">区域文件：</div>
          <div class="result-value">{{ chunkResult.regionFileName }}</div>
        </div>
        <div class="result-row">
          <div class="result-label">区域内区块坐标：</div>
          <div class="result-value">{{ chunkResult.regionBlockX }}, {{ chunkResult.regionBlockZ }}</div>
        </div>
        <div class="result-row">
          <div class="result-label">区块序号（区域内）：</div>
          <div class="result-value">{{ chunkResult.index }}</div>
        </div>
      </div>
    </n-card>

    <!-- 说明 -->
    <n-card size="small" title="说明">
      <div class="tip-text">
        <p>1 个区块为 16 × 16 个方块，区块坐标 = 方块坐标除以 16 后向下取整。</p>
        <p>1 个区域文件（<code>r.X.Z.mca</code>）包含 32 × 32 个区块，区域坐标 = 区块坐标除以 32 后向下取整。</p>
        <p>区域内区块序号 = 区域内 X + 区域内 Z × 32；头部记录位置 = 4 + 序号 × 4，时间戳记录位置 = 4096 + 序号 × 4（均为字节）。</p>
        <p>Y 坐标（高度）不影响区块坐标，因此无需填写。</p>
      </div>
    </n-card>

  </div>
</template>

<script setup>
import {
  NCard, NDivider, NFlex,
  NForm, NFormItem, NInputNumber,
} from 'naive-ui';

import {
  computed, reactive,
} from 'vue';

/** 方块坐标 */
const blockCoord = reactive({
  x: 0,
  z: 0,
});

/** 区块坐标 */
const chunkCoord = reactive({
  x: 0,
  z: 0,
});

/**
 * @description 向下取整除法
 * @param {number} value 被除数
 * @param {number} divisor 除数
 * @returns {number} 结果
 */
function floorDiv(value, divisor) {
  return Math.floor(value / divisor);
}

/**
 * @description 取模（结果始终为非负数）
 * @param {number} value 被除数
 * @param {number} divisor 除数
 * @returns {number} 结果
 */
function floorMod(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

/**
 * @description 将输入值转换为有效数值
 * @param {number|null} value 输入值
 * @param {number} fallback 默认值
 * @returns {number} 结果
 */
function toNumber(value, fallback = 0) {
  return (typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : fallback);
}

/**
 * @description 根据区域坐标生成区域文件名
 * @param {number} regionX 区域 X 坐标
 * @param {number} regionZ 区域 Z 坐标
 * @returns {string} 文件名
 */
function getRegionFileName(regionX, regionZ) {
  return `r.${regionX}.${regionZ}.mca`;
}

/** 方块坐标计算结果 */
const blockResult = computed(() => {

  let x = toNumber(blockCoord.x);
  let z = toNumber(blockCoord.z);

  let chunkX = floorDiv(x, 16);
  let chunkZ = floorDiv(z, 16);

  let localX = floorMod(x, 16);
  let localZ = floorMod(z, 16);

  let regionX = floorDiv(chunkX, 32);
  let regionZ = floorDiv(chunkZ, 32);

  let regionBlockX = floorMod(chunkX, 32);
  let regionBlockZ = floorMod(chunkZ, 32);

  let index = regionBlockX + regionBlockZ * 32;

  return {
    chunkX,
    chunkZ,
    headerOffset: 4 + index * 4,
    index,
    localX,
    localZ,
    maxX: chunkX * 16 + 15,
    maxZ: chunkZ * 16 + 15,
    minX: chunkX * 16,
    minZ: chunkZ * 16,
    regionBlockX,
    regionBlockZ,
    regionFileName: getRegionFileName(regionX, regionZ),
    timestampOffset: 4096 + index * 4,
  };

});

/** 区块坐标计算结果 */
const chunkResult = computed(() => {

  let chunkX = toNumber(chunkCoord.x);
  let chunkZ = toNumber(chunkCoord.z);

  let regionX = floorDiv(chunkX, 32);
  let regionZ = floorDiv(chunkZ, 32);

  let regionBlockX = floorMod(chunkX, 32);
  let regionBlockZ = floorMod(chunkZ, 32);

  return {
    index: regionBlockX + regionBlockZ * 32,
    maxX: chunkX * 16 + 15,
    maxZ: chunkZ * 16 + 15,
    minX: chunkX * 16,
    minZ: chunkZ * 16,
    regionBlockX,
    regionBlockZ,
    regionFileName: getRegionFileName(regionX, regionZ),
  };

});
</script>

<style lang="less" scoped>
.coord-label {
  flex-shrink: 0;
  color: #666;
  font-family: monospace;
}

.coord-input {
  width: 140px;
}

.result-list {
  .result-row {
    display: flex;
    align-items: center;
    padding: 6px 0;
    font-size: 14px;

    .result-label {
      flex-shrink: 0;
      width: 10em;
      text-align: right;
      color: #666;
    }

    .result-value {
      margin-left: 12px;
      font-family: monospace;
      user-select: text;
    }
  }
}

.tip-text {
  color: #666;
  font-size: 14px;
  line-height: 1.8;

  p {
    margin: 0;
  }

  code {
    padding: 0 4px;
    border-radius: 2px;
    background-color: #F5F5F5;
    font-family: monospace;
  }
}
</style>
