#!/usr/bin/env python3
"""Check package integrity using only Python's standard library.

This performs semantic checks, not legal review or full JSON Schema validation.
Accepts local banks (schema 1.0.0) and the national add-on (schema 1.1.0).
"""
from pathlib import Path
import json
import re
import sys
import xml.etree.ElementTree as ET
from collections import Counter
from datetime import date

ROOT = Path(__file__).resolve().parents[1]
errors = []

def check(condition, message):
    if not condition:
        errors.append(message)

def read(relative):
    return json.loads((ROOT / relative).read_text(encoding='utf-8'))

def valid_date(value):
    try:
        date.fromisoformat(value)
        return True
    except (TypeError, ValueError):
        return False

def main():
    sources_list = read('data/sources.json')
    assets_list = read('data/assets.json')
    config = read('data/site-config.json')
    sources = {s['id']: s for s in sources_list}
    assets = {a['id']: a for a in assets_list}
    check(len(sources) == len(sources_list), 'Duplicate source IDs')
    check(len(assets) == len(assets_list), 'Duplicate asset IDs')
    for s in sources_list:
        check(s['url'].startswith('https://'), f"Non-HTTPS source: {s['id']}")
        check(valid_date(s['accessedAt']), f"Invalid source date: {s['id']}")
    for a in assets_list:
        check(a['src'].startswith('/images/questions/'), f"Unexpected asset path: {a['id']}")
        path = (ROOT / 'public' / a['src'].lstrip('/')).resolve()
        check(path.is_relative_to((ROOT / 'public').resolve()), f"Asset escapes public directory: {a['id']}")
        check(path.is_file(), f"Missing asset: {a['id']}")
        if path.is_file():
            tree = ET.parse(path)
            root = tree.getroot()
            check(root.tag == '{http://www.w3.org/2000/svg}svg', f"Not SVG: {a['id']}")
            check(root.get('width') == str(a['width']) and root.get('height') == str(a['height']), f"Dimensions disagree: {a['id']}")
            text = path.read_text()
            check('<script' not in text and 'href=' not in text, f"Unexpected active/external SVG content: {a['id']}")
        check(bool(a['alt'].strip()), f"Missing alt: {a['id']}")
    all_ids = set()
    used_assets = set()
    stats = []
    for j in config['jurisdictions']:
        bank = read('data/' + j['bankId'] + '.json')
        check(bank['bankId'] == j['bankId'], 'Bank ID mismatch')
        schema = bank.get('schemaVersion')
        check(schema in ('1.0.0', '1.1.0'), f"Unknown schema version: {j['bankId']}")
        questions = bank['questions']
        check(len(questions) >= 1, f"Empty bank: {j['bankId']}")
        if j['bankId'] == 'argentina-b1':
            check(schema == '1.1.0', 'National bank must use schema 1.1.0')
            check(len(questions) == 50, 'National bank needs exactly 50 questions')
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
            check(len(options) == 3 and len(set(ids)) == 3 and len(set(texts)) == 3, f'Invalid alternatives: {qid}')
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
                check(q['imageId'] in assets, f'Unknown image: {qid}')
                used_assets.add(q['imageId'])
        check(len(positions) == 3, f'Correct answers concentrated in one position: {j["bankId"]}')
        stats.append({'bank':j['bankId'],'questions':len(questions),'illustratedQuestions':sum(q['imageId'] is not None for q in questions),'topics':len(set(q['topic'] for q in questions)),'schema':schema})
    active_bank_ids = {j['bankId'] for j in config['jurisdictions']}
    for archived in config.get('archivedBanks', []):
        bank_id = archived.get('bankId')
        check(isinstance(bank_id, str) and bank_id, 'archivedBanks entry missing bankId')
        if not isinstance(bank_id, str) or not bank_id:
            continue
        check(bank_id not in active_bank_ids, f'Archived bank still active: {bank_id}')
        bank_path = ROOT / 'data' / f'{bank_id}.json'
        check(bank_path.is_file(), f'Missing archived bank: {bank_id}')
        if not bank_path.is_file():
            continue
        bank = read(f'data/{bank_id}.json')
        for q in bank.get('questions', []):
            if q.get('imageId') is not None:
                check(q['imageId'] in assets, f'Unknown archived image: {q.get("id")}')
                used_assets.add(q['imageId'])
    check(used_assets == set(assets), 'Unreferenced assets')
    if config['officialExamMode']['enabled'] is True:
        try:
            exam_profiles = read('data/exam-profiles.json')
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
    if errors:
        print('\n'.join('ERROR: '+e for e in errors), file=sys.stderr)
        return 1
    print(json.dumps({'status':'PASS','totalQuestions':len(all_ids),'assets':len(assets),'banks':stats,'scope':'Structural and semantic data integrity only; no app, SEO or legal certification.'},ensure_ascii=False,indent=2))
    return 0

if __name__ == '__main__':
    try:
        sys.exit(main())
    except (KeyError, ValueError, OSError, ET.ParseError) as exc:
        print('ERROR: '+str(exc), file=sys.stderr)
        sys.exit(1)
