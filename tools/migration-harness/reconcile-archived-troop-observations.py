import hashlib
import itertools
import json
import struct
import sys
import zipfile
from pathlib import Path, PurePosixPath

VIEWPORTS = {
    'phone': [(320, 568), (360, 640), (430, 932), (568, 280), (716, 279), (844, 390)],
    'tablet': [(820, 1180), (1180, 820)],
}
ENGINES = ['chromium', 'webkit']
LANGUAGES = ['fr', 'en']
RUN_ID = 50638115226
HEAD = 'e04a46e8b5d590566922052f26256538948a45c0'
REFERENCE = '306805638d4ee0fcfe2ab24f0b46d51b16747c75'

def hash_bytes(data):
    return hashlib.sha256(data).hexdigest()

def validate_png(data, width, height):
    assert data.startswith(b'\x89PNG\r\n\x1a\n') and data[12:16] == b'IHDR'
    assert struct.unpack_from('>II', data, 16) == (width, height)
    return hash_bytes(data)

def validate_archive(archive):
    names = archive.namelist()
    assert len(set(names)) == len(names)
    for name in names:
        path = PurePosixPath(name)
        assert not path.is_absolute() and '..' not in path.parts and '\\' not in name
        assert archive.getinfo(name).file_size <= 16 * 1024 * 1024, name

def capture_reports(archive, prefix, cases):
    observations = {}
    for layout, sizes in VIEWPORTS.items():
        for (width, height), language in itertools.product(sizes, LANGUAGES):
            name = f'{prefix}actual/{layout}-{width}-{language}-after.json'
            report_bytes = archive.read(name)
            report = json.loads(report_bytes)
            assert report['before'] is False
            grid = set(itertools.product(ENGINES, cases))
            present = []
            for item in report['samples']:
                key = item['engine'], item['case']
                assert item['language'] == language
                assert item['viewport'] == {'width': width, 'height': height}
                assert item['failures'] == [], (name, key)
                present.append(key)
                observations[(*key, language, width)] = hash_bytes(report_bytes)
            assert set(present) == grid and len(present) == len(grid), name
    return observations

def reconcile(archive, prefix, catalogue, cases):
    validate_archive(archive)
    raw = archive.read(f'{prefix}comparison.json')
    report = json.loads(raw)
    assert report['failures'] == []
    actual_sha = archive.read(f'{prefix}actual/baseline-sha.txt').decode().strip()
    assert actual_sha == HEAD
    results = {row['file']: row for row in report['results']}
    observations = capture_reports(archive, prefix, cases)
    files = []
    sizes = dict(size for viewports in VIEWPORTS.values() for size in viewports)
    for engine, case, language, width in itertools.product(ENGINES, cases, LANGUAGES, sizes):
        file = f'matrix-after-{engine}-{case}-{language}-{width}.png'
        expected = archive.read(f'{prefix}expected/{file}')
        actual = archive.read(f'{prefix}actual/{file}')
        height = sizes[width]
        assert results.pop(file)['changedPixels'] == 0, file
        files.append({
            'browser': engine,
            'case': case,
            'locale': language,
            'viewport': {'width': width, 'height': height},
            'expected_sha256': validate_png(expected, width, height),
            'actual_sha256': validate_png(actual, width, height),
            'candidate_observation_sha256': observations[(engine, case, language, width)],
            'changed_pixels': 0,
        })
    assert not results and len(files) == len(report['results'])
    assert len(files) == len(observations)
    return {'catalogue_entry': catalogue, 'comparison_sha256': hash_bytes(raw), 'samples': files}

def main(artifact_root, output):
    with (
        zipfile.ZipFile(artifact_root / 'spellbook.zip') as spellbook,
        zipfile.ZipFile(artifact_root / 'trade-battle.zip') as trade_battle,
    ):
        bundles = [
            reconcile(spellbook, '', 'spellbook', [
                'spellbook-unavailable', 'spellbook-missing-icon', 'spellbook-reuse-confirmed',
            ]),
            reconcile(trade_battle, 'market/', 'marketplace', [
                'market-shortage', 'market-pending', 'market-confirmed', 'market-unconfirmed',
            ]),
            reconcile(trade_battle, 'battle/', 'battle-result', [
                'battle-result-defeat', 'battle-result-no-losses',
            ]),
        ]
    proof = {
        'source_run': RUN_ID, 'source_job': 156252084701, 'candidate_sha': HEAD,
        'baseline_sha': REFERENCE, 'gate_closed': False,
        'scope': 'Archived screenshot pairs and existing candidate interaction reports',
        'suites': bundles,
    }
    output.write_text(json.dumps(proof, indent=2) + '\n')

if __name__ == '__main__':
    main(*(Path(argument) for argument in sys.argv[1:]))
