#!/usr/bin/env python3
"""Tests for scripts/validate_data.py (stdlib unittest)."""
from __future__ import annotations

import json
import shutil
import tempfile
import unittest
from pathlib import Path

from validate_data import validate

REPO_ROOT = Path(__file__).resolve().parents[1]


def _minimal_question(qid: str, jurisdiction_id: str, *, image_id=None, source_id: str):
    return {
        'id': qid,
        'jurisdictionId': jurisdiction_id,
        'licenseClasses': ['B1'],
        'topic': 'senales',
        'prompt': f'Enunciado único {qid}',
        'options': [
            {'id': f'{qid}-o1', 'text': 'Opción A'},
            {'id': f'{qid}-o2', 'text': 'Opción B'},
            {'id': f'{qid}-o3', 'text': 'Opción C'},
        ],
        'correctOptionId': f'{qid}-o1',
        'explanation': 'Explicación de prueba.',
        'imageId': image_id,
        'sources': [{'sourceId': source_id, 'locator': 'art. 1'}],
        'contentStatus': 'source-checked-draft',
        'sourceCheckedAt': '2026-10-20',
        'humanReviewedAt': None,
        'humanReviewer': None,
        'authorship': 'original-editorial',
        'version': 1,
    }


def _write_json(path: Path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


class ValidateDataTests(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix='validate-data-'))
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        (self.tmp / 'data').mkdir()
        (self.tmp / 'public' / 'images' / 'questions').mkdir(parents=True)
        # Copy a real SVG so dimension checks pass when the file exists.
        src_svg = REPO_ROOT / 'public' / 'images' / 'questions' / 'pare.svg'
        shutil.copy(src_svg, self.tmp / 'public' / 'images' / 'questions' / 'pare.svg')

    def _base_sources(self, include_anexo_l=True):
        sources = [
            {
                'id': 'caba-2148',
                'title': 'Ley 2148',
                'publisher': 'Test',
                'jurisdictionId': 'ar-caba',
                'url': 'https://example.com/caba',
                'type': 'legislation',
                'accessedAt': '2026-10-20',
            }
        ]
        if include_anexo_l:
            sources.append(
                {
                    'id': 'ar-anexo-l-decreto-196-2025',
                    'title': 'Anexo L vigente (Decreto 196/2025)',
                    'publisher': 'InfoLEG',
                    'jurisdictionId': 'ar-nacional',
                    'url': 'https://servicios.infoleg.gob.ar/infolegInternet/anexos/30000-34999/30389/texactdto779-1995-anexoL.htm',
                    'type': 'legislation',
                    'accessedAt': '2026-12-27',
                }
            )
        return sources

    def _site_config(self, bank_id='caba-b1', jurisdiction_id='ar-caba'):
        return {
            'siteName': 'Práctica Vial',
            'locale': 'es-AR',
            'siteUrl': 'https://www.practicavial.com.ar',
            'indexableProduction': True,
            'officialExamMode': {'enabled': False, 'reason': 'test', 'profiles': []},
            'practiceModes': [],
            'jurisdictions': [
                {
                    'id': jurisdiction_id,
                    'label': 'CABA',
                    'slug': 'caba',
                    'bankId': bank_id,
                    'geographicScope': 'CABA',
                    'licenseClasses': ['B1'],
                    'fullSyllabus': False,
                }
            ],
            'plannedClasses': [],
            'upcomingTests': [],
            'notice': 'test',
            'launchReview': {'humanContentReviewComplete': False, 'note': 'test'},
        }

    def _assets(self, *, mode='present'):
        """mode: present | missing | both"""
        present = {
            'id': 'pare',
            'src': '/images/questions/pare.svg',
            'alt': 'Señal PARE.',
            'width': 640,
            'height': 400,
            'origin': 'original-vector',
            'createdAt': '2026-10-20',
            'signFamily': 'R',
            'shape': 'octagon',
            'colors': ['white', 'red'],
        }
        missing = {
            'id': 'faltante',
            'src': '/images/questions/no-existe.svg',
            'alt': 'Imagen ausente.',
            'width': 640,
            'height': 400,
            'origin': 'original-vector',
            'createdAt': '2026-10-20',
            'signFamily': 'R',
            'shape': 'circle',
            'colors': ['white', 'red'],
        }
        if mode == 'missing':
            return [missing]
        if mode == 'both':
            return [present, missing]
        return [present]

    def _write_fixture(
        self,
        *,
        question_count=3,
        expected_count=3,
        status='published',
        image_id='pare',
        include_anexo_l=True,
        assets_mode='present',
        correct_option_spread=True,
    ):
        questions = []
        for i in range(question_count):
            # Spread correct answers across positions when requested.
            qid = f'caba-b1-{i+1:03d}'
            q = _minimal_question(
                qid,
                'ar-caba',
                image_id=image_id if i == 0 else None,
                source_id='caba-2148',
            )
            if correct_option_spread:
                correct_idx = i % 3
                q['correctOptionId'] = q['options'][correct_idx]['id']
            questions.append(q)

        bank = {
            'schemaVersion': '1.0.0',
            'bankId': 'caba-b1',
            'title': 'CABA test',
            'coverage': 'Fixture de prueba',
            'expectedQuestionCount': expected_count,
            'status': status,
            'questions': questions,
        }
        _write_json(self.tmp / 'data' / 'sources.json', self._base_sources(include_anexo_l))
        _write_json(self.tmp / 'data' / 'assets.json', self._assets(mode=assets_mode))
        _write_json(self.tmp / 'data' / 'site-config.json', self._site_config())
        _write_json(self.tmp / 'data' / 'caba-b1.json', bank)

    def test_question_count_matches_expected_config(self):
        self._write_fixture(question_count=3, expected_count=3, status='published')
        errors, warnings, payload = validate(self.tmp)
        self.assertEqual(errors, [])
        self.assertEqual(warnings, [])
        self.assertEqual(payload['banks'][0]['expectedQuestionCount'], 3)

    def test_question_count_mismatch_fails(self):
        self._write_fixture(question_count=2, expected_count=25, status='published')
        errors, _, _ = validate(self.tmp)
        self.assertTrue(
            any('Question count mismatch for caba-b1: expected 25, got 2' in e for e in errors),
            errors,
        )

    def test_missing_anexo_l_source_fails(self):
        self._write_fixture(include_anexo_l=False)
        errors, _, _ = validate(self.tmp)
        self.assertTrue(
            any('Missing required source: ar-anexo-l-decreto-196-2025' in e for e in errors),
            errors,
        )

    def test_missing_image_fails_on_published_bank(self):
        self._write_fixture(
            status='published',
            image_id='faltante',
            assets_mode='missing',
        )
        errors, warnings, _ = validate(self.tmp)
        self.assertTrue(any('Missing image file' in e for e in errors), errors)
        self.assertFalse(any('Missing image file' in w for w in warnings), warnings)

    def test_missing_image_warns_on_draft_bank(self):
        self._write_fixture(
            status='draft',
            image_id='faltante',
            assets_mode='missing',
        )
        errors, warnings, _ = validate(self.tmp)
        self.assertFalse(any('Missing image file' in e for e in errors), errors)
        self.assertTrue(any('Missing image file' in w for w in warnings), warnings)

    def test_unknown_image_id_warns_on_draft_bank(self):
        self._write_fixture(status='draft', image_id='no-registrada')
        # Still need the registered asset to be referenced somehow, or unreferenced fails.
        # First question uses unknown image; add a second illustrated question with real asset.
        bank_path = self.tmp / 'data' / 'caba-b1.json'
        bank = json.loads(bank_path.read_text(encoding='utf-8'))
        bank['questions'][1]['imageId'] = 'pare'
        bank_path.write_text(json.dumps(bank, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        errors, warnings, _ = validate(self.tmp)
        self.assertFalse(any('Missing image asset' in e for e in errors), errors)
        self.assertTrue(any('Missing image asset' in w for w in warnings), warnings)

    def test_catalog_assets_may_be_unreferenced(self):
        self._write_fixture(question_count=3, expected_count=3, status='published')
        assets_path = self.tmp / 'data' / 'assets.json'
        assets = json.loads(assets_path.read_text(encoding='utf-8'))
        catalog_svg = self.tmp / 'public' / 'images' / 'questions' / 'r2-contramano.svg'
        shutil.copy(REPO_ROOT / 'public' / 'images' / 'questions' / 'r2-contramano.svg', catalog_svg)
        assets.append(
            {
                'id': 'r2-contramano',
                'src': '/images/questions/r2-contramano.svg',
                'alt': 'Señal de contramano.',
                'width': 640,
                'height': 400,
                'origin': 'original-vector',
                'createdAt': '2026-12-27',
                'usageStatus': 'catalog',
                'sourceId': 'ansv-catalogo-senaletica',
                'license': 'CC-BY-4.0',
                'signFamily': 'R',
                'shape': 'circle',
                'colors': ['white', 'red'],
            }
        )
        assets_path.write_text(json.dumps(assets, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        errors, _, payload = validate(self.tmp)
        self.assertEqual(errors, [], errors)
        self.assertEqual(payload['status'], 'PASS')

    def test_catalog_asset_referenced_by_question_fails(self):
        self._write_fixture(question_count=3, expected_count=3, status='published', image_id='pare')
        assets_path = self.tmp / 'data' / 'assets.json'
        assets = json.loads(assets_path.read_text(encoding='utf-8'))
        catalog_svg = self.tmp / 'public' / 'images' / 'questions' / 'r2-contramano.svg'
        shutil.copy(REPO_ROOT / 'public' / 'images' / 'questions' / 'r2-contramano.svg', catalog_svg)
        assets.append(
            {
                'id': 'r2-contramano',
                'src': '/images/questions/r2-contramano.svg',
                'alt': 'Señal de contramano.',
                'width': 640,
                'height': 400,
                'origin': 'original-vector',
                'createdAt': '2026-12-27',
                'usageStatus': 'catalog',
                'signFamily': 'R',
                'shape': 'circle',
                'colors': ['white', 'red'],
            }
        )
        assets_path.write_text(json.dumps(assets, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        bank_path = self.tmp / 'data' / 'caba-b1.json'
        bank = json.loads(bank_path.read_text(encoding='utf-8'))
        bank['questions'][0]['imageId'] = 'r2-contramano'
        bank_path.write_text(json.dumps(bank, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        errors, _, _ = validate(self.tmp)
        self.assertTrue(
            any('Catalog assets referenced' in e for e in errors),
            errors,
        )

    def test_repo_main_data_passes(self):
        errors, warnings, payload = validate(REPO_ROOT)
        self.assertEqual(errors, [], errors)
        self.assertEqual(payload['status'], 'PASS')
        for bank in payload['banks']:
            self.assertEqual(bank['status'], 'published')
            self.assertEqual(bank['questions'], bank['expectedQuestionCount'])

    def test_official_mode_requires_verified_exam_profiles(self):
        self._write_fixture()
        config_path = self.tmp / 'data' / 'site-config.json'
        config = json.loads(config_path.read_text(encoding='utf-8'))
        config['officialExamMode'] = {
            'enabled': True,
            'reason': 'test',
            'profiles': ['ar-caba-b1'],
        }
        config_path.write_text(json.dumps(config, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        errors, _, _ = validate(self.tmp)
        self.assertTrue(
            any('Official mode enabled without verification' in e or 'Could not read data/exam-profiles.json' in e for e in errors),
            errors,
        )

        _write_json(
            self.tmp / 'data' / 'exam-profiles.json',
            {
                'profiles': [
                    {
                        'id': 'ar-caba-b1',
                        'jurisdictionId': 'ar-caba',
                        'enabled': True,
                        'verified': True,
                        'questionCount': 40,
                        'passMark': 34,
                    }
                ]
            },
        )
        errors, _, payload = validate(self.tmp)
        self.assertEqual(errors, [], errors)
        self.assertEqual(payload['status'], 'PASS')

    def _write_p_asset(self, *, shape='diamond', svg=None, colors=None):
        self._write_fixture()
        svg_path = self.tmp / 'public' / 'images' / 'questions' / 'p7-curva.svg'
        svg_path.write_text(
            svg
            or (
                '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">'
                '<rect width="640" height="400" fill="#f5f7fb"/>'
                '<polygon points="320,26 512,190 320,354 128,190" fill="#f5d000" '
                'stroke="#121212" stroke-width="8"/>'
                '</svg>'
            ),
            encoding='utf-8',
        )
        assets_path = self.tmp / 'data' / 'assets.json'
        assets = json.loads(assets_path.read_text(encoding='utf-8'))
        assets.append(
            {
                'id': 'p7-curva',
                'src': '/images/questions/p7-curva.svg',
                'alt': 'Curva.',
                'width': 640,
                'height': 400,
                'origin': 'original-vector',
                'createdAt': '2026-12-27',
                'usageStatus': 'catalog',
                'signFamily': 'P',
                'shape': shape,
                'colors': colors or ['yellow', 'black'],
            }
        )
        assets_path.write_text(json.dumps(assets, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    def test_p_family_diamond_passes(self):
        self._write_p_asset()
        errors, _, payload = validate(self.tmp)
        self.assertEqual(errors, [], errors)
        self.assertEqual(payload['status'], 'PASS')

    def test_p_family_triangle_declaration_fails(self):
        self._write_p_asset(shape='triangle')
        errors, _, _ = validate(self.tmp)
        self.assertTrue(
            any('P family shape must be diamond: p7-curva declared triangle' in e for e in errors),
            errors,
        )

    def test_p_family_triangle_svg_fails(self):
        triangle_svg = (
            '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">'
            '<rect width="640" height="400" fill="#f5f7fb"/>'
            '<polygon points="320,40 560,340 80,340" fill="#fff" stroke="#c51f32" stroke-width="16"/>'
            '</svg>'
        )
        self._write_p_asset(svg=triangle_svg, colors=['white', 'red'])
        errors, _, _ = validate(self.tmp)
        self.assertTrue(
            any('SVG shape does not match declared diamond: p7-curva' in e for e in errors),
            errors,
        )
        self.assertTrue(
            any('P diamond must declare yellow and black: p7-curva' in e for e in errors),
            errors,
        )

    def _write_max_peligro_asset(self, *, shape='triangle', svg=None, colors=None, asset_id='p6-atencion'):
        self._write_fixture()
        svg_path = self.tmp / 'public' / 'images' / 'questions' / f'{asset_id}.svg'
        svg_path.write_text(
            svg
            or (
                '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">'
                '<rect width="640" height="400" fill="#f5f7fb"/>'
                '<polygon points="320,34 516,338 124,338" fill="#fff" '
                'stroke="#c51f32" stroke-width="22"/>'
                '<rect x="308" y="148" width="24" height="92" rx="8" fill="#121212"/>'
                '</svg>'
            ),
            encoding='utf-8',
        )
        assets_path = self.tmp / 'data' / 'assets.json'
        assets = json.loads(assets_path.read_text(encoding='utf-8'))
        assets.append(
            {
                'id': asset_id,
                'src': f'/images/questions/{asset_id}.svg',
                'alt': 'Atención.',
                'width': 640,
                'height': 400,
                'origin': 'original-vector',
                'createdAt': '2026-12-27',
                'usageStatus': 'catalog',
                'signFamily': 'P',
                'shape': shape,
                'colors': colors or ['white', 'red', 'black'],
            }
        )
        assets_path.write_text(json.dumps(assets, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')

    def test_p_max_peligro_triangle_passes(self):
        self._write_max_peligro_asset()
        errors, _, payload = validate(self.tmp)
        self.assertEqual(errors, [], errors)
        self.assertEqual(payload['status'], 'PASS')

    def test_p_max_peligro_diamond_declaration_fails(self):
        self._write_max_peligro_asset(shape='diamond', colors=['yellow', 'black'])
        errors, _, _ = validate(self.tmp)
        self.assertTrue(
            any('P family shape must be triangle: p6-atencion declared diamond' in e for e in errors),
            errors,
        )

    def test_p_max_peligro_diamond_svg_fails(self):
        diamond_svg = (
            '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">'
            '<rect width="640" height="400" fill="#f5f7fb"/>'
            '<polygon points="320,26 512,190 320,354 128,190" fill="#f5d000" '
            'stroke="#121212" stroke-width="8"/>'
            '</svg>'
        )
        self._write_max_peligro_asset(svg=diamond_svg, colors=['white', 'red', 'black'])
        errors, _, _ = validate(self.tmp)
        self.assertTrue(
            any('SVG shape does not match declared triangle: p6-atencion' in e for e in errors),
            errors,
        )

    def test_repo_assets_declare_family_shape_and_colors(self):
        assets = json.loads((REPO_ROOT / 'data' / 'assets.json').read_text(encoding='utf-8'))
        self.assertEqual(len(assets), 156)
        max_peligro = {
            'p1-cruce-ferrovial',
            'p1-1-cruce-ferrovial-en-giro',
            'p4-curva-cerrada',
            'p5-cruce-peatones',
            'p6-atencion',
        }
        for asset in assets:
            self.assertIn(asset.get('signFamily'), ('P', 'R', 'I', 'H', 'S', 'T', 'F', 'group'), asset['id'])
            self.assertTrue(asset.get('shape'), asset['id'])
            self.assertTrue(asset.get('colors'), asset['id'])
            if asset['id'] in max_peligro:
                self.assertEqual(asset['shape'], 'triangle', asset['id'])
                self.assertTrue({'white', 'red', 'black'}.issubset(asset['colors']), asset['id'])


if __name__ == '__main__':
    unittest.main()
