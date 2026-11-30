<template>
  <div class="tool-detail-page">

    <!-- 转换设置 -->
    <n-card size="small" title="转换设置">
      <n-form
        class="form-no-feedback"
        label-align="right"
        label-placement="left"
        label-width="auto"
      >

        <n-form-item label="转换模式：">
          <n-select
            v-model:value="mode"
            :options="modeOptions"
          />
        </n-form-item>

        <n-form-item label="说明：">
          <div class="tip-text">{{ modeDescription }}</div>
        </n-form-item>

      </n-form>
    </n-card>

    <!-- 操作 -->
    <n-card size="small" title="操作">
      <n-flex>
        <n-button
          type="primary"
          @click="handleConvert"
        >转换</n-button>
        <n-button
          :disabled="!outputText"
          @click="handleCopy"
        >复制结果</n-button>
        <n-button
          type="error"
          :disabled="!inputText && !outputText"
          @click="handleClear"
        >清空</n-button>
      </n-flex>
    </n-card>

    <!-- 输入内容 -->
    <n-card size="small" title="输入内容">
      <template #header-extra>{{ inputLineCount }} 行 / {{ inputText.length }} 字符</template>
      <n-input
        v-model:value="inputText"
        class="monospace-input"
        placeholder="请输入需要转换的文本"
        type="textarea"
        :rows="10"
        :autosize="false"
      ></n-input>
    </n-card>

    <!-- 输出内容 -->
    <n-card size="small" title="转换结果">
      <template #header-extra>{{ outputLineCount }} 行 / {{ outputText.length }} 字符</template>
      <n-input
        v-model:value="outputText"
        class="monospace-input"
        placeholder="转换结果将显示在这里"
        type="textarea"
        :rows="10"
        :readonly="true"
        :autosize="false"
      ></n-input>
    </n-card>

  </div>
</template>

<script setup>
import {
  NButton, NCard, NFlex,
  NForm, NFormItem, NInput, NSelect,
} from 'naive-ui';

import {
  computed, ref,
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

/** 转换模式选项 */
const modeOptions = [
  { label: '倒序（左右）', value: 'reverse-h' },
  { label: '倒序（上下）', value: 'reverse-v' },
  { label: '横竖互换（半角，1 空格）', value: 'horizon-vertical-normal' },
  { label: '横竖互换（全角，2 空格）', value: 'horizon-vertical-full' },
];

/** 当前转换模式 */
const mode = ref('reverse-h');

/** 输入内容 */
const inputText = ref('');

/** 转换结果 */
const outputText = ref('');

/** 输入内容行数 */
const inputLineCount = computed(() => {
  return (inputText.value ? inputText.value.split('\n').length : 0);
});

/** 输出内容行数 */
const outputLineCount = computed(() => {
  return (outputText.value ? outputText.value.split('\n').length : 0);
});

/** 当前模式说明 */
const modeDescription = computed(() => {
  return (modeOptions.find((item) => {
    return item.value === mode.value;
  })?.label || '');
});

/**
 * @description 倒序（横向）
 * @param {string} text 原文本
 * @returns {string} 转换后的文本
 */
function convertReverseHorizontal(text) {
  return text.split('\n').map((line) => {
    return line.split('').reverse().join('');
  }).join('\n');
}

/**
 * @description 倒序（竖向）
 * @param {string} text 原文本
 * @returns {string} 转换后的文本
 */
function convertReverseVertical(text) {
  return text.split('\n').reverse().join('\n');
}

/**
 * @description 横竖互换
 * @param {string} text 原文本
 * @param {boolean} isFullAngle 是否使用全角空格
 * @returns {string} 转换后的文本
 */
function convertHorizontalVertical(text, isFullAngle = false) {

  // 空格字符：全角时为 2 个半角空格，半角时为 1 个空格
  let spaceChar = (isFullAngle ? '  ' : ' ');
  // 空格 Unicode：&emsp; / &nbsp;
  let spaceUnicode = (isFullAngle ? '\u2003' : '\u2002');

  let spaceRegChar = new RegExp(spaceChar, 'g');
  let spaceRegUnicode = new RegExp(spaceUnicode, 'g');

  let inputs = text.split('\n');

  // 统一空格字符，并记录每一行的长度
  inputs = inputs.map((row) => {
    return row.replace(spaceRegChar, spaceUnicode);
  });

  let inputLens = inputs.map((row) => {
    return row.length;
  });

  let inputLenMax = (inputs.length > 0 ? Math.max(...inputLens) : 0);

  // 创建与最长行等长的空行
  let outputs = [];
  for (let i = 0; i < inputLenMax; i++) {
    outputs.push([]);
  }

  // 行列互换（不足的位置使用空格补齐）
  inputs.forEach((row, rowIndex) => {
    for (let i = 0; i < inputLenMax; i++) {
      let char = (row.charAt(i) || spaceUnicode);
      outputs[i][rowIndex] = char;
    }
  });

  // 合并行内容，并还原空格字符
  return outputs.map((row) => {
    return row.join('').replace(spaceRegUnicode, spaceChar);
  }).join('\n');

}

/** 处理转换 */
function handleConvert() {

  if (!inputText.value) {
    $message.warning('请输入需要转换的内容');
    return;
  }

  switch (mode.value) {
    case 'reverse-h':
      outputText.value = convertReverseHorizontal(inputText.value);
      break;
    case 'reverse-v':
      outputText.value = convertReverseVertical(inputText.value);
      break;
    case 'horizon-vertical-normal':
      outputText.value = convertHorizontalVertical(inputText.value, false);
      break;
    case 'horizon-vertical-full':
      outputText.value = convertHorizontalVertical(inputText.value, true);
      break;
    default:
      $message.warning('未知的转换模式');
      return;
  }

  $message.success('转换成功');

}

/** 复制结果 */
function handleCopy() {

  if (!clipboard.isSupported) {
    $message.error('复制失败：当前浏览器不支持该操作');
    return Promise.resolve();
  }

  return clipboard.copy(outputText.value).then(() => {
    $message.success('复制成功');
  }).catch((error) => {
    console.error('复制失败：');
    console.error(error);
    $message.error('复制失败：异常');
  });

}

/** 清空内容 */
function handleClear() {
  inputText.value = '';
  outputText.value = '';
}
</script>

<style lang="less" scoped>
.monospace-input {
  font-family: monospace;
}

.tip-text {
  color: #666;
  font-size: 14px;
}

:deep(.n-input) {
  max-width: 64em;
}
</style>
