<template>
  <div class="tool-detail-page">

    <!-- 操作 -->
    <n-card size="small" title="操作">
      <n-flex align="center">
        <n-button
          type="primary"
          @click="handleRandom"
        >随机生成 UUID</n-button>
        <n-tag type="info">使用浏览器加密安全随机数生成 UUID V4</n-tag>
      </n-flex>
    </n-card>

    <!-- 转换表单 -->
    <n-card size="small" title="转换">
      <div class="convert-list">

        <!-- 十六进制 -->
        <div class="convert-row">
          <div class="row-label">Hexadecimal：</div>
          <div class="row-content">
            <n-input
              v-model:value="data.hex"
              class="hex-input"
              :status="hexValid ? undefined : 'error'"
              placeholder="00000000-0000-0000-0000-000000000000"
              @update:value="handleHexChange"
            ></n-input>
          </div>
          <div class="row-actions">
            <n-button
              size="small"
              type="success"
              @click="handleCopy('hex')"
            >复制</n-button>
          </div>
        </div>

        <!-- 高低位 -->
        <div class="convert-row">
          <div class="row-label">UUID Most：</div>
          <div class="row-content">
            <n-input
              v-model:value="data.most"
              class="half-input"
              :status="halvesValid ? undefined : 'error'"
              placeholder="0"
              @update:value="handleHalvesChange"
            >
              <template #suffix>L</template>
            </n-input>
          </div>
          <div class="row-actions">
            <n-button
              size="small"
              type="success"
              @click="handleCopy('halves')"
            >复制</n-button>
          </div>
        </div>

        <div class="convert-row">
          <div class="row-label">UUID Least：</div>
          <div class="row-content">
            <n-input
              v-model:value="data.least"
              class="half-input"
              :status="halvesValid ? undefined : 'error'"
              placeholder="0"
              @update:value="handleHalvesChange"
            >
              <template #suffix>L</template>
            </n-input>
          </div>
          <div class="row-actions"></div>
        </div>

        <!-- 整型数组 -->
        <div class="convert-row convert-row--array">
          <div class="row-label">UUID（整型数组）：</div>
          <div class="row-content array-content">
            <span class="array-symbol">[I;&nbsp;</span>
            <template
              v-for="(_, index) in data.array"
              :key="`array-${index}`"
            >
              <n-input-number
                v-model:value="data.array[index]"
                class="array-input"
                :show-button="false"
                :min="-2147483648"
                :max="2147483647"
                :precision="0"
                :status="arrayValid ? undefined : 'error'"
                @update:value="handleArrayChange"
              ></n-input-number>
              <span
                v-if="index < data.array.length - 1"
                class="array-symbol"
              >, </span>
            </template>
            <span class="array-symbol">]</span>
          </div>
          <div class="row-actions">
            <n-button
              size="small"
              type="success"
              @click="handleCopy('array')"
            >复制</n-button>
          </div>
        </div>

      </div>
    </n-card>

    <!-- 说明 -->
    <n-card size="small" title="说明">
      <div class="tip-text">
        <p>可以在任意一栏中修改内容，其余两栏会自动同步；输入无效时对应输入框会显示为错误状态。</p>
        <p>十六进制支持带分隔符（<code>xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx</code>）或 32 位连续形式。</p>
        <p>整型数组格式常用于命令（如 <code>/tp @s [I; ...]</code>）及 NBT 数据。</p>
        <p>
          <span>资料参考：</span>
          <n-a
            href="https://minecraft.fandom.com/zh/wiki/通用唯一识别码"
            target="_blank"
          >Minecraft Wiki - 通用唯一识别码</n-a>
        </p>
        <p>
          <span>算法参考：</span>
          <n-a
            href="https://github.com/AjaxGb/mc-uuid-converter"
            target="_blank"
          >AjaxGb / mc-uuid-converter</n-a>
        </p>
      </div>
    </n-card>

  </div>
</template>

<script setup>
import {
  NButton, NCard, NFlex,
  NInput, NInputNumber, NTag, NA,
} from 'naive-ui';

import {
  computed, reactive,
} from 'vue';

import {
  $message,
} from '@/assets/js/naive-ui';

import {
  useClipboard,
} from '@vueuse/core';

/** 剪贴板 */
const clipboard = useClipboard({
  legacy: true,
  read: false,
});

/** 64 位整数的取值范围 */
const INT64_MIN = -(1n << 63n);
const INT64_MAX = (1n << 63n) - 1n;

/** UUID 字节缓冲区 */
const uuidBytes = new Uint8Array(16);

/** UUID 数据视图（用于读写 64 位整数） */
const uuidView = new DataView(uuidBytes.buffer);

/** 数据 */
const data = reactive({

  /** 整型数组（4 个 int32） */
  array: [0, 0, 0, 0],

  /** 十六进制字符串 */
  hex: '00000000-0000-0000-0000-000000000000',

  /** UUID Least（有符号 64 位整数） */
  least: '0',

  /** UUID Most（有符号 64 位整数） */
  most: '0',

});

/** 十六进制是否有效 */
const hexValid = computed(() => {
  return parseHexText(data.hex) !== null;
});

/** 高低位是否有效 */
const halvesValid = computed(() => {
  return (parseInt64Text(data.most) !== null && parseInt64Text(data.least) !== null);
});

/** 整型数组是否有效 */
const arrayValid = computed(() => {
  return data.array.every((value) => {
    return (typeof value === 'number' && Number.isInteger(value)
      && value >= -2147483648 && value <= 2147483647);
  });
});

/**
 * @description 将十六进制文本解析为 32 位长度的字符串
 * @param {string} text 十六进制文本
 * @returns {string|null} 解析结果，无效时返回 null
 */
function parseHexText(text = '') {

  let hex = String(text).trim();

  if (!hex) {
    return null;
  }

  if (hex.includes('-')) {

    let groups = hex.split('-');
    let groupSizes = [8, 4, 4, 4, 12];

    if (groups.length !== groupSizes.length) {
      return null;
    }

    for (let i = 0; i < groups.length; i++) {
      let group = groups[i];
      if (!/^[0-9a-fA-F]*$/.test(group) || group.length > groupSizes[i]) {
        return null;
      }
    }

    hex = groups.map((group, index) => {
      return group.padStart(groupSizes[index], '0');
    }).join('');

  } else {

    if (!/^[0-9a-fA-F]{1,32}$/.test(hex)) {
      return null;
    }

    hex = hex.padStart(32, '0');

  }

  return hex;

}

/**
 * @description 将文本解析为有符号 64 位整数
 * @param {string|number} text 文本
 * @returns {bigint|null} 解析结果，无效时返回 null
 */
function parseInt64Text(text = '') {

  let value = String(text).trim();

  if (!/^[-+]?\d+$/.test(value)) {
    return null;
  }

  try {
    let big = window.BigInt(value);
    if (big < INT64_MIN || big > INT64_MAX) {
      return null;
    }
    return big;
  } catch (error) {
    console.warn('解析 64 位整数失败：', error);
    return null;
  }

}

/** 从缓冲区同步全部字段 */
function syncFromBuffer() {

  let high = uuidView.getBigUint64(0, false).toString(16).padStart(16, '0');
  let low = uuidView.getBigUint64(8, false).toString(16).padStart(16, '0');
  let hex = high + low;

  data.hex = [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');

  data.most = String(uuidView.getBigInt64(0, false));
  data.least = String(uuidView.getBigInt64(8, false));

  data.array = [
    uuidView.getInt32(0, false),
    uuidView.getInt32(4, false),
    uuidView.getInt32(8, false),
    uuidView.getInt32(12, false),
  ];

}

/** 处理十六进制输入 */
function handleHexChange() {

  let hex = parseHexText(data.hex);

  if (hex === null) {
    return;
  }

  uuidView.setBigUint64(0, window.BigInt('0x' + hex.slice(0, 16)), false);
  uuidView.setBigUint64(8, window.BigInt('0x' + hex.slice(16)), false);

  let most = String(uuidView.getBigInt64(0, false));
  let least = String(uuidView.getBigInt64(8, false));

  data.most = most;
  data.least = least;
  data.array = [
    uuidView.getInt32(0, false),
    uuidView.getInt32(4, false),
    uuidView.getInt32(8, false),
    uuidView.getInt32(12, false),
  ];

}

/** 处理高低位输入 */
function handleHalvesChange() {

  let most = parseInt64Text(data.most);
  let least = parseInt64Text(data.least);

  if (most === null || least === null) {
    return;
  }

  uuidView.setBigInt64(0, most, false);
  uuidView.setBigInt64(8, least, false);

  syncFromBufferExceptHalves();

}

/**
 * @description 从缓冲区同步除高低位以外的字段
 */
function syncFromBufferExceptHalves() {

  let high = uuidView.getBigUint64(0, false).toString(16).padStart(16, '0');
  let low = uuidView.getBigUint64(8, false).toString(16).padStart(16, '0');
  let hex = high + low;

  data.hex = [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');

  data.array = [
    uuidView.getInt32(0, false),
    uuidView.getInt32(4, false),
    uuidView.getInt32(8, false),
    uuidView.getInt32(12, false),
  ];

}

/** 处理整型数组输入 */
function handleArrayChange() {

  if (!arrayValid.value) {
    return;
  }

  data.array.forEach((value, index) => {
    uuidView.setInt32(index * 4, value, false);
  });

  let high = uuidView.getBigUint64(0, false).toString(16).padStart(16, '0');
  let low = uuidView.getBigUint64(8, false).toString(16).padStart(16, '0');
  let hex = high + low;

  data.hex = [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');

  data.most = String(uuidView.getBigInt64(0, false));
  data.least = String(uuidView.getBigInt64(8, false));

}

/** 处理随机生成 */
function handleRandom() {

  window.crypto.getRandomValues(uuidBytes);

  // 设置版本为 4（随机）
  uuidBytes[6] = (uuidBytes[6] & 0x0F) | (4 << 4);
  // 设置变体为 1（Leach–Salz）
  uuidBytes[8] = (uuidBytes[8] & 0x3F) | 0x80;

  syncFromBuffer();
  $message.success('已生成新的 UUID');

}

/**
 * @description 复制指定内容
 * @param {string} type 类型（hex、halves、array）
 */
function handleCopy(type = 'hex') {

  let text = '';

  if (type === 'hex') {
    text = data.hex;
  } else if (type === 'halves') {
    text = `UUID Most: ${data.most}L, UUID Least: ${data.least}L`;
  } else if (type === 'array') {
    text = `[I; ${data.array.join(', ')}]`;
  }

  if (!text) {
    return;
  }

  if (!clipboard.isSupported) {
    $message.error('复制失败：当前浏览器不支持该操作');
    return;
  }

  clipboard.copy(text).then(() => {
    $message.success('复制成功');
  }).catch((error) => {
    console.error('复制失败：');
    console.error(error);
    $message.error('复制失败：异常');
  });

}
</script>

<style lang="less" scoped>
.convert-list {
  overflow-x: auto;
}

.convert-row {
  display: flex;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #F0F0F0;

  &:last-child {
    border-bottom: none;
  }

  .row-label {
    flex-shrink: 0;
    width: 10em;
    text-align: right;
    color: #666;
    font-family: monospace;
  }

  .row-content {
    display: flex;
    align-items: center;
    flex-grow: 1;
    margin: 0 12px;
    min-width: 0;
  }

  .row-actions {
    flex-shrink: 0;
    width: 64px;
    text-align: right;
  }

  .hex-input {
    width: 360px;
    font-family: monospace;
  }

  .half-input {
    width: 220px;
    font-family: monospace;
  }
}

.convert-row--array {
  .array-content {
    flex-wrap: nowrap;
  }

  .array-symbol {
    flex-shrink: 0;
    font-family: monospace;
  }

  .array-input {
    width: 150px;

    :deep(.n-input__input-el) {
      text-align: right;
      font-family: monospace;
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
