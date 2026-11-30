<template>
  <div class="tool-detail-page">

    <!-- 基础配置 -->
    <n-card size="small" title="基础配置">
      <n-form
        class="form-no-feedback"
        label-align="right"
        label-placement="left"
        label-width="auto"
      >

        <n-form-item label="配置类型：">
          <n-radio-group v-model:value="data.mode">
            <n-radio value="frpc">frpc（客户端）</n-radio>
            <n-radio value="frps">frps（服务端）</n-radio>
          </n-radio-group>
        </n-form-item>

        <n-form-item label="文件格式：">
          <n-select
            v-model:value="data.format"
            class="config-select"
            :options="[
              { label: 'TOML（frp v0.52 及更高版本）', value: 'toml' },
              { label: 'INI（旧版本）', value: 'ini' },
            ]"
          />
        </n-form-item>

        <n-form-item
          v-show="data.mode === 'frpc'"
          label="服务端地址："
        >
          <n-input
            v-model:value="data.serverAddr"
            class="config-input"
            placeholder="例如：127.0.0.1 或 frp.example.com"
          ></n-input>
        </n-form-item>

        <n-form-item
          v-show="data.mode === 'frpc'"
          label="服务端端口："
        >
          <n-input-number
            v-model:value="data.serverPort"
            class="config-input"
            :min="1"
            :max="65535"
            :precision="0"
            :step="1"
          ></n-input-number>
        </n-form-item>

        <n-form-item label="认证令牌：">
          <n-input
            v-model:value="data.token"
            class="config-input"
            placeholder="留空则不生成认证配置"
          ></n-input>
        </n-form-item>

        <n-form-item label="日志级别：">
          <n-select
            v-model:value="data.logLevel"
            class="config-select"
            :options="[
              { label: 'trace', value: 'trace' },
              { label: 'debug', value: 'debug' },
              { label: 'info', value: 'info' },
              { label: 'warn', value: 'warn' },
              { label: 'error', value: 'error' },
            ]"
          />
        </n-form-item>

      </n-form>
    </n-card>

    <!-- 服务端配置 -->
    <n-card
      v-show="data.mode === 'frps'"
      size="small"
      title="服务端配置"
    >
      <n-form
        class="form-no-feedback"
        label-align="right"
        label-placement="left"
        label-width="auto"
      >

        <n-form-item label="绑定端口：">
          <n-input-number
            v-model:value="data.frps.bindPort"
            class="config-input"
            :min="1"
            :max="65535"
            :precision="0"
            :step="1"
          ></n-input-number>
        </n-form-item>

        <n-form-item label="HTTP 端口：">
          <n-input-number
            v-model:value="data.frps.vhostHTTPPort"
            class="config-input"
            placeholder="留空则不启用"
            :min="1"
            :max="65535"
            :precision="0"
            :step="1"
            clearable
          ></n-input-number>
        </n-form-item>

        <n-form-item label="HTTPS 端口：">
          <n-input-number
            v-model:value="data.frps.vhostHTTPSPort"
            class="config-input"
            placeholder="留空则不启用"
            :min="1"
            :max="65535"
            :precision="0"
            :step="1"
            clearable
          ></n-input-number>
        </n-form-item>

        <n-form-item label="子域名根域：">
          <n-input
            v-model:value="data.frps.subdomainHost"
            class="config-input"
            placeholder="例如：example.com"
          ></n-input>
        </n-form-item>

      </n-form>
      <n-divider />
      <n-form
        class="form-no-feedback"
        label-align="right"
        label-placement="left"
        label-width="auto"
      >

        <n-form-item label="管理面板地址：">
          <n-input
            v-model:value="data.frps.webServerAddr"
            class="config-input"
            placeholder="留空则不生成管理面板配置"
          ></n-input>
        </n-form-item>

        <n-form-item label="管理面板端口：">
          <n-input-number
            v-model:value="data.frps.webServerPort"
            class="config-input"
            :min="1"
            :max="65535"
            :precision="0"
            :step="1"
            clearable
          ></n-input-number>
        </n-form-item>

        <n-form-item label="管理面板用户：">
          <n-input
            v-model:value="data.frps.webServerUser"
            class="config-input"
            placeholder="留空则不生成"
          ></n-input>
        </n-form-item>

        <n-form-item label="管理面板密码：">
          <n-input
            v-model:value="data.frps.webServerPassword"
            class="config-input"
            placeholder="留空则不生成"
            type="password"
            show-password-on="click"
          ></n-input>
        </n-form-item>

      </n-form>
    </n-card>

    <!-- 代理配置 -->
    <n-card
      v-show="data.mode === 'frpc'"
      size="small"
      title="代理配置"
    >
      <template #header-extra>
        <n-button
          size="small"
          type="success"
          @click="addProxy"
        >添加代理</n-button>
      </template>

      <div
        v-for="(proxy, index) in data.proxies"
        :key="proxy.id"
        class="proxy-item"
      >
        <div class="proxy-header">
          <span class="proxy-index">#{{ index + 1 }}</span>
          <n-input
            v-model:value="proxy.name"
            class="proxy-name"
            size="small"
            placeholder="代理名称，例如 web"
          ></n-input>
          <n-select
            v-model:value="proxy.type"
            class="proxy-type"
            size="small"
            :options="proxyTypeOptions"
          />
          <n-button
            size="small"
            type="error"
            :disabled="data.proxies.length <= 1"
            @click="removeProxy(index)"
          >删除</n-button>
        </div>

        <n-form
          class="form-no-feedback proxy-form"
          label-align="right"
          label-placement="left"
          label-width="auto"
        >

          <n-form-item label="本地地址：">
            <n-input
              v-model:value="proxy.localIP"
              class="config-input"
              size="small"
              placeholder="例如：127.0.0.1"
            ></n-input>
          </n-form-item>

          <n-form-item label="本地端口：">
            <n-input-number
              v-model:value="proxy.localPort"
              class="config-input"
              size="small"
              :min="1"
              :max="65535"
              :precision="0"
              :step="1"
            ></n-input-number>
          </n-form-item>

          <n-form-item
            v-if="isPortProxy(proxy.type)"
            label="远程端口："
          >
            <n-input-number
              v-model:value="proxy.remotePort"
              class="config-input"
              size="small"
              :min="1"
              :max="65535"
              :precision="0"
              :step="1"
            ></n-input-number>
          </n-form-item>

          <n-form-item
            v-if="isDomainProxy(proxy.type)"
            label="自定义域名："
          >
            <n-input
              v-model:value="proxy.customDomains"
              class="config-input config-input--wide"
              size="small"
              placeholder="多个域名使用逗号分隔，例如：www.example.com, example.com"
            ></n-input>
          </n-form-item>

          <n-form-item
            v-if="isDomainProxy(proxy.type)"
            label="子域名："
          >
            <n-input
              v-model:value="proxy.subdomain"
              class="config-input"
              size="small"
              placeholder="例如：demo（需服务端配置子域名根域）"
            ></n-input>
          </n-form-item>

          <n-form-item
            v-if="isSecretProxy(proxy.type)"
            label="密钥："
          >
            <n-input
              v-model:value="proxy.secretKey"
              class="config-input"
              size="small"
              placeholder="stcp / xtcp 的访问密钥"
            ></n-input>
          </n-form-item>

        </n-form>
      </div>

      <div
        v-if="data.proxies.length === 0"
        class="empty-tips"
      >暂无代理配置，请点击“添加代理”。</div>
    </n-card>

    <!-- 操作 -->
    <n-card size="small" title="操作">
      <n-flex>
        <n-button
          type="primary"
          @click="handleGenerate"
        >生成配置</n-button>
        <n-button
          type="primary"
          :disabled="!result"
          @click="handleCopy"
        >复制结果</n-button>
        <n-button
          :disabled="!result"
          @click="handleDownload"
        >下载配置文件</n-button>
        <n-button
          type="error"
          :disabled="!result"
          @click="result = ''"
        >清空结果</n-button>
      </n-flex>
    </n-card>

    <!-- 生成结果 -->
    <n-card size="small" title="生成结果">
      <template #header-extra>{{ resultFileName }}</template>
      <n-input
        v-model:value="result"
        class="result-input"
        placeholder="生成的配置内容将显示在这里"
        type="textarea"
        :rows="16"
        :readonly="true"
      ></n-input>
    </n-card>

    <!-- 说明 -->
    <n-card size="small" title="说明">
      <div class="tip-text">
        <p>TOML 格式适用于 frp v0.52 及更高版本，INI 格式适用于旧版本，两者请勿混用。</p>
        <p>frpc 的“服务端地址 / 端口”对应服务端的外网地址与 <code>bindPort</code> 端口。</p>
        <p>HTTP / HTTPS 代理需要服务端配置对应的 <code>vhostHTTPPort</code> / <code>vhostHTTPSPort</code> 端口，并正确设置域名解析。</p>
      </div>
    </n-card>

  </div>
</template>

<script setup>
import {
  NButton, NCard, NDivider, NFlex,
  NForm, NFormItem, NInput, NInputNumber,
  NRadio, NRadioGroup, NSelect,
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

import {
  getUuidV4,
} from '@/assets/js/utils';

/** 剪贴板 */
const clipboard = useClipboard({
  legacy: true,
  read: false,
});

/** 代理类型选项 */
const proxyTypeOptions = [
  { label: 'TCP', value: 'tcp' },
  { label: 'UDP', value: 'udp' },
  { label: 'HTTP', value: 'http' },
  { label: 'HTTPS', value: 'https' },
  { label: 'STCP', value: 'stcp' },
  { label: 'XTCP', value: 'xtcp' },
];

/** 数据 */
const data = reactive({

  /** 文件格式（toml、ini） */
  format: 'toml',

  /** 服务端配置 */
  frps: {
    bindPort: 7000,
    subdomainHost: '',
    vhostHTTPPort: null,
    vhostHTTPSPort: null,
    webServerAddr: '0.0.0.0',
    webServerPassword: '',
    webServerPort: 7500,
    webServerUser: '',
  },

  /** 日志级别 */
  logLevel: 'info',

  /** 配置类型（frpc、frps） */
  mode: 'frpc',

  /** 代理列表 */
  proxies: [],

  /** 服务端地址 */
  serverAddr: '127.0.0.1',

  /** 服务端端口 */
  serverPort: 7000,

  /** 认证令牌 */
  token: '',

});

/** 生成结果 */
const result = ref('');

/** 结果文件名 */
const resultFileName = computed(() => {
  let ext = (data.format === 'ini' ? 'ini' : 'toml');
  return `${data.mode}.${ext}`;
});

/** 添加默认代理 */
function addProxy() {

  data.proxies.push({
    customDomains: '',
    id: getUuidV4(),
    localIP: '127.0.0.1',
    localPort: (data.proxies.length === 0 ? 80 : 8080),
    name: (data.proxies.length === 0 ? 'web' : `proxy-${data.proxies.length + 1}`),
    remotePort: 6000,
    secretKey: '',
    subdomain: '',
    type: 'tcp',
  });

}

/**
 * @description 删除指定代理
 * @param {number} index 代理下标
 */
function removeProxy(index = 0) {
  data.proxies.splice(index, 1);
}

/**
 * @description 是否为端口类型代理
 * @param {string} type 代理类型
 * @returns {boolean} 结果
 */
function isPortProxy(type = '') {
  return (type === 'tcp' || type === 'udp');
}

/**
 * @description 是否为域名类型代理
 * @param {string} type 代理类型
 * @returns {boolean} 结果
 */
function isDomainProxy(type = '') {
  return (type === 'http' || type === 'https');
}

/**
 * @description 是否为密钥类型代理
 * @param {string} type 代理类型
 * @returns {boolean} 结果
 */
function isSecretProxy(type = '') {
  return (type === 'stcp' || type === 'xtcp');
}

/**
 * @description 判断数值是否有效
 * @param {number|null} value 数值
 * @returns {boolean} 结果
 */
function isValidNumber(value) {
  return (typeof value === 'number' && Number.isFinite(value) && value > 0);
}

/**
 * @description 生成 TOML 字符串值
 * @param {string} value 原值
 * @returns {string} TOML 字符串
 */
function tomlString(value = '') {
  return JSON.stringify(String(value));
}

/**
 * @description 将域名文本拆分为数组
 * @param {string} text 域名文本
 * @returns {string[]} 域名列表
 */
function splitDomains(text = '') {
  return text.split(/[\s,，]+/).map((item) => {
    return item.trim();
  }).filter((item) => {
    return Boolean(item);
  });
}

/** 校验配置内容 */
function validateConfig() {

  if (data.mode === 'frpc') {

    if (!data.serverAddr.trim()) {
      $message.warning('请填写服务端地址');
      return false;
    }

    if (!isValidNumber(data.serverPort)) {
      $message.warning('请填写有效的服务端端口');
      return false;
    }

    if (data.proxies.length === 0) {
      $message.warning('请至少添加一个代理');
      return false;
    }

    let names = new Set();

    for (let proxy of data.proxies) {

      if (!proxy.name.trim()) {
        $message.warning('请填写代理名称');
        return false;
      }

      if (names.has(proxy.name.trim())) {
        $message.warning(`代理名称重复：${proxy.name}`);
        return false;
      }

      names.add(proxy.name.trim());

      if (!isValidNumber(proxy.localPort)) {
        $message.warning(`代理“${proxy.name}”的本地端口无效`);
        return false;
      }

      if (isPortProxy(proxy.type) && !isValidNumber(proxy.remotePort)) {
        $message.warning(`代理“${proxy.name}”的远程端口无效`);
        return false;
      }

      if (isDomainProxy(proxy.type)
        && splitDomains(proxy.customDomains).length === 0
        && !proxy.subdomain.trim()) {
        $message.warning(`代理“${proxy.name}”需要填写自定义域名或子域名`);
        return false;
      }

    }

  } else {

    if (!isValidNumber(data.frps.bindPort)) {
      $message.warning('请填写有效的绑定端口');
      return false;
    }

    if (data.frps.webServerAddr.trim() && !isValidNumber(data.frps.webServerPort)) {
      $message.warning('请填写有效的管理面板端口');
      return false;
    }

  }

  return true;

}

/**
 * @description 生成 frpc 的 TOML 配置
 * @returns {string} 配置内容
 */
function generateFrpcToml() {

  let lines = [];

  lines.push(`serverAddr = ${tomlString(data.serverAddr.trim())}`);
  lines.push(`serverPort = ${data.serverPort}`);

  if (data.logLevel) {
    lines.push('');
    lines.push(`log.level = ${tomlString(data.logLevel)}`);
  }

  if (data.token.trim()) {
    lines.push('');
    lines.push('auth.method = "token"');
    lines.push(`auth.token = ${tomlString(data.token.trim())}`);
  }

  data.proxies.forEach((proxy) => {

    lines.push('');
    lines.push('[[proxies]]');
    lines.push(`name = ${tomlString(proxy.name.trim())}`);
    lines.push(`type = ${tomlString(proxy.type)}`);
    lines.push(`localIP = ${tomlString(proxy.localIP.trim() || '127.0.0.1')}`);
    lines.push(`localPort = ${proxy.localPort}`);

    if (isPortProxy(proxy.type)) {
      lines.push(`remotePort = ${proxy.remotePort}`);
    }

    if (isDomainProxy(proxy.type)) {
      let domains = splitDomains(proxy.customDomains);
      if (domains.length > 0) {
        lines.push(`customDomains = [${domains.map(tomlString).join(', ')}]`);
      }
      if (proxy.subdomain.trim()) {
        lines.push(`subdomain = ${tomlString(proxy.subdomain.trim())}`);
      }
    }

    if (isSecretProxy(proxy.type) && proxy.secretKey.trim()) {
      lines.push(`secretKey = ${tomlString(proxy.secretKey.trim())}`);
    }

  });

  return lines.join('\n');

}

/**
 * @description 生成 frps 的 TOML 配置
 * @returns {string} 配置内容
 */
function generateFrpsToml() {

  let lines = [];

  lines.push(`bindPort = ${data.frps.bindPort}`);

  if (isValidNumber(data.frps.vhostHTTPPort)) {
    lines.push(`vhostHTTPPort = ${data.frps.vhostHTTPPort}`);
  }

  if (isValidNumber(data.frps.vhostHTTPSPort)) {
    lines.push(`vhostHTTPSPort = ${data.frps.vhostHTTPSPort}`);
  }

  if (data.frps.subdomainHost.trim()) {
    lines.push(`subdomainHost = ${tomlString(data.frps.subdomainHost.trim())}`);
  }

  if (data.logLevel) {
    lines.push('');
    lines.push(`log.level = ${tomlString(data.logLevel)}`);
  }

  if (data.token.trim()) {
    lines.push('');
    lines.push('auth.method = "token"');
    lines.push(`auth.token = ${tomlString(data.token.trim())}`);
  }

  if (data.frps.webServerAddr.trim() && isValidNumber(data.frps.webServerPort)) {
    lines.push('');
    lines.push(`webServer.addr = ${tomlString(data.frps.webServerAddr.trim())}`);
    lines.push(`webServer.port = ${data.frps.webServerPort}`);
    if (data.frps.webServerUser.trim()) {
      lines.push(`webServer.user = ${tomlString(data.frps.webServerUser.trim())}`);
    }
    if (data.frps.webServerPassword.trim()) {
      lines.push(`webServer.password = ${tomlString(data.frps.webServerPassword.trim())}`);
    }
  }

  return lines.join('\n');

}

/**
 * @description 生成 frpc 的 INI 配置
 * @returns {string} 配置内容
 */
function generateFrpcIni() {

  let lines = [];

  lines.push('[common]');
  lines.push(`server_addr = ${data.serverAddr.trim()}`);
  lines.push(`server_port = ${data.serverPort}`);

  if (data.logLevel) {
    lines.push(`log_level = ${data.logLevel}`);
  }

  if (data.token.trim()) {
    lines.push(`token = ${data.token.trim()}`);
  }

  data.proxies.forEach((proxy) => {

    lines.push('');
    lines.push(`[${proxy.name.trim()}]`);
    lines.push(`type = ${proxy.type}`);
    lines.push(`local_ip = ${proxy.localIP.trim() || '127.0.0.1'}`);
    lines.push(`local_port = ${proxy.localPort}`);

    if (isPortProxy(proxy.type)) {
      lines.push(`remote_port = ${proxy.remotePort}`);
    }

    if (isDomainProxy(proxy.type)) {
      let domains = splitDomains(proxy.customDomains);
      if (domains.length > 0) {
        lines.push(`custom_domains = ${domains.join(',')}`);
      }
      if (proxy.subdomain.trim()) {
        lines.push(`subdomain = ${proxy.subdomain.trim()}`);
      }
    }

    if (isSecretProxy(proxy.type) && proxy.secretKey.trim()) {
      lines.push(`sk = ${proxy.secretKey.trim()}`);
    }

  });

  return lines.join('\n');

}

/**
 * @description 生成 frps 的 INI 配置
 * @returns {string} 配置内容
 */
function generateFrpsIni() {

  let lines = [];

  lines.push('[common]');
  lines.push(`bind_port = ${data.frps.bindPort}`);

  if (isValidNumber(data.frps.vhostHTTPPort)) {
    lines.push(`vhost_http_port = ${data.frps.vhostHTTPPort}`);
  }

  if (isValidNumber(data.frps.vhostHTTPSPort)) {
    lines.push(`vhost_https_port = ${data.frps.vhostHTTPSPort}`);
  }

  if (data.frps.subdomainHost.trim()) {
    lines.push(`subdomain_host = ${data.frps.subdomainHost.trim()}`);
  }

  if (data.logLevel) {
    lines.push(`log_level = ${data.logLevel}`);
  }

  if (data.token.trim()) {
    lines.push(`token = ${data.token.trim()}`);
  }

  if (data.frps.webServerAddr.trim() && isValidNumber(data.frps.webServerPort)) {
    lines.push(`dashboard_addr = ${data.frps.webServerAddr.trim()}`);
    lines.push(`dashboard_port = ${data.frps.webServerPort}`);
    if (data.frps.webServerUser.trim()) {
      lines.push(`dashboard_user = ${data.frps.webServerUser.trim()}`);
    }
    if (data.frps.webServerPassword.trim()) {
      lines.push(`dashboard_pwd = ${data.frps.webServerPassword.trim()}`);
    }
  }

  return lines.join('\n');

}

/** 处理生成配置 */
function handleGenerate() {

  if (!validateConfig()) {
    return;
  }

  let isToml = (data.format === 'toml');

  if (data.mode === 'frpc') {
    result.value = (isToml ? generateFrpcToml() : generateFrpcIni());
  } else {
    result.value = (isToml ? generateFrpsToml() : generateFrpsIni());
  }

  $message.success('配置生成成功');

}

/** 复制结果 */
function handleCopy() {

  if (!clipboard.isSupported) {
    $message.error('复制失败：当前浏览器不支持该操作');
    return Promise.resolve();
  }

  return clipboard.copy(result.value).then(() => {
    $message.success('复制成功');
  }).catch((error) => {
    console.error('复制失败：');
    console.error(error);
    $message.error('复制失败：异常');
  });

}

/** 下载结果 */
function handleDownload() {

  let blob = new Blob([result.value], { type: 'text/plain;charset=utf-8' });
  let url = URL.createObjectURL(blob);
  let link = document.createElement('a');

  link.href = url;
  link.download = resultFileName.value;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);

  $message.success('已开始下载');

}

/** 初始添加一个代理 */
addProxy();
</script>

<style lang="less" scoped>
.config-input {
  width: 260px;
}

.config-input--wide {
  width: 420px;
}

.config-select {
  width: 260px;
}

.proxy-item {
  padding: 12px;
  border: 1px solid #EEE;
  border-radius: 4px;
  background-color: #FAFAFA;

  & + .proxy-item {
    margin-top: 12px;
  }
}

.proxy-header {
  display: flex;
  align-items: center;
  margin-bottom: 12px;

  .proxy-index {
    flex-shrink: 0;
    margin-right: 8px;
    color: #999;
    font-family: monospace;
  }

  .proxy-name {
    width: 220px;
  }

  .proxy-type {
    margin: 0 8px;
    width: 120px;
  }
}

.proxy-form {
  :deep(.n-form-item) {
    margin-bottom: 8px;
  }
}

.empty-tips {
  padding: 16px;
  text-align: center;
  color: #999;
}

.result-input {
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
