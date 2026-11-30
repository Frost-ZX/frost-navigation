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
            v-model:value="setting.mode"
            :options="[
              { label: '文本 -> Base64', value: 'encode' },
              { label: 'Base64 -> 文本', value: 'decode' },
            ]"
          />
        </n-form-item>

        <n-form-item label="选项：">
          <n-flex>
            <n-checkbox
              v-model:checked="setting.urlSafe"
            >URL 安全（使用 -、_ 替换 +、/，并移除填充符 =）</n-checkbox>
          </n-flex>
        </n-form-item>

        <n-form-item label="选项：">
          <n-flex>
            <n-checkbox
              v-model:checked="setting.byLine"
            >按行独立处理（每行分别编码 / 解码）</n-checkbox>
          </n-flex>
        </n-form-item>

      </n-form>
    </n-card>

    <!-- 操作 -->
    <n-card size="small" title="操作">
      <n-flex>
        <n-button
          type="primary"
          @click="handleConvert"
        >{{ setting.mode === 'encode' ? '编码' : '解码' }}</n-button>
        <n-button
          :disabled="!outputText"
          @click="handleSwap"
        >交换输入输出</n-button>
        <n-button
          type="primary"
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
      <template #header-extra>{{ inputText.length }} 字符</template>
      <n-input
        v-model:value="inputText"
        class="monospace-input"
        :placeholder="inputPlaceholder"
        type="textarea"
        :rows="8"
        :autosize="false"
      ></n-input>
    </n-card>

    <!-- 输出内容 -->
    <n-card size="small" title="输出内容">
      <template #header-extra>{{ outputText.length }} 字符</template>
      <n-input
        v-model:value="outputText"
        class="monospace-input"
        :placeholder="outputPlaceholder"
        type="textarea"
        :rows="8"
        :readonly="true"
        :autosize="false"
      ></n-input>
    </n-card>

  </div>
</template>

<script setup>
import {
  NButton, NCard, NCheckbox, NFlex,
  NForm, NFormItem, NInput, NSelect,
} from 'naive-ui';

import {
  computed, reactive, ref,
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

/** 设置项 */
const setting = reactive({

  /** 是否按行独立处理 */
  byLine: false,

  /** 转换模式（encode - 编码，decode - 解码） */
  mode: 'encode',

  /** 是否启用 URL 安全模式 */
  urlSafe: false,

});

/** 输入内容 */
const inputText = ref('');

/** 输出内容 */
const outputText = ref('');

/** 输入框占位文本 */
const inputPlaceholder = computed(() => {
  return (setting.mode === 'encode' ? '请输入需要编码的文本' : '请输入需要解码的 Base64 字符串');
});

/** 输出框占位文本 */
const outputPlaceholder = computed(() => {
  return (setting.mode === 'encode' ? '编码结果将显示在这里' : '解码结果将显示在这里');
});

/**
 * @description 将字符串转换为 Base64
 * @param {string} text 原文本
 * @param {boolean} urlSafe 是否为 URL 安全模式
 * @returns {string} Base64 字符串
 */
function encodeBase64(text, urlSafe = false) {

  let bytes = new TextEncoder().encode(text);
  let binary = '';
  let chunkSize = 0x8000;

  // 分块处理，防止内容较多时参数过多导致异常
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }

  let result = btoa(binary);

  // URL 安全模式：替换字符并移除填充符
  if (urlSafe) {
    result = result.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  return result;

}

/**
 * @description 将 Base64 字符串解码为文本
 * @param {string} text Base64 字符串
 * @returns {string} 解码后的文本
 */
function decodeBase64(text) {

  let base64 = text.trim();

  // 兼容 URL 安全模式，并补齐填充符
  base64 = base64.replace(/-/g, '+').replace(/_/g, '/');

  let remainder = base64.length % 4;
  if (remainder > 0) {
    base64 += '='.repeat(4 - remainder);
  }

  let binary = atob(base64);
  let bytes = Uint8Array.from(binary, (char) => {
    return char.charCodeAt(0);
  });

  return new TextDecoder().decode(bytes);

}

/**
 * @description 处理单行内容
 * @param {string} line 单行文本
 * @returns {string} 转换结果
 */
function convertLine(line) {
  return (setting.mode === 'encode'
    ? encodeBase64(line, setting.urlSafe)
    : decodeBase64(line));
}

/** 处理转换 */
function handleConvert() {

  if (!inputText.value) {
    $message.warning('请输入需要转换的内容');
    return;
  }

  let source = inputText.value;
  let result = '';
  let errorLines = [];

  if (setting.byLine) {

    let lines = source.split('\n');
    let results = [];

    lines.forEach((line, index) => {

      // 空行直接保留，便于与原文对照
      if (!line) {
        results.push('');
        return;
      }

      try {
        results.push(convertLine(line));
      } catch (error) {
        console.warn(`第 ${index + 1} 行转换失败：`, error);
        errorLines.push(index + 1);
        results.push('');
      }

    });

    result = results.join('\n');

  } else {

    try {
      result = convertLine(source);
    } catch (error) {
      console.warn('转换失败：', error);
      $message.error('转换失败：内容格式不正确');
      return;
    }

  }

  outputText.value = result;

  if (errorLines.length > 0) {
    $message.error(`转换完成，但有 ${errorLines.length} 行失败（第 ${errorLines.slice(0, 5).join('、')} 行）`);
  } else {
    $message.success('转换成功');
  }

}

/** 交换输入与输出内容 */
function handleSwap() {

  let temp = inputText.value;

  inputText.value = outputText.value;
  outputText.value = temp;
  setting.mode = (setting.mode === 'encode' ? 'decode' : 'encode');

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

:deep(.n-input) {
  max-width: 64em;
}
</style>
