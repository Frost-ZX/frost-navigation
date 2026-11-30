// 待办事项存储
//
// 优先使用 File System Access API 直接读写用户选择的本地文件夹中的 todo-data.json；
// 目录句柄保存在 IndexedDB 中，下次打开页面时可直接复用（浏览器可能要求重新授权）。
// 浏览器不支持该 API 时，退化为浏览器本地存储（localStorage）临时保存。

import { DATA_FILE_NAME } from './todo-data.js';

/** IndexedDB 数据库名称 */
const IDB_NAME = 'frost-navigation';

/** IndexedDB 数据库版本 */
const IDB_VERSION = 1;

/** 存放文件句柄的对象仓库 */
const IDB_STORE_NAME = 'file-handles';

/** 目录句柄的存储键 */
const IDB_DIRECTORY_KEY = 'todo-list/directory';

/** 浏览器本地存储的 key（兜底模式） */
export const LOCAL_DATA_KEY = 'frost-navigation/todo-list/data';

/** 是否支持选择本地文件夹 */
export function isFolderAccessSupported() {
  return typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
}

/** 打开选择文件夹对话框（需由用户操作触发） */
export async function pickTodoDirectory() {
  if (!isFolderAccessSupported()) {
    throw new Error('当前浏览器不支持访问本地文件夹');
  }
  return window.showDirectoryPicker({
    id: 'frost-navigation-todo-list',
    mode: 'readwrite',
  });
}

/** 打开 IndexedDB */
function openHandleDatabase() {

  return new Promise((resolve, reject) => {

    if (typeof indexedDB === 'undefined') {
      reject(new Error('当前环境不支持 IndexedDB'));
      return;
    }

    const request = indexedDB.open(IDB_NAME, IDB_VERSION);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(IDB_STORE_NAME)) {
        database.createObjectStore(IDB_STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('打开 IndexedDB 失败'));

  });

}

/** 在句柄仓库中执行一次事务 */
async function runHandleTransaction(mode, executor) {

  const database = await openHandleDatabase();

  try {
    return await new Promise((resolve, reject) => {

      const transaction = database.transaction(IDB_STORE_NAME, mode);
      const store = transaction.objectStore(IDB_STORE_NAME);
      const request = executor(store);

      transaction.oncomplete = () => resolve(request ? request.result : undefined);
      transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB 事务失败'));
      transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB 事务被中止'));

    });
  } finally {
    database.close();
  }

}

/** 读取上次使用的目录句柄 */
export async function getSavedDirectoryHandle() {
  try {
    return (await runHandleTransaction('readonly', (store) => store.get(IDB_DIRECTORY_KEY))) ?? null;
  } catch (error) {
    console.error('[TodoStorage] 读取目录句柄失败：', error);
    return null;
  }
}

/** 保存目录句柄，便于下次直接复用 */
export async function saveDirectoryHandle(handle) {
  await runHandleTransaction('readwrite', (store) => store.put(handle, IDB_DIRECTORY_KEY));
}

/** 清除已保存的目录句柄 */
export async function clearSavedDirectoryHandle() {
  try {
    await runHandleTransaction('readwrite', (store) => store.delete(IDB_DIRECTORY_KEY));
  } catch (error) {
    console.error('[TodoStorage] 清除目录句柄失败：', error);
  }
}

/** 查询目录的读写权限 */
export async function queryDirectoryPermission(handle) {

  if (!handle || typeof handle.queryPermission !== 'function') {
    return 'granted';
  }

  try {
    return await handle.queryPermission({ mode: 'readwrite' });
  } catch (error) {
    console.error('[TodoStorage] 查询文件夹权限失败：', error);
    return 'denied';
  }

}

/** 请求目录的读写权限（需由用户操作触发） */
export async function requestDirectoryPermission(handle) {

  if (!handle || typeof handle.requestPermission !== 'function') {
    return 'granted';
  }

  try {
    return await handle.requestPermission({ mode: 'readwrite' });
  } catch (error) {
    console.error('[TodoStorage] 请求文件夹权限失败：', error);
    return 'denied';
  }

}

/**
 * @description 读取数据文件
 * @param {FileSystemDirectoryHandle} dirHandle 目录句柄
 * @returns {Promise<{ exists: boolean, text: string, lastModified: number }>}
 */
export async function readTodoDataFile(dirHandle) {

  try {

    const fileHandle = await dirHandle.getFileHandle(DATA_FILE_NAME);
    const file = await fileHandle.getFile();

    return {
      exists: true,
      text: await file.text(),
      lastModified: file.lastModified,
    };

  } catch (error) {

    // 文件不存在时返回空结果，由调用方决定是否创建
    if (error?.name === 'NotFoundError') {
      return { exists: false, text: '', lastModified: 0 };
    }

    throw error;

  }

}

/**
 * @description 写入数据文件
 * @param {FileSystemDirectoryHandle} dirHandle 目录句柄
 * @param {string} text 文件内容
 * @returns {Promise<{ lastModified: number }>}
 */
export async function writeTodoDataFile(dirHandle, text) {

  const fileHandle = await dirHandle.getFileHandle(DATA_FILE_NAME, { create: true });
  const writable = await fileHandle.createWritable();

  try {
    await writable.write(text);
    await writable.close();
  } catch (error) {
    try {
      await writable.abort();
    } catch {
      // 忽略中止异常，保留原始错误
    }
    throw error;
  }

  const file = await fileHandle.getFile();

  return { lastModified: file.lastModified };

}

/** 生成用于备份文件名的本地时间字符串 */
function formatBackupTimestamp(date = new Date()) {
  const pad = (value, length = 2) => String(value).padStart(length, '0');
  const datePart = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const timePart = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  const msPart = pad(date.getMilliseconds(), 3);
  return `${datePart}-${timePart}-${msPart}`;
}

/**
 * @description 备份当前数据文件（用于数据升级前保留原始内容）
 * @param {FileSystemDirectoryHandle} dirHandle 目录句柄
 * @param {string} text 原始文件内容
 * @returns {Promise<string>} 备份文件名
 */
export async function backupTodoDataFile(dirHandle, text) {

  const name = `todo-data.backup-${formatBackupTimestamp()}.json`;
  const fileHandle = await dirHandle.getFileHandle(name, { create: true });
  const writable = await fileHandle.createWritable();

  try {
    await writable.write(text);
    await writable.close();
  } catch (error) {
    try {
      await writable.abort();
    } catch {
      // 忽略中止异常，保留原始错误
    }
    throw error;
  }

  return name;

}

/** 读取浏览器本地存储中的待办数据 */
export function readLocalTodoData() {
  try {
    return window.localStorage.getItem(LOCAL_DATA_KEY) ?? '';
  } catch (error) {
    console.error('[TodoStorage] 读取浏览器本地存储失败：', error);
    return '';
  }
}

/** 浏览器本地存储备份键（升级数据前保存原始内容） */
export const LOCAL_BACKUP_KEY = 'frost-navigation/todo-list/data.backup';

/**
 * @description 备份浏览器本地存储中的原始数据（只保留最近一次）
 * @param {string} text 原始内容
 * @returns {boolean} 是否备份成功
 */
export function backupLocalTodoData(text) {

  if (!text) {
    return false;
  }

  try {
    window.localStorage.setItem(LOCAL_BACKUP_KEY, text);
    return true;
  } catch (error) {
    console.error('[TodoStorage] 备份浏览器本地存储失败：', error);
    return false;
  }

}

/** 写入浏览器本地存储，返回是否成功 */
export function writeLocalTodoData(text) {
  try {
    window.localStorage.setItem(LOCAL_DATA_KEY, text);
    return true;
  } catch (error) {
    console.error('[TodoStorage] 写入浏览器本地存储失败：', error);
    return false;
  }
}

/** 清除浏览器本地存储中的待办数据 */
export function clearLocalTodoData() {
  try {
    window.localStorage.removeItem(LOCAL_DATA_KEY);
  } catch (error) {
    console.error('[TodoStorage] 清除浏览器本地存储失败：', error);
  }
}

/**
 * @description 下载文本文件
 * @param {string} filename 文件名
 * @param {string} text 文件内容
 */
export function downloadTextFile(filename, text) {

  const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);

}
