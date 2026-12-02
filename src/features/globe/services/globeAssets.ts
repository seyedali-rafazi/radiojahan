import { Platform } from 'react-native';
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

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...chunk);
  }
  return globalThis.btoa(binary);
}

/**
 * Ensures a bundled Metro asset is available at a readable URI.
 *
 * On Android standalone/release APKs, expo-asset's Asset.fromModule() marks image
 * assets as `downloaded = true` with `localUri` set to a bare Android drawable
 * resource name (e.g. `textures_earthday`, without a `file://` scheme). Passing that
 * bare identifier to `new File(uri)` fails. Creating a fresh Asset without image
 * dimensions forces ExpoAsset's native `downloadAsync()` to extract the drawable/raw
 * resource into the app cache directory and return a real `file://` URI.
 */
async function ensureReadableAssetUri(moduleId: number): Promise<string> {
  const asset = Asset.fromModule(moduleId);
  await asset.downloadAsync();

  let uri = asset.localUri ?? asset.uri;
  if (!uri) {
    throw new Error('Asset URI unavailable');
  }

  const needsNativeExtraction =
    Platform.OS !== 'web' &&
    (!uri.startsWith('file://') || uri.startsWith('file:///android_res/'));

  if (needsNativeExtraction) {
    const extractable = new Asset({
      name: asset.name,
      type: asset.type,
      hash: asset.hash,
      uri: asset.uri,
    });
    await extractable.downloadAsync();
    if (extractable.localUri) {
      uri = extractable.localUri;
    }
  }

  return uri;
}

async function readAssetText(moduleId: number): Promise<string> {
  const uri = await ensureReadableAssetUri(moduleId);

  if (Platform.OS === 'web' || uri.startsWith('http://') || uri.startsWith('https://')) {
    const response = await fetch(uri);
    if (!response.ok) {
      throw new Error(`Failed to fetch text asset (${response.status})`);
    }
    return response.text();
  }

  return new File(uri).text();
}

async function readAssetBase64(moduleId: number): Promise<string> {
  const uri = await ensureReadableAssetUri(moduleId);

  if (Platform.OS === 'web' || uri.startsWith('http://') || uri.startsWith('https://')) {
    const response = await fetch(uri);
    if (!response.ok) {
      throw new Error(`Failed to fetch binary asset (${response.status})`);
    }
    return arrayBufferToBase64(await response.arrayBuffer());
  }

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
    })().catch((error) => {
      // Clear failed promise so subsequent manual retries can actually attempt reload
      bundlePromise = null;
      throw error;
    });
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
