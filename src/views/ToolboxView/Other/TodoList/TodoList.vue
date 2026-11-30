<template>
  <div class="tool-detail-page todo-list-page">

    <!-- 数据存储 -->
    <n-card size="small" title="数据存储">
      <n-flex vertical :size="12">

        <n-alert
          v-if="!state.folderSupported"
          type="warning"
          :bordered="false"
          title="当前浏览器不支持访问本地文件夹"
        >
          该浏览器不支持 File System Access API，数据暂时保存在浏览器本地存储中。建议使用 Chrome / Edge 等浏览器，并通过 https 或 localhost 打开；也可以随时将数据导出为 JSON 文件备份。
        </n-alert>

        <n-alert
          v-if="state.loadError"
          type="error"
          :bordered="false"
          title="数据文件异常"
        >
          {{ state.loadError }}（为避免覆盖原数据，已暂停自动保存）
        </n-alert>

        <n-alert
          v-else-if="state.readOnly"
          type="warning"
          :bordered="false"
          title="数据版本高于当前版本"
        >
          当前数据的版本为 {{ state.dataVersion }}，高于本工具支持的版本 {{ CURRENT_DATA_VERSION }}。为避免丢失新版本中的内容，已以只读方式加载，暂停写入。
        </n-alert>

        <!-- 尚未选择存储位置 -->
        <div v-if="state.mode === 'none'" class="storage-empty">
          <span class="mdi mdi-folder-open-outline storage-empty-icon"></span>
          <div class="storage-empty-text">
            <div class="storage-empty-title">尚未选择数据存储位置</div>
            <div class="storage-empty-desc">选择本地文件夹后，数据将以 {{ DATA_FILE_NAME }} 的形式保存在该文件夹中。</div>
          </div>
        </div>

        <!-- 文件夹模式 -->
        <template v-else-if="state.mode === 'folder'">
          <n-flex align="center" :size="12" wrap class="storage-identity">
            <span class="mdi mdi-folder-outline storage-icon"></span>
            <div class="storage-identity-main">
              <n-flex align="center" :size="8" wrap class="storage-name-row">
                <span class="storage-name">{{ state.dirName || '未命名文件夹' }}</span>
                <n-tag v-if="state.authorized" size="small" type="success" :bordered="false">已连接</n-tag>
                <n-tag v-else size="small" type="warning" :bordered="false">待授权</n-tag>
                <n-tag v-if="state.readOnly" size="small" type="error" :bordered="false">只读</n-tag>
              </n-flex>
              <div class="storage-file-meta">
                <span class="mdi mdi-code-json"></span>
                <span>{{ DATA_FILE_NAME }}</span>
                <span class="meta-dot"></span>
                <span>数据版本 {{ state.dataVersion }}</span>
              </div>
            </div>
          </n-flex>

          <n-flex :size="24" wrap class="storage-stats">
            <n-statistic label="最后保存" :value="lastSavedText" />
            <n-statistic label="待办" :value="tasks.length" />
            <n-statistic label="分类" :value="categories.length" />
          </n-flex>
        </template>

        <!-- 浏览器本地存储模式 -->
        <template v-else>
          <n-flex align="center" :size="12" wrap class="storage-identity">
            <span class="mdi mdi-database-outline storage-icon"></span>
            <div class="storage-identity-main">
              <n-flex align="center" :size="8" wrap class="storage-name-row">
                <span class="storage-name">浏览器本地存储（临时）</span>
                <n-tag v-if="state.readOnly" size="small" type="error" :bordered="false">只读</n-tag>
              </n-flex>
              <div class="storage-file-meta">
                <span class="mdi mdi-code-json"></span>
                <span>浏览器本地数据</span>
                <span class="meta-dot"></span>
                <span>数据版本 {{ state.dataVersion }}</span>
              </div>
            </div>
          </n-flex>

          <n-flex :size="24" wrap class="storage-stats">
            <n-statistic label="最后保存" :value="lastSavedText" />
            <n-statistic label="待办" :value="tasks.length" />
            <n-statistic label="分类" :value="categories.length" />
          </n-flex>
        </template>

        <!-- 保存状态与操作 -->
        <div class="storage-footer">
          <n-flex align="center" :size="8" wrap class="save-status">
            <n-tag size="small" round :bordered="false" :type="saveStatusTagType">
              <template #icon>
                <span class="mdi" :class="saveStatusIcon"></span>
              </template>
              {{ saveStatusText }}
            </n-tag>
            <n-button
              v-if="state.dirty && canSave"
              text
              type="primary"
              size="small"
              @click="handleSaveNow"
            >立即保存</n-button>
          </n-flex>

          <n-flex :size="8" wrap class="storage-actions">
            <!-- 文件夹模式 -->
            <template v-if="state.mode === 'folder'">
              <n-button v-if="!state.authorized" type="primary" @click="handleAuthorize">
                <span class="mdi mdi-key-outline btn-icon"></span>
                <span>授权并加载</span>
              </n-button>
              <n-button :disabled="state.loading || !state.authorized" @click="handleReload">
                <span class="mdi mdi-refresh btn-icon"></span>
                <span>重新加载</span>
              </n-button>
              <n-button @click="handleExport">
                <span class="mdi mdi-download-outline btn-icon"></span>
                <span>导出 JSON</span>
              </n-button>
              <n-button @click="handleChooseFolder">
                <span class="mdi mdi-folder-open-outline btn-icon"></span>
                <span>更换文件夹</span>
              </n-button>
              <n-button type="error" @click="handleDisconnect">
                <span class="mdi mdi-link-off btn-icon"></span>
                <span>断开</span>
              </n-button>
              <n-button :disabled="!canSave" type="primary" @click="handleSaveNow">
                <span class="mdi mdi-content-save-outline btn-icon"></span>
                <span>立即保存</span>
              </n-button>
            </template>

            <!-- 浏览器本地存储模式 -->
            <template v-else-if="state.mode === 'local'">
              <n-button :disabled="!state.folderSupported" type="primary" @click="handleChooseFolder">
                <span class="mdi mdi-folder-open-outline btn-icon"></span>
                <span>选择数据文件夹</span>
              </n-button>
              <n-button @click="handleImportClick">
                <span class="mdi mdi-upload-outline btn-icon"></span>
                <span>导入 JSON</span>
              </n-button>
              <n-button @click="handleExport">
                <span class="mdi mdi-download-outline btn-icon"></span>
                <span>导出 JSON</span>
              </n-button>
              <n-button :disabled="!canSave" type="primary" @click="handleSaveNow">
                <span class="mdi mdi-content-save-outline btn-icon"></span>
                <span>立即保存</span>
              </n-button>
            </template>

            <!-- 尚未选择存储位置 -->
            <template v-else>
              <n-button type="primary" @click="handleChooseFolder">
                <span class="mdi mdi-folder-open-outline btn-icon"></span>
                <span>选择数据文件夹</span>
              </n-button>
              <n-button @click="handleUseLocalMode">
                <span class="mdi mdi-database-outline btn-icon"></span>
                <span>使用浏览器本地存储</span>
              </n-button>
              <n-button @click="handleImportClick">
                <span class="mdi mdi-upload-outline btn-icon"></span>
                <span>从 JSON 文件导入</span>
              </n-button>
            </template>
          </n-flex>
        </div>

      </n-flex>
    </n-card>

    <!-- 添加待办 -->
    <n-card size="small" title="添加待办">
      <n-flex align="center" :size="10" wrap class="add-row">
        <n-input
          v-model:value="draft.title"
          class="add-title"
          size="medium"
          placeholder="今天要做什么？"
          maxlength="200"
          clearable
          :disabled="isReadOnlyView"
          @keyup.enter="handleAddTask"
        >
          <template #prefix>
            <span class="mdi mdi-lightbulb-on-outline"></span>
          </template>
        </n-input>
        <n-select
          v-model:value="draft.categoryId"
          class="add-category"
          size="medium"
          :options="categoryOptions"
          :disabled="isReadOnlyView"
          placeholder="分类"
        />
        <n-select
          v-model:value="draft.priority"
          class="add-priority"
          size="medium"
          :options="PRIORITY_OPTIONS"
          :disabled="isReadOnlyView"
        />
        <n-date-picker
          v-model:formatted-value="draft.dueDate"
          class="add-due"
          size="medium"
          value-format="yyyy-MM-dd"
          type="date"
          clearable
          :disabled="isReadOnlyView"
          placeholder="截止日期"
        />
        <n-button
          class="add-submit"
          type="primary"
          size="medium"
          :disabled="!draft.title.trim() || isReadOnlyView"
          @click="handleAddTask"
        >
          <span class="mdi mdi-plus btn-icon"></span>
          <span>添加</span>
        </n-button>
      </n-flex>
    </n-card>

    <!-- 待办列表 -->
    <n-card size="small" title="待办列表">
      <template #header-extra>
        <n-text depth="3" class="list-summary">
          共 {{ stats.total }} 项 · 未完成 {{ stats.active }} · 已完成 {{ stats.done }} · 已逾期 {{ stats.overdue }}
        </n-text>
      </template>

      <!-- 分类筛选 -->
      <n-flex align="center" :size="8" wrap class="category-bar">
        <n-button
          size="small"
          round
          secondary
          :type="ui.categoryId === 'all' ? 'primary' : 'default'"
          @click="handleSelectCategory('all')"
        >
          <span>全部</span>
          <n-tag size="small" round :bordered="false" :type="ui.categoryId === 'all' ? 'primary' : 'default'">
            {{ stats.total }}
          </n-tag>
        </n-button>
        <n-button
          v-for="category in categories"
          :key="category.id"
          size="small"
          round
          secondary
          :type="ui.categoryId === category.id ? 'primary' : 'default'"
          @click="handleSelectCategory(category.id)"
        >
          <span class="category-dot" :style="{ backgroundColor: category.color }"></span>
          <span>{{ category.name }}</span>
          <n-tag size="small" round :bordered="false" :type="ui.categoryId === category.id ? 'primary' : 'default'">
            {{ categoryCountMap[category.id] ?? 0 }}
          </n-tag>
        </n-button>
        <n-button
          class="category-manage"
          size="small"
          round
          secondary
          :disabled="isReadOnlyView"
          @click="openCategoryEditor"
        >
          <span class="mdi mdi-tag-multiple-outline btn-icon"></span>
          <span>管理分类</span>
        </n-button>
      </n-flex>

      <n-flex align="center" :size="8" wrap class="list-toolbar">
        <n-input
          v-model:value="ui.search"
          class="search-input"
          placeholder="搜索标题、备注或标签"
          clearable
        >
          <template #prefix>
            <span class="mdi mdi-magnify"></span>
          </template>
        </n-input>
        <n-select
          v-model:value="ui.filter"
          class="filter-select"
          :options="filterOptions"
        />
        <n-select
          v-model:value="ui.sort"
          class="sort-select"
          :options="sortOptions"
        />
        <n-button
          class="clear-completed"
          text
          type="error"
          :disabled="stats.done === 0 || isReadOnlyView"
          @click="handleClearCompleted"
        >
          <span class="mdi mdi-delete-sweep-outline btn-icon"></span>
          <span>清除已完成</span>
        </n-button>
      </n-flex>

      <n-progress
        v-if="stats.total > 0"
        class="task-progress"
        type="line"
        :percentage="stats.percent"
        :height="6"
        :border-radius="3"
        :fill-border-radius="3"
        :show-indicator="false"
      />

      <div class="task-list">
        <n-empty
          v-if="visibleTasks.length === 0"
          class="task-empty"
          :description="emptyText"
        />
        <div
          v-for="task in visibleTasks"
          :key="task.id"
          class="task-grid-item"
        >
          <div class="task-row" :class="{ 'is-done': task.done }">
            <span
              class="task-accent"
              :style="{ backgroundColor: categoryMap[task.categoryId]?.color ?? '#D9E2F0' }"
            ></span>
            <n-checkbox
              class="task-checkbox"
              size="medium"
              :checked="task.done"
              :disabled="isReadOnlyView"
              @update:checked="(checked) => handleToggleTask(task, checked)"
            />
            <div class="task-main" @click="handleEditTask(task)">
              <div class="task-title">{{ task.title }}</div>
              <div v-if="task.note" class="task-note">{{ task.note }}</div>
              <div class="task-meta">
                <span v-if="categoryMap[task.categoryId]" class="task-category">
                  <span class="category-dot" :style="{ backgroundColor: categoryMap[task.categoryId].color }"></span>
                  <span>{{ categoryMap[task.categoryId].name }}</span>
                </span>
                <n-tag size="small" :bordered="false" :type="priorityTagType(task.priority)">
                  {{ getPriorityLabel(task.priority) }}
                </n-tag>
                <n-tag v-for="tag in task.tags" :key="tag" size="small" :bordered="false">{{ tag }}</n-tag>
                <n-tag v-if="task.dueDate" size="small" :bordered="false" :type="dueTagType(task)">
                  {{ dueText(task) }}
                </n-tag>
                <span class="task-time">{{ timeText(task) }}</span>
              </div>
            </div>
            <n-flex :size="2" class="task-actions">
              <n-button
                text
                type="primary"
                size="small"
                title="编辑待办"
                :disabled="isReadOnlyView"
                @click="handleEditTask(task)"
              >
                <span class="mdi mdi-pencil-outline"></span>
              </n-button>
              <n-popconfirm
                :positive-button-props="{ type: 'error' }"
                @positive-click="handleDeleteTask(task)"
              >
                <template #trigger>
                  <n-button text type="error" size="small" title="删除待办" :disabled="isReadOnlyView">
                    <span class="mdi mdi-delete-outline"></span>
                  </n-button>
                </template>
                确定删除「{{ task.title }}」吗？
              </n-popconfirm>
            </n-flex>
          </div>
        </div>
      </div>
    </n-card>

    <!-- 编辑待办 -->
    <n-modal
      v-model:show="editor.show"
      preset="card"
      title="编辑待办事项"
      :bordered="false"
      :style="{ width: '560px', maxWidth: 'calc(100vw - 32px)' }"
    >
      <n-form class="form-no-feedback" label-placement="top">
        <n-form-item label="标题">
          <n-input
            v-model:value="editor.title"
            maxlength="200"
            show-count
          />
        </n-form-item>
        <n-form-item label="备注">
          <n-input
            v-model:value="editor.note"
            type="textarea"
            :rows="3"
            maxlength="2000"
            placeholder="补充说明（可选）"
          />
        </n-form-item>
        <n-flex :size="12" wrap>
          <n-form-item label="分类" class="editor-col">
            <n-select v-model:value="editor.categoryId" :options="categoryOptions" />
          </n-form-item>
          <n-form-item label="优先级" class="editor-col">
            <n-select v-model:value="editor.priority" :options="PRIORITY_OPTIONS" />
          </n-form-item>
          <n-form-item label="截止日期" class="editor-col">
            <n-date-picker
              v-model:formatted-value="editor.dueDate"
              value-format="yyyy-MM-dd"
              type="date"
              clearable
              style="width: 100%;"
            />
          </n-form-item>
        </n-flex>
        <n-form-item label="标签">
          <n-dynamic-tags v-model:value="editor.tags" :max="10" />
        </n-form-item>
        <n-form-item label="状态">
          <n-checkbox v-model:checked="editor.done">已完成</n-checkbox>
        </n-form-item>
      </n-form>
      <template #footer>
        <n-flex justify="end" :size="8">
          <n-button @click="editor.show = false">取消</n-button>
          <n-button
            type="primary"
            :disabled="!editor.title.trim()"
            @click="handleApplyEdit"
          >保存</n-button>
        </n-flex>
      </template>
    </n-modal>

    <!-- 管理分类 -->
    <n-modal
      v-model:show="categoryEditor.show"
      preset="card"
      title="管理分类"
      :bordered="false"
      :style="{ width: '520px', maxWidth: 'calc(100vw - 32px)' }"
    >
      <n-flex vertical :size="10">
        <div
          v-for="(item, index) in categoryEditor.items"
          :key="item.id"
          class="category-editor-row"
        >
          <n-button
            class="category-color-button"
            quaternary
            circle
            size="small"
            title="点击切换颜色"
            @click="cycleCategoryColor(item)"
          >
            <span class="category-color" :style="{ backgroundColor: item.color }"></span>
          </n-button>
          <n-input
            v-model:value="item.name"
            maxlength="20"
            placeholder="分类名称"
          />
          <span class="category-editor-count">{{ categoryTaskCount(item.id) }} 项</span>
          <n-button
            text type="error"
            :disabled="categoryEditor.items.length <= 1"
            @click="handleRemoveEditorCategory(index)"
          >删除</n-button>
        </div>

        <n-flex align="center" :size="8" class="category-editor-add">
          <n-input
            v-model:value="categoryEditor.newName"
            maxlength="20"
            placeholder="新分类名称"
            @keyup.enter="handleAddEditorCategory"
          />
          <n-button @click="handleAddEditorCategory">添加分类</n-button>
        </n-flex>

        <n-text depth="3" class="category-editor-hint">
          删除分类后，其下的待办会移动到第一个分类。点击左侧色点可切换分类颜色。
        </n-text>
      </n-flex>
      <template #footer>
        <n-flex justify="end" :size="8">
          <n-button @click="categoryEditor.show = false">取消</n-button>
          <n-button type="primary" @click="handleApplyCategories">保存</n-button>
        </n-flex>
      </template>
    </n-modal>

    <!-- 数据文件冲突 -->
    <n-modal
      v-model:show="conflict.show"
      preset="dialog"
      type="warning"
      title="数据文件已被修改"
      :mask-closable="false"
      :closable="false"
    >
      <div>检测到数据文件在本次打开后已被其他窗口或程序修改。为避免覆盖对方的修改，请选择处理方式：</div>
      <template #action>
        <n-flex justify="end" :size="8">
          <n-button @click="handleConflictCancel">取消</n-button>
          <n-button type="warning" @click="handleConflictReload">重新加载文件</n-button>
          <n-button type="primary" @click="handleConflictOverwrite">覆盖保存</n-button>
        </n-flex>
      </template>
    </n-modal>

    <!-- 导入文件 -->
    <input
      ref="importInput"
      type="file"
      accept=".json,application/json"
      class="import-input"
      @change="handleImportFileChange"
    />

  </div>
</template>

<script setup>
import {
  NAlert, NButton, NCard, NCheckbox, NDatePicker, NDynamicTags, NEmpty, NFlex,
  NForm, NFormItem, NInput, NModal, NPopconfirm, NProgress, NSelect, NStatistic, NTag, NText,
} from 'naive-ui';

import {
  computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef,
} from 'vue';

import dayjs from 'dayjs';

import {
  $dialog, $message, $notification,
} from '@/assets/js/naive-ui';

import {
  CATEGORY_COLORS, CURRENT_DATA_VERSION, DATA_FILE_NAME, PRIORITY_OPTIONS,
  buildTodoData, createCategory, createTask, getPriorityLabel, parseTodoDataText, stringifyTodoData,
} from './todo-data.js';

import {
  backupLocalTodoData,
  backupTodoDataFile, clearSavedDirectoryHandle, downloadTextFile,
  getSavedDirectoryHandle, isFolderAccessSupported, pickTodoDirectory,
  queryDirectoryPermission, readLocalTodoData, readTodoDataFile,
  requestDirectoryPermission, saveDirectoryHandle,
  writeLocalTodoData, writeTodoDataFile,
} from './todo-storage.js';

/** 模块名称 */
const PREFIX = '[TodoList]';

/** 自动保存延迟（毫秒） */
const AUTO_SAVE_DELAY = 800;

/** 优先级排序权重 */
const PRIORITY_WEIGHT = {
  high: 3,
  normal: 2,
  low: 1,
};

/** 筛选选项 */
const filterOptions = [
  { label: '全部', value: 'all' },
  { label: '未完成', value: 'active' },
  { label: '已完成', value: 'done' },
  { label: '已逾期', value: 'overdue' },
];

/** 排序选项 */
const sortOptions = [
  { label: '创建时间（新 → 旧）', value: 'created-desc' },
  { label: '创建时间（旧 → 新）', value: 'created-asc' },
  { label: '截止日期（近 → 远）', value: 'due-asc' },
  { label: '优先级（高 → 低）', value: 'priority-desc' },
  { label: '标题（A → Z）', value: 'title-asc' },
];

/** 页面状态 */
const state = reactive({
  /** 是否支持选择本地文件夹 */
  folderSupported: false,
  /** 存储模式：none（未选择）/ folder（本地文件夹）/ local（浏览器本地存储） */
  mode: 'none',
  /** 文件夹名称 */
  dirName: '',
  /** 文件夹是否已授权 */
  authorized: false,
  /** 是否正在加载 */
  loading: false,
  /** 是否正在保存 */
  saving: false,
  /** 保存过程中收到的新请求 */
  saveQueued: false,
  /** 是否有未保存的更改 */
  dirty: false,
  /** 是否只读（数据版本高于当前版本，或升级前备份失败） */
  readOnly: false,
  /** 加载错误信息 */
  loadError: '',
  /** 当前数据版本 */
  dataVersion: CURRENT_DATA_VERSION,
  /** 数据文件最后修改时间 */
  lastModified: 0,
  /** 最近一次保存时间 */
  lastSavedAt: 0,
});

/** 目录句柄（不能放进 reactive，避免被代理后无法写入 IndexedDB） */
const dirHandle = shallowRef(null);

/** 待办列表 */
const tasks = ref([]);

/** 待办分类列表（初始包含默认分类，保证尚未加载数据时也有分类可用） */
const categories = ref(buildTodoData([], []).categories);

/** 新待办草稿 */
const draft = reactive({
  title: '',
  priority: 'normal',
  dueDate: null,
  categoryId: categories.value[0]?.id ?? '',
});

/** 列表筛选状态 */
const ui = reactive({
  search: '',
  filter: 'all',
  sort: 'created-desc',
  categoryId: 'all',
});

/** 编辑弹窗 */
const editor = reactive({
  show: false,
  id: '',
  title: '',
  note: '',
  priority: 'normal',
  tags: [],
  dueDate: null,
  done: false,
  categoryId: '',
});

/** 分类管理弹窗（使用副本编辑，保存后才写回数据） */
const categoryEditor = reactive({
  show: false,
  items: [],
  newName: '',
});

/** 冲突弹窗 */
const conflict = reactive({
  show: false,
  payload: '',
});

/** 导入文件输入框 */
const importInput = ref(null);

/** 自动保存定时器 */
let saveTimer = null;

/** 是否提示过“尚未选择存储位置” */
let noStorageWarned = false;

/** 只读或异常状态下加载的原始文件内容（导出时原样保留） */
let loadedRawText = '';

/** 是否可以写入数据 */
const canSave = computed(() => {
  if (state.loadError || state.readOnly) {
    return false;
  }
  if (state.mode === 'folder') {
    return state.authorized && Boolean(dirHandle.value);
  }
  return state.mode === 'local';
});

/** 只读状态（数据版本较新或数据异常） */
const isReadOnlyView = computed(() => state.readOnly || Boolean(state.loadError));

/** 待办统计 */
const stats = computed(() => {

  const total = tasks.value.length;
  const done = tasks.value.filter((task) => task.done).length;
  const overdue = tasks.value.filter((task) => isTaskOverdue(task)).length;
  const active = total - done;

  return {
    total,
    done,
    active,
    overdue,
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
  };

});

/** 分类下拉选项 */
const categoryOptions = computed(() => (
  categories.value.map((category) => ({ label: category.name, value: category.id }))
));

/** 分类 ID 到分类对象的映射（用于列表展示） */
const categoryMap = computed(() => {

  const map = {};

  categories.value.forEach((category) => {
    map[category.id] = category;
  });

  return map;

});

/** 各分类下的待办数量 */
const categoryCountMap = computed(() => {

  const map = {};

  tasks.value.forEach((task) => {
    map[task.categoryId] = (map[task.categoryId] ?? 0) + 1;
  });

  return map;

});

/** 当前显示的待办列表 */
const visibleTasks = computed(() => {

  const keyword = ui.search.trim().toLowerCase();

  const list = tasks.value.filter((task) => {

    if (ui.categoryId !== 'all' && task.categoryId !== ui.categoryId) {
      return false;
    }
    if (ui.filter === 'active' && task.done) {
      return false;
    }
    if (ui.filter === 'done' && !task.done) {
      return false;
    }
    if (ui.filter === 'overdue' && !isTaskOverdue(task)) {
      return false;
    }
    if (!keyword) {
      return true;
    }

    const content = [task.title, task.note, ...task.tags].join('\n').toLowerCase();

    return content.includes(keyword);

  });

  list.sort(compareTasks);

  return list;

});

/** 空列表提示 */
const emptyText = computed(() => {
  if (ui.search.trim()) {
    return '没有匹配的待办事项';
  }
  if (ui.categoryId !== 'all') {
    return '该分类下暂无待办事项';
  }
  if (ui.filter === 'done') {
    return '还没有已完成的待办';
  }
  if (ui.filter === 'overdue') {
    return '没有逾期未完成的待办';
  }
  if (ui.filter === 'active') {
    return '没有未完成的待办';
  }
  return '暂无待办事项';
});

/** 保存状态文字 */
const saveStatusText = computed(() => {
  if (state.loadError) {
    return `数据异常：${state.loadError}`;
  }
  if (state.readOnly) {
    return '数据版本高于当前版本，已暂停写入';
  }
  if (state.mode === 'none') {
    return state.dirty
      ? '尚未选择数据存储位置，当前更改未保存'
      : '尚未选择数据存储位置';
  }
  if (state.saving) {
    return '正在保存…';
  }
  if (state.dirty) {
    return '有未保存的更改';
  }
  if (state.lastSavedAt) {
    return `已保存于 ${dayjs(state.lastSavedAt).format('HH:mm:ss')}`;
  }
  return '尚未保存';
});

/** 保存状态标签类型 */
const saveStatusTagType = computed(() => {
  if (state.loadError || state.readOnly) {
    return 'error';
  }
  if (state.saving || state.dirty) {
    return 'warning';
  }
  if (state.mode !== 'none' && state.lastSavedAt) {
    return 'success';
  }
  return 'default';
});

/** 保存状态图标 */
const saveStatusIcon = computed(() => {
  if (state.loadError) {
    return 'mdi mdi-alert-circle-outline';
  }
  if (state.readOnly) {
    return 'mdi mdi-lock-outline';
  }
  if (state.mode === 'none') {
    return 'mdi mdi-cloud-off-outline';
  }
  if (state.saving) {
    return 'mdi mdi-loading mdi-spin';
  }
  if (state.dirty) {
    return 'mdi mdi-content-save-outline';
  }
  return 'mdi mdi-check-circle-outline';
});

/** 最后保存时间文字 */
const lastSavedText = computed(() => {
  if (state.saving) {
    return '保存中…';
  }
  if (!state.lastSavedAt) {
    return '尚未保存';
  }
  return dayjs(state.lastSavedAt).format('YYYY-MM-DD HH:mm:ss');
});

/** 是否为逾期未完成 */
function isTaskOverdue(task) {
  if (task.done || !task.dueDate) {
    return false;
  }
  return dayjs(task.dueDate).startOf('day').isBefore(dayjs().startOf('day'), 'day');
}

/** 优先级标签类型 */
function priorityTagType(priority) {
  if (priority === 'high') {
    return 'error';
  }
  if (priority === 'low') {
    return 'success';
  }
  return 'default';
}

/** 截止日期标签类型 */
function dueTagType(task) {
  if (isTaskOverdue(task)) {
    return 'error';
  }
  if (task.dueDate && dayjs(task.dueDate).startOf('day').isSame(dayjs().startOf('day'), 'day')) {
    return 'warning';
  }
  return 'info';
}

/** 截止日期文字 */
function dueText(task) {

  if (!task.dueDate) {
    return '';
  }

  // 已完成的待办不再强调逾期，只显示日期
  if (task.done) {
    return task.dueDate;
  }

  const diff = dayjs(task.dueDate).startOf('day').diff(dayjs().startOf('day'), 'day');

  if (diff === 0) {
    return '今天到期';
  }
  if (diff === 1) {
    return '明天到期';
  }
  if (diff === -1) {
    return '已逾期 1 天';
  }
  if (diff < -1) {
    return `已逾期 ${Math.abs(diff)} 天`;
  }

  return `${task.dueDate}（${diff} 天后）`;

}

/** 时间说明文字 */
function timeText(task) {
  if (task.done && task.completedAt) {
    return `完成于 ${dayjs(task.completedAt).format('MM-DD HH:mm')}`;
  }
  return `创建于 ${dayjs(task.createdAt).format('MM-DD HH:mm')}`;
}

/** 排序比较函数 */
function compareTasks(a, b) {
  switch (ui.sort) {

    case 'created-asc':
      return a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id);

    case 'due-asc': {
      const aDue = a.dueDate || '9999-12-31';
      const bDue = b.dueDate || '9999-12-31';
      return aDue.localeCompare(bDue) || a.createdAt.localeCompare(b.createdAt);
    }

    case 'priority-desc':
      return (PRIORITY_WEIGHT[b.priority] ?? 0) - (PRIORITY_WEIGHT[a.priority] ?? 0)
        || b.createdAt.localeCompare(a.createdAt);

    case 'title-asc':
      return a.title.localeCompare(b.title, 'zh-CN');

    case 'created-desc':
    default:
      return b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);

  }
}

/** 应用加载后的数据 */
function applyLoadedData(result, source = '') {

  tasks.value = result.data.tasks;
  categories.value = result.data.categories ?? [];
  state.dataVersion = result.data.schemaVersion;
  state.readOnly = Boolean(result.isFutureVersion);
  state.loadError = '';
  state.dirty = false;
  categoryEditor.show = false;

  ensureCategorySelection();

  console.log(PREFIX, '加载数据：', {
    source,
    fromVersion: result.fromVersion,
    toVersion: result.toVersion,
    migrated: result.migrated,
    isFutureVersion: result.isFutureVersion,
    taskCount: result.data.tasks.length,
    categoryCount: categories.value.length,
  });

}

/** 确保当前选中的分类仍然存在（导入数据、删除分类后调用） */
function ensureCategorySelection() {

  const ids = categories.value.map((category) => category.id);

  if (!ids.includes(draft.categoryId)) {
    draft.categoryId = ids[0] ?? '';
  }

  if (!ids.includes(editor.categoryId)) {
    editor.categoryId = ids[0] ?? '';
  }

  if (ui.categoryId !== 'all' && !ids.includes(ui.categoryId)) {
    ui.categoryId = 'all';
  }

}

/** 标记数据已变更并安排自动保存 */
function touchData() {

  if (isReadOnlyView.value) {
    return;
  }

  state.dirty = true;

  // 尚未选择存储位置时无法自动保存，但仍标记为未保存，避免刷新后丢失
  scheduleSave();

}

/** 安排自动保存 */
function scheduleSave() {
  if (!canSave.value) {
    return;
  }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void saveData();
  }, AUTO_SAVE_DELAY);
}

/**
 * @description 保存数据到当前存储位置
 * @returns {Promise<boolean>} 是否保存成功
 */
async function saveData() {

  if (!canSave.value) {
    return false;
  }

  if (state.saving) {
    state.saveQueued = true;
    return false;
  }

  state.saving = true;
  state.saveQueued = false;

  try {

    const payload = buildTodoData(tasks.value, categories.value);
    const text = stringifyTodoData(payload);

    if (state.mode === 'folder') {

      const handle = dirHandle.value;

      if (!handle) {
        return false;
      }

      // 写入前检查文件是否被其他窗口或程序修改
      const fileData = await readTodoDataFile(handle);

      if (
        fileData.exists
        && state.lastModified
        && fileData.lastModified
        && fileData.lastModified !== state.lastModified
      ) {
        conflict.payload = text;
        conflict.show = true;
        return false;
      }

      const saved = await writeTodoDataFile(handle, text);
      state.lastModified = saved.lastModified;

    } else if (state.mode === 'local') {

      if (!writeLocalTodoData(text)) {
        $message.error('保存失败：浏览器本地存储不可用');
        return false;
      }

    } else {
      return false;
    }

    state.dataVersion = payload.schemaVersion;
    state.dirty = false;
    state.lastSavedAt = Date.now();

    return true;

  } catch (error) {
    console.error(PREFIX, '保存失败：', error);
    $message.error(`保存失败：${error?.message ?? '未知错误'}`);
    return false;
  } finally {
    state.saving = false;
    if (state.saveQueued) {
      state.saveQueued = false;
      void saveData();
    }
  }

}

/**
 * @description 从当前文件夹加载数据
 * @param {{ quiet?: boolean }} options
 */
async function loadFromFolder(options = {}) {

  const { quiet = false } = options;
  const handle = dirHandle.value;

  if (!handle) {
    return false;
  }

  state.loading = true;

  try {

    const fileData = await readTodoDataFile(handle);
    state.lastModified = fileData.lastModified;
    loadedRawText = '';

    if (fileData.exists && fileData.lastModified) {
      state.lastSavedAt = fileData.lastModified;
    }

    // 文件不存在或内容为空：创建初始数据文件
    if (!fileData.exists || !fileData.text.trim()) {

      const emptyData = buildTodoData([]);
      const saved = await writeTodoDataFile(handle, stringifyTodoData(emptyData));
      state.lastModified = saved.lastModified;
      state.lastSavedAt = saved.lastModified;

      applyLoadedData({
        ok: true,
        data: emptyData,
        fromVersion: CURRENT_DATA_VERSION,
        toVersion: CURRENT_DATA_VERSION,
        migrated: false,
        isFutureVersion: false,
      }, 'new-file');

      if (!quiet) {
        $message.success(`已在文件夹中创建 ${DATA_FILE_NAME}`);
      }

      return true;

    }

    const result = parseTodoDataText(fileData.text);

    if (!result.ok) {
      state.loadError = result.error;
      $message.error(`加载失败：${result.error}`);
      return false;
    }

    // 数据版本高于当前版本：只读加载，防止写入时丢失字段
    if (result.isFutureVersion) {
      loadedRawText = fileData.text;
      applyLoadedData(result, 'folder');
      $message.warning(`数据文件版本（${result.fromVersion}）高于当前版本（${CURRENT_DATA_VERSION}），已以只读方式加载`);
      return true;
    }

    // 旧版本数据：先备份，再写入升级后的数据
    if (result.migrated) {

      let backupName = '';

      try {
        backupName = await backupTodoDataFile(handle, fileData.text);
      } catch (error) {
        console.error(PREFIX, '数据升级前备份失败：', error);
        loadedRawText = fileData.text;
        applyLoadedData(result, 'folder');
        state.readOnly = true;
        $message.error('数据升级前的备份失败，已以只读方式加载，未写入升级后的数据');
        return false;
      }

      applyLoadedData(result, 'folder');
      state.dirty = true;

      const saved = await saveData();

      if (saved) {
        $notification.create({
          title: '数据已升级',
          content: `数据版本已从 ${result.fromVersion} 升级到 ${result.toVersion}，原数据已备份为 ${backupName}。`,
          type: 'info',
          duration: 5000,
        });
      }

      return saved;

    }

    applyLoadedData(result, 'folder');

    if (!quiet) {
      $message.success(`已加载 ${result.data.tasks.length} 项待办、${result.data.categories.length} 个分类`);
    }

    return true;

  } catch (error) {
    console.error(PREFIX, '加载失败：', error);
    $message.error(`加载失败：${error?.message ?? '未知错误'}`);
    return false;
  } finally {
    state.loading = false;
  }

}

/** 连接并记录新的数据文件夹 */
async function commitDirectory(handle) {

  dirHandle.value = handle;
  state.dirName = handle.name ?? '';
  state.mode = 'folder';
  state.authorized = true;
  state.readOnly = false;
  state.loadError = '';
  state.lastModified = 0;
  state.lastSavedAt = 0;
  state.dataVersion = CURRENT_DATA_VERSION;
  loadedRawText = '';

  try {
    await saveDirectoryHandle(handle);
  } catch (error) {
    console.error(PREFIX, '保存目录句柄失败：', error);
    $message.warning('文件夹句柄保存失败，下次打开页面时可能需要重新选择文件夹');
  }

}

/** 选择数据文件夹 */
async function handleChooseFolder() {

  if (!state.folderSupported) {
    $message.warning('当前浏览器不支持访问本地文件夹，请使用 Chrome / Edge 并通过 https 或 localhost 打开');
    return;
  }

  try {

    const handle = await pickTodoDirectory();
    const fileData = await readTodoDataFile(handle);

    // 文件夹中已有数据：确认后再替换当前列表
    if (fileData.exists && fileData.text.trim()) {

      const result = parseTodoDataText(fileData.text);

      if (!result.ok) {
        $message.error(`该文件夹中的数据文件无法解析：${result.error}`);
        return;
      }

      const taskCount = result.data.tasks.length;

      $dialog.create({
        title: '选择数据文件夹',
        content: `该文件夹中已有数据文件（版本 ${result.fromVersion}，${taskCount} 项待办）。加载后会替换当前列表，是否继续？`,
        positiveText: '加载文件夹数据',
        negativeText: '取消',
        type: 'warning',
        onPositiveClick: async () => {
          await commitDirectory(handle);
          await loadFromFolder();
        },
      });

      return;

    }

    await commitDirectory(handle);

    // 新文件夹：把当前数据写入数据文件（没有数据时创建空文件）
    const saved = await saveData();

    if (saved) {
      $message.success(`已连接文件夹，数据将保存为 ${DATA_FILE_NAME}`);
    }

  } catch (error) {

    // 用户取消选择
    if (error?.name === 'AbortError') {
      return;
    }

    console.error(PREFIX, '选择文件夹失败：', error);
    $message.error(`选择文件夹失败：${error?.message ?? '未知错误'}`);

  }

}

/** 授权访问上次使用的文件夹 */
async function handleAuthorize() {

  const handle = dirHandle.value;

  if (!handle) {
    return;
  }

  const permission = await requestDirectoryPermission(handle);

  if (permission !== 'granted') {
    $message.warning('未获得文件夹访问权限');
    return;
  }

  state.authorized = true;
  await loadFromFolder();

}

/** 重新加载文件夹中的数据 */
function handleReload() {

  if (state.dirty || state.saving) {
    $dialog.create({
      title: '重新加载',
      content: '当前有未保存的更改，重新加载会丢弃这些更改，是否继续？',
      positiveText: '重新加载',
      negativeText: '取消',
      type: 'warning',
      onPositiveClick: async () => {
        clearTimeout(saveTimer);
        saveTimer = null;
        state.dirty = false;
        await loadFromFolder();
      },
    });
    return;
  }

  void loadFromFolder();

}

/** 立即保存 */
async function handleSaveNow() {

  clearTimeout(saveTimer);
  saveTimer = null;

  const saved = await saveData();

  if (saved) {
    $message.success('已保存');
    return;
  }

  if (!conflict.show) {
    $message.warning(`未能保存：${saveStatusText.value}`);
  }

}

/** 断开文件夹连接 */
function handleDisconnect() {

  const hasUnsaved = state.dirty;

  $dialog.create({
    title: '断开文件夹',
    content: hasUnsaved
      ? '当前有未保存的更改，断开后会丢失这些更改；已写入的数据文件不会被删除。是否继续？'
      : '断开后将不再自动保存到该文件夹，已写入的数据文件不会被删除。是否继续？',
    positiveText: '断开',
    negativeText: '取消',
    type: 'warning',
    onPositiveClick: async () => {
      await clearSavedDirectoryHandle();
      dirHandle.value = null;
      state.mode = 'none';
      state.dirName = '';
      state.authorized = false;
      state.lastModified = 0;
      state.lastSavedAt = 0;
      state.dirty = hasUnsaved;
      $message.success('已断开文件夹连接');
    },
  });

}

/** 切换到浏览器本地存储 */
async function handleUseLocalMode() {

  state.mode = 'local';
  state.readOnly = false;
  state.loadError = '';

  // 本地已有数据且当前列表为空时，先读取本地数据
  if (tasks.value.length === 0) {
    const localText = readLocalTodoData();
    if (localText) {
      const result = parseTodoDataText(localText);
      if (result.ok) {
        applyLoadedData(result, 'local');
        $message.info('已读取浏览器本地存储中的待办数据');
        return;
      }
    }
  }

  const saved = await saveData();

  if (saved) {
    $message.success('已切换到浏览器本地存储');
  }

}

/** 添加待办 */
function handleAddTask() {

  if (isReadOnlyView.value) {
    return;
  }

  const title = draft.title.trim();

  if (!title) {
    return;
  }

  if (state.mode === 'none' && !noStorageWarned) {
    noStorageWarned = true;
    $message.warning('尚未选择数据存储位置，新增的待办不会自动保存');
  }

  const task = createTask({
    title,
    priority: draft.priority,
    dueDate: draft.dueDate ?? '',
    categoryId: draft.categoryId,
  }, categories.value.map((category) => category.id));

  tasks.value.unshift(task);

  draft.title = '';
  draft.dueDate = null;

  touchData();

}

/** 切换完成状态 */
function handleToggleTask(task, checked) {

  if (isReadOnlyView.value) {
    return;
  }

  const now = new Date().toISOString();

  task.done = checked;
  task.completedAt = checked ? now : null;
  task.updatedAt = now;

  touchData();

}

/** 打开编辑弹窗 */
function handleEditTask(task) {

  if (isReadOnlyView.value) {
    return;
  }

  editor.id = task.id;
  editor.title = task.title;
  editor.note = task.note;
  editor.priority = task.priority;
  editor.tags = [...task.tags];
  editor.dueDate = task.dueDate || null;
  editor.done = task.done;
  editor.categoryId = task.categoryId;
  editor.show = true;

}

/** 保存编辑 */
function handleApplyEdit() {

  const title = editor.title.trim();

  if (!title) {
    return;
  }

  const task = tasks.value.find((item) => item.id === editor.id);

  if (!task) {
    editor.show = false;
    return;
  }

  const now = new Date().toISOString();

  task.title = title;
  task.note = editor.note.trim();
  task.priority = editor.priority;
  task.tags = (editor.tags || []).map((tag) => String(tag).trim()).filter(Boolean).slice(0, 10);
  task.dueDate = editor.dueDate || '';
  task.categoryId = categories.value.some((category) => category.id === editor.categoryId)
    ? editor.categoryId
    : (categories.value[0]?.id ?? '');
  task.updatedAt = now;

  if (task.done !== editor.done) {
    task.done = editor.done;
    task.completedAt = editor.done ? now : null;
  }

  editor.show = false;
  touchData();

}

/** 删除待办 */
function handleDeleteTask(task) {

  if (isReadOnlyView.value) {
    return;
  }

  tasks.value = tasks.value.filter((item) => item.id !== task.id);
  touchData();

}

/** 清除已完成的待办 */
function handleClearCompleted() {

  if (isReadOnlyView.value) {
    return;
  }

  const doneCount = stats.value.done;

  if (doneCount === 0) {
    return;
  }

  $dialog.create({
    title: '清除已完成',
    content: `确定要删除 ${doneCount} 项已完成的待办吗？`,
    positiveText: '清除',
    negativeText: '取消',
    type: 'warning',
    onPositiveClick: () => {
      tasks.value = tasks.value.filter((task) => !task.done);
      touchData();
      $message.success('已清除已完成的待办');
    },
  });

}

/** 选择分类筛选，同时让新增待办默认归属该分类 */
function handleSelectCategory(id) {

  ui.categoryId = id;

  if (id !== 'all') {
    draft.categoryId = id;
  }

}

/** 打开分类管理弹窗 */
function openCategoryEditor() {

  if (isReadOnlyView.value) {
    return;
  }

  // 使用副本编辑，取消时不会影响现有数据
  categoryEditor.items = categories.value.map((category) => ({ ...category }));
  categoryEditor.newName = '';
  categoryEditor.show = true;

}

/** 点击色点切换分类颜色 */
function cycleCategoryColor(item) {

  const index = CATEGORY_COLORS.indexOf(item.color);
  item.color = CATEGORY_COLORS[(index + 1) % CATEGORY_COLORS.length];

}

/** 在分类管理弹窗中新增分类 */
function handleAddEditorCategory() {

  const name = categoryEditor.newName.trim();

  if (!name) {
    $message.warning('请输入分类名称');
    return;
  }

  if (categoryEditor.items.some((item) => item.name.trim() === name)) {
    $message.warning('分类名称已存在');
    return;
  }

  categoryEditor.items.push(createCategory({
    name,
    color: CATEGORY_COLORS[categoryEditor.items.length % CATEGORY_COLORS.length],
  }));

  categoryEditor.newName = '';

}

/** 在分类管理弹窗中移除分类（保存后才真正生效） */
function handleRemoveEditorCategory(index) {

  if (categoryEditor.items.length <= 1) {
    $message.warning('至少保留一个分类');
    return;
  }

  categoryEditor.items.splice(index, 1);

}

/** 保存分类管理结果 */
function handleApplyCategories() {

  const items = [];
  const names = new Set();

  for (let i = 0; i < categoryEditor.items.length; i += 1) {

    const source = categoryEditor.items[i];
    const name = String(source.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 20);

    if (!name) {
      $message.warning('分类名称不能为空');
      return;
    }

    if (names.has(name)) {
      $message.warning(`分类名称「${name}」重复`);
      return;
    }

    names.add(name);
    items.push({ ...source, name });

  }

  if (items.length === 0) {
    $message.warning('至少保留一个分类');
    return;
  }

  categories.value = items;

  // 被删除分类下的待办移动到第一个分类，避免出现无归属的分类引用
  const ids = items.map((item) => item.id);

  tasks.value.forEach((task) => {
    if (!ids.includes(task.categoryId)) {
      task.categoryId = ids[0];
    }
  });

  ensureCategorySelection();
  categoryEditor.show = false;
  touchData();
  $message.success('分类已更新');

}

/** 获取分类下的待办数量（分类管理弹窗使用） */
function categoryTaskCount(id) {
  return categoryCountMap.value[id] ?? 0;
}

/** 导出当前数据 */
function handleExport() {

  // 数据版本较新或升级失败时，原样导出加载到的文件，避免丢失未知字段
  if (state.readOnly && loadedRawText) {
    const rawFilename = `todo-data-raw-${dayjs().format('YYYYMMDD-HHmmss')}.json`;
    downloadTextFile(rawFilename, loadedRawText);
    $message.success(`已导出原始数据文件 ${rawFilename}（内容未改动）`);
    return;
  }

  const payload = buildTodoData(tasks.value, categories.value);
  const filename = `todo-data-${dayjs().format('YYYYMMDD-HHmmss')}.json`;

  downloadTextFile(filename, stringifyTodoData(payload));
  $message.success(`已导出 ${filename}`);

}

/** 触发选择导入文件 */
function handleImportClick() {

  const input = importInput.value;

  if (!input) {
    return;
  }

  input.value = '';
  input.click();

}

/** 处理导入文件 */
async function handleImportFileChange(event) {

  const input = event.target;
  const file = input.files ? input.files[0] : null;

  input.value = '';

  if (!file) {
    return;
  }

  try {

    const text = await file.text();
    const result = parseTodoDataText(text);

    if (!result.ok) {
      $message.error(`导入失败：${result.error}`);
      return;
    }

    if (result.isFutureVersion) {
      $message.error('导入失败：该数据文件由更新的版本创建，当前版本无法安全升级');
      return;
    }

    $dialog.create({
      title: '导入数据',
      content: `将从文件中导入 ${result.data.tasks.length} 项待办、${result.data.categories.length} 个分类（版本 ${result.fromVersion}），当前列表会被替换，是否继续？`,
      positiveText: '导入',
      negativeText: '取消',
      type: 'warning',
      onPositiveClick: () => {
        loadedRawText = '';
        applyLoadedData(result, 'import');
        touchData();
        $message.success('已导入数据');
      },
    });

  } catch (error) {
    console.error(PREFIX, '导入失败：', error);
    $message.error(`导入失败：${error?.message ?? '未知错误'}`);
  }

}

/** 覆盖保存（忽略外部修改） */
async function handleConflictOverwrite() {

  conflict.show = false;

  const text = conflict.payload;
  conflict.payload = '';

  const handle = dirHandle.value;

  if (!handle || !text) {
    return;
  }

  try {
    const fileData = await readTodoDataFile(handle);

    if (fileData.exists) {
      state.lastModified = fileData.lastModified;
    }

    const saved = await writeTodoDataFile(handle, text);

    state.lastModified = saved.lastModified;
    state.dirty = false;
    state.lastSavedAt = Date.now();

    $message.success('已覆盖保存');

  } catch (error) {
    console.error(PREFIX, '覆盖保存失败：', error);
    $message.error(`覆盖保存失败：${error?.message ?? '未知错误'}`);
  }

}

/** 重新加载文件（放弃当前修改） */
async function handleConflictReload() {

  conflict.show = false;
  conflict.payload = '';
  state.dirty = false;

  const loaded = await loadFromFolder({ quiet: true });

  if (loaded) {
    $message.success('已重新加载文件夹中的数据');
  }

}

/** 取消保存 */
function handleConflictCancel() {
  conflict.show = false;
  conflict.payload = '';
  $message.warning('已取消保存，当前更改仍保留在页面中');
}

/** 页面刷新前提醒未保存的更改 */
function handleBeforeUnload(event) {
  if (!state.dirty && !state.saving) {
    return;
  }
  event.preventDefault();
  event.returnValue = '';
}

onMounted(async () => {

  state.folderSupported = isFolderAccessSupported();
  window.addEventListener('beforeunload', handleBeforeUnload);

  // 尝试复用上次选择的数据文件夹
  if (state.folderSupported) {

    const handle = await getSavedDirectoryHandle();

    if (handle) {

      dirHandle.value = handle;
      state.dirName = handle.name ?? '';
      state.mode = 'folder';

      const permission = await queryDirectoryPermission(handle);

      if (permission === 'granted') {
        state.authorized = true;
        await loadFromFolder({ quiet: true });
        return;
      }

      state.authorized = false;
      $message.info('上次使用的数据文件夹需要重新授权');
      return;

    }

  }

  // 浏览器本地存储中已有数据时直接加载
  const localText = readLocalTodoData();

  if (localText) {

    const result = parseTodoDataText(localText);

    if (result.ok) {

      state.mode = 'local';
      applyLoadedData(result, 'local');

      // 本地存储中的旧版本数据：先备份原内容，再写回升级后的数据
      if (result.migrated) {

        backupLocalTodoData(localText);
        state.dirty = true;

        const saved = await saveData();

        if (saved) {
          $notification.create({
            title: '数据已升级',
            content: `浏览器本地存储中的待办数据已从版本 ${result.fromVersion} 升级到版本 ${result.toVersion}，原数据已备份。`,
            type: 'info',
            duration: 5000,
          });
        }

      }

      return;

    }

    state.mode = 'local';
    state.readOnly = true;
    state.loadError = `浏览器本地存储中的数据无法解析（${result.error}）`;
    $message.error('浏览器本地存储中的待办数据无法解析，已暂停保存以避免覆盖原数据');
    return;

  }

  state.mode = state.folderSupported ? 'none' : 'local';

});

onBeforeUnmount(() => {

  window.removeEventListener('beforeunload', handleBeforeUnload);

  clearTimeout(saveTimer);
  saveTimer = null;

  // 离开页面时尽量把未保存的更改写入
  if (canSave.value && (state.dirty || state.saving)) {
    void saveData();
  }

});
</script>

<style lang="less" scoped>
.todo-list-page {

  :deep(.n-card > .n-card__content) {
    height: auto;
  }

  .list-summary {
    font-size: 12px;
    line-height: 1.5;
  }

  // 按钮文字前的图标间距
  .btn-icon {
    margin-right: 4px;
  }

  // 数据存储
  .storage-empty {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px;
    border: 1px dashed #D6E4F5;
    border-radius: 12px;
    background: #FAFCFF;
  }

  .storage-empty-icon {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background: #EEF7FF;
    color: #0894FA;
    font-size: 18px;
  }

  .storage-empty-text {
    min-width: 0;
  }

  .storage-empty-title {
    color: #1F2329;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.4;
  }

  .storage-empty-desc {
    margin-top: 3px;
    color: #98A2B3;
    font-size: 12px;
    line-height: 1.5;
  }

  .storage-identity {
    padding: 12px 14px;
    border: 1px solid #E7EEF8;
    border-radius: 12px;
    background: #F8FAFD;
  }

  .storage-icon {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border: 1px solid #DDEBFA;
    border-radius: 8px;
    background: #FFFFFF;
    color: #0894FA;
    font-size: 18px;
    box-shadow: 0 2px 6px rgba(8, 148, 250, 0.06);
  }

  .storage-identity-main {
    display: flex;
    flex: 1 1 240px;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .storage-name-row {
    width: 100%;
  }

  .storage-name {
    flex: 0 1 auto;
    min-width: 0;
    color: #1F2329;
    font-size: 14px;
    font-weight: 600;
    line-height: 1.35;
    word-break: break-all;
  }

  .storage-file-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    color: #7B8794;
    font-size: 12px;
    line-height: 1.4;

    .mdi {
      color: #98A2B3;
      font-size: 14px;
    }
  }

  .meta-dot {
    width: 3px;
    height: 3px;
    border-radius: 50%;
    background: #C9D3E0;
  }

  .storage-stats {
    align-items: center;

    :deep(.n-statistic) {
      --n-value-font-size: 14px;
      --n-label-font-size: 12px;
    }

    :deep(.n-statistic-value) {
      margin-top: 2px;
      line-height: 20px;
    }
  }

  .storage-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 10px 12px;
    padding-top: 12px;
    border-top: 1px solid #F0F4F9;
  }

  .save-status {
    flex: 1 1 260px;
  }

  .storage-actions {
    margin-left: auto;
    align-items: center;
  }

  // 添加待办
  .add-row {
    width: 100%;
  }

  :deep(.add-title) {
    flex: 1 1 260px;
    min-width: 220px;
  }

  .add-title :deep(.n-input__input-el) {
    font-size: 14px;
  }

  .add-category {
    width: 136px;
    flex: 0 0 136px;
  }

  .add-priority {
    width: 112px;
    flex: 0 0 112px;
  }

  .add-due {
    width: 172px;
    flex: 0 0 172px;
  }

  .add-submit {
    flex: 0 0 auto;
    min-width: 80px;
  }

  // 分类筛选
  .category-bar {
    margin-bottom: 12px;
    padding-bottom: 12px;
    border-bottom: 1px solid #F0F0F0;

    :deep(.n-button__content) {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    :deep(.n-tag) {
      margin-left: 2px;
      pointer-events: none;
    }
  }

  .category-dot {
    display: inline-block;
    flex: 0 0 auto;
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .category-manage {
    margin-left: auto;
  }

  // 列表工具栏
  .list-toolbar {
    margin-bottom: 12px;
  }

  :deep(.search-input) {
    flex: 1 1 240px;
    min-width: 200px;
    max-width: 480px;
  }

  .filter-select {
    width: 118px;
    flex: 0 0 118px;
  }

  .sort-select {
    width: 188px;
    flex: 0 0 188px;
  }

  .task-progress {
    margin: 2px 0 14px;
  }

  .task-list {
    display: grid;
    // 按可用宽度自动填充列数，同时避免窄屏出现横向滚动
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 420px), 1fr));
    gap: 10px;
    align-items: stretch;
    width: 100%;
  }

  .task-grid-item {
    min-width: 0;
  }

  .task-empty {
    grid-column: 1 / -1;
    padding: 48px 0;
  }

  .task-row {
    position: relative;
    display: flex;
    box-sizing: border-box;
    align-items: flex-start;
    gap: 10px;
    width: 100%;
    height: 100%;
    min-width: 0;
    overflow: hidden;
    padding: 10px 10px 10px 14px;
    border: 1px solid #EFEFEF;
    border-radius: 4px;
    background: #FFFFFF;
    transition: border-color 0.18s ease, background-color 0.18s ease;

    &:hover {
      border-color: #CFE5FF;
      background: #FAFCFF;

      .task-actions {
        opacity: 1;
      }
    }

    &.is-done {
      background: #FAFAFA;

      .task-accent {
        opacity: 0.45;
      }
    }
  }

  .task-accent {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 4px;
    opacity: 0.9;
  }

  .task-checkbox {
    padding-top: 2px;
  }

  .task-main {
    flex: 1;
    min-width: 0;
    cursor: pointer;
  }

  .task-title {
    color: #1F2329;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.45;
    word-break: break-word;
  }

  .task-row.is-done .task-title {
    color: #98A2B3;
    text-decoration: line-through;
  }

  .task-note {
    margin-top: 3px;
    color: #7B8794;
    font-size: 13px;
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .task-meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-top: 8px;
  }

  .task-time {
    margin-left: 2px;
    color: #A8B0BC;
    font-size: 12px;
  }

  .task-category {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 2px 8px;
    border-radius: 3px;
    background: #F5F5F5;
    color: #666666;
    font-size: 12px;

    .category-dot {
      width: 7px;
      height: 7px;
    }
  }

  .task-actions {
    flex: 0 0 auto;
    align-items: center;
    opacity: 0.65;
    transition: opacity 0.18s ease;

    .mdi {
      font-size: 16px;
    }
  }

  .import-input {
    display: none;
  }
}

// 编辑/分类管理弹窗（会被 teleport 到 body，因此使用独立选择器）
.editor-col {
  flex: 1;
  min-width: 0;
}

.category-editor-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  border-bottom: 1px solid #F0F0F0;

  &:last-of-type {
    border-bottom: none;
  }

  :deep(.n-input) {
    flex: 1;
    min-width: 0;
  }
}

.category-color-button {
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  padding: 0;
}

.category-color {
  display: block;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.08);
}

.category-editor-count {
  flex: 0 0 auto;
  min-width: 44px;
  color: #98A2B3;
  font-size: 12px;
  text-align: right;
}

.category-editor-add {
  margin-top: 2px;

  :deep(.n-input) {
    flex: 1;
  }
}

.category-editor-hint {
  font-size: 12px;
}

</style>
