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
              { label: '编码', value: 'encode' },
              { label: '解码', value: 'decode' },
            ]"
          />
        </n-form-item>

        <n-form-item label="处理范围：">
          <n-select
            v-model:value="setting.scope"
            :options="[
              { label: 'URL 组件（参数值等）', value: 'component' },
              { label: '完整 URL', value: 'uri' },
            ]"
          />
        </n-form-item>

        <n-form-item label="说明：">
          <div class="tip-text">
            <p v-if="setting.scope === 'component'">使用 encodeURIComponent / decodeURIComponent，会编码 <code>:/?#[]@!$&amp;'()*+,;=</code> 等字符，适合处理 URL 参数值。</p>
            <p v-else>使用 encodeURI / decodeURI，会保留 <code>:/?#[]@!$&amp;'()*+,;=</code> 等 URL 结构字符，适合处理完整链接。</p>
          </div>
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
        :rows="6"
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
        :rows="6"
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

  /** 转换模式（encode - 编码，decode - 解码） */
  mode: 'encode',

  /** 处理范围（component - URL 组件，uri - 完整 URL） */
  scope: 'component',

});

/** 输入内容 */
const inputText = ref('');

/** 输出内容 */
const outputText = ref('');

/** 输入框占位文本 */
const inputPlaceholder = computed(() => {
  return (setting.mode === 'encode' ? '请输入需要编码的文本或链接' : '请输入需要解码的字符串');
});

/** 输出框占位文本 */
const outputPlaceholder = computed(() => {
  return (setting.mode === 'encode' ? '编码结果将显示在这里' : '解码结果将显示在这里');
});

/** 处理转换 */
function handleConvert() {

  if (!inputText.value) {
    $message.warning('请输入需要转换的内容');
    return;
  }

  try {

    let result = '';
    let isComponent = (setting.scope === 'component');
    let isEncode = (setting.mode === 'encode');

    if (isEncode) {
      result = (isComponent
        ? encodeURIComponent(inputText.value)
        : encodeURI(inputText.value));
    } else {
      result = (isComponent
        ? decodeURIComponent(inputText.value)
        : decodeURI(inputText.value));
    }

    outputText.value = result;
    $message.success('转换成功');

  } catch (error) {
    console.warn('转换失败：');
    console.warn(error);
    $message.error(`转换失败：${error.message || '内容格式不正确'}`);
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

.tip-text {
  color: #666;
  font-size: 14px;
  line-height: 1.6;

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
