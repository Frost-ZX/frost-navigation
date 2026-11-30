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
              { label: '编码（文本 -> 实体）', value: 'encode' },
              { label: '解码（实体 -> 文本）', value: 'decode' },
            ]"
          />
        </n-form-item>

        <n-form-item label="实体级别：">
          <n-select
            v-model:value="setting.level"
            :options="[
              { label: 'HTML5', value: 'html5' },
              { label: 'XML', value: 'xml' },
            ]"
          />
        </n-form-item>

        <n-form-item
          v-show="setting.mode === 'encode'"
          label="编码深度："
        >
          <n-select
            v-model:value="setting.depth"
            :options="[
              { label: '普通（仅转义特殊字符）', value: 'normal' },
              { label: '深度（额外转换非 ASCII 字符）', value: 'deep' },
            ]"
          />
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

    <!-- 说明 -->
    <n-card size="small" title="说明">
      <div class="tip-text">
        <p>“普通”模式仅转义 <code>&amp;</code>、<code>&lt;</code>、<code>&gt;</code>、<code>"</code>、<code>'</code> 5 个特殊字符。</p>
        <p>“深度”模式会在此基础上，将非 ASCII 字符转换为数字实体（如 <code>&amp;#20013;</code>）。</p>
        <p>HTML5 级别解码时支持全部 HTML 命名实体；XML 级别仅支持 XML 预定义的 5 个命名实体及数字实体。</p>
      </div>
    </n-card>

  </div>
</template>

<script setup>
import {
  NButton, NCard, NFlex,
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

/** XML 预定义命名实体 */
const XML_NAMED_ENTITIES = {
  amp: '&',
  apos: '\'',
  gt: '>',
  lt: '<',
  quot: '"',
};

/** 设置项 */
const setting = reactive({

  /** 编码深度（normal - 普通，deep - 深度） */
  depth: 'normal',

  /** 实体级别（html5 - HTML5，xml - XML） */
  level: 'html5',

  /** 转换模式（encode - 编码，decode - 解码） */
  mode: 'encode',

});

/** 输入内容 */
const inputText = ref('');

/** 输出内容 */
const outputText = ref('');

/** 输入框占位文本 */
const inputPlaceholder = computed(() => {
  return (setting.mode === 'encode' ? '请输入需要编码的文本' : '请输入需要解码的 HTML 实体字符串');
});

/** 输出框占位文本 */
const outputPlaceholder = computed(() => {
  return (setting.mode === 'encode' ? '编码结果将显示在这里' : '解码结果将显示在这里');
});

/**
 * @description 转义特殊字符
 * @param {string} char 单个字符
 * @param {string} level 实体级别（html5、xml）
 * @returns {string} 转义结果
 */
function escapeSpecialChar(char, level) {

  switch (char) {
    case '&':
      return '&amp;';
    case '<':
      return '&lt;';
    case '>':
      return '&gt;';
    case '"':
      return '&quot;';
    case '\'':
      return (level === 'xml' ? '&apos;' : '&#39;');
    default:
      return null;
  }

}

/**
 * @description 编码 HTML / XML 实体
 * @param {string} text 原文本
 * @param {string} level 实体级别（html5、xml）
 * @param {boolean} isDeep 是否为深度编码
 * @returns {string} 编码后的文本
 */
function encodeEntities(text, level = 'html5', isDeep = false) {

  let result = '';

  // 按 Unicode 码点遍历，保证代理对（如 Emoji）能被正确处理
  for (let char of text) {

    let escaped = escapeSpecialChar(char, level);

    if (escaped) {
      result += escaped;
      continue;
    }

    let code = char.codePointAt(0);

    // 深度模式：将非 ASCII 字符转换为数字实体
    if (isDeep && code > 127) {
      result += `&#${code};`;
      continue;
    }

    result += char;

  }

  return result;

}

/**
 * @description 解码数字实体
 * @param {string} text 原文本
 * @returns {string} 解码后的文本
 */
function decodeNumericEntities(text) {

  return text.replace(/&#(x[0-9a-fA-F]+|[0-9]+);/g, (match, content) => {

    let code = (content[0] === 'x' || content[0] === 'X'
      ? parseInt(content.slice(1), 16)
      : parseInt(content, 10));

    // 排除无效码点
    if (!Number.isFinite(code) || code < 0 || code > 0x10FFFF) {
      return match;
    }

    try {
      return String.fromCodePoint(code);
    } catch (error) {
      console.warn('解码数字实体失败：', match, error);
      return match;
    }

  });

}

/**
 * @description 解码 HTML5 实体（借助浏览器的 HTML 解析能力，支持全部命名实体）
 * @param {string} text 原文本
 * @returns {string} 解码后的文本
 */
function decodeHtml5Entities(text) {

  let textarea = document.createElement('textarea');

  // 注：textarea 的 innerHTML 按 RCDATA 解析，不会生成实际节点，仅做实体解码
  textarea.innerHTML = text;

  return textarea.value;

}

/**
 * @description 解码 XML 实体（仅支持预定义的 5 个命名实体及数字实体）
 * @param {string} text 原文本
 * @returns {string} 解码后的文本
 */
function decodeXmlEntities(text) {

  return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]*);/g, (match, content) => {

    // 数字实体
    if (content[0] === '#') {
      return decodeNumericEntities(match);
    }

    // 命名实体
    let value = XML_NAMED_ENTITIES[content];
    return (value === undefined ? match : value);

  });

}

/** 处理转换 */
function handleConvert() {

  if (!inputText.value) {
    $message.warning('请输入需要转换的内容');
    return;
  }

  let result = '';

  if (setting.mode === 'encode') {
    result = encodeEntities(inputText.value, setting.level, setting.depth === 'deep');
  } else if (setting.level === 'html5') {
    result = decodeHtml5Entities(inputText.value);
  } else {
    result = decodeXmlEntities(inputText.value);
  }

  outputText.value = result;
  $message.success('转换成功');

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

:deep(.n-input) {
  max-width: 64em;
}
</style>
