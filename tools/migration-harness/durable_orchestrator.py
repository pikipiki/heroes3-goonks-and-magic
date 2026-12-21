"""Durable, bounded execution of a trusted plan DAG.

No model output can select adapters or declare success. The host supplies a
trusted manifest builder, worker and independent proof verifier. CAS storage
must be shared by all controllers; never recreate a lost checkpoint.
"""
from concurrent.futures import ThreadPoolExecutor, as_completed
import json
import sqlite3
from pathlib import Path
from plan_engine import digest, validate, schedule, PlanRejected


def require(ok, message):
    if not ok:
        raise PlanRejected(message)


class SQLiteCheckpoint:
    """Single durable filesystem only, not a distributed GitHub store."""
    def __init__(self, path):
        self.path = Path(path)
        require(self.path.is_file() and not self.path.is_symlink(), 'existing checkpoint required')

    @classmethod
    def provision(cls, path, profile, revision):
        import os
        validate(profile)
        schedule(profile, revision, {})
        fd = os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
        os.close(fd)
        with sqlite3.connect(path) as con:
            con.execute('PRAGMA synchronous=FULL')
            con.execute('CREATE TABLE checkpoint (seq INTEGER PRIMARY KEY, body TEXT NOT NULL, hash TEXT NOT NULL)')
            state = {'revision': revision, 'profile': digest(profile), 'wave': 0, 'entries': {}}
            con.execute('INSERT INTO checkpoint VALUES (0, ?, ?)', (json.dumps(state, sort_keys=True), digest(state)))
        return cls(path)

    def _connect(self):
        require(self.path.is_file() and not self.path.is_symlink(), 'checkpoint lost')
        con = sqlite3.connect(self.path.resolve().as_uri()+'?mode=rw', uri=True, timeout=5)
        con.execute('PRAGMA synchronous=FULL')
        return con

    @staticmethod
    def _read(con):
        row = con.execute('SELECT seq,body,hash FROM checkpoint ORDER BY seq DESC LIMIT 1').fetchone()
        require(row is not None, 'checkpoint missing')
        state = json.loads(row[1]); require(digest(state)==row[2], 'checkpoint integrity failure')
        return row[0], state

    def read(self):
        with self._connect() as con:
            return self._read(con)

    def cas(self, expected, state):
        with self._connect() as con:
            con.execute('BEGIN IMMEDIATE')
            seq, old = self._read(con)
            if seq != expected:
                return False
            require(state['revision']==old['revision'] and state['profile']==old['profile'], 'identity changed')
            con.execute('INSERT INTO checkpoint VALUES (?, ?, ?)', (seq+1,json.dumps(state,sort_keys=True),digest(state)))
            return True


def run(profile, revision, store, *, builders, workers, authenticate, recover,
        emit=lambda event: None, max_workers=4, max_waves=30):
    """Automatically start independent tasks, then reschedule after proofs.

    builders are deterministic, trusted, read-only and dynamically build a
    manifest from current authenticated dependencies. workers receive a stable
    intent ID and must use durable provider claims before any paid operation.
    authenticate must verify actual independent evidence for that intent, not
    merely trust an asserted hash. recover may only retrieve existing evidence
    for an interrupted intent; it must never dispatch anything. None = unknown.
    """
    tasks = validate(profile); profile_hash = digest(profile)
    require(type(max_waves) is int and 1 <= max_waves <= 100, 'invalid wave limit')
    require(type(max_workers) is int and 1 <= max_workers <= 4, 'invalid concurrency')
    available = set(builders) & set(workers)

    def read():
        seq, state = store.read()
        require(state['revision']==revision and state['profile']==profile_hash, 'stale checkpoint')
        require(set(state['entries']) <= set(tasks), 'unknown checkpoint task')
        return seq,state

    def finish(ident, intent, report):
        proof = authenticate(intent, report)
        require(type(proof) is dict and proof.get('revision')==revision and proof.get('profile')==profile_hash, 'stale proof')
        schedule(profile,revision,{ident:proof})  # strict schema/hash validation
        while True:
            seq,state=read(); entry=state['entries'][ident]
            require(entry['intent']==intent, 'intent mismatch')
            if 'proof' in entry:
                require(entry['proof']==proof, 'conflicting proof'); return
            entry['proof']=proof
            if store.cas(seq,state):
                emit({'event':'proof','task':ident,'status':proof['status'],'intent':intent['id']}); return

    while True:
        seq,state=read()
        pending = {i:e for i,e in state['entries'].items() if 'proof' not in e}
        if pending:
            # Never rerun an ambiguous paid operation. A previous task may still
            # be running; its verified result can be recovered later.
            for ident,entry in pending.items():
                report=recover(entry['intent'])
                if report is not None:
                    finish(ident,entry['intent'],report)
            seq,state=read()
            if any('proof' not in e for e in state['entries'].values()):
                emit({'event':'blocked','reason':'unresolved_intents'}); return 'unresolved_intents'
        evidence={i:e['proof'] for i,e in state['entries'].items()}
        plan=schedule(profile,revision,evidence,adapters=available,max_workers=max_workers)
        emit({'event':'schedule','wave':state['wave'],'ready':plan['ready'],'qualified':plan['qualified'],'blocked':plan['blocked']})
        if plan['complete']: return 'complete'
        if not plan['ready']: return 'blocked'
        if state['wave'] >= max_waves: return 'wave_limit'
        intents={}
        for ident in plan['ready']:
            task=tasks[ident]; deps={i:evidence[i] for i in task['needs']}
            manifest=builders[task['adapter']](task,revision,profile_hash,deps)
            require(type(manifest) is dict and manifest.get('revision')==revision and manifest.get('profile')==profile_hash, 'unbound manifest')
            body={'task':ident,'revision':revision,'profile':profile_hash,'dependencies':deps,'manifest':manifest}
            intents[ident]={**body,'id':digest(body)}
            require(ident not in state['entries'], 'task already claimed')
            state['entries'][ident]={'intent':intents[ident]}
        state['wave']+=1
        if not store.cas(seq,state): continue  # another controller owns the wave
        emit({'event':'wave_claimed','wave':state['wave'],'tasks':list(intents)})
        failed=False
        with ThreadPoolExecutor(max_workers=max_workers) as pool:
            futures={pool.submit(workers[tasks[i]['adapter']],intent):i for i,intent in intents.items()}
            for f in as_completed(futures):
                ident=futures[f]
                try:
                    finish(ident,intents[ident],f.result())
                except Exception:
                    # No exception text or candidate bytes in progress; may contain secrets.
                    emit({'event':'unresolved','task':ident,'intent':intents[ident]['id']}); failed=True
        if failed: return 'unresolved_intents'
