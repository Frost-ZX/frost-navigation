<template>
  <div class="tool-detail-page">

    <!-- 文件操作 -->
    <n-card size="small" title="文件">
      <n-flex>
        <n-upload
          accept=".csv,.txt"
          :max="1"
          :show-file-list="false"
          :on-before-upload="handleImportFile"
        >
          <n-button type="success">导入 CSV 文件</n-button>
        </n-upload>
        <n-button
          type="primary"
          :disabled="!hasData"
          @click="handleExport"
        >导出 CSV</n-button>
        <n-button
          type="primary"
          :disabled="!hasData"
          @click="handleCopyCsv"
        >复制 CSV</n-button>
        <n-button
          type="error"
          :disabled="!hasData"
          @click="handleClearData"
        >清空数据</n-button>
        <n-button
          @click="handleReset"
        >重置表格</n-button>
      </n-flex>
      <div class="tip-text">导入文件时会自动识别分隔符（逗号、分号、制表符）；导出的文件带 UTF-8 BOM，便于 Excel 正确识别中文。</div>
    </n-card>

    <!-- 配置 -->
    <n-card size="small" title="配置">
      <n-flex align="center">
        <div class="config-item">
          <div class="config-item__label">分隔符：</div>
          <n-select
            v-model:value="data.delimiter"
            :options="delimiterOptions"
            class="config-item__select"
          />
        </div>
        <div class="config-item">
          <div class="config-item__label">首行作为表头：</div>
          <n-switch v-model:value="data.hasHeader" />
        </div>
        <div class="config-item">
          <div class="config-item__label">表格大小：</div>
          <n-tag type="info">{{ rowCount }} 行 × {{ columnCount }} 列</n-tag>
        </div>
      </n-flex>
      <div class="paste-area">
        <n-input
          v-model:value="data.pasteText"
          class="paste-input"
          placeholder="也可以在此粘贴 CSV 文本，然后点击“解析粘贴内容”"
          type="textarea"
          :rows="4"
        ></n-input>
        <n-flex class="paste-actions">
          <n-button
            type="success"
            :disabled="!data.pasteText"
            @click="handleParsePaste"
          >解析粘贴内容</n-button>
          <n-button
            type="error"
            :disabled="!data.pasteText"
            @click="data.pasteText = ''"
          >清空粘贴内容</n-button>
        </n-flex>
      </div>
    </n-card>

    <!-- 编辑区 -->
    <n-card size="small" title="编辑区">
      <template #header-extra>
        <span class="header-extra-text">{{ rowCount }} 行 × {{ columnCount }} 列</span>
      </template>

      <n-flex class="edit-actions">
        <n-button
          size="small"
          type="success"
          @click="addRow"
        >添加行</n-button>
        <n-button
          size="small"
          type="success"
          @click="addColumn"
        >添加列</n-button>
        <n-button
          size="small"
          type="warning"
          :disabled="columnCount <= 1"
          @click="removeLastColumn"
        >删除末列</n-button>
        <n-button
          size="small"
          type="warning"
          :disabled="rowCount <= 1"
          @click="removeLastRow"
        >删除末行</n-button>
      </n-flex>

      <div class="table-wrapper">
        <table class="csv-table">
          <thead>
            <tr>
              <th class="row-index-cell">#</th>
              <th
                v-for="colIndex in columnCount"
                :key="`col-${colIndex}`"
                :class="{ 'is-header': data.hasHeader }"
              >
                <div class="column-header">
                  <span>{{ getColumnLabel(colIndex - 1) }}</span>
                  <span
                    v-if="columnCount > 1"
                    class="mdi mdi-close-circle-outline column-remove"
                    title="删除该列"
                    @click="removeColumn(colIndex - 1)"
                  ></span>
                </div>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(row, rowIndex) in data.rows"
              :key="`row-${rowIndex}`"
            >
              <td class="row-index-cell">
                <div class="row-index">
                  <span>{{ rowIndex + 1 }}</span>
                  <span
                    v-if="rowCount > 1"
                    class="mdi mdi-close-circle-outline row-remove"
                    title="删除该行"
                    @click="removeRow(rowIndex)"
                  ></span>
                </div>
              </td>
              <td
                v-for="colIndex in columnCount"
                :key="`cell-${rowIndex}-${colIndex}`"
                :class="{ 'is-header': data.hasHeader && rowIndex === 0 }"
              >
                <n-input
                  v-model:value="row[colIndex - 1]"
                  class="cell-input"
                  size="tiny"
                  :bordered="false"
                  placeholder=""
                ></n-input>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="tip-text">提示：单元格内容包含分隔符、双引号或换行时，导出会自动使用双引号包裹并转义。</div>
    </n-card>

  </div>
</template>

<script setup>
import {
  NButton, NCard, NFlex,
  NInput, NSelect, NSwitch, NTag, NUpload,
} from 'naive-ui';

import {
  computed, reactive,
} from 'vue';

import {
  $dialog, $message,
} from '@/assets/js/naive-ui';

import {
  useClipboard,
} from '@vueuse/core';

/** 剪贴板 */
const clipboard = useClipboard({
  legacy: true,
  read: false,
});

/** 支持的最大单元格数量（防止数据过大导致界面卡顿） */
const MAX_CELLS = 10000;

/** 初始行数 */
const INIT_ROWS = 5;

/** 初始列数 */
const INIT_COLS = 5;

/** 分隔符选项 */
const delimiterOptions = [
  { label: '逗号（,）', value: ',' },
  { label: '分号（;）', value: ';' },
  { label: '制表符（Tab）', value: '\t' },
  { label: '竖线（|）', value: '|' },
];

/** 数据 */
const data = reactive({

  /** 分隔符 */
  delimiter: ',',

  /** 是否将首行作为表头 */
  hasHeader: true,

  /** 粘贴内容 */
  pasteText: '',

  /** 表格数据（行 × 列） */
  rows: createEmptyRows(INIT_ROWS, INIT_COLS),

});

/** 行数 */
const rowCount = computed(() => {
  return data.rows.length;
});

/** 列数 */
const columnCount = computed(() => {
  return (data.rows[0] ? data.rows[0].length : 0);
});

/** 是否包含内容 */
const hasData = computed(() => {
  return data.rows.some((row) => {
    return row.some((cell) => {
      return Boolean(cell);
    });
  });
});

/**
 * @description 创建空的表格数据
 * @param {number} rows 行数
 * @param {number} cols 列数
 * @returns {string[][]} 表格数据
 */
function createEmptyRows(rows = 5, cols = 5) {
  return Array.from({ length: rows }, () => {
    return Array.from({ length: cols }, () => '');
  });
}

/**
 * @description 获取列名称（A、B、...、Z、AA、AB、...）
 * @param {number} index 列下标（从 0 开始）
 * @returns {string} 列名称
 */
function getColumnLabel(index = 0) {

  let label = '';
  let n = index + 1;

  while (n > 0) {
    let remainder = (n - 1) % 26;
    label = String.fromCharCode(65 + remainder) + label;
    n = Math.floor((n - 1) / 26);
  }

  return label;

}

/**
 * @description 补齐每行的列数，保证表格为矩形
 * @param {string[][]} rows 表格数据
 * @returns {string[][]} 处理后的表格数据
 */
function normalizeRows(rows) {

  let maxCols = rows.reduce((max, row) => {
    return Math.max(max, row.length);
  }, 1);

  return rows.map((row) => {
    let newRow = row.slice(0, maxCols);
    while (newRow.length < maxCols) {
      newRow.push('');
    }
    return newRow;
  });

}

/**
 * @description 识别 CSV 文本使用的分隔符
 * @param {string} text CSV 文本
 * @returns {string} 分隔符
 */
function detectDelimiter(text = '') {

  let candidates = [',', ';', '\t', '|'];
  let firstLine = '';
  let inQuotes = false;

  // 取第一行（引号内的换行不算）
  for (let i = 0; i < text.length; i++) {
    let char = text[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if ((char === '\n' || char === '\r') && !inQuotes) {
      break;
    } else if (!inQuotes) {
      firstLine += char;
    }
  }

  let counts = candidates.map((delimiter) => {

    let count = 0;
    let isInQuotes = false;

    for (let i = 0; i < firstLine.length; i++) {
      let char = firstLine[i];
      if (char === '"') {
        isInQuotes = !isInQuotes;
      } else if (char === delimiter && !isInQuotes) {
        count++;
      }
    }

    return { delimiter, count };

  });

  counts.sort((a, b) => {
    return b.count - a.count;
  });

  return (counts[0].count > 0 ? counts[0].delimiter : ',');

}

/**
 * @description 解析 CSV 文本
 * @param {string} text CSV 文本
 * @param {string} delimiter 分隔符
 * @returns {string[][]} 表格数据
 */
function parseCsv(text = '', delimiter = ',') {

  let rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {

    let char = text[i];

    if (inQuotes) {
      if (char === '"') {
        // 连续的双引号视为转义的双引号
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\r') {
      // 兼容 \r\n 与单独的 \r
      if (text[i + 1] !== '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      }
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }

  }

  // 处理最后一段内容
  if (field || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  // 移除末尾完全为空的行
  while (rows.length > 1) {
    let lastRow = rows[rows.length - 1];
    if (lastRow.length === 1 && lastRow[0] === '') {
      rows.pop();
    } else {
      break;
    }
  }

  return (rows.length > 0 ? normalizeRows(rows) : createEmptyRows(1, 1));

}

/**
 * @description 将表格数据转换为 CSV 文本
 * @param {string[][]} rows 表格数据
 * @param {string} delimiter 分隔符
 * @returns {string} CSV 文本
 */
function stringifyCsv(rows, delimiter = ',') {

  return rows.map((row) => {
    return row.map((cell) => {

      let value = (cell ?? '');

      // 包含引号、分隔符或换行时使用双引号包裹
      if (value.includes('"') || value.includes(delimiter) || /[\r\n]/.test(value)) {
        return '"' + value.replace(/"/g, '""') + '"';
      }

      return value;

    }).join(delimiter);
  }).join('\r\n');

}

/**
 * @description 载入 CSV 文本
 * @param {string} text CSV 文本
 */
function loadCsvText(text = '') {

  if (!text.trim()) {
    $message.warning('内容为空');
    return false;
  }

  let delimiter = detectDelimiter(text);
  let rows = parseCsv(text, delimiter);

  // 限制数据量，防止界面卡顿
  if (rows.length * (rows[0]?.length || 0) > MAX_CELLS) {
    $message.error(`数据量过大（最多支持 ${MAX_CELLS} 个单元格）`);
    return false;
  }

  data.delimiter = delimiter;
  data.rows = rows;

  return true;

}

/** 处理导入文件 */
function handleImportFile(uploadData) {

  let file = uploadData?.file?.file;

  if (!file) {
    return false;
  }

  file.text().then((text) => {
    if (loadCsvText(text)) {
      $message.success(`已导入文件：${file.name}`);
    }
  }).catch((error) => {
    console.error('读取文件失败：');
    console.error(error);
    $message.error('读取文件失败');
  });

  // 返回 false 阻止自动上传（只需要读取文件内容）
  return false;

}

/** 处理解析粘贴内容 */
function handleParsePaste() {
  if (loadCsvText(data.pasteText)) {
    $message.success('解析成功');
    data.pasteText = '';
  }
}

/** 处理导出 CSV */
function handleExport() {

  let text = stringifyCsv(data.rows, data.delimiter);

  // 添加 BOM，便于 Excel 正确识别 UTF-8 编码
  let blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
  let url = URL.createObjectURL(blob);
  let link = document.createElement('a');

  link.href = url;
  link.download = 'data.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);

  $message.success('已导出文件');

}

/** 处理复制 CSV */
function handleCopyCsv() {

  if (!clipboard.isSupported) {
    $message.error('复制失败：当前浏览器不支持该操作');
    return Promise.resolve();
  }

  return clipboard.copy(stringifyCsv(data.rows, data.delimiter)).then(() => {
    $message.success('复制成功');
  }).catch((error) => {
    console.error('复制失败：');
    console.error(error);
    $message.error('复制失败：异常');
  });

}

/** 添加行 */
function addRow() {
  data.rows.push(Array.from({ length: columnCount.value }, () => ''));
}

/** 添加列 */
function addColumn() {
  data.rows.forEach((row) => {
    row.push('');
  });
}

/** 删除末行 */
function removeLastRow() {
  if (data.rows.length <= 1) {
    return;
  }
  data.rows.pop();
}

/** 删除末列 */
function removeLastColumn() {
  if (columnCount.value <= 1) {
    return;
  }
  data.rows.forEach((row) => {
    row.pop();
  });
}

/**
 * @description 删除指定行
 * @param {number} rowIndex 行下标
 */
function removeRow(rowIndex = 0) {
  if (data.rows.length <= 1) {
    return;
  }
  data.rows.splice(rowIndex, 1);
}

/**
 * @description 删除指定列
 * @param {number} colIndex 列下标
 */
function removeColumn(colIndex = 0) {
  if (columnCount.value <= 1) {
    return;
  }
  data.rows.forEach((row) => {
    row.splice(colIndex, 1);
  });
}

/** 清空数据（保留表格大小） */
function handleClearData() {

  $dialog.warning({
    title: '确认',
    content: '是否清空表格中的所有数据？',
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: () => {
      data.rows.forEach((row) => {
        row.fill('');
      });
      $message.success('已清空数据');
    },
  });

}

/** 重置表格 */
function handleReset() {

  $dialog.warning({
    title: '确认',
    content: '是否重置为初始状态（5 行 × 5 列）？',
    positiveText: '确定',
    negativeText: '取消',
    onPositiveClick: () => {
      data.rows = createEmptyRows(INIT_ROWS, INIT_COLS);
      data.pasteText = '';
      $message.success('已重置');
    },
  });

}
</script>

<style lang="less" scoped>
.config-item {
  display: flex;
  align-items: center;

  .config-item__label {
    flex-shrink: 0;
  }

  .config-item__select {
    width: 160px;
  }

  & + .config-item {
    margin-left: 24px;
  }
}

.paste-area {
  margin-top: 16px;

  .paste-input {
    max-width: 100%;
    font-family: monospace;
  }

  .paste-actions {
    margin-top: 8px;
  }
}

.edit-actions {
  margin-bottom: 12px;
}

.table-wrapper {
  max-height: 480px;
  overflow: auto;
  border: 1px solid #E5E5E5;
  border-radius: 4px;

  .csv-table {
    width: max-content;
    min-width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    font-size: 14px;

    th, td {
      padding: 0;
      border-right: 1px solid #EEE;
      border-bottom: 1px solid #EEE;
    }

    thead th {
      position: sticky;
      top: 0;
      z-index: 2;
      background-color: #F8F9FA;

      &.is-header {
        background-color: #EAF4FE;
      }
    }

    tbody td.is-header {
      background-color: #F7FBFF;
      font-weight: bold;
    }

    .row-index-cell {
      position: sticky;
      left: 0;
      z-index: 1;
      width: 56px;
      min-width: 56px;
      background-color: #F8F9FA;
      text-align: center;
      color: #999;
      font-family: monospace;
    }

    thead .row-index-cell {
      z-index: 3;
    }

    .row-index, .column-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 4px 8px;
      min-width: 120px;
      height: 28px;
    }

    .column-header {
      font-weight: bold;
    }

    .column-remove, .row-remove {
      margin-left: 4px;
      cursor: pointer;
      opacity: 0.5;
      transition: opacity 0.2s;

      &:hover {
        opacity: 1;
        color: #E34D59;
      }
    }

    .cell-input {
      min-width: 120px;

      :deep(.n-input__input-el) {
        padding: 0 8px;
        height: 28px;
        font-family: monospace;
      }
    }
  }
}

.tip-text {
  margin-top: 12px;
  color: #999;
  font-size: 13px;
  line-height: 1.6;
}

.header-extra-text {
  color: #999;
  font-size: 13px;
}
</style>
