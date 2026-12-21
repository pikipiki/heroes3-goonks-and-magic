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
RUN_ID = 50907106465
HEAD = '7a1d74e800e2a60c80e315322e8208df595f8005'
REFERENCE = 'e04a46e8b5d590566922052f26256538948a45c0'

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

def capture_reports(archive, prefix, cases, isolated):
    observations = {}
    groups = [('', [case for case in cases if case not in isolated])]
    if isolated:
        groups.append(('-'+isolated[0], isolated))
    for layout, sizes in VIEWPORTS.items():
        for (width, height), language in itertools.product(sizes, LANGUAGES):
            for suffix, group in groups:
                name = f'{prefix}actual/{layout}-{width}-{language}{suffix}-after.json'
                report_bytes = archive.read(name)
                report = json.loads(report_bytes)
                assert report['before'] is False
                grid = set(itertools.product(ENGINES, group))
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

def reconcile(archive, prefix, catalogue, cases, isolated):
    validate_archive(archive)
    raw = archive.read(f'{prefix}comparison.json')
    report = json.loads(raw)
    assert report['failures'] == []
    actual_sha = archive.read(f'{prefix}actual/baseline-sha.txt').decode().strip()
    assert actual_sha == HEAD
    results = {row['file']: row for row in report['results']}
    observations = capture_reports(archive, prefix, cases, isolated)
    files = []
    sizes = dict(size for viewports in VIEWPORTS.values() for size in viewports)
    for engine, case, language, width in itertools.product(ENGINES, cases, LANGUAGES, sizes):
        file = f'matrix-after-{engine}-{case}-{language}-{width}.png'
        expected = archive.read(f'{prefix}expected/{file}')
        actual = archive.read(f'{prefix}actual/{file}')
        height = sizes[width]
        assert results.pop(file)['changedPixels'] == 0, file
        files.append({
            'catalogue_entry': catalogue[case] if isinstance(catalogue, dict) else catalogue,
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
    return {'comparison_sha256': hash_bytes(raw), 'samples': files}

def named(archive, suite):
    validate_archive(archive)
    raw = archive.read('comparison.json')
    report = json.loads(raw)
    if suite['format'] == 'named-flat':
        rows = report
        field = 'key'
    else:
        assert report['differences'] == []
        rows = report['comparisons']
        field = 'name'
    results = {row[field]: row for row in rows}
    pairs = []
    for browser, locale, (width, height), phase in itertools.product(
        ENGINES, suite['locales'], suite['sizes'], suite['phases']
    ):
        scale = suite.get('scale', 1)
        name = f'{browser}-{locale}-{width}x{height}-{phase}' if locale else f'{browser}-{width}-{phase}'
        assert results.pop(name)['changedPixels'] == 0, name
        pairs.append({
            'catalogue_entry': suite['catalogue'], 'case': phase, 'browser': browser, 'locale': locale,
            'viewport': {'width': width, 'height': height}, 'device_scale_factor': scale, 'changed_pixels': 0,
            'expected_sha256': validate_png(archive.read(name+'-expected.png'), width * scale, height * scale),
            'actual_sha256': validate_png(archive.read(name+'-actual.png'), width * scale, height * scale),
        })
    assert not results and len(pairs) == len(rows)
    return {'comparison_sha256': hash_bytes(raw), 'samples': pairs}

def main(archive_path, policy_path, output):
    policy = json.loads(policy_path.read_bytes())
    assert policy['sourceRun'] == RUN_ID and policy['sourceHead'] == HEAD
    suite = policy['suite']
    with zipfile.ZipFile(archive_path) as archive:
        if suite['format'] == 'matrix':
            report = reconcile(archive, '', suite['catalogue'], suite['cases'], suite.get('isolated', []))
        else:
            report = named(archive, suite)
    proof = {
        'source_run': RUN_ID, 'source_job': policy['sourceJob'], 'candidate_sha': HEAD,
        'baseline_sha': REFERENCE, 'gate_closed': False,
        'scope': 'Archived screenshot pairs acquired from authenticated exact Pages jobs',
        'suites': [report],
    }
    output.write_text(json.dumps(proof, indent=2) + '\n')

if __name__ == '__main__':
    main(*(Path(argument) for argument in sys.argv[1:]))
