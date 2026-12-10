const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { pipeline } = require('node:stream/promises');
const { Transform } = require('node:stream');
const { EventEmitter } = require('node:events');
const os = require('node:os');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const FILE_DIR = path.join(ROOT, 'uploads');
const STORE_FILE = path.join(DATA_DIR, 'store.json');
const events = new EventEmitter();

function loadEnv() {
  const envFile = path.resolve(ROOT, '..', '.env');
  if (!fs.existsSync(envFile)) return;
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match && process.env[match[1]] === undefined) {
      process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
    }
  }
}
loadEnv();

const PORT = Number(process.env.PORT || 4000);
const MAX_FILE_SIZE = Number(process.env.MAX_FILE_SIZE_MB || 100) * 1024 * 1024;
const STORAGE_LIMIT = Number(process.env.STORAGE_LIMIT_GB || 10) * 1024 ** 3;
const ALLOWED_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const PREVIEW_CONTENT_TYPES = new Set([
  'application/pdf',
  'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/webm', 'audio/x-wav',
  'image/gif', 'image/jpeg', 'image/png', 'image/webp',
  'text/csv', 'text/plain',
  'video/mp4', 'video/ogg', 'video/webm',
]);
const MAX_UPLOAD_CHUNK = 1024 * 1024;
const uploadSessions = new Map();
const shareAccessGrants = new Map();
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ENCRYPTION_KEY = process.env.FILE_ENCRYPTION_KEY
  ? Buffer.from(process.env.FILE_ENCRYPTION_KEY, 'hex')
  : null;

if (ENCRYPTION_KEY && ENCRYPTION_KEY.length !== 32) {
  throw new Error('FILE_ENCRYPTION_KEY must be exactly 64 hexadecimal characters (32 bytes).');
}

for (const directory of [DATA_DIR, FILE_DIR]) fs.mkdirSync(directory, { recursive: true });
if (!fs.existsSync(STORE_FILE)) {
  fs.writeFileSync(STORE_FILE, JSON.stringify({ users: [], sessions: [], files: [], folders: [], shares: [], activity: [] }, null, 2));
}
for (const name of fs.readdirSync(FILE_DIR)) {
  if (/^[0-9a-f-]{36}\.(?:part|tmp)$/i.test(name)) fs.unlinkSync(path.join(FILE_DIR, name));
}

let writeQueue = Promise.resolve();
async function readStore() {
  try {
    return JSON.parse(await fs.promises.readFile(STORE_FILE, 'utf8'));
  } catch (error) {
    throw new Error(`Unable to read local data store: ${error.message}`);
  }
}
function updateStore(updater) {
  const operation = writeQueue.then(async () => {
    const store = await readStore();
    const result = await updater(store);
    await fs.promises.writeFile(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
    return result;
  });
  writeQueue = operation.catch(() => {});
  return operation;
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(body));
}
function fail(res, status, message) {
  send(res, status, { error: message });
}
function readBody(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error('Request body is too large.'), { status: 413 }));
        req.destroy();
      } else chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(Object.assign(new Error('Request must contain valid JSON.'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}
async function readChunk(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('Upload chunk exceeds the chunk size limit.'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, size);
}
function safeUser(user) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}
function cookieValue(req, key) {
  const cookie = (req.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith(`${key}=`));
  return cookie ? decodeURIComponent(cookie.slice(key.length + 1)) : '';
}
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (error, derived) => {
      if (error) reject(error);
      else resolve({ salt, hash: derived.toString('hex') });
    });
  });
}
async function authenticate(req) {
  const token = cookieValue(req, 'filevault_session');
  if (!token) return null;
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(token).digest('hex');
  const sessionId = Buffer.from(token, 'base64url').toString('utf8');
  const store = await readStore();
  const session = store.sessions.find((item) => item.id === sessionId && item.expiresAt > Date.now());
  if (!session || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(session.signature))) return null;
  return store.users.find((user) => user.id === session.userId) || null;
}
function sessionCookie(sessionId) {
  const token = Buffer.from(sessionId).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(token).digest('hex');
  return `filevault_session=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
}
function isPrivateShare(share) {
  return share.access === 'private';
}
function issueShareAccessToken(share) {
  for (const [token, grant] of shareAccessGrants) {
    if (grant.expiresAt <= Date.now()) shareAccessGrants.delete(token);
  }
  const token = crypto.randomBytes(32).toString('base64url');
  shareAccessGrants.set(token, {
    shareId: share.id,
    expiresAt: share.expiresAt,
  });
  return token;
}
function hasShareAccess(req, share) {
  if (!isPrivateShare(share)) return true;
  const authorization = (req.headers.authorization || '').match(/^Bearer ([A-Za-z0-9_-]+)$/);
  if (!authorization) return false;
  const grant = shareAccessGrants.get(authorization[1]);
  if (!grant || grant.expiresAt <= Date.now()) {
    shareAccessGrants.delete(authorization[1]);
    return false;
  }
  return grant.shareId === share.id;
}
function logActivity(store, userId, action, detail) {
  const item = { id: crypto.randomUUID(), userId, action, detail, createdAt: new Date().toISOString() };
  store.activity.unshift(item);
  store.activity = store.activity.slice(0, 5000);
  events.emit('activity', item);
}
function userFiles(store, userId, includeTrash = false) {
  return store.files.filter((file) => file.userId === userId && (includeTrash || !file.deletedAt));
}
function publicFile(file) {
  const { storageName, ...details } = file;
  return details;
}
function findUserFile(store, userId, id) {
  return store.files.find((file) => file.id === id && file.userId === userId);
}
function keyForUser(userId) {
  if (!ENCRYPTION_KEY) throw Object.assign(new Error('File encryption is not configured. Set FILE_ENCRYPTION_KEY in .env.'), { status: 503 });
  return crypto.hkdfSync('sha256', ENCRYPTION_KEY, Buffer.from(userId), Buffer.from('filevault-file-encryption'), 32);
}
function safeName(name) {
  const cleaned = path.basename(String(name || 'upload')).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
  return (cleaned || 'upload').slice(0, 180);
}
function toClientFile(file) {
  return { ...publicFile(file), downloadUrl: `/api/files/${encodeURIComponent(file.id)}/download` };
}
function shareUrl(token) {
  return new URL(`/share/${encodeURIComponent(token)}`, ALLOWED_ORIGIN).toString();
}
function toClientShare(share, fileName) {
  const { passwordSalt, passwordHash, ...details } = share;
  return { ...details, access: isPrivateShare(share) ? 'private' : 'public', url: shareUrl(share.token), fileName };
}

async function handle(req, res) {
  const requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const route = requestUrl.pathname;
  const method = req.method;
  try {
    if (method === 'GET' && route === '/api/health') {
      return send(res, 200, { status: 'ok', storage: 'local-json', uptime: os.uptime() });
    }
    const legacySharePage = route.match(/^\/share\/([^/]+)$/);
    if (method === 'GET' && legacySharePage) {
      res.writeHead(302, { Location: shareUrl(legacySharePage[1]), 'Cache-Control': 'no-store' });
      return res.end();
    }
    if (method === 'POST' && route === '/api/auth/register') {
      const { name, email, password } = await readBody(req);
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) return fail(res, 400, 'Name must be between 2 and 80 characters.');
      if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return fail(res, 400, 'Enter a valid email address.');
      if (typeof password !== 'string' || password.length < 8 || password.length > 200) return fail(res, 400, 'Password must be at least 8 characters.');
      const user = await updateStore(async (store) => {
        if (store.users.some((item) => item.email.toLowerCase() === email.trim().toLowerCase())) {
          throw Object.assign(new Error('An account with this email already exists.'), { status: 409 });
        }
        const credentials = await hashPassword(password);
        const created = { id: crypto.randomUUID(), name: name.trim(), email: email.trim().toLowerCase(), ...credentials, createdAt: new Date().toISOString() };
        store.users.push(created);
        const sessionId = crypto.randomUUID();
        const token = Buffer.from(sessionId).toString('base64url');
        store.sessions.push({ id: sessionId, userId: created.id, signature: crypto.createHmac('sha256', SESSION_SECRET).update(token).digest('hex'), expiresAt: Date.now() + 7 * 86400000 });
        logActivity(store, created.id, 'Account created', 'Your FileVault account is ready.');
        return { user: created, sessionId };
      });
      return send(res, 201, { user: safeUser(user.user) }, { 'Set-Cookie': sessionCookie(user.sessionId) });
    }
    if (method === 'POST' && route === '/api/auth/login') {
      const { email, password } = await readBody(req);
      if (typeof email !== 'string' || typeof password !== 'string') return fail(res, 400, 'Email and password are required.');
      const result = await updateStore(async (store) => {
        const user = store.users.find((item) => item.email === email.trim().toLowerCase());
        if (!user) return null;
        const candidate = await hashPassword(password, user.salt);
        if (!crypto.timingSafeEqual(Buffer.from(candidate.hash, 'hex'), Buffer.from(user.hash, 'hex'))) return null;
        const sessionId = crypto.randomUUID();
        const token = Buffer.from(sessionId).toString('base64url');
        store.sessions = store.sessions.filter((item) => item.expiresAt > Date.now());
        store.sessions.push({ id: sessionId, userId: user.id, signature: crypto.createHmac('sha256', SESSION_SECRET).update(token).digest('hex'), expiresAt: Date.now() + 7 * 86400000 });
        logActivity(store, user.id, 'Signed in', 'New secure session started.');
        return { user, sessionId };
      });
      if (!result) return fail(res, 401, 'Email or password is incorrect.');
      return send(res, 200, { user: safeUser(result.user) }, { 'Set-Cookie': sessionCookie(result.sessionId) });
    }
    if (method === 'POST' && route === '/api/auth/logout') {
      const token = cookieValue(req, 'filevault_session');
      const sessionId = token ? Buffer.from(token, 'base64url').toString('utf8') : '';
      await updateStore((store) => { store.sessions = store.sessions.filter((item) => item.id !== sessionId); });
      return send(res, 200, { ok: true }, { 'Set-Cookie': 'filevault_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
    }
    const sharedFileRoute = route.match(/^\/api\/share\/([^/]+)$/);
    if (method === 'GET' && sharedFileRoute) {
      const token = decodeURIComponent(sharedFileRoute[1]);
      const store = await readStore();
      const share = store.shares.find((item) => item.token === token && !item.revokedAt && item.expiresAt > Date.now());
      const file = share && store.files.find((item) => item.id === share.fileId && !item.deletedAt);
      if (!share || !file) return fail(res, 404, 'This share link is invalid or expired.');
      if (!hasShareAccess(req, share)) return send(res, 200, { requiresPassword: true });
      return send(res, 200, {
        file: { name: file.name, size: file.size, contentType: file.contentType },
        permission: share.permission,
        access: isPrivateShare(share) ? 'private' : 'public',
      });
    }
    const unlockShareRoute = route.match(/^\/api\/share\/([^/]+)\/unlock$/);
    if (method === 'POST' && unlockShareRoute) {
      const token = decodeURIComponent(unlockShareRoute[1]);
      const store = await readStore();
      const share = store.shares.find((item) => item.token === token && !item.revokedAt && item.expiresAt > Date.now());
      if (!share || !store.files.some((item) => item.id === share.fileId && !item.deletedAt)) return fail(res, 404, 'This share link is invalid or expired.');
      if (!isPrivateShare(share)) return fail(res, 400, 'This share link does not require a password.');
      const { password } = await readBody(req);
      if (typeof password !== 'string' || password.length > 200) return fail(res, 400, 'Enter the share password.');
      const candidate = await hashPassword(password, share.passwordSalt);
      const expected = Buffer.from(share.passwordHash, 'hex');
      const actual = Buffer.from(candidate.hash, 'hex');
      if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return fail(res, 401, 'The password is incorrect.');
      return send(res, 200, { ok: true, accessToken: issueShareAccessToken(share) });
    }
    if (method === 'GET' && route === '/api/share') {
      const token = requestUrl.searchParams.get('token');
      const store = await readStore();
      const share = store.shares.find((item) => item.token === token && !item.revokedAt && item.expiresAt > Date.now());
      const file = share && store.files.find((item) => item.id === share.fileId && !item.deletedAt);
      if (!share || !file) return fail(res, 404, 'This share link is invalid or expired.');
      if (!hasShareAccess(req, share)) return send(res, 200, { requiresPassword: true });
      return send(res, 200, {
        file: { name: file.name, size: file.size, contentType: file.contentType },
        permission: share.permission,
        access: isPrivateShare(share) ? 'private' : 'public',
      });
    }
    const sharedContentRoute = route.match(/^\/api\/share\/([^/]+)\/(download|preview)$/);
    if (method === 'GET' && sharedContentRoute) {
      const action = sharedContentRoute[2];
      const store = await readStore();
      const share = store.shares.find((item) => item.token === decodeURIComponent(sharedContentRoute[1]) && !item.revokedAt && item.expiresAt > Date.now());
      const file = share && store.files.find((item) => item.id === share.fileId && !item.deletedAt);
      if (!share || !file) return fail(res, 404, 'This share link is invalid or expired.');
      if (action === 'download' && share.permission !== 'download') return fail(res, 403, 'This link does not allow downloads.');
      if (!hasShareAccess(req, share)) return fail(res, 401, 'Enter the share password to access this file.');
      if (action === 'preview' && !PREVIEW_CONTENT_TYPES.has((file.contentType || '').split(';', 1)[0].toLowerCase())) {
        return fail(res, 415, 'Preview is not supported for this file type.');
      }
      const owner = store.users.find((item) => item.id === share.userId);
      return streamDownload(req, res, file, owner, { inline: action === 'preview' });
    }

    if (method === 'GET' && route === '/api/auth/me') {
      const currentUser = await authenticate(req);
      return send(res, 200, { user: currentUser ? safeUser(currentUser) : null });
    }
    const user = await authenticate(req);
    if (!user) return fail(res, 401, 'Please sign in to continue.');
    if (method === 'GET' && route === '/api/dashboard') {
      const store = await readStore();
      const files = userFiles(store, user.id);
      const used = files.reduce((total, file) => total + file.size, 0);
      return send(res, 200, {
        totalFiles: files.length, storageUsed: used, storageLimit: STORAGE_LIMIT,
        encryptedFiles: files.filter((file) => file.encrypted).length,
        folders: store.folders.filter((folder) => folder.userId === user.id).length,
        recentActivity: store.activity.filter((item) => item.userId === user.id).slice(0, 8),
        recentFiles: files.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map(toClientFile),
      });
    }
    if (method === 'GET' && route === '/api/files') {
      const store = await readStore();
      const query = (requestUrl.searchParams.get('q') || '').toLowerCase();
      const folderId = requestUrl.searchParams.get('folderId');
      const encrypted = requestUrl.searchParams.get('encrypted');
      const files = userFiles(store, user.id).filter((file) =>
        (!query || file.name.toLowerCase().includes(query)) &&
        (!folderId || file.folderId === folderId) &&
        (encrypted === null || file.encrypted === (encrypted === 'true'))
      ).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map(toClientFile);
      return send(res, 200, { files, folders: store.folders.filter((folder) => folder.userId === user.id) });
    }
    if (method === 'POST' && route === '/api/uploads') {
      const { name, contentType, folderId = null, size, encrypted = false } = await readBody(req);
      if (typeof name !== 'string' || !name.trim()) return fail(res, 400, 'A file name is required.');
      if (!Number.isSafeInteger(size) || size < 0 || size > MAX_FILE_SIZE) return fail(res, 413, 'File size is invalid or exceeds the upload size limit.');
      if (typeof encrypted !== 'boolean') return fail(res, 400, 'Encryption setting is invalid.');
      if (encrypted && !ENCRYPTION_KEY) return fail(res, 503, 'Set FILE_ENCRYPTION_KEY in .env to enable encryption.');
      const store = await readStore();
      if (folderId && !store.folders.some((folder) => folder.id === folderId && folder.userId === user.id)) return fail(res, 404, 'Folder not found.');
      const used = userFiles(store, user.id).reduce((total, file) => total + file.size, 0);
      if (used + size > STORAGE_LIMIT) return fail(res, 413, 'Your storage limit would be exceeded.');
      const id = crypto.randomUUID();
      const tempPath = path.join(FILE_DIR, `${id}.part`);
      await fs.promises.writeFile(tempPath, Buffer.alloc(0), { flag: 'wx' });
      const iv = encrypted ? crypto.randomBytes(12) : null;
      uploadSessions.set(id, {
        id, userId: user.id, name: safeName(name), contentType: String(contentType || 'application/octet-stream').slice(0, 120),
        folderId, size, encrypted, offset: 0, hash: crypto.createHash('sha256'), tempPath,
        iv,
        cipher: encrypted ? crypto.createCipheriv('aes-256-gcm', keyForUser(user.id), iv) : null,
      });
      return send(res, 201, { uploadId: id, offset: 0, chunkSize: MAX_UPLOAD_CHUNK });
    }
    const uploadRoute = route.match(/^\/api\/uploads\/([^/]+)(?:\/(chunk|complete))?$/);
    if (uploadRoute) {
      const uploadId = decodeURIComponent(uploadRoute[1]);
      const session = uploadSessions.get(uploadId);
      if (!session || session.userId !== user.id) return fail(res, 404, 'Upload session not found or expired.');
      const action = uploadRoute[2];
      if (action === 'chunk' && method === 'POST') {
        const offset = Number(req.headers['x-upload-offset']);
        if (!Number.isSafeInteger(offset) || offset !== session.offset) return fail(res, 409, 'Upload offset does not match. Resume from the latest offset.');
        const chunk = await readChunk(req, MAX_UPLOAD_CHUNK);
        if (!chunk.length || session.offset + chunk.length > session.size) return fail(res, 400, 'Upload chunk size is invalid.');
        try {
          session.hash.update(chunk);
          const storedChunk = session.cipher ? session.cipher.update(chunk) : chunk;
          if (storedChunk.length) await fs.promises.appendFile(session.tempPath, storedChunk);
          session.offset += chunk.length;
        } catch (error) {
          uploadSessions.delete(uploadId);
          await fs.promises.unlink(session.tempPath).catch(() => {});
          throw error;
        }
        return send(res, 200, { offset: session.offset });
      }
      if (action === 'complete' && method === 'POST') {
        if (session.offset !== session.size) return fail(res, 409, 'Upload is incomplete. Resume it before finishing.');
        const store = await readStore();
        const used = userFiles(store, user.id).reduce((total, file) => total + file.size, 0);
        if (used + session.size > STORAGE_LIMIT) return fail(res, 413, 'Your storage limit would be exceeded.');
        if (session.folderId && !store.folders.some((folder) => folder.id === session.folderId && folder.userId === user.id)) return fail(res, 404, 'Folder not found.');
        const storageName = `${uploadId}.blob`;
        const destination = path.join(FILE_DIR, storageName);
        try {
          if (session.cipher) {
            const finalChunk = session.cipher.final();
            if (finalChunk.length) await fs.promises.appendFile(session.tempPath, finalChunk);
          }
          await fs.promises.rename(session.tempPath, destination);
          const file = {
            id: uploadId, userId: user.id, folderId: session.folderId, name: session.name,
            contentType: session.contentType, size: session.size, hash: session.hash.digest('hex'),
            encrypted: session.encrypted, iv: session.iv && session.iv.toString('hex'),
            authTag: session.cipher && session.cipher.getAuthTag().toString('hex'),
            createdAt: new Date().toISOString(), deletedAt: null, storageName,
          };
          await updateStore((state) => {
            state.files.push(file);
            logActivity(state, user.id, 'File uploaded', `${file.name} · ${file.size} bytes`);
          });
          uploadSessions.delete(uploadId);
          return send(res, 201, { file: toClientFile(file) });
        } catch (error) {
          await fs.promises.unlink(session.tempPath).catch(() => {});
          await fs.promises.unlink(destination).catch(() => {});
          uploadSessions.delete(uploadId);
          throw error;
        }
      }
      if (!action && method === 'DELETE') {
        uploadSessions.delete(uploadId);
        await fs.promises.unlink(session.tempPath).catch((error) => { if (error.code !== 'ENOENT') throw error; });
        return send(res, 200, { ok: true });
      }
    }
    if (method === 'POST' && route === '/api/files/upload') {
      const originalName = safeName(decodeURIComponent(req.headers['x-file-name'] || 'upload'));
      const contentType = String(req.headers['content-type'] || 'application/octet-stream').slice(0, 120);
      const folderId = typeof req.headers['x-folder-id'] === 'string' ? req.headers['x-folder-id'] : null;
      const encrypt = requestUrl.searchParams.get('encrypt') === 'true';
      if (encrypt && !ENCRYPTION_KEY) return fail(res, 503, 'Set FILE_ENCRYPTION_KEY in .env to enable encryption.');
      const id = crypto.randomUUID();
      const storedName = `${id}.blob`;
      const destination = path.join(FILE_DIR, storedName);
      const tempPath = path.join(FILE_DIR, `${id}.tmp`);
      let size = 0;
      const hash = crypto.createHash('sha256');
      const meter = new Transform({
        transform(chunk, encoding, callback) {
          size += chunk.length;
          if (size > MAX_FILE_SIZE) return callback(Object.assign(new Error('File exceeds the upload size limit.'), { status: 413 }));
          hash.update(chunk);
          callback(null, chunk);
        },
      });
      const iv = encrypt ? crypto.randomBytes(12) : null;
      const cipher = encrypt ? crypto.createCipheriv('aes-256-gcm', keyForUser(user.id), iv) : null;
      try {
        await pipeline(req, meter, ...(cipher ? [cipher] : []), fs.createWriteStream(tempPath, { flags: 'wx' }));
        const store = await readStore();
        const used = userFiles(store, user.id).reduce((total, file) => total + file.size, 0);
        if (used + size > STORAGE_LIMIT) {
          await fs.promises.unlink(tempPath);
          return fail(res, 413, 'Your storage limit would be exceeded.');
        }
        if (folderId && !store.folders.some((folder) => folder.id === folderId && folder.userId === user.id)) {
          await fs.promises.unlink(tempPath);
          return fail(res, 404, 'Folder not found.');
        }
        await fs.promises.rename(tempPath, destination);
        const file = {
          id, userId: user.id, folderId, name: originalName, contentType, size,
          hash: hash.digest('hex'), encrypted: Boolean(encrypt),
          iv: iv && iv.toString('hex'), authTag: cipher && cipher.getAuthTag().toString('hex'),
          createdAt: new Date().toISOString(), deletedAt: null, storageName: storedName,
        };
        await updateStore((state) => {
          state.files.push(file);
          logActivity(state, user.id, 'File uploaded', `${file.name} · ${size} bytes`);
        });
        return send(res, 201, { file: toClientFile(file) });
      } catch (error) {
        await fs.promises.unlink(tempPath).catch(() => {});
        await fs.promises.unlink(destination).catch(() => {});
        throw error;
      }
    }
    if (method === 'GET' && route === '/api/folders') {
      const store = await readStore();
      return send(res, 200, { folders: store.folders.filter((folder) => folder.userId === user.id) });
    }
    if (method === 'POST' && route === '/api/folders') {
      const { name } = await readBody(req);
      if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) return fail(res, 400, 'Folder name must be between 1 and 80 characters.');
      const folder = await updateStore((store) => {
        const created = { id: crypto.randomUUID(), userId: user.id, name: name.trim(), createdAt: new Date().toISOString() };
        store.folders.push(created);
        logActivity(store, user.id, 'Folder created', created.name);
        return created;
      });
      return send(res, 201, { folder });
    }
    if (method === 'GET' && route === '/api/trash') {
      const store = await readStore();
      return send(res, 200, { files: store.files.filter((file) => file.userId === user.id && file.deletedAt).map(toClientFile) });
    }
    const fileRoute = route.match(/^\/api\/files\/([^/]+)(?:\/(download|encrypt|decrypt|verify))?$/);
    if (fileRoute) {
      const fileId = decodeURIComponent(fileRoute[1]);
      const action = fileRoute[2];
      const store = await readStore();
      const file = findUserFile(store, user.id, fileId);
      if (!file) return fail(res, 404, 'File not found.');
      if (action === 'download' && method === 'GET') return streamDownload(req, res, file, user);
      if (action === 'verify' && method === 'POST') {
        const calculated = await calculateFileHash(file, user.id);
        const valid = crypto.timingSafeEqual(Buffer.from(calculated, 'hex'), Buffer.from(file.hash, 'hex'));
        await updateStore((state) => logActivity(state, user.id, 'Integrity checked', `${file.name} · ${valid ? 'verified' : 'mismatch'}`));
        return send(res, 200, { valid, hash: calculated });
      }
      if (action === 'encrypt' && method === 'POST') {
        if (!ENCRYPTION_KEY) return fail(res, 503, 'Set FILE_ENCRYPTION_KEY in .env to enable encryption.');
        if (file.deletedAt) return fail(res, 400, 'Restore this file before changing its encryption.');
        if (file.encrypted) return send(res, 200, { file: toClientFile(file) });
        const iv = crypto.randomBytes(12);
        const cipher = crypto.createCipheriv('aes-256-gcm', keyForUser(user.id), iv);
        await replaceFileContents(file, [cipher], user.id);
        file.encrypted = true; file.iv = iv.toString('hex'); file.authTag = cipher.getAuthTag().toString('hex');
        await updateStore((state) => {
          const item = findUserFile(state, user.id, fileId);
          Object.assign(item, { encrypted: true, iv: file.iv, authTag: file.authTag });
          logActivity(state, user.id, 'File encrypted', file.name);
        });
        return send(res, 200, { file: toClientFile(file) });
      }
      if (action === 'decrypt' && method === 'POST') {
        if (!ENCRYPTION_KEY) return fail(res, 503, 'Set FILE_ENCRYPTION_KEY in .env to enable encryption.');
        if (file.deletedAt) return fail(res, 400, 'Restore this file before changing its encryption.');
        if (!file.encrypted) return send(res, 200, { file: toClientFile(file) });
        await replaceFileContents(file, [], user.id);
        file.encrypted = false; file.iv = null; file.authTag = null;
        await updateStore((state) => {
          const item = findUserFile(state, user.id, fileId);
          Object.assign(item, { encrypted: false, iv: null, authTag: null });
          logActivity(state, user.id, 'File decrypted', file.name);
        });
        return send(res, 200, { file: toClientFile(file) });
      }
      if (!action && method === 'DELETE') {
        if (file.deletedAt) return fail(res, 400, 'File is already in trash.');
        await updateStore((state) => {
          const item = findUserFile(state, user.id, fileId);
          item.deletedAt = new Date().toISOString();
          logActivity(state, user.id, 'File moved to trash', item.name);
        });
        return send(res, 200, { ok: true });
      }
      if (!action && method === 'PATCH') {
        if (!file.deletedAt) return fail(res, 400, 'File is not in trash.');
        await updateStore((state) => {
          const item = findUserFile(state, user.id, fileId);
          item.deletedAt = null;
          logActivity(state, user.id, 'File restored', item.name);
        });
        return send(res, 200, { ok: true });
      }
      if (!action && method === 'POST' && requestUrl.searchParams.get('permanent') === 'true') {
        if (!file.deletedAt) return fail(res, 400, 'Move the file to trash before permanently deleting it.');
        await fs.promises.unlink(path.join(FILE_DIR, file.storageName)).catch((error) => { if (error.code !== 'ENOENT') throw error; });
        await updateStore((state) => {
          state.files = state.files.filter((item) => !(item.id === fileId && item.userId === user.id));
          state.shares = state.shares.filter((share) => share.fileId !== fileId);
          logActivity(state, user.id, 'File permanently deleted', file.name);
        });
        return send(res, 200, { ok: true });
      }
    }
    if (method === 'GET' && route === '/api/shares') {
      const store = await readStore();
      const shares = store.shares.filter((share) => share.userId === user.id && !share.revokedAt).map((share) => ({
        ...toClientShare(share, store.files.find((file) => file.id === share.fileId)?.name || 'Unavailable file'),
      }));
      return send(res, 200, { shares });
    }
    if (method === 'POST' && route === '/api/shares') {
      const { fileId, expiresIn = '7d', permission = 'view', access = 'public', password } = await readBody(req);
      const file = findUserFile(await readStore(), user.id, fileId);
      if (!file || file.deletedAt) return fail(res, 404, 'Active file not found.');
      if (!['view', 'download'].includes(permission)) return fail(res, 400, 'Permission must be view or download.');
      if (!['public', 'private'].includes(access)) return fail(res, 400, 'Access must be public or private.');
      if (access === 'private' && (typeof password !== 'string' || password.length < 8 || password.length > 200)) {
        return fail(res, 400, 'Private share passwords must be between 8 and 200 characters.');
      }
      const durations = { '1d': 86400000, '7d': 7 * 86400000, '30d': 30 * 86400000 };
      if (!durations[expiresIn]) return fail(res, 400, 'Choose an expiry of 1, 7, or 30 days.');
      const passwordCredentials = access === 'private' ? await hashPassword(password) : null;
      const share = await updateStore((store) => {
        const created = {
          id: crypto.randomUUID(), userId: user.id, fileId, token: crypto.randomBytes(24).toString('base64url'),
          permission, access, expiresAt: Date.now() + durations[expiresIn], createdAt: new Date().toISOString(), revokedAt: null,
          ...(passwordCredentials ? { passwordSalt: passwordCredentials.salt, passwordHash: passwordCredentials.hash } : {}),
        };
        store.shares.push(created);
        logActivity(store, user.id, 'Share link created', file.name);
        return created;
      });
      return send(res, 201, { share: toClientShare(share, file.name) });
    }
    const revokeRoute = route.match(/^\/api\/shares\/([^/]+)$/);
    if (method === 'DELETE' && revokeRoute) {
      const found = await updateStore((store) => {
        const share = store.shares.find((item) => item.id === decodeURIComponent(revokeRoute[1]) && item.userId === user.id && !item.revokedAt);
        if (!share) return false;
        share.revokedAt = new Date().toISOString();
        logActivity(store, user.id, 'Share link revoked', share.fileId);
        return true;
      });
      if (!found) return fail(res, 404, 'Share link not found.');
      return send(res, 200, { ok: true });
    }
    if (method === 'GET' && route === '/api/activity') {
      const store = await readStore();
      return send(res, 200, { activity: store.activity.filter((item) => item.userId === user.id).slice(0, 500) });
    }
    if (method === 'PATCH' && route === '/api/settings/profile') {
      const { name, email } = await readBody(req);
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80) return fail(res, 400, 'Name must be between 2 and 80 characters.');
      if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return fail(res, 400, 'Enter a valid email address.');
      const updated = await updateStore((store) => {
        if (store.users.some((item) => item.id !== user.id && item.email === email.trim().toLowerCase())) throw Object.assign(new Error('That email is already in use.'), { status: 409 });
        const item = store.users.find((entry) => entry.id === user.id);
        item.name = name.trim(); item.email = email.trim().toLowerCase();
        logActivity(store, user.id, 'Profile updated', 'Account details changed.');
        return safeUser(item);
      });
      return send(res, 200, { user: updated });
    }
    if (method === 'POST' && route === '/api/settings/password') {
      const { currentPassword, newPassword } = await readBody(req);
      if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 200) return fail(res, 400, 'New password must be at least 8 characters.');
      const updated = await updateStore(async (store) => {
        const item = store.users.find((entry) => entry.id === user.id);
        const current = await hashPassword(currentPassword, item.salt);
        if (!crypto.timingSafeEqual(Buffer.from(current.hash, 'hex'), Buffer.from(item.hash, 'hex'))) return false;
        Object.assign(item, await hashPassword(newPassword));
        logActivity(store, user.id, 'Password changed', 'Your account password was updated.');
        return true;
      });
      if (!updated) return fail(res, 401, 'Current password is incorrect.');
      return send(res, 200, { ok: true });
    }
    return fail(res, 404, 'API route not found.');
  } catch (error) {
    console.error(`[${method} ${route}]`, error);
    return fail(res, error.status || 500, error.status ? error.message : 'Something went wrong. Please try again.');
  }
}

async function replaceFileContents(file, transforms, userId) {
  const source = fs.createReadStream(path.join(FILE_DIR, file.storageName));
  const legacyTempPath = path.join(FILE_DIR, `${file.id}.tmp`);
  const tempPath = path.join(FILE_DIR, `${file.id}.${crypto.randomUUID()}.tmp`);
  await fs.promises.unlink(legacyTempPath).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  const streamParts = [source];
  if (file.encrypted) {
    const decipher = crypto.createDecipheriv('aes-256-gcm', keyForUser(userId), Buffer.from(file.iv, 'hex'));
    decipher.setAuthTag(Buffer.from(file.authTag, 'hex'));
    streamParts.push(decipher);
  }
  streamParts.push(...transforms, fs.createWriteStream(tempPath, { flags: 'wx' }));
  try {
    await pipeline(...streamParts);
    await fs.promises.rename(tempPath, path.join(FILE_DIR, file.storageName));
  } catch (error) {
    await fs.promises.unlink(tempPath).catch((cleanupError) => {
      if (cleanupError.code !== 'ENOENT') throw cleanupError;
    });
    throw error;
  }
}
async function calculateFileHash(file, userId) {
  const hash = crypto.createHash('sha256');
  const streams = [fs.createReadStream(path.join(FILE_DIR, file.storageName))];
  if (file.encrypted) {
    const decipher = crypto.createDecipheriv('aes-256-gcm', keyForUser(userId), Buffer.from(file.iv, 'hex'));
    decipher.setAuthTag(Buffer.from(file.authTag, 'hex'));
    streams.push(decipher);
  }
  streams.push(new Transform({ transform(chunk, encoding, callback) { hash.update(chunk); callback(null, chunk); } }));
  streams.push(new Transform({ transform(chunk, encoding, callback) { callback(); } }));
  await pipeline(...streams);
  return hash.digest('hex');
}
async function streamDownload(req, res, file, user, { inline = false } = {}) {
  if (file.encrypted && !user) return fail(res, 403, 'This encrypted file can only be opened by its owner.');
  const fullPath = path.join(FILE_DIR, file.storageName);
  res.writeHead(200, {
    'Content-Type': file.contentType || 'application/octet-stream',
    'Content-Length': file.size,
    'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(file.name)}`,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  try {
    const source = fs.createReadStream(fullPath);
    if (file.encrypted) {
      const decipher = crypto.createDecipheriv('aes-256-gcm', keyForUser(user.id), Buffer.from(file.iv, 'hex'));
      decipher.setAuthTag(Buffer.from(file.authTag, 'hex'));
      await pipeline(source, decipher, res);
    } else await pipeline(source, res);
    if (user) await updateStore((store) => logActivity(store, user.id, inline ? 'File previewed' : 'File downloaded', file.name));
  } catch (error) {
    console.error('Download failed:', error);
    if (!res.headersSent) fail(res, 500, 'Unable to download this file.');
    else res.destroy(error);
  }
}

const server = http.createServer((req, res) => {
  if (!req.headers.origin || req.headers.origin === ALLOWED_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  }
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-File-Name, X-Folder-Id, X-Upload-Offset');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }
  handle(req, res);
});
server.listen(PORT, () => console.log(`FileVault API listening on http://localhost:${PORT} (local JSON storage)`));
server.on('error', (error) => {
  console.error('HTTP server error:', error);
  process.exitCode = 1;
});
