/**
 * Google Apps Script Web App bridge cho Arknights Log (NoteEverything).
 * Chạy dưới quyền tài khoản Google của bạn -> không hết phiên 1 giờ, không bật pop-up OAuth.
 *
 * Cách cài (1 lần duy nhất):
 * 1. Mở https://script.google.com -> Dự án mới -> dán toàn bộ file này vào Code.gs.
 * 2. Đổi SECRET_TOKEN bên dưới thành một chuỗi bí mật riêng của bạn (vd: 20+ ký tự ngẫu nhiên).
 * 3. Bấm Triển khai (Deploy) -> Tùy chọn triển khai mới (New deployment) -> Ứng dụng web (Web app):
 *    - Thực thi dưới dạng (Execute as): Tôi (Me)
 *    - Người có quyền truy cập (Who has access): Bất kỳ ai (Anyone)
 * 4. Cấp quyền Google Drive 1 lần duy nhất -> copy URL Web App (đuôi /exec).
 * 5. Dán URL Web App + SECRET_TOKEN vào Arknights Log trong NoteEverything (tự đồng bộ qua Firebase cho mọi máy).
 */

const FOLDER_ID = '1CSYW5-ThfMeOOlwwJ0hP5K_AWNxTy4OM';
const SECRET_TOKEN = 'DOI-MA-BI-MAT-CUA-BAN';
/* Tùy chọn: điền để nút "Chạy A9 trên điện thoại" đánh thức Tasker tức thì qua Telegram */
const TG_BOT_TOKEN = '';
const TG_CHAT_ID = '';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const RECORD_KEY = 'arknightsOriginal';
const RECORD_TYPE = 'application/vnd.noteeverything.arknights-log-record';

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    verifyToken_(p.token);
    const action = p.action || 'list';
    if (action === 'list') return jsonOut_(handleList_(p.pageToken || '', p.silent === '1'));
    if (action === 'image') return jsonOut_(handleImage_(p.id || ''));
    if (action === 'quota') return jsonOut_(handleQuota_());
    if (action === 'wake') return jsonOut_(handleWake_(p.slot || '', p.id || ''));
    return jsonOut_({ ok: false, error: 'Hành động không hợp lệ (' + action + ').' });
  } catch (err) {
    return jsonOut_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const body = JSON.parse(raw);
    verifyToken_(body.token);
    if (body.action === 'remove') return jsonOut_(handleRemove_(body.id || '', body.mode || 'archive'));
    if (body.action === 'wake') return jsonOut_(handleWake_(body.slot || '', body.id || ''));
    return jsonOut_({ ok: false, error: 'Hành động không hợp lệ.' });
  } catch (err) {
    return jsonOut_({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}

function verifyToken_(token) {
  if (!SECRET_TOKEN || SECRET_TOKEN === 'DOI-MA-BI-MAT-CUA-BAN') {
    throw new Error('Chưa đổi SECRET_TOKEN trong Google Apps Script.');
  }
  if (!token || String(token) !== SECRET_TOKEN) {
    throw new Error('Sai mã kết nối.');
  }
}

function jsonOut_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/* Tham chiếu DriveApp để Apps Script tự xin đủ quyền https://www.googleapis.com/auth/drive khi Deploy */
function ensureDriveScope_() {
  return DriveApp.getFolderById(FOLDER_ID).getName();
}

function encodeQuery_(params) {
  const parts = [];
  Object.keys(params || {}).forEach(function (k) {
    if (params[k] !== undefined && params[k] !== null && params[k] !== '') {
      parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(String(params[k])));
    }
  });
  return parts.length ? '?' + parts.join('&') : '';
}

function driveFetch_(path, params, options) {
  const opt = options || {};
  const url = DRIVE_API + path + encodeQuery_(params);
  const fetchOpt = {
    method: (opt.method || 'get').toLowerCase(),
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
    muteHttpExceptions: true
  };
  if (opt.body !== undefined) {
    fetchOpt.contentType = 'application/json';
    fetchOpt.payload = JSON.stringify(opt.body);
  }
  const res = UrlFetchApp.fetch(url, fetchOpt);
  const code = res.getResponseCode();
  if (code === 403) throw new Error('Google từ chối truy cập Drive. Kiểm tra quyền của tài khoản triển khai script.');
  if (code === 404) throw new Error('Tệp hoặc thư mục không còn truy cập được.');
  if (code < 200 || code >= 300) throw new Error('Không đọc được dữ liệu từ Drive (' + code + ').');
  return res;
}

function handleList_(pageToken, silent) {
  if (!pageToken && !silent) {
    const check = JSON.parse(driveFetch_('/files/' + encodeURIComponent(FOLDER_ID), {
      fields: 'mimeType,trashed',
      supportsAllDrives: 'true'
    }).getContentText());
    if (check.trashed || check.mimeType !== 'application/vnd.google-apps.folder') {
      throw new Error('Thư mục Drive không còn hoạt động.');
    }
  }
  const params = {
    q: "'" + FOLDER_ID + "' in parents and trashed = false and name contains 'ghep_' and (mimeType contains 'image/' or mimeType = '" + RECORD_TYPE + "')",
    fields: 'nextPageToken,files(id,name,properties,mimeType)',
    orderBy: 'name desc',
    pageSize: '50',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true'
  };
  if (pageToken) params.pageToken = pageToken;
  const data = JSON.parse(driveFetch_('/files', params).getContentText());
  return {
    ok: true,
    files: data.files || [],
    nextPageToken: data.nextPageToken || ''
  };
}

function handleImage_(fileId) {
  if (!/^[\w-]+$/.test(fileId)) throw new Error('Mã tệp không hợp lệ.');
  const info = JSON.parse(driveFetch_('/files/' + encodeURIComponent(fileId), {
    fields: 'parents,mimeType,trashed',
    supportsAllDrives: 'true'
  }).getContentText());
  if (info.trashed || !info.parents || info.parents.indexOf(FOLDER_ID) === -1 || !info.mimeType || info.mimeType.indexOf('image/') !== 0) {
    throw new Error('Tệp ảnh không nằm trong thư mục Log.');
  }
  const res = driveFetch_('/files/' + encodeURIComponent(fileId), {
    alt: 'media',
    supportsAllDrives: 'true'
  });
  return {
    ok: true,
    mimeType: info.mimeType,
    data: Utilities.base64Encode(res.getContent())
  };
}

function handleQuota_() {
  const data = JSON.parse(driveFetch_('/about', { fields: 'storageQuota' }).getContentText());
  return {
    ok: true,
    storageQuota: data.storageQuota || null
  };
}

function handleRemove_(fileId, mode) {
  if (!/^[\w-]+$/.test(fileId)) throw new Error('Mã tệp không hợp lệ.');
  if (mode !== 'archive' && mode !== 'delete' && mode !== 'trash') throw new Error('Cách xóa không hợp lệ.');
  const path = '/files/' + encodeURIComponent(fileId);
  const info = JSON.parse(driveFetch_(path, {
    fields: 'name,parents,mimeType,trashed,capabilities(canTrash,canDelete)',
    supportsAllDrives: 'true'
  }).getContentText());
  if (info.trashed || !info.parents || info.parents.indexOf(FOLDER_ID) === -1 || !info.mimeType || info.mimeType.indexOf('image/') !== 0) {
    throw new Error('Ảnh đã rời thư mục Log.');
  }
  const capKey = mode === 'trash' ? 'canTrash' : 'canDelete';
  if (!info.capabilities || !info.capabilities[capKey]) {
    throw new Error('Tài khoản Google này không có quyền xóa ảnh theo cách đã chọn.');
  }
  const q = "'" + FOLDER_ID + "' in parents and trashed = false and mimeType = '" + RECORD_TYPE + "' and properties has { key='" + RECORD_KEY + "' and value='" + fileId + "' }";
  const saved = JSON.parse(driveFetch_('/files', {
    q: q,
    fields: 'files(id,name,properties)',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true'
  }).getContentText());
  const records = saved.files || [];
  let record = records[0] || null;
  const deletedRecordIds = [];
  if (mode === 'archive') {
    if (!record) {
      const props = {};
      props[RECORD_KEY] = fileId;
      record = JSON.parse(driveFetch_('/files', {
        fields: 'id,name,properties',
        supportsAllDrives: 'true'
      }, {
        method: 'post',
        body: {
          name: info.name,
          mimeType: RECORD_TYPE,
          parents: [FOLDER_ID],
          properties: props
        }
      }).getContentText());
    }
    if (!record || !record.id) throw new Error('Chưa lưu được thông tin ca. Ảnh vẫn còn trong Drive.');
  } else {
    records.forEach(function (prev) {
      driveFetch_('/files/' + encodeURIComponent(prev.id), { supportsAllDrives: 'true' }, { method: 'delete' });
      deletedRecordIds.push(prev.id);
    });
    record = null;
  }
  driveFetch_(path, { supportsAllDrives: 'true' }, mode === 'trash'
    ? { method: 'patch', body: { trashed: true } }
    : { method: 'delete' });
  return {
    ok: true,
    record: record,
    deletedRecordIds: deletedRecordIds
  };
}

function handleWake_(slot, id) {
  if (!TG_BOT_TOKEN || !TG_CHAT_ID) {
    throw new Error('Chưa điền TG_BOT_TOKEN và TG_CHAT_ID trong Apps Script.');
  }
  const labels = { '0h': '0h', '5h': 'Non-swap', '8h': '8h', '16h': '16h', stop: 'Dừng A9' };
  const label = labels[slot];
  if (!label) throw new Error('Ca A9 không hợp lệ.');
  const shortId = String(id || '').slice(0, 8) || 'now';
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + TG_BOT_TOKEN + '/sendMessage', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      chat_id: String(TG_CHAT_ID),
      text: 'A9 #' + shortId + ' · ' + label
    }),
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  if (code < 200 || code >= 300) {
    throw new Error('Telegram báo lỗi (' + code + '). Kiểm tra lại TG_BOT_TOKEN và TG_CHAT_ID.');
  }
  return { ok: true };
}
