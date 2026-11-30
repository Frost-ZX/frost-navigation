<template>
  <div class="tool-detail-page">

    <!-- 说明 -->
    <n-card size="small" title="说明">
      <div class="tip-text">
        <p>目前仅支持普通方块。</p>
        <p>已测试游戏版本：Minecraft 1.12.2。</p>
        <p>生成的 <code>patchblock</code>、<code>texture</code> 内容会追加到对应文件中，请按 Dynmap 的模型 / 纹理配置格式使用。</p>
      </div>
    </n-card>

    <!-- 参数 -->
    <n-card size="small" title="参数">
      <n-form
        class="form-no-feedback"
        label-align="right"
        label-placement="left"
        label-width="auto"
      >

        <n-form-item label="Mod ID：">
          <n-input
            v-model:value="inputs.modID"
            class="param-input"
            placeholder="例如：example"
          ></n-input>
        </n-form-item>

        <n-form-item label="注释：">
          <n-input
            v-model:value="inputs.comment"
            class="param-input"
            placeholder="可选，添加在每条记录上方"
          ></n-input>
        </n-form-item>

        <n-form-item label="方块 ID：">
          <n-input
            v-model:value="inputs.blockID"
            class="param-input"
            placeholder="例：stone（不带命名空间）"
          ></n-input>
        </n-form-item>

        <n-form-item label="子方块：">
          <n-input
            v-model:value="inputs.blockSubset"
            class="param-input param-input--short"
            placeholder="0 ~ 15，默认 0，可使用 *"
          ></n-input>
        </n-form-item>

        <n-form-item label="透明方块：">
          <n-checkbox v-model:checked="inputs.isTransparent" />
        </n-form-item>

        <n-form-item label="纹理 ID：">
          <n-input
            v-model:value="inputs.textureID"
            class="param-input"
            placeholder="默认与 Mod ID 相同"
          ></n-input>
        </n-form-item>

        <n-form-item label="纹理文件路径：">
          <n-input
            v-model:value="inputs.textureFilePath"
            class="param-input param-input--wide"
            placeholder="例：assets/minecraft/textures/blocks/stone.png"
          ></n-input>
        </n-form-item>

      </n-form>
    </n-card>

    <!-- 操作 -->
    <n-card size="small" title="操作">
      <n-flex class="action-row">
        <n-button
          type="success"
          @click="addBlock"
        >添加方块</n-button>
        <n-button
          type="warning"
          @click="historyCtrl('undo')"
        >撤销操作</n-button>
        <n-button
          type="warning"
          @click="historyCtrl('redo')"
        >还原操作</n-button>
      </n-flex>
      <n-flex class="action-row">
        <n-button
          type="danger"
          @click="clearResult"
        >清除结果</n-button>
        <n-button
          type="primary"
          @click="mergeResult"
        >合并结果</n-button>
        <n-button
          type="danger"
          @click="clearMerged"
        >清除合并</n-button>
      </n-flex>
      <n-flex class="action-row">
        <n-button
          type="success"
          @click="saveResult"
        >记录结果</n-button>
        <n-button
          type="primary"
          @click="loadSaves"
        >载入记录</n-button>
        <n-button
          type="danger"
          @click="clearSaves"
        >清除记录</n-button>
      </n-flex>
    </n-card>

    <!-- 生成结果 -->
    <n-card size="small" title="生成结果">
      <div class="output-block">
        <div class="output-title">{{ modPrefix }}-models.txt - modname</div>
        <n-input
          v-model:value="outputs.modID"
          class="monospace-input"
          placeholder="Mod 名称"
          :readonly="true"
        ></n-input>
      </div>

      <div class="output-block">
        <div class="output-title">{{ modPrefix }}-models.txt - patch</div>
        <n-input
          v-model:value="outputs.modelsPatch"
          class="monospace-input"
          type="textarea"
          :rows="8"
          :readonly="true"
        ></n-input>
      </div>

      <div class="output-block is-part">
        <div class="output-title">{{ modPrefix }}-models.txt - patchblock</div>
        <n-input
          v-model:value="outputs.modelsPatchBlock"
          class="monospace-input"
          type="textarea"
          placeholder="生成的 patchblock 内容"
          :rows="8"
        ></n-input>
      </div>

      <div class="output-block is-part">
        <div class="output-title">{{ modPrefix }}-texture.txt - texture</div>
        <n-input
          v-model:value="outputs.textureTexture"
          class="monospace-input"
          type="textarea"
          placeholder="生成的 texture 内容"
          :rows="8"
        ></n-input>
      </div>

      <div class="output-block is-part">
        <div class="output-title">{{ modPrefix }}-texture.txt - block</div>
        <n-input
          v-model:value="outputs.textureBlock"
          class="monospace-input"
          type="textarea"
          placeholder="生成的 block 内容"
          :rows="8"
        ></n-input>
      </div>

      <div class="output-block is-merged">
        <div class="output-title">
          <span>合并：{{ modPrefix }}-models.txt</span>
          <n-button
            size="tiny"
            :disabled="!outputs.mergedModels"
            @click="handleCopy(outputs.mergedModels)"
          >复制</n-button>
        </div>
        <n-input
          v-model:value="outputs.mergedModels"
          class="monospace-input"
          type="textarea"
          :rows="10"
          :readonly="true"
        ></n-input>
      </div>

      <div class="output-block is-merged">
        <div class="output-title">
          <span>合并：{{ modPrefix }}-texture.txt</span>
          <n-button
            size="tiny"
            :disabled="!outputs.mergedTexture"
            @click="handleCopy(outputs.mergedTexture)"
          >复制</n-button>
        </div>
        <n-input
          v-model:value="outputs.mergedTexture"
          class="monospace-input"
          type="textarea"
          :rows="10"
          :readonly="true"
        ></n-input>
      </div>
    </n-card>

  </div>
</template>

<script setup>
import {
  NButton, NCard, NCheckbox, NFlex,
  NForm, NFormItem, NInput,
} from 'naive-ui';

import {
  computed, reactive, ref,
} from 'vue';

import {
  $dialog, $message,
} from '@/assets/js/naive-ui';

import {
  useClipboard,
} from '@vueuse/core';

/** 本地储存 key 前缀 */
const STORAGE_KEY_PREFIX = 'frost-navigation/toolbox/dynmap-renderdata/';

/** 历史记录最大数量 */
const HISTORY_MAX = 20;

/** 剪贴板 */
const clipboard = useClipboard({
  legacy: true,
  read: false,
});

/** 静态数据 */
const datas = {

  /** 正方体 6 个面的 patch */
  modelsPatch1: 'patch:id=patch0,Ox=0.0,Oy=0.0,Oz=0.0,Ux=1.0,Uy=0.0,Uz=0.0,Vx=0.0,Vy=0.0,Vz=1.0,Umin=0.0,Umax=1.0,Vmin=0.0,Vmax=1.0,VmaxAtUMax=1.0,VminAtUMax=0.0,visibility=top\npatch:id=patch1,Ox=0.0,Oy=1.0,Oz=1.0,Ux=1.0,Uy=1.0,Uz=1.0,Vx=0.0,Vy=1.0,Vz=0.0,Umin=0.0,Umax=1.0,Vmin=0.0,Vmax=1.0,VmaxAtUMax=1.0,VminAtUMax=0.0,visibility=top\npatch:id=patch2,Ox=1.0,Oy=0.0,Oz=0.0,Ux=0.0,Uy=0.0,Uz=0.0,Vx=1.0,Vy=1.0,Vz=0.0,Umin=0.0,Umax=1.0,Vmin=0.0,Vmax=1.0,VmaxAtUMax=1.0,VminAtUMax=0.0,visibility=top\npatch:id=patch3,Ox=0.0,Oy=0.0,Oz=1.0,Ux=1.0,Uy=0.0,Uz=1.0,Vx=0.0,Vy=1.0,Vz=1.0,Umin=0.0,Umax=1.0,Vmin=0.0,Vmax=1.0,VmaxAtUMax=1.0,VminAtUMax=0.0,visibility=top\npatch:id=patch4,Ox=0.0,Oy=0.0,Oz=0.0,Ux=0.0,Uy=0.0,Uz=1.0,Vx=0.0,Vy=1.0,Vz=0.0,Umin=0.0,Umax=1.0,Vmin=0.0,Vmax=1.0,VmaxAtUMax=1.0,VminAtUMax=0.0,visibility=top\npatch:id=patch5,Ox=1.0,Oy=0.0,Oz=1.0,Ux=1.0,Uy=0.0,Uz=0.0,Vx=1.0,Vy=1.0,Vz=1.0,Umin=0.0,Umax=1.0,Vmin=0.0,Vmax=1.0,VmaxAtUMax=1.0,VminAtUMax=0.0,visibility=top',

  /** 正方体 6 个面的 patch 映射 */
  modelsPatch2: ',patch0=patch0,patch1=patch1,patch2=patch2,patch3=patch3,patch4=patch4,patch5=patch5',

};

/** 输入参数 */
const inputs = reactive({
  blockID: '',
  blockSubset: '',
  comment: '',
  isTransparent: false,
  modID: '',
  textureFilePath: '',
  textureID: '',
});

/** 输出结果 */
const outputs = reactive({
  mergedModels: '',
  mergedTexture: '',
  modID: '',
  modelsPatch: '',
  modelsPatchBlock: '',
  textureBlock: '',
  textureTexture: '',
});

/** 历史记录列表 */
const historyList = ref([]);

/** 历史记录下标 */
const historyIndex = ref(0);

/** Mod 前缀（用于标题显示） */
const modPrefix = computed(() => {
  return (inputs.modID || '*');
});

/**
 * @description 初始化数据
 */
function initDatas() {
  outputs.modelsPatch = datas.modelsPatch1;
}

/**
 * @description 确认对话框
 * @param {string} msg 提示内容
 * @param {Function} fnConfirm 确认后进行的操作
 */
function confirmDialog(msg = '', fnConfirm = null) {

  $dialog.warning({
    title: '确认',
    content: (msg || '确定要进行此操作？'),
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: () => {
      if (fnConfirm) {
        fnConfirm();
      }
    },
  });

}

/**
 * @description 历史记录操作
 * @param {string} type 类型（record、redo、undo）
 */
function historyCtrl(type = 'record') {

  let list = historyList.value;
  let index = historyIndex.value;

  if (type === 'record') {

    // 下标不在末尾时，先删除后方内容
    if (index < list.length - 1) {
      list.splice(index + 1, list.length - (index + 1));
    }

    // 数量超出限制时，先删除最早的内容
    if (list.length >= HISTORY_MAX) {
      list.splice(0, list.length - HISTORY_MAX + 1);
    }

    // 添加记录
    list.push(JSON.parse(JSON.stringify(outputs)));
    historyIndex.value = list.length - 1;

  } else if (type === 'redo') {

    let item = list[index + 1];

    if (item) {
      Object.assign(outputs, JSON.parse(JSON.stringify(item)));
      historyIndex.value = index + 1;
    } else {
      $message.warning('没有可以还原的内容');
    }

  } else if (type === 'undo') {

    let item = list[index - 1];

    if (item) {
      Object.assign(outputs, JSON.parse(JSON.stringify(item)));
      historyIndex.value = index - 1;
    } else {
      $message.warning('没有可以撤销的内容');
    }

  }

}

/** 同步 Mod ID */
function syncModID() {
  inputs.modID = inputs.modID.toLowerCase();
  outputs.modID = (inputs.modID ? `modname:${inputs.modID}` : '');
}

/**
 * @description 获取注释前缀
 * @param {string} content 原内容（用于判断是否需要换行）
 * @returns {string} 注释内容
 */
function getComment(content = '') {

  let prefix = (content ? '\n' : '');

  if (inputs.comment) {
    return `${prefix}# ${inputs.comment}\n`;
  }

  return prefix;

}

/**
 * @description 获取子方块数值
 * @returns {string} 子方块数值
 */
function getBlockSubset() {
  return (inputs.blockSubset || '0');
}

/**
 * @description 获取纹理 ID
 * @returns {string} 纹理 ID
 */
function getTextureID() {
  return (inputs.textureID || inputs.modID);
}

/** 添加方块 */
function addBlock() {

  let requiredKeys = ['blockID', 'modID', 'textureFilePath'];

  for (let key of requiredKeys) {
    if (!inputs[key]) {
      $message.warning('内容未填写完整');
      return;
    }
  }

  // 校验子方块格式
  if (inputs.blockSubset && !/^(\*|[0-9]|1[0-5])$/.test(inputs.blockSubset)) {
    $message.warning('子方块取值范围为 0 ~ 15，或使用 *');
    return;
  }

  syncModID();

  let subset = getBlockSubset();
  let textureID = getTextureID();
  let modID = inputs.modID;
  let blockID = inputs.blockID;

  // 处理：models.txt - patchblock
  let str = outputs.modelsPatchBlock;
  str += getComment(str);
  str += 'patchblock:id=%';
  str += blockID;
  str += ',data=';
  str += subset;
  str += datas.modelsPatch2;
  outputs.modelsPatchBlock = str;

  // 处理：texture.txt - texture
  str = outputs.textureTexture;
  str += getComment(str);
  str += 'texture:id=';
  str += textureID;
  str += ',filename=';
  str += inputs.textureFilePath;
  str += ',xcount=1,ycount=1';
  outputs.textureTexture = str;

  // 处理：texture.txt - block
  str = outputs.textureBlock;
  str += getComment(str);
  str += 'block:id=%';
  str += blockID;
  str += ',data=';
  str += subset;
  str += ',allfaces=0:';
  str += textureID;
  str += ',stdrot=true';
  if (inputs.isTransparent) {
    str += ',transparency=TRANSPARENT';
  }
  outputs.textureBlock = str;

  // 记录
  historyCtrl('record');
  $message.success(`已添加方块：${modID}:${blockID}`);

}

/** 清除结果 */
function clearResult() {

  confirmDialog('是否清除生成结果？', () => {

    for (let key in outputs) {
      outputs[key] = '';
    }

    initDatas();
    historyCtrl('record');
    $message.success('已清除');

  });

}

/** 合并结果 */
function mergeResult() {

  let modelsKeys = ['modID', 'modelsPatch', 'modelsPatchBlock'];
  let textureKeys = ['modID', 'textureTexture', 'textureBlock'];

  clearMerged();
  syncModID();

  if (!outputs.modID) {
    $message.warning('Mod ID 为空');
    return;
  }

  modelsKeys.forEach((key, index) => {
    let prefix = (index === 0 ? '' : '\n\n');
    outputs.mergedModels += (prefix + outputs[key]);
  });

  textureKeys.forEach((key, index) => {
    let prefix = (index === 0 ? '' : '\n\n');
    outputs.mergedTexture += (prefix + outputs[key]);
  });

  $message.success('合并完成');

}

/** 清除合并结果 */
function clearMerged() {
  outputs.mergedModels = '';
  outputs.mergedTexture = '';
}

/** 记录结果 */
function saveResult() {

  confirmDialog('是否记录生成结果到本地储存？', () => {

    for (let key in outputs) {
      localStorage.setItem((STORAGE_KEY_PREFIX + key), outputs[key]);
    }

    $message.success('已记录');

  });

}

/** 载入记录 */
function loadSaves() {

  confirmDialog('是否加载本地记录？', () => {

    let records = {};

    for (let key in outputs) {
      let value = localStorage.getItem(STORAGE_KEY_PREFIX + key);
      if (value !== null) {
        records[key] = value;
      }
    }

    if (Object.keys(records).length === 0) {
      $message.warning('没有记录');
      return;
    }

    Object.assign(outputs, records);
    historyCtrl('record');
    $message.success('已加载');

  });

}

/** 清除记录 */
function clearSaves() {

  confirmDialog('是否清除本地记录？', () => {

    for (let key in outputs) {
      localStorage.removeItem(STORAGE_KEY_PREFIX + key);
    }

    $message.success('已清除');

  });

}

/**
 * @description 复制文本
 * @param {string} text 文本内容
 */
function handleCopy(text = '') {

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

/** 初始化 */
initDatas();
historyCtrl('record');
</script>

<style lang="less" scoped>
.param-input {
  width: 260px;
}

.param-input--short {
  width: 160px;
}

.param-input--wide {
  width: 420px;
}

.action-row {
  & + .action-row {
    margin-top: 8px;
  }
}

.output-block {
  & + .output-block {
    margin-top: 16px;
  }

  .output-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 6px;
    color: #666;
    font-size: 14px;
  }

  &.is-part :deep(.n-input__border),
  &.is-part :deep(.n-input__state-border) {
    border-color: #FF5722;
  }

  &.is-merged :deep(.n-input__border),
  &.is-merged :deep(.n-input__state-border) {
    border-color: #4CAF50;
  }
}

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
</style>
