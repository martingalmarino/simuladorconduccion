import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Asset } from '../types/content';

const DATA_ROOT = path.resolve(process.cwd(), '../data');
const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');
const REPO_PUBLIC = path.resolve(process.cwd(), '../public');

function readAssets(): Asset[] {
  return JSON.parse(readFileSync(path.join(DATA_ROOT, 'assets.json'), 'utf8')) as Asset[];
}

describe('assets SVG', () => {
  const assets = readAssets();

  it('registra al menos las señales del test de catálogo', () => {
    const ids = new Set(assets.map((a) => a.id));
    const required = [
      'r2-contramano',
      'r6-no-adelantar',
      'r9-no-estacionar-ni-detenerse',
      'p5-cruce-peatones',
      'p21-rotonda',
      'p25-escolares',
      'p12-calzada-resbaladiza',
      'p32-proximidad-semaforo',
      'i15-calle-sin-salida',
      'i-servicio-estacion',
      'i-ruta-nacional',
      'h4-linea-detencion',
      'h5-senda-peatonal',
      'h15-cordon-pintado',
      'semaforo-carril-reversible',
      't6-hombres-trabajando',
      't2-desvio',
      't5-banderillero',
    ];
    for (const id of required) {
      expect(ids.has(id), `falta asset ${id}`).toBe(true);
    }
    expect(ids.has('i-servicio-modelo')).toBe(false);
  });

  it('cada asset catalogado existe, es SVG válido y coincide en app/public y public/', () => {
    expect(assets.length).toBeGreaterThan(10);
    for (const asset of assets) {
      expect(asset.src.startsWith('/images/questions/')).toBe(true);
      expect(asset.origin).toBe('original-vector');
      expect(asset.alt.trim().length).toBeGreaterThan(0);
      expect(asset.signFamily, `falta signFamily: ${asset.id}`).toBeTruthy();
      expect(asset.shape, `falta shape: ${asset.id}`).toBeTruthy();
      expect(asset.colors?.length, `faltan colors: ${asset.id}`).toBeGreaterThan(0);

      const appPath = path.join(PUBLIC_ROOT, asset.src.replace(/^\//, ''));
      const repoPath = path.join(REPO_PUBLIC, asset.src.replace(/^\//, ''));
      expect(existsSync(appPath), `falta en app/public: ${asset.id}`).toBe(true);
      expect(existsSync(repoPath), `falta en public/: ${asset.id}`).toBe(true);

      const text = readFileSync(appPath, 'utf8');
      expect(text).toContain('<svg');
      expect(text).toContain('viewBox=');
      expect(text).toMatch(/<title[\s>]/i);
      expect(text.toLowerCase()).not.toContain('<script');
      expect(text).not.toContain('href=');
      expect(text).not.toMatch(/<image[\s>]/i);
      expect(text).not.toMatch(/data:image\//i);
      expect(readFileSync(repoPath, 'utf8')).toBe(text);

      if (asset.usageStatus === 'catalog') {
        expect(asset.sourceId).toBe('ansv-catalogo-senaletica');
        expect(asset.license).toBe('CC-BY-4.0');
      }
    }
  });

  it('no deja SVG huérfanos en app/public/images/questions sin registro', () => {
    const registered = new Set(
      assets.map((a) => path.basename(a.src)),
    );
    const dir = path.join(PUBLIC_ROOT, 'images/questions');
    const files = readdirSync(dir).filter((name) => name.endsWith('.svg'));
    for (const file of files) {
      expect(registered.has(file), `SVG sin registro en assets.json: ${file}`).toBe(true);
    }
  });
});
