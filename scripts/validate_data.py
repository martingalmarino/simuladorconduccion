#!/usr/bin/env python3
"""Check package integrity using only Python's standard library.

This performs semantic checks, not legal review or full JSON Schema validation.
Accepts local banks (schema 1.0.0) and the national add-on (schema 1.1.0).

Question counts are validated against each bank's expectedQuestionCount.
Missing image assets referenced by questions fail for published banks and
warn for draft banks.
"""
from pathlib import Path
import json
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import date

ROOT = Path(__file__).resolve().parents[1]

REQUIRED_SOURCE_IDS = ('ar-anexo-l-decreto-196-2025',)
ALLOWED_BANK_STATUSES = ('published', 'draft')


def valid_date(value):
    try:
        date.fromisoformat(value)
        return True
    except (TypeError, ValueError):
        return False


def read_json(root, relative):
    return json.loads((root / relative).read_text(encoding='utf-8'))


def asset_path(root, asset):
    return (root / 'public' / asset['src'].lstrip('/')).resolve()


def asset_file_missing(root, asset):
    path = asset_path(root, asset)
    public_root = (root / 'public').resolve()
    if not path.is_relative_to(public_root):
        return True
    return not path.is_file()


def validate(root=None):
    """Validate package data under root.

    Returns (errors, warnings, stats_payload).
    """
    root = Path(root) if root is not None else ROOT
    errors = []
    warnings = []

    def check(condition, message):
        if not condition:
            errors.append(message)

    def warn(condition, message):
        if not condition:
            warnings.append(message)

    def report_missing_image(bank_status, message):
        if bank_status == 'draft':
            warnings.append(message)
        else:
            errors.append(message)

    sources_list = read_json(root, 'data/sources.json')
    assets_list = read_json(root, 'data/assets.json')
    config = read_json(root, 'data/site-config.json')
    sources = {s['id']: s for s in sources_list}
    assets = {a['id']: a for a in assets_list}
    check(len(sources) == len(sources_list), 'Duplicate source IDs')
    check(len(assets) == len(assets_list), 'Duplicate asset IDs')

    for required_id in REQUIRED_SOURCE_IDS:
        check(required_id in sources, f'Missing required source: {required_id}')

    for s in sources_list:
        check(s['url'].startswith('https://'), f"Non-HTTPS source: {s['id']}")
        check(valid_date(s['accessedAt']), f"Invalid source date: {s['id']}")

    for a in assets_list:
        check(a['src'].startswith('/images/questions/'), f"Unexpected asset path: {a['id']}")
        path = asset_path(root, a)
        public_root = (root / 'public').resolve()
        check(path.is_relative_to(public_root), f"Asset escapes public directory: {a['id']}")
        check(bool(a['alt'].strip()), f"Missing alt: {a['id']}")
        if path.is_relative_to(public_root) and path.is_file():
            tree = ET.parse(path)
            svg_root = tree.getroot()
            check(svg_root.tag == '{http://www.w3.org/2000/svg}svg', f"Not SVG: {a['id']}")
            check(
                svg_root.get('width') == str(a['width']) and svg_root.get('height') == str(a['height']),
                f"Dimensions disagree: {a['id']}",
            )
            text = path.read_text()
            check('<script' not in text and 'href=' not in text, f"Unexpected active/external SVG content: {a['id']}")

    all_ids = set()
    used_assets = set()
    stats = []
    for j in config['jurisdictions']:
        bank = read_json(root, 'data/' + j['bankId'] + '.json')
        check(bank['bankId'] == j['bankId'], 'Bank ID mismatch')
        schema = bank.get('schemaVersion')
        check(schema in ('1.0.0', '1.1.0'), f"Unknown schema version: {j['bankId']}")
        questions = bank['questions']
        check(len(questions) >= 1, f"Empty bank: {j['bankId']}")

        expected = bank.get('expectedQuestionCount')
        check(
            isinstance(expected, int) and expected >= 1,
            f"Bank missing expectedQuestionCount: {j['bankId']}",
        )
        if isinstance(expected, int) and expected >= 1:
            check(
                len(questions) == expected,
                f"Question count mismatch for {j['bankId']}: expected {expected}, got {len(questions)}",
            )

        status = bank.get('status')
        check(status in ALLOWED_BANK_STATUSES, f"Bank missing or invalid status: {j['bankId']}")
        bank_status = status if status in ALLOWED_BANK_STATUSES else 'published'

        if j['bankId'] == 'argentina-b1':
            check(schema == '1.1.0', 'National bank must use schema 1.1.0')
            check(bank.get('scopeKind') == 'national-framework', 'National bank missing scopeKind')
            check(bool(str(bank.get('scopeNote', '')).strip()), 'National bank missing scopeNote')

        prompts = set()
        positions = Counter()
        for q in questions:
            qid = q['id']
            check(qid not in all_ids, f'Duplicate question ID: {qid}')
            all_ids.add(qid)
            check(q['jurisdictionId'] == j['id'], f'Cross-jurisdiction question: {qid}')
            check(q['licenseClasses'] == ['B1'], f'Unexpected class scope: {qid}')
            normalized = re.sub(r'\s+', ' ', q['prompt'].strip().lower())
            check(normalized not in prompts, f'Duplicate prompt: {qid}')
            prompts.add(normalized)
            options = q['options']
            ids = [o['id'] for o in options]
            texts = [o['text'].strip().lower() for o in options]
            check(
                len(options) >= 2
                and len(set(ids)) == len(options)
                and len(set(texts)) == len(options),
                f'Invalid alternatives: {qid}',
            )
            check(ids.count(q['correctOptionId']) == 1, f'Correct option unresolved: {qid}')
            if q['correctOptionId'] in ids:
                positions[ids.index(q['correctOptionId'])] += 1
            for field in ['prompt', 'explanation', 'topic']:
                check(bool(q[field].strip()), f'Empty {field}: {qid}')
            check(q['authorship'] == 'original-editorial', f'Unexpected authorship: {qid}')
            check(q['contentStatus'] == 'source-checked-draft', f'Unexpected review status: {qid}')
            check(q['humanReviewedAt'] is None and q['humanReviewer'] is None, f'Unverified human review: {qid}')
            check(valid_date(q['sourceCheckedAt']), f'Invalid check date: {qid}')
            check(q['version'] >= 1, f'Invalid version: {qid}')
            check(bool(q['sources']), f'No source: {qid}')
            if schema == '1.1.0':
                check(q.get('scopeKind') == 'national-framework', f'Missing question scopeKind: {qid}')
                check(bool(str(q.get('scopeNote', '')).strip()), f'Missing question scopeNote: {qid}')
            for ref in q['sources']:
                check(ref['sourceId'] in sources, f'Missing source: {qid}')
                check(bool(ref['locator'].strip()), f'Missing source locator: {qid}')
                if ref['sourceId'] in sources:
                    check(sources[ref['sourceId']]['jurisdictionId'] == j['id'], f'Source jurisdiction mismatch: {qid}')
            if q['imageId'] is not None:
                image_id = q['imageId']
                if image_id not in assets:
                    report_missing_image(bank_status, f'Missing image asset for {qid}: {image_id}')
                else:
                    used_assets.add(image_id)
                    if asset_file_missing(root, assets[image_id]):
                        report_missing_image(
                            bank_status,
                            f'Missing image file for {qid}: {image_id} ({assets[image_id]["src"]})',
                        )
        check(
            len(positions) >= 2,
            f'Correct answers concentrated in one position: {j["bankId"]}',
        )
        # PBA: contradicción de fuente + reglas de eliminatorias elaboradas
        if j['bankId'] == 'buenos-aires-b1':
            check(bank_status == 'published', 'PBA bank must be published')
            check(expected == 69, f'PBA expectedQuestionCount must be 69, got {expected}')
            elaborada_elim = [
                q['id']
                for q in questions
                if q.get('origen') == 'elaborada' and q.get('eliminatoria') is True
            ]
            check(
                not elaborada_elim,
                f'PBA elaborada questions cannot be eliminatory: {", ".join(elaborada_elim)}',
            )
            for q in questions:
                contradiccion = q.get('contradiccion_fuente') is True
                if contradiccion:
                    check(
                        q.get('verificado') is False,
                        f'contradiccion_fuente requires verificado=false: {q["id"]}',
                    )
                    check(
                        bool(str(q.get('nota_contradiccion') or '').strip()),
                        f'contradiccion_fuente requires nota_contradiccion: {q["id"]}',
                    )
                    fuentes_c = q.get('fuentes_contradiccion') or []
                    check(
                        isinstance(fuentes_c, list) and len(fuentes_c) >= 1,
                        f'contradiccion_fuente requires fuentes_contradiccion: {q["id"]}',
                    )
                    check(
                        bool(str(q.get('fecha_consulta_contradiccion') or '').strip()),
                        f'contradiccion_fuente requires fecha_consulta_contradiccion: {q["id"]}',
                    )
                elif q.get('contradiccion_fuente') not in (False, None):
                    check(False, f'Invalid contradiccion_fuente on {q["id"]}')

        stats.append({
            'bank': j['bankId'],
            'questions': len(questions),
            'expectedQuestionCount': expected,
            'status': bank_status,
            'illustratedQuestions': sum(q['imageId'] is not None for q in questions),
            'topics': len(set(q['topic'] for q in questions)),
            'schema': schema,
        })

    # PBA exam profile: pool explícito de 10, sin elaboradas, pba-018 excluida
    try:
        exam_profiles = read_json(root, 'data/exam-profiles.json')
    except (OSError, ValueError, json.JSONDecodeError):
        exam_profiles = {}
    pba_profile = next(
        (p for p in exam_profiles.get('profiles', []) if p.get('id') == 'ar-pba-b1'),
        None,
    )
    if pba_profile and pba_profile.get('enabled') is True:
        composition = pba_profile.get('composition') or {}
        pool = composition.get('eliminatoryPool') or []
        expected_pool = [
            'pba-002', 'pba-007', 'pba-019', 'pba-021', 'pba-027',
            'pba-029', 'pba-031', 'pba-033', 'pba-038', 'pba-042',
        ]
        check(pool == expected_pool, f'PBA eliminatoryPool must be exactly the 10 approved IDs, got {pool}')
        check(composition.get('eliminatoryQuota') == 5, 'PBA eliminatoryQuota must be 5')
        excluded_sim = set(composition.get('excludeFromSimulacro') or [])
        check('pba-018' in excluded_sim, 'pba-018 must be in excludeFromSimulacro')
        check(
            any(
                item.get('id') == 'pba-018'
                for item in (composition.get('excludedFromEliminatoryPool') or [])
            ),
            'pba-018 must be listed in excludedFromEliminatoryPool with a reason',
        )
        pba_bank = read_json(root, 'data/buenos-aires-b1.json')
        by_id = {q['id']: q for q in pba_bank['questions']}
        for qid in pool:
            q = by_id.get(qid)
            check(q is not None, f'PBA pool id missing from bank: {qid}')
            if q is not None:
                check(q.get('origen') == 'oficial', f'PBA pool id must be origen oficial: {qid}')
                check(q.get('origen') != 'elaborada', f'PBA pool cannot include elaborada: {qid}')
                check(q.get('contradiccion_fuente') is not True, f'PBA pool cannot include contradiccion_fuente: {qid}')
        for qid in excluded_sim:
            q = by_id.get(qid)
            if q is not None and q.get('contradiccion_fuente') is True:
                check(q.get('verificado') is False, f'Excluded contradiccion question must be unverified: {qid}')
        elim_flags = sum(1 for q in pba_bank['questions'] if q.get('eliminatoria') is True)
        check(elim_flags >= 5, f'PBA bank needs at least 5 eliminatory-flagged questions, got {elim_flags}')

    active_bank_ids = {j['bankId'] for j in config['jurisdictions']}
    for archived in config.get('archivedBanks', []):
        bank_id = archived.get('bankId')
        check(isinstance(bank_id, str) and bank_id, 'archivedBanks entry missing bankId')
        if not isinstance(bank_id, str) or not bank_id:
            continue
        check(bank_id not in active_bank_ids, f'Archived bank still active: {bank_id}')
        bank_path = root / 'data' / f'{bank_id}.json'
        check(bank_path.is_file(), f'Missing archived bank: {bank_id}')
        if not bank_path.is_file():
            continue
        bank = read_json(root, f'data/{bank_id}.json')
        archived_status = bank.get('status') if bank.get('status') in ALLOWED_BANK_STATUSES else 'published'
        for q in bank.get('questions', []):
            image_id = q.get('imageId')
            if image_id is None:
                continue
            if image_id not in assets:
                report_missing_image(
                    archived_status,
                    f'Missing image asset for archived {q.get("id")}: {image_id}',
                )
            else:
                used_assets.add(image_id)
                if asset_file_missing(root, assets[image_id]):
                    report_missing_image(
                        archived_status,
                        f'Missing image file for archived {q.get("id")}: {image_id} ({assets[image_id]["src"]})',
                    )
    # Assets with usageStatus "catalog" may sit unused until a future bank references them.
    catalog_assets = {
        asset_id
        for asset_id, asset in assets.items()
        if asset.get('usageStatus') == 'catalog'
    }
    unreferenced = set(assets) - used_assets
    unexpected_unreferenced = unreferenced - catalog_assets
    check(
        not unexpected_unreferenced,
        'Unreferenced assets: ' + ', '.join(sorted(unexpected_unreferenced)),
    )
    orphan_catalog = catalog_assets & used_assets
    check(
        not orphan_catalog,
        'Catalog assets referenced by questions (drop usageStatus catalog): '
        + ', '.join(sorted(orphan_catalog)),
    )
    if config['officialExamMode']['enabled'] is True:
        try:
            exam_profiles = read_json(root, 'data/exam-profiles.json')
        except (OSError, ValueError, json.JSONDecodeError) as exc:
            check(False, f'Could not read data/exam-profiles.json: {exc}')
            exam_profiles = {}
        usable = [
            profile
            for profile in exam_profiles.get('profiles', [])
            if profile.get('enabled') is not False
            and profile.get('verified') is True
            and isinstance(profile.get('questionCount'), int)
            and isinstance(profile.get('passMark'), int)
            and profile.get('jurisdictionId')
        ]
        check(len(usable) > 0, 'Official mode enabled without verification')
    site_url = config.get('siteUrl')
    check(config['indexableProduction'] is True, 'Production indexing is disabled')
    check(isinstance(site_url, str) and site_url.startswith('https://'), 'siteUrl must be HTTPS')
    if isinstance(site_url, str):
        from urllib.parse import urlparse
        parsed = urlparse(site_url)
        check(parsed.netloc == 'www.practicavial.com.ar', 'Unexpected production host')
        check(parsed.path in ('', '/'), 'siteUrl must not include a path')

    payload = {
        'status': 'PASS' if not errors else 'FAIL',
        'totalQuestions': len(all_ids),
        'assets': len(assets),
        'banks': stats,
        'warnings': warnings,
        'scope': 'Structural and semantic data integrity only; no app, SEO or legal certification.',
    }
    return errors, warnings, payload


def main(root=None):
    errors, warnings, payload = validate(root)
    for message in warnings:
        print('WARNING: ' + message, file=sys.stderr)
    if errors:
        print('\n'.join('ERROR: ' + e for e in errors), file=sys.stderr)
        return 1
    print(json.dumps(payload, ensure_ascii=False, indent=2))
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (KeyError, ValueError, OSError, ET.ParseError) as exc:
        print('ERROR: ' + str(exc), file=sys.stderr)
        sys.exit(1)
