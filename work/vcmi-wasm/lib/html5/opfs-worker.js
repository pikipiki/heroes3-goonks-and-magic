// work/vcmi-wasm/lib/html5/storage-worker/contracts.mts
function isDocument(value) {
  const validObject = typeof value === "object" && value !== null;
  return validObject && !Array.isArray(value);
}
function asErrorName(error) {
  const name = isDocument(error) ? error["name"] : void 0;
  return typeof name === "string" && name ? name : "Error";
}
function asErrorMessage(error) {
  const message = isDocument(error) ? error["message"] : void 0;
  return typeof message === "string" && message ? message : String(error);
}

// work/vcmi-wasm/lib/html5/opfs-bridge-results.mts
function invalidReply() {
  throw new Error("Invalid OPFS worker result");
}
function readOpfsResult(result) {
  if (!isDocument(result)) {
    return invalidReply();
  }
  const { contents, read, timestamp, mode } = result;
  const isPayload = contents instanceof Uint8Array && contents.buffer instanceof ArrayBuffer;
  const hasSize = typeof read === "number" && typeof mode === "number";
  const hasRead = isPayload && hasSize;
  if (!hasRead || !(timestamp instanceof Date)) {
    return invalidReply();
  }
  const bytes = new Uint8Array(
    contents.buffer,
    contents.byteOffset,
    contents.byteLength
  );
  return { contents: bytes, read, timestamp, mode };
}
function isByteBuffer(value) {
  const hasTypedArray = value instanceof Uint8Array;
  return hasTypedArray && value.buffer instanceof ArrayBuffer;
}
function readOpfsParts(result) {
  if (!isDocument(result)) {
    return invalidReply();
  }
  const contents = result["contents"];
  if (!Array.isArray(contents) || !contents.every(isByteBuffer)) {
    return invalidReply();
  }
  return contents;
}
function readWrittenCount(result) {
  if (!isDocument(result) || typeof result["written"] !== "number") {
    return invalidReply();
  }
  return result["written"];
}
function fileMetadata(raw) {
  if (!isDocument(raw)) {
    return invalidReply();
  }
  const { timestamp, mode, isDir, length } = raw;
  const hasKind = typeof mode === "number" && typeof isDir === "boolean";
  const hasPosition = timestamp instanceof Date && typeof length === "number";
  if (!hasKind || !hasPosition) {
    return invalidReply();
  }
  return { timestamp, mode, isDir, length };
}
function readEntryListing(result) {
  if (!isDocument(result)) {
    return invalidReply();
  }
  const entries = {};
  for (const [file, raw] of Object.entries(result)) {
    entries[file] = fileMetadata(raw);
  }
  return entries;
}
function readDeleteReply(result) {
  if (!isDocument(result) || typeof result["deleted"] !== "boolean") {
    return invalidReply();
  }
  const deleted = result["deleted"];
  return { deleted };
}
function readFlushReply(result) {
  if (!isDocument(result) || typeof result["flushed"] !== "boolean") {
    return invalidReply();
  }
  const flushed = result["flushed"];
  return { flushed };
}

// work/vcmi-wasm/lib/html5/opfs-bridge.mts
var FILE_PERMISSIONS = 33206;
var WORKER_MIME = "text/javascript";
function getOpfsWorker() {
  if (globalThis.opfsWorker) {
    return globalThis.opfsWorker;
  }
  const opfsSyncWorkerSource = `(() => {
  // work/vcmi-wasm/lib/html5/storage-worker/contracts.mts
  function isDocument(value) {
    return typeof value == "object" && value !== null && !Array.isArray(value);
  }
  function asErrorName(error) {
    let name = isDocument(error) ? error.name : void 0;
    return typeof name == "string" && name ? name : "Error";
  }
  function asErrorMessage(error) {
    let message = isDocument(error) ? error.message : void 0;
    return typeof message == "string" && message ? message : String(error);
  }
  function storagePathParts(pathname) {
    return pathname ? pathname.split("/").filter((part) => part.length > 0) : [];
  }

  // work/vcmi-wasm/lib/html5/storage-worker/access-handle.mts
  var RETRY_DELAY_MS = 100;
  function nextHandleAttempt() {
    let signal = AbortSignal.timeout(RETRY_DELAY_MS);
    return new Promise((resolve) => {
      function retry() {
        resolve();
      }
      signal.addEventListener("abort", retry, { once: !0 });
    });
  }
  async function openSyncAccessHandle(fileHandle) {
    try {
      return await fileHandle.createSyncAccessHandle();
    } catch (error) {
      if (asErrorName(error) === "NoModificationAllowedError")
        return console.warn(
          "openSyncAccessHandleCompat NoModificationAllowedError, retrying"
        ), await nextHandleAttempt(), openSyncAccessHandle(fileHandle);
      throw console.error("openSyncAccessHandleCompat error", error), error;
    }
  }

  // work/vcmi-wasm/lib/html5/storage-worker/metadata.mts
  var OPFS_TIMESTAMPS_FILE = ".emscripten-opfs-stats", TEXT_DECODER = new TextDecoder(), TEXT_ENCODER = new TextEncoder(), ROOT_DIRECTORIES = /* @__PURE__ */ new Map();
  function decodeMetadata(bytes) {
    let raw = JSON.parse(TEXT_DECODER.decode(bytes));
    if (!isDocument(raw) || !isDocument(raw.nodes))
      return { nodes: {} };
    let nodes = raw.nodes;
    return { ...raw, nodes };
  }
  async function restoreMetadata(directory) {
    let access;
    try {
      let file = await directory.getFileHandle(OPFS_TIMESTAMPS_FILE, {
        create: !1
      });
      access = await openSyncAccessHandle(file);
      let size = access.getSize();
      if (size > 0) {
        let buffer = new Uint8Array(size);
        return access.read(buffer, { at: 0 }), decodeMetadata(buffer);
      }
    } catch {
      return { nodes: {} };
    } finally {
      access?.close();
    }
    return { nodes: {} };
  }
  async function openRoot(root) {
    let folder = await navigator.storage.getDirectory();
    for (let part of storagePathParts(root))
      folder = await folder.getDirectoryHandle(part, { create: !0 });
    return folder;
  }
  async function getRootDirectory(root, reload = !1) {
    let mount = root || "", cached = ROOT_DIRECTORIES.get(mount);
    if (cached && !reload)
      return cached;
    let dir = cached ? cached.dir : await openRoot(mount), meta = await restoreMetadata(dir), record = { dir, meta };
    return ROOT_DIRECTORIES.set(mount, record), record;
  }
  function existingRoot(root) {
    let cached = ROOT_DIRECTORIES.get(root);
    if (!cached)
      throw new Error('root "' + root + '" directory not found');
    return cached;
  }
  function storageKey(pathname) {
    return pathname.startsWith("/") ? pathname.substring(1) : pathname;
  }
  function updateMetadata(root, pathname, metadata) {
    let { meta } = existingRoot(root), entryKey = storageKey(pathname), { timestamp: timestamp2, mode, isDir, length } = metadata;
    meta.nodes[entryKey] = {
      t: timestamp2.getTime(),
      m: mode,
      d: isDir,
      l: length
    };
  }
  function readMetadata(root, pathname) {
    let { meta } = existingRoot(root), entryKey = storageKey(pathname), stored = meta.nodes[entryKey];
    if (!isDocument(stored))
      return null;
    let time = stored.t, mode = stored.m, isDir = stored.d, size = stored.l, length = typeof size == "number" ? size : 0;
    return !(typeof time == "number" && typeof mode == "number") || !(typeof isDir == "boolean") ? null : { timestamp: new Date(time), mode, isDir, length };
  }
  function removeMetadata(root, pathname) {
    let { meta } = existingRoot(root), entryKey = storageKey(pathname);
    delete meta.nodes[entryKey];
  }
  async function flushMetadata(root) {
    let { dir: directory, meta } = existingRoot(root);
    if (Object.keys(meta.nodes).length === 0) {
      try {
        await directory.removeEntry(OPFS_TIMESTAMPS_FILE);
      } catch {
        return;
      }
      return;
    }
    let file = await directory.getFileHandle(OPFS_TIMESTAMPS_FILE, {
      create: !0
    }), access = await openSyncAccessHandle(file);
    access.truncate(0), access.write(TEXT_ENCODER.encode(JSON.stringify(meta))), access.flush(), access.close();
  }

  // work/vcmi-wasm/lib/html5/storage-worker/files.mts
  var FILE_TYPE_BITS = 61440, DIRECTORY_TYPE = 16384;
  async function folderAt(root, pathname, create) {
    let { dir: rootFolder } = await getRootDirectory(root), segments = typeof pathname == "string" ? storagePathParts(pathname) : pathname, folder = rootFolder;
    for (let component of segments)
      folder = await folder.getDirectoryHandle(component, { create });
    return folder;
  }
  async function parentFolder(location, create) {
    let { root, path: pathname } = location, parts = storagePathParts(pathname), name = parts.pop();
    return { dir: await folderAt(root, parts, create), name: name ?? "" };
  }
  async function openFile(location, create) {
    let { dir: directory, name } = await parentFolder(location, create), handle = await directory.getFileHandle(name, { create });
    return openSyncAccessHandle(handle);
  }
  function readFromHandle(handle, request) {
    let { offset } = request, size = handle.getSize(), length = request.length || size;
    offset + length > size && (length = size - offset);
    let contents2 = new Uint8Array(Math.max(0, length)), read = handle.read(contents2, { at: offset });
    return { contents: contents2, read };
  }
  function writeToHandle(handle, request) {
    let { offset, contents: contents2, fileSize } = request;
    offset > handle.getSize() && handle.truncate(offset);
    let written = handle.write(contents2 ?? new Uint8Array(0), { at: offset });
    return typeof fileSize == "number" && handle.getSize() > fileSize && handle.truncate(fileSize), recordWrite(request, handle.getSize(), !1), written;
  }
  function recordWrite(request, size, isDir) {
    let { root, path: pathname, timestamp: timestamp2, mode } = request;
    updateMetadata(root, pathname, { timestamp: timestamp2, mode, isDir, length: size });
  }
  function isDirectoryMode(mode) {
    return (mode & FILE_TYPE_BITS) === DIRECTORY_TYPE;
  }
  function metadataAt(location) {
    let metadata = readMetadata(location.root, location.path);
    if (!metadata)
      throw new Error("OPFS file metadata is missing: " + location.path);
    return metadata;
  }
  async function readAsFile(location) {
    let { dir: directory, name } = await parentFolder(location, !1), blob = await (await directory.getFileHandle(name)).getFile(), { timestamp: timestamp2, mode } = metadataAt(location);
    return { timestamp: timestamp2, mode, blob };
  }

  // work/vcmi-wasm/lib/html5/storage-worker/batch.mts
  function handleKey(location) {
    return location.root + location.path;
  }
  var BatchHandles = class {
    cached;
    pathname;
    match(location) {
      return this.pathname === handleKey(location) ? this.cached : void 0;
    }
    update(handle, location) {
      handle !== this.cached && this.cached?.close(), this.cached = handle, this.pathname = handleKey(location);
    }
    close() {
      this.cached?.close(), this.cached = void 0, this.pathname = void 0;
    }
  };
  async function writeSlice(request, handles) {
    let { root, path: pathname, mode } = request;
    if (isDirectoryMode(mode))
      return recordWrite(request, 0, !0), await folderAt(root, pathname, !0), 0;
    let cached = handles?.match(request);
    if (cached)
      return writeToHandle(cached, request);
    let handle = await openFile(request, !0), written = writeToHandle(handle, request);
    return handles ? handles.update(handle, request) : handle.close(), written;
  }
  async function readSlice(request, handles) {
    let cached = handles?.match(request);
    if (cached)
      return readFromHandle(cached, request);
    let handle = await openFile(request, !1), result = readFromHandle(handle, request);
    return handles ? handles.update(handle, request) : handle.close(), result;
  }
  async function writeBatch(request) {
    let { root, parts, mode, timestamp: timestamp2 } = request, handles = new BatchHandles(), written = 0;
    parts.sort();
    try {
      for (let part of parts)
        written += await writeSlice({ ...part, root, mode, timestamp: timestamp2 }, handles);
    } finally {
      handles.close();
    }
    return { written };
  }
  function joinParts(parts, length) {
    let [whole] = parts;
    if (parts.length === 1 && whole)
      return whole;
    let output = new Uint8Array(length), offset = 0;
    for (let part of parts)
      output.set(part, offset), offset += part.length;
    return output;
  }
  async function readBatch(request) {
    let { root, groups } = request, handles = new BatchHandles(), contents2 = [];
    try {
      for (let group of groups) {
        let totalLength = 0, parts = [];
        for (let slice of group) {
          let part = await readSlice({ ...slice, root }, handles);
          parts.push(part.contents), totalLength += part.contents.length;
        }
        contents2.push(joinParts(parts, totalLength));
      }
    } finally {
      handles.close();
    }
    return { contents: contents2 };
  }

  // work/vcmi-wasm/lib/html5/storage-worker/directory.mts
  var DIRECTORY_PERMISSIONS = 16877, FILE_TYPE_BITS2 = 61440, FILE_TYPE = 32768, MOUNT_HANDLES = /* @__PURE__ */ new Map();
  function fillParentDirectories(scan, pathname, timestamp2) {
    let segments = storagePathParts(pathname);
    for (let depth = 1; depth < segments.length; depth++) {
      let parent = segments.slice(0, depth).join("/");
      scan.meta.nodes[parent] || (updateMetadata(scan.root, parent, {
        timestamp: timestamp2,
        mode: DIRECTORY_PERMISSIONS,
        isDir: !0,
        length: 0
      }), scan.changed = !0);
    }
  }
  async function restoreFileMetadata(scan, pathname, handle, metadata) {
    let size = metadata.length;
    try {
      size = (await handle.getFile()).size;
    } catch (error) {
      console.warn(
        'Failed to read OPFS file size during metadata recovery for "' + pathname + '"',
        error
      );
    }
    metadata.isDir = !1, metadata.mode = metadata.mode & ~FILE_TYPE_BITS2 | FILE_TYPE, metadata.length = size, updateMetadata(scan.root, pathname, metadata), scan.changed = !0;
  }
  function isDirectoryHandle(handle) {
    return handle.kind === "directory";
  }
  function isFileHandle(handle) {
    return handle.kind === "file";
  }
  async function listDirectory(scan, directory, prefix) {
    for await (let [name, handle] of directory.entries()) {
      let pathname = prefix ? prefix + "/" + name : name;
      if (isDirectoryHandle(handle)) {
        await listDirectory(scan, handle, pathname);
        continue;
      }
      if (!isFileHandle(handle))
        continue;
      let metadata = readMetadata(scan.root, pathname);
      metadata && (metadata.isDir && await restoreFileMetadata(scan, pathname, handle, metadata), fillParentDirectories(scan, pathname, metadata.timestamp), scan.entries[scan.root + "/" + pathname] = metadata, scan.handles?.set("/" + pathname, handle));
    }
  }
  async function listFiles(root, retainHandles) {
    let { dir: directory, meta } = await getRootDirectory(root, !0), handles = null;
    retainHandles && (handles = /* @__PURE__ */ new Map());
    let entries = {}, scan = { root, meta, entries, handles, changed: !1 };
    await listDirectory(scan, directory, "");
    for (let pathname of Object.keys(meta.nodes)) {
      let metadata = readMetadata(root, pathname), entryKey = root + "/" + pathname;
      metadata?.isDir && !entries[entryKey] && (entries[entryKey] = { ...metadata, length: 0 });
    }
    return scan.changed && await flushMetadata(root), handles && MOUNT_HANDLES.set(root, handles), entries;
  }
  function releaseMount(root) {
    MOUNT_HANDLES.delete(root);
  }
  async function mountedFiles(root, files) {
    let handles = MOUNT_HANDLES.get(root);
    async function mountedFile2(request) {
      let { path: pathname, lazy } = request, handle = handles?.get(pathname), metadata = readMetadata(root, pathname);
      if (!handle || !metadata)
        return null;
      try {
        let blob = await handle.getFile();
        if (lazy)
          return { ...metadata, blob };
        let contents2 = new Uint8Array(await blob.arrayBuffer());
        return { ...metadata, contents: contents2 };
      } catch {
        return null;
      }
    }
    return Promise.all(files.map(mountedFile2));
  }
  async function deleteFiles(root, paths) {
    let deleted = !0;
    for (let pathname of paths) {
      removeMetadata(root, pathname);
      let location = { root, path: pathname };
      {
        let { dir: directory, name } = await parentFolder(location, !1);
        await directory.removeEntry(name);
      }
    }
    return { deleted };
  }

  // work/vcmi-wasm/lib/html5/storage-worker/wire.mts
  function document(value) {
    if (!isDocument(value))
      throw new Error("Invalid OPFS worker payload");
    return value;
  }
  function text(value) {
    if (typeof value != "string")
      throw new Error("Expected an OPFS path or request type");
    return value;
  }
  function numeric(value) {
    if (typeof value != "number")
      throw new Error("Expected an OPFS size, offset or mode");
    return value;
  }
  function optionalNumber(value) {
    return typeof value == "number" ? value : void 0;
  }
  function timestamp(value) {
    if (!(value instanceof Date))
      throw new Error("Expected an OPFS timestamp");
    return value;
  }
  function contents(value) {
    if (value == null)
      return null;
    if (value instanceof Int8Array)
      return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    if (!(value instanceof Uint8Array))
      throw new Error("Expected bytes to write to OPFS");
    return value;
  }
  function array(value) {
    if (!Array.isArray(value))
      throw new Error("Expected an OPFS batch");
    return value;
  }
  function readWire(value) {
    let request = isDocument(value) ? value : {}, command = request.type, type = typeof command == "string" ? command : void 0, requestId = optionalNumber(request.requestId), payload = request.payload ?? {};
    return { type, requestId, payload };
  }
  function requestRoot(payload) {
    return text(payload.root);
  }
  function requestLocation(payload) {
    let root = requestRoot(payload), path = text(payload.path);
    return { root, path };
  }
  function readPart(raw) {
    let part = document(raw), path = text(part.path), offset = optionalNumber(part.offset) ?? 0, length = optionalNumber(part.length);
    return { path, offset, length };
  }
  function writePart(raw) {
    let part = document(raw), path = text(part.path), offset = optionalNumber(part.offset) ?? 0, bytes = contents(part.contents), fileSize = optionalNumber(part.fileSize);
    return { path, offset, contents: bytes, fileSize };
  }
  function requestRead(payload) {
    return { root: requestRoot(payload), ...readPart(payload) };
  }
  function requestWrite(payload) {
    let root = requestRoot(payload), date = timestamp(payload.timestamp), mode = numeric(payload.mode), part = writePart(payload);
    return { root, timestamp: date, mode, ...part };
  }
  function readGroup(raw) {
    return array(raw).map(readPart);
  }
  function requestBatchRead(payload) {
    let root = requestRoot(payload), groups = array(payload.groups).map(readGroup);
    return { root, groups };
  }
  function requestBatchWrite(payload) {
    let root = requestRoot(payload), parts = array(payload.parts).map(writePart), date = timestamp(payload.timestamp), mode = numeric(payload.mode);
    return { root, parts, timestamp: date, mode };
  }
  function pathsToDelete(payload) {
    let raw = payload.path;
    return (Array.isArray(raw) ? raw : [raw]).map(text);
  }
  function mountedFile(raw) {
    let query = document(raw), path = text(query.path), lazy = !!query.lazy;
    return { path, lazy };
  }
  function requestMountedFiles(payload) {
    return array(payload.files).map(mountedFile);
  }

  // work/vcmi-wasm/lib/html5/storage-worker/opfs-worker.mts
  function reply(request, result, transfer = []) {
    let { type, requestId } = request;
    self.postMessage({ type, requestId, ok: !0, result }, transfer);
  }
  function replyError(request, failure) {
    let { type, requestId } = request, name = asErrorName(failure), message = asErrorMessage(failure);
    self.postMessage({ type, requestId, ok: !1, error: { name, message } });
  }
  function mountedTransfer(entry) {
    return !entry || !("contents" in entry) ? [] : [entry.contents.buffer];
  }
  async function replyWithRead(request, payload) {
    let location = requestRead(payload), stored = readMetadata(location.root, location.path), result = await readSlice(location), { timestamp: timestamp2, mode } = stored ?? metadataAt(location);
    reply(request, { ...result, timestamp: timestamp2, mode }, [result.contents.buffer]);
  }
  async function replyWithReadBatch(request, payload) {
    let result = await readBatch(requestBatchRead(payload)), transfers = result.contents.map((contents2) => contents2.buffer);
    reply(request, result, transfers);
  }
  async function replyWithMountedFiles(request, payload) {
    let entries = await mountedFiles(
      requestRoot(payload),
      requestMountedFiles(payload)
    ), transfers = entries.flatMap(mountedTransfer);
    reply(request, entries, transfers);
  }
  async function runOperation(request) {
    let { type } = request, payload = document(request.payload);
    switch (type) {
      case "pwrite":
        if (Array.isArray(payload.parts) && payload.parts.length === 0) {
          reply(request, { written: 0 });
          return;
        }
        reply(request, await writeBatch(requestBatchWrite(payload)));
        return;
      case "write": {
        let written = await writeSlice(requestWrite(payload));
        reply(request, { written });
        return;
      }
      case "pread":
        await replyWithReadBatch(request, payload);
        return;
      case "file":
        reply(request, await readAsFile(requestLocation(payload)));
        return;
      case "read":
        await replyWithRead(request, payload);
        return;
      case "unlink": {
        let paths = pathsToDelete(payload);
        reply(request, await deleteFiles(requestRoot(payload), paths));
        return;
      }
      case "mount-files":
        await replyWithMountedFiles(request, payload);
        return;
      case "release-mount":
        releaseMount(requestRoot(payload)), reply(request, {});
        return;
      case "list": {
        let keepHandles = !!payload.retainFileHandles;
        reply(request, await listFiles(requestRoot(payload), keepHandles));
        return;
      }
      case "flush":
        await flushMetadata(requestRoot(payload)), reply(request, { flushed: !0 });
        return;
      default:
        throw new Error("unknown OPFS worker message type: " + type);
    }
  }
  async function processRequest(raw) {
    let request = readWire(raw);
    try {
      await runOperation(request);
    } catch (error) {
      replyError(request, error);
    }
  }
  function onStorageMessage(event) {
    processRequest(event.data).catch(console.error);
  }
  self.onmessage = onStorageMessage;
})();
`;
  const script = new Blob([opfsSyncWorkerSource], {
    type: WORKER_MIME
  });
  const workerUrl = URL.createObjectURL(script);
  const worker = Object.assign(new Worker(workerUrl), { requestId: 0 });
  globalThis.opfsWorker = worker;
  return worker;
}
function callWorker(type, payload, read, transfer = []) {
  const worker = getOpfsWorker();
  const requestId = worker.requestId++;
  return new Promise((resolve, reject) => {
    function receive(event) {
      const reply = event.data;
      if (!isDocument(reply) || reply["requestId"] !== requestId) {
        return;
      }
      worker.removeEventListener("message", receive);
      if (!reply["ok"]) {
        const failure = reply["error"];
        const error = new Error(asErrorMessage(failure));
        error.name = asErrorName(failure);
        reject(error);
        return;
      }
      try {
        resolve(read(reply["result"]));
      } catch (error) {
        reject(error);
      }
    }
    worker.addEventListener("message", receive);
    worker.postMessage({ type, payload, requestId }, transfer);
  });
}
function opfsRead(root, path, offset, length) {
  return callWorker("read", { root, path, offset, length }, readOpfsResult);
}
function opfsWrite(root, path, offset, contents, fileSize) {
  const timestamp = /* @__PURE__ */ new Date();
  const payload = {
    root,
    path,
    offset,
    contents,
    fileSize,
    timestamp,
    mode: FILE_PERMISSIONS
  };
  return callWorker("write", payload, readWrittenCount, [contents.buffer]);
}
function writeBuffers(part) {
  return part.contents ? [part.contents.buffer] : [];
}
function opfsWriteParts(root, parts) {
  const timestamp = /* @__PURE__ */ new Date();
  const payload = { root, parts, timestamp, mode: FILE_PERMISSIONS };
  const transfer = parts.flatMap(writeBuffers);
  return callWorker("pwrite", payload, readWrittenCount, transfer);
}
function opfsReadParts(root, groups) {
  return callWorker("pread", { root, groups }, readOpfsParts);
}
function opfsList(root) {
  return callWorker("list", { root }, readEntryListing);
}
function opfsUnlink(root, path) {
  return callWorker("unlink", { root, path }, readDeleteReply);
}
function opfsFlush(root) {
  return callWorker("flush", { root }, readFlushReply);
}
export {
  opfsFlush,
  opfsList,
  opfsRead,
  opfsReadParts,
  opfsUnlink,
  opfsWrite,
  opfsWriteParts
};
