(() => {
  // work/vcmi-wasm/lib/html5/libopfs-entries.mts
  var OPFS_ENTRIES = {
    getLocalSet: (mount, callback) => {
      var entries = {};
      function isRealDir(p) {
        return p !== "." && p !== "..";
      }
      function toAbsolute(root) {
        return (p) => PATH.join2(root, p);
      }
      var check = FS.readdir(mount.mountpoint).filter(isRealDir).map(toAbsolute(mount.mountpoint));
      while (check.length) {
        const path = OPFS.required(check.pop());
        var stat;
        try {
          stat = FS.stat(path);
        } catch (e) {
          return callback(e);
        }
        if (FS.isDir(stat.mode)) {
          check.push(...FS.readdir(path).filter(isRealDir).map(toAbsolute(path)));
        }
        entries[path] = { timestamp: stat.mtime };
      }
      return callback(null, { type: "local", entries });
    },
    getRemoteSet: (mount, callback) => {
      OPFS.callWorker("list", { root: mount.opts.root }, (err, entries) => {
        if (err) return callback(err);
        const normalized = {};
        for (const [path, entry] of Object.entries(OPFS.fileEntries(entries))) {
          if (mount.opts.folder) {
            if (path.startsWith(mount.opts.folder)) {
              normalized[mount.mountpoint + path.substring(mount.opts.folder.length)] = { ...entry, path };
            }
          } else {
            normalized[mount.mountpoint + path.substring(mount.opts.root.length)] = { ...entry, path };
          }
        }
        callback(err, { type: "remote", entries: normalized });
      });
    },
    loadLocalEntry: (path, callback) => {
      var stat, node;
      try {
        var lookup = FS.lookupPath(path);
        node = lookup.node;
        stat = FS.stat(path);
      } catch (e) {
        return callback(e);
      }
      if (FS.isDir(stat.mode)) {
        return callback(null, { timestamp: stat.mtime, mode: stat.mode });
      } else if (FS.isFile(stat.mode)) {
        node.goonkMaterialize?.();
        node.contents = MEMFS.getFileDataAsTypedArray(node);
        return callback(null, {
          timestamp: stat.mtime,
          mode: stat.mode,
          contents: node.contents
        });
      } else {
        return callback(new Error("node type not supported"));
      }
    },
    storeLocalEntry: (path, entry, callback) => {
      try {
        if (FS.isDir(entry["mode"])) {
          FS.mkdirTree(path, entry["mode"]);
        } else if (FS.isFile(entry["mode"])) {
          if (entry.blob) Module.installLazyAsset(path, entry);
          else
            FS.writeFile(path, OPFS.required(entry.contents), {
              canOwn: true
            });
        } else {
          return callback(new Error("node type not supported"));
        }
        FS.chmod(path, entry["mode"]);
        FS.utime(path, entry["timestamp"], entry["timestamp"]);
      } catch (e) {
        return callback(e);
      }
      callback(null);
    },
    removeLocalEntry: (path, callback) => {
      try {
        var stat = FS.stat(path);
        if (FS.isDir(stat.mode)) {
          FS.rmdir(path);
        } else if (FS.isFile(stat.mode)) {
          FS.unlink(path);
        }
      } catch (e) {
        return callback(e);
      }
      callback(null);
    },
    loadRemoteEntry: (mount, path, callback) => {
      if (path.startsWith(mount.opts.root)) {
        OPFS.callWorker(
          Module.isLazyAsset?.(path) ? "file" : "read",
          {
            root: mount.opts.root,
            path: path.substring(mount.opts.root.length)
          },
          (error, result) => {
            if (error) return callback(error);
            callback(null, OPFS.fileEntry(result));
          }
        );
      } else {
        callback(new Error("path is not in the mount point"));
      }
    },
    storeRemoteEntry: (mount, path, entry, callback) => {
      if (path.startsWith(mount.opts.root)) {
        OPFS.callWorker(
          "write",
          {
            root: mount.opts.root,
            path: path.substring(mount.opts.root.length),
            contents: entry.contents,
            timestamp: entry.timestamp,
            mode: entry.mode,
            offset: 0,
            fileSize: entry.contents ? entry.contents.length : void 0
          },
          callback
        );
      } else {
        callback(new Error("path is not in the mount point"));
      }
    },
    removeRemoteEntry: (mount, path, callback) => {
      if (path.startsWith(mount.opts.root)) {
        OPFS.callWorker(
          "unlink",
          {
            root: mount.opts.root,
            path: path.substring(mount.opts.root.length)
          },
          callback
        );
      } else {
        callback(new Error("path is not in the mount point"));
      }
    }
  };

  // work/vcmi-wasm/lib/html5/libopfs-mount.mts
  var OPFS_MOUNT = {
    queuePersist: (mount) => {
      function onPersistComplete() {
        if (mount.opfsPersistState === "again")
          startPersist();
        else mount.opfsPersistState = 0;
      }
      function startPersist() {
        mount.opfsPersistState = "opfs";
        OPFS.syncfs(
          mount,
          /*populate:*/
          false,
          onPersistComplete
        );
      }
      if (!mount.opfsPersistState) {
        mount.opfsPersistState = "queued";
        const channel = new MessageChannel();
        channel.port1.onmessage = () => {
          channel.port1.close();
          channel.port2.close();
          startPersist();
        };
        channel.port2.postMessage(null);
      } else if (mount.opfsPersistState === "opfs") {
        mount.opfsPersistState = "again";
      }
    },
    mount: (mount) => {
      if (!mount.opts?.root) {
        console.error(
          "No root provided, root should be the path to the root of OPFS directory (with .emscripten-opfs-stats file)"
        );
        console.error(
          'Uset it like this: FS.mount(OPFS, { root: "..." }, "' + mount.mountpoint + '")'
        );
        throw new Error("No root provided");
      }
      var mnt = MEMFS.mount(mount);
      if (mount?.opts?.autoPersist) {
        mount.opfsPersistState = 0;
        var memfs_node_ops = mnt.node_ops;
        mnt.node_ops = { ...mnt.node_ops };
        mnt.node_ops.mknod = (parent, name, mode, dev) => {
          var node = memfs_node_ops.mknod(parent, name, mode, dev);
          const previousStreamOps = node.stream_ops;
          node.node_ops = mnt.node_ops;
          node.opfs_mount = mnt.mount;
          node.memfs_stream_ops = node.stream_ops;
          node.stream_ops = { ...node.stream_ops };
          node.stream_ops.write = (stream, buffer, offset, length, position, canOwn) => {
            stream.node.isModified = true;
            return previousStreamOps.write(
              stream,
              buffer,
              offset,
              length,
              position,
              canOwn
            );
          };
          node.stream_ops.close = (stream) => {
            var n = stream.node;
            if (n.isModified) {
              OPFS.queuePersist(OPFS.required(n.opfs_mount));
              n.isModified = false;
            }
            return n.memfs_stream_ops?.close?.(stream);
          };
          OPFS.queuePersist(mnt.mount);
          return node;
        };
        mnt.node_ops.rmdir = (...args) => (OPFS.queuePersist(mnt.mount), memfs_node_ops.rmdir(...args));
        mnt.node_ops.symlink = (...args) => (OPFS.queuePersist(mnt.mount), memfs_node_ops.symlink(...args));
        mnt.node_ops.unlink = (...args) => (OPFS.queuePersist(mnt.mount), memfs_node_ops.unlink(...args));
        mnt.node_ops.rename = (...args) => (OPFS.queuePersist(mnt.mount), memfs_node_ops.rename(...args));
      }
      OPFS.syncfsQueue.set(mount.mountpoint, { active: false, delayed: [] });
      return mnt;
    },
    syncFsIgnore: null,
    syncFsOnProgress: null,
    syncfs: (mount, populate, callback) => {
      const queue = OPFS.required(OPFS.syncfsQueue.get(mount.mountpoint));
      if (queue.active) {
        queue.delayed.push({ populate, callback });
        return;
      }
      const finish = (error) => {
        queue.active = false;
        callback(error);
        if (!queue.active && queue.delayed.length > 0) {
          const { populate: populate2, callback: callback2 } = OPFS.required(queue.delayed.shift());
          OPFS.syncfs(mount, populate2, callback2);
        }
      };
      queue.active = true;
      OPFS.getLocalSet(mount, (error, local) => {
        if (error) return finish(error);
        OPFS.getRemoteSet(mount, (error2, remote) => {
          if (error2) return finish(error2);
          const src = OPFS.required(populate ? remote : local);
          const dst = OPFS.required(populate ? local : remote);
          OPFS.reconcile(mount, src, dst, finish);
        });
      });
    },
    quit: () => {
    }
  };

  // work/vcmi-wasm/lib/html5/libopfs-reconcile.mts
  var OPFS_RECONCILIATION = {
    changeSet: (source, destination) => {
      const create = [];
      const remove = [];
      for (const [pathname, entry] of Object.entries(source.entries)) {
        const current = destination.entries[pathname];
        if (!current || entry.timestamp.getTime() !== current.timestamp.getTime()) {
          create.push(pathname);
        }
      }
      for (const pathname of Object.keys(destination.entries)) {
        if (!source.entries[pathname]) {
          remove.push(pathname);
        }
      }
      return { create, remove };
    },
    createEntry: (mount, source, destination, pathname) => new Promise((resolve, reject) => {
      function finish(error) {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      }
      if (destination === "local") {
        const entry = OPFS.required(source.entries[pathname]);
        if (entry.isDir) {
          OPFS.storeLocalEntry(pathname, OPFS.fileEntry(entry), finish);
        } else {
          OPFS.loadRemoteEntry(
            mount,
            OPFS.required(entry.path),
            (error, remote) => {
              if (error) {
                reject(error);
              } else {
                OPFS.storeLocalEntry(pathname, OPFS.required(remote), finish);
              }
            }
          );
        }
        return;
      }
      const root = mount.opts.root;
      const target = pathname.startsWith(root) ? pathname : root + pathname;
      OPFS.loadLocalEntry(pathname, (error, local) => {
        if (error) {
          reject(error);
        } else {
          OPFS.storeRemoteEntry(mount, target, OPFS.required(local), finish);
        }
      });
    }),
    removeEntry: (mount, destination, pathname) => new Promise((resolve, reject) => {
      function finish(error) {
        if (error) {
          reject(error);
        } else {
          resolve();
        }
      }
      if (destination === "local") {
        OPFS.removeLocalEntry(pathname, finish);
        return;
      }
      const { root, folder } = mount.opts;
      if (root + pathname === folder) {
        resolve();
        return;
      }
      const target = pathname.startsWith(root) ? pathname : root + pathname;
      OPFS.removeRemoteEntry(mount, target, finish);
    }),
    runReconciliation: async (mount, source, destination, changes) => {
      const { create, remove } = changes;
      const { type } = destination;
      let reportedProgress = 0;
      let created = 0;
      let delayed = [];
      create.sort();
      OPFS.syncFsOnProgress?.(0, type, null);
      function updateProgress(pathname) {
        created += 1;
        const progress = Math.round(created * 100 / create.length);
        if (progress > reportedProgress) {
          reportedProgress = progress;
          OPFS.syncFsOnProgress?.(reportedProgress, type, pathname);
        }
      }
      function flushDelayed() {
        const pending = Promise.all(delayed);
        delayed = [];
        return pending;
      }
      for (const pathname of create) {
        const directory = source.entries[pathname]?.isDir || destination.entries[pathname]?.isDir;
        if (!directory && OPFS.syncFsIgnore?.(type, "create", pathname)) {
          continue;
        }
        const task = OPFS.createEntry(mount, source, type, pathname);
        delayed.push(task.then(() => updateProgress(pathname)));
        if (delayed.length > 64) {
          await flushDelayed();
        }
      }
      await flushDelayed();
      for (const pathname of remove.sort().reverse()) {
        if (!OPFS.syncFsIgnore?.(type, "remove", pathname)) {
          delayed.push(OPFS.removeEntry(mount, type, pathname));
        }
      }
      await flushDelayed();
      if (type === "remote") {
        await new Promise((resolve, reject) => {
          OPFS.callWorker("flush", { root: mount.opts.root }, (error) => {
            if (error) {
              reject(error);
            } else {
              resolve();
            }
          });
        });
      }
    },
    reconcile: (mount, source, destination, callback) => {
      const changes = OPFS.changeSet(source, destination);
      if (changes.create.length === 0 && changes.remove.length === 0) {
        callback(null);
        return;
      }
      void OPFS.runReconciliation(mount, source, destination, changes).then(
        () => callback(null),
        (error) => {
          console.error("reconcile error", error);
          callback(error);
        }
      );
    }
  };

  // work/vcmi-wasm/lib/html5/libopfs-upload.mts
  var OPFS_UPLOAD = {
    initOPFS: (mode, root) => {
      if (!mode) {
        console.log(
          "No mode (directory, files, zip) provided, skipping OPFS initialization"
        );
        return;
      }
      if (!root) {
        console.log("No root provided, skipping OPFS initialization");
        return;
      }
      const input = document.createElement("input");
      input.type = "file";
      input.webkitdirectory = mode === "directory";
      input.multiple = mode !== "zip";
      if (mode === "zip") {
        input.accept = ".zip";
      }
      input.onchange = async function(event) {
        try {
          const directory = root;
          const list = await OPFS.opfsList(directory);
          console.log("== Directory list", root);
          for (const [path, entry] of Object.entries(list)) {
            console.log(
              "== Path",
              path,
              "size",
              entry.length ? (entry.length / 1024 / 1024).toFixed(2) + " MB" : "??? MB"
            );
          }
          const target = event.target;
          const selected = target && "files" in target ? target.files : null;
          let picked = [];
          if (selected instanceof FileList) {
            picked = Array.from(selected);
          } else if (Array.isArray(selected)) {
            picked = selected;
          }
          const inFiles = picked.filter((file) => file instanceof File);
          const matched = [];
          if (mode === "zip") {
            if (inFiles.length != 1) {
              throw new Error("Only one file is allowed when uploading a ZIP");
            }
            const entries = (await unzipRaw(new BufferedBlobReader(OPFS.required(inFiles[0])))).entries;
            for (const entry of entries) {
              if (!entry.isDirectory) {
                matched.push({
                  arrayBuffer: () => {
                    return entry.arrayBuffer();
                  },
                  targetPath: entry.name,
                  size: entry.size
                });
              }
            }
          } else {
            for (const file of inFiles) {
              const path = file.webkitRelativePath.length > 0 ? file.webkitRelativePath : file.name;
              matched.push({
                arrayBuffer: file.arrayBuffer.bind(file),
                targetPath: path.startsWith(directory) ? path.substring(directory.length) : path,
                size: file.size
              });
            }
          }
          let reportedProgress = 0;
          const total = matched.length;
          if (total > 0) {
            console.log("Uploading files");
            let size = 0;
            const totalSize = matched.reduce((sum, file) => sum + file.size, 0);
            const totalSizeStr = (totalSize / 1024 / 1024).toFixed(2) + " MB";
            for (let i = 0; i < total; i++) {
              const { arrayBuffer, targetPath } = OPFS.required(matched[i]);
              const data = new Uint8Array(await arrayBuffer());
              await OPFS.opfsWrite(directory, targetPath, 0, data, data.length);
              size += data.length;
              const sizeStr = (size / 1024 / 1024).toFixed(2) + " MB";
              let progress = Math.round(size * 100 / totalSize);
              if (progress > reportedProgress) {
                reportedProgress = progress;
                console.log(
                  "Uploading file",
                  targetPath,
                  "size",
                  sizeStr,
                  "total size",
                  totalSizeStr,
                  "progress",
                  reportedProgress + "%"
                );
              }
            }
          }
          await OPFS.opfsFlush(directory);
          console.log("Well done...");
        } catch (error) {
          console.error("Error uploading files", error);
        }
      };
      input.click();
    }
  };

  // work/vcmi-wasm/lib/html5/libopfs-worker-api.mts
  var OPFS_WORKER_API = {
    required: (value) => {
      if (value === void 0 || value === null) {
        throw new Error("OPFS operation is missing a required entry");
      }
      return value;
    },
    isPacket: (value) => {
      return typeof value === "object" && value !== null;
    },
    fileEntry: (value) => {
      if (!OPFS.isPacket(value)) {
        throw new Error("Invalid OPFS file reply");
      }
      const { timestamp, mode, contents, blob, isDir, length, path } = value;
      if (!(timestamp instanceof Date) || typeof mode !== "number") {
        throw new Error("Invalid OPFS metadata");
      }
      return {
        timestamp,
        mode,
        ...contents instanceof Uint8Array ? { contents } : {},
        ...blob instanceof Blob ? { blob } : {},
        ...typeof isDir === "boolean" ? { isDir } : {},
        ...typeof length === "number" ? { length } : {},
        ...typeof path === "string" ? { path } : {}
      };
    },
    fileEntries: (value) => {
      if (!OPFS.isPacket(value)) {
        throw new Error("Invalid OPFS listing");
      }
      const entries = {};
      for (const [pathname, entry] of Object.entries(value)) {
        entries[pathname] = OPFS.fileEntry(entry);
      }
      return entries;
    },
    syncfsQueue: /* @__PURE__ */ new Map(),
    getWorker: () => {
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
  var DIRECTORY_PERMISSIONS = 16877, FILE_TYPE_BITS2 = 61440, FILE_TYPE = 32768;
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
    let { dir: directory, meta } = await getRootDirectory(root, !0), handles = null, entries = {}, scan = { root, meta, entries, handles, changed: !1 };
    await listDirectory(scan, directory, "");
    for (let pathname of Object.keys(meta.nodes)) {
      let metadata = readMetadata(root, pathname), entryKey = root + "/" + pathname;
      metadata?.isDir && !entries[entryKey] && (entries[entryKey] = { ...metadata, length: 0 });
    }
    return scan.changed && await flushMetadata(root), entries;
  }
  async function deleteFiles(root, paths) {
    let deleted = !0;
    for (let pathname of paths) {
      removeMetadata(root, pathname);
      let location = { root, path: pathname };
      try {
        let { dir: directory, name } = await parentFolder(location, !1);
        await directory.removeEntry(name, { recursive: !0 });
      } catch (error) {
        asErrorName(error) !== "NotFoundError" && (deleted = !1);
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

  // work/vcmi-wasm/lib/html5/storage-worker/opfs-worker.mts
  function reply(request, result, transfer = []) {
    let { type, requestId } = request;
    self.postMessage({ type, requestId, ok: !0, result }, transfer);
  }
  function replyError(request, failure) {
    let { type, requestId } = request, name = asErrorName(failure), message = asErrorMessage(failure);
    self.postMessage({ type, requestId, ok: !1, error: { name, message } });
  }
  async function replyWithRead(request, payload) {
    let location = requestRead(payload), stored = readMetadata(location.root, location.path), result = await readSlice(location), { timestamp: timestamp2, mode } = stored ?? metadataAt(location);
    reply(request, { ...result, timestamp: timestamp2, mode }, [result.contents.buffer]);
  }
  async function replyWithReadBatch(request, payload) {
    let result = await readBatch(requestBatchRead(payload)), transfers = result.contents.map((contents2) => contents2.buffer);
    reply(request, result, transfers);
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
        throw new Error("unknown OPFS worker message type: " + type);
      case "release-mount":
        throw new Error("unknown OPFS worker message type: " + type);
      case "list": {
        reply(request, await listFiles(requestRoot(payload), !1));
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
      OPFS.opfsSyncWorkerUrl = URL.createObjectURL(
        new Blob([opfsSyncWorkerSource], { type: "text/javascript" })
      );
      const worker = Object.assign(new Worker(OPFS.opfsSyncWorkerUrl), {
        requestId: 0
      });
      globalThis.opfsWorker = worker;
      return worker;
    },
    callWorker: (type, payload, callback) => {
      const worker = OPFS.getWorker();
      const selfId = worker.requestId++;
      const handler = (event) => {
        const message = event.data;
        if (!OPFS.isPacket(message) || message["requestId"] !== selfId) {
          return;
        }
        worker.removeEventListener("message", handler);
        if (message["ok"]) {
          callback(null, message["result"]);
          return;
        }
        const failure = message["error"];
        const detail = OPFS.isPacket(failure) ? failure["message"] : void 0;
        callback(new Error(typeof detail === "string" ? detail : void 0));
      };
      worker.addEventListener("message", handler);
      worker.postMessage({ type, payload, requestId: selfId });
    },
    opfsDirectoryCache: /* @__PURE__ */ new Map(),
    opfsRead: (root, path, offset, length) => {
      return new Promise((resolve, reject) => {
        OPFS.callWorker("read", { root, path, offset, length }, (err, result) => {
          if (err) {
            reject(err);
          } else {
            resolve(result);
          }
        });
      });
    },
    opfsWrite: async (root, path, offset, contents, fileSize) => {
      let cache = OPFS.opfsDirectoryCache.get(root);
      if (!cache) {
        cache = /* @__PURE__ */ new Set();
        OPFS.opfsDirectoryCache.set(root, cache);
      }
      const dirname = path.substring(0, path.lastIndexOf("/"));
      if (dirname.length > 0 && !cache.has(dirname)) {
        await new Promise((resolve, reject) => {
          OPFS.callWorker(
            "write",
            {
              root,
              path: dirname,
              offset,
              timestamp: /* @__PURE__ */ new Date(),
              mode: 16877
            },
            (err, result) => {
              if (err) {
                reject(err);
              } else {
                resolve(result);
              }
            }
          );
        });
        cache.add(dirname);
      }
      return new Promise((resolve, reject) => {
        OPFS.callWorker(
          "write",
          {
            root,
            path,
            offset,
            contents,
            fileSize,
            timestamp: /* @__PURE__ */ new Date(),
            mode: 33206
          },
          (err, result) => {
            if (err) {
              reject(err);
            } else {
              resolve(result);
            }
          }
        );
      });
    },
    opfsList: (root) => {
      return new Promise((resolve, reject) => {
        OPFS.callWorker("list", { root }, (err, result) => {
          if (err) {
            reject(err);
          } else {
            resolve(OPFS.fileEntries(result));
          }
        });
      });
    },
    opfsUnlink: (root, path) => {
      return new Promise((resolve, reject) => {
        OPFS.callWorker("unlink", { root, path }, (err, result) => {
          if (err) {
            reject(err);
          } else {
            resolve(result);
          }
        });
      });
    },
    opfsFlush: (root) => {
      return new Promise((resolve, reject) => {
        OPFS.callWorker("flush", { root }, (err, result) => {
          if (err) {
            reject(err);
          } else {
            resolve(result);
          }
        });
      });
    }
  };

  // work/vcmi-wasm/lib/html5/libopfs.mts
  /**
   * @license
   * Copyright 2023 The Emscripten Authors
   * SPDX-License-Identifier: MIT
   */
  if (WASMFS) {
    let createBackend = function(_options) {
      return _wasmfs_create_opfs_backend();
    };
    mergeInto(LibraryManager.library, {
      $OPFS__deps: ["wasmfs_create_opfs_backend"],
      $OPFS: { createBackend }
    });
  } else {
    let initializeOpfs = function() {
      addAtExit("OPFS.quit();");
      return "";
    };
    const implementation = {
      ...OPFS_WORKER_API,
      ...OPFS_MOUNT,
      ...OPFS_ENTRIES,
      ...OPFS_RECONCILIATION,
      ...OPFS_UPLOAD
    };
    mergeInto(LibraryManager.library, {
      $OPFS__deps: ["$FS", "$MEMFS", "$PATH"],
      $OPFS__postset: initializeOpfs,
      $OPFS: implementation
    });
  }
})();
