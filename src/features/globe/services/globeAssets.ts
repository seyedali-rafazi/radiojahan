import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { buildGlobeHtml } from '@/features/globe/services/buildGlobeHtml';

/* eslint-disable @typescript-eslint/no-require-imports */
const MAPLIBRE_JS_ASSET = require('../../../../assets/maplibre/maplibre-gl.js.txt');
const MAPLIBRE_CSS_ASSET = require('../../../../assets/maplibre/maplibre-gl.css.txt');
const COUNTRIES_GEOJSON_ASSET = require('../../../../assets/geo/countries.geojson');
const EARTH_DAY_ASSET = require('../../../../assets/textures/earth-day.jpg');
const EARTH_NIGHT_ASSET = require('../../../../assets/textures/earth-night.jpg');
const EARTH_CLOUDS_ASSET = require('../../../../assets/textures/earth-clouds.jpg');
/* eslint-enable @typescript-eslint/no-require-imports */

interface LoadedGlobeBundle {
  maplibreJs: string;
  maplibreCss: string;
  countriesGeoJson: string;
  earthDayBase64: string;
  earthNightBase64: string;
  earthCloudsBase64: string;
}

let bundlePromise: Promise<LoadedGlobeBundle> | null = null;

async function readAssetText(moduleId: number): Promise<string> {
  const [asset] = await Asset.loadAsync(moduleId);
  const uri = asset.localUri ?? asset.uri;
  if (!uri) throw new Error('Asset URI unavailable');
  return new File(uri).text();
}

async function readAssetBase64(moduleId: number): Promise<string> {
  const [asset] = await Asset.loadAsync(moduleId);
  const uri = asset.localUri ?? asset.uri;
  if (!uri) throw new Error('Asset URI unavailable');
  return new File(uri).base64();
}

export async function loadGlobeAssets(): Promise<LoadedGlobeBundle> {
  if (!bundlePromise) {
    bundlePromise = (async () => {
      const [
        maplibreJs,
        maplibreCss,
        countriesGeoJson,
        earthDayBase64,
        earthNightBase64,
        earthCloudsBase64,
      ] = await Promise.all([
        readAssetText(MAPLIBRE_JS_ASSET),
        readAssetText(MAPLIBRE_CSS_ASSET),
        readAssetText(COUNTRIES_GEOJSON_ASSET),
        readAssetBase64(EARTH_DAY_ASSET),
        readAssetBase64(EARTH_NIGHT_ASSET),
        readAssetBase64(EARTH_CLOUDS_ASSET),
      ]);

      return {
        maplibreJs,
        maplibreCss,
        countriesGeoJson,
        earthDayBase64,
        earthNightBase64,
        earthCloudsBase64,
      };
    })();
  }
  return bundlePromise;
}

export async function getGlobeHtml(options: {
  initialCountryCode?: string;
  initialLat?: number;
  initialLng?: number;
  initialNameFa?: string;
  initialZoom?: number;
  showMarkerLabel?: boolean;
}): Promise<string> {
  const bundle = await loadGlobeAssets();
  return buildGlobeHtml({
    ...bundle,
    initialCountryCode: options.initialCountryCode ?? 'DE',
    initialLat: options.initialLat ?? 51.165,
    initialLng: options.initialLng ?? 10.451,
    initialNameFa: options.initialNameFa ?? 'آلمان',
    initialZoom: options.initialZoom ?? 1.45,
    showMarkerLabel: options.showMarkerLabel ?? false,
  });
}
