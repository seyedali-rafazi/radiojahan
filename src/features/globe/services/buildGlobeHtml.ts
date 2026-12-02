export interface BuildGlobeHtmlParams {
  maplibreJs: string;
  maplibreCss: string;
  countriesGeoJson: string;
  earthDayBase64: string;
  earthNightBase64: string;
  earthCloudsBase64: string;
  initialCountryCode: string;
  initialLat: number;
  initialLng: number;
  initialNameFa: string;
  initialZoom: number;
  showMarkerLabel: boolean;
}

function safeInlineScript(code: string): string {
  return code.replace(/<\/script>/gi, '<\\/script>');
}

export function buildGlobeHtml(params: BuildGlobeHtmlParams): string {
  const safeMapLibreJs = safeInlineScript(params.maplibreJs);
  const safeGeoJson = safeInlineScript(params.countriesGeoJson);

  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=1.0,user-scalable=no" />
  <style>
    ${params.maplibreCss}
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: transparent;
      direction: ltr;
      user-select: none;
      -webkit-user-select: none;
    }
    #map {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      background: radial-gradient(circle at 50% 50%, rgba(22, 139, 255, 0.14) 0%, rgba(39, 200, 255, 0.05) 38%, rgba(5, 9, 20, 0) 68%);
    }
    .maplibregl-ctrl-attrib, .maplibregl-ctrl-logo {
      display: none !important;
    }
    .rj-marker-wrap {
      display: flex;
      flex-direction: column;
      align-items: center;
      pointer-events: none;
    }
    .rj-label {
      direction: rtl;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Tahoma, sans-serif;
      font-size: 12px;
      font-weight: 700;
      color: #F8FAFC;
      background: rgba(10, 21, 39, 0.90);
      border: 1px solid rgba(39, 200, 255, 0.65);
      border-radius: 12px;
      padding: 4px 10px;
      margin-bottom: 6px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55), 0 0 12px rgba(39, 200, 255, 0.25);
      white-space: nowrap;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .rj-label-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #27C8FF;
      box-shadow: 0 0 8px #27C8FF;
    }
    .rj-pin {
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #FFFFFF 0%, #27C8FF 45%, #168BFF 100%);
      border: 2px solid rgba(255, 255, 255, 0.92);
      box-shadow: 0 0 0 5px rgba(39, 200, 255, 0.28), 0 0 18px rgba(39, 200, 255, 0.85);
      animation: rjPulse 2.2s ease-out infinite;
    }
    @keyframes rjPulse {
      0% { box-shadow: 0 0 0 2px rgba(39, 200, 255, 0.45), 0 0 14px rgba(39, 200, 255, 0.85); }
      70% { box-shadow: 0 0 0 12px rgba(39, 200, 255, 0), 0 0 18px rgba(39, 200, 255, 0.65); }
      100% { box-shadow: 0 0 0 2px rgba(39, 200, 255, 0.45), 0 0 14px rgba(39, 200, 255, 0.85); }
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>${safeMapLibreJs}</script>
  <script>
    (function () {
      var INITIAL_CODE = ${JSON.stringify(params.initialCountryCode)};
      var INITIAL_LAT = ${JSON.stringify(params.initialLat)};
      var INITIAL_LNG = ${JSON.stringify(params.initialLng)};
      var INITIAL_NAME_FA = ${JSON.stringify(params.initialNameFa)};
      var INITIAL_ZOOM = ${JSON.stringify(params.initialZoom)};
      var SHOW_MARKER_LABEL = ${JSON.stringify(params.showMarkerLabel)};

      var DAY_SRC = 'data:image/jpeg;base64,${params.earthDayBase64}';
      var NIGHT_SRC = 'data:image/jpeg;base64,${params.earthNightBase64}';
      var CLOUDS_SRC = 'data:image/jpeg;base64,${params.earthCloudsBase64}';
      var COUNTRIES_DATA = ${safeGeoJson};

      function postToRN(type, payload) {
        try {
          if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
            window.ReactNativeWebView.postMessage(JSON.stringify(payload ? { type: type, payload: payload } : { type: type }));
          }
        } catch (e) {}
      }

      window.addEventListener('error', function (ev) {
        postToRN('GLOBE_ERROR', { message: ev && ev.message ? ev.message : 'WebView error' });
      });

      function loadImg(src) {
        return new Promise(function (resolve, reject) {
          var img = new Image();
          img.onload = function () { resolve(img); };
          img.onerror = function () { reject(new Error('Texture load failed')); };
          img.src = src;
        });
      }

      /**
       * Builds a realistic 1024x512 equirectangular Earth composite combining:
       * - NASA Blue Marble continents & natural ocean color enhancement
       * - Subtle real-time solar terminator twilight/night shading with warm golden city lights
       * - Realistic swirling NASA cloud formations
       */
      function buildCompositeEarthCanvas(dayImg, nightImg, cloudsImg) {
        var W = 1024;
        var H = 512;

        var dayCanvas = document.createElement('canvas');
        dayCanvas.width = W; dayCanvas.height = H;
        var dCtx = dayCanvas.getContext('2d', { willReadFrequently: true });
        dCtx.drawImage(dayImg, 0, 0, W, H);

        var nightCanvas = document.createElement('canvas');
        nightCanvas.width = W; nightCanvas.height = H;
        var nCtx = nightCanvas.getContext('2d', { willReadFrequently: true });
        nCtx.drawImage(nightImg, 0, 0, W, H);

        var cloudCanvas = document.createElement('canvas');
        cloudCanvas.width = W; cloudCanvas.height = H;
        var cCtx = cloudCanvas.getContext('2d', { willReadFrequently: true });
        cCtx.drawImage(cloudsImg, 0, 0, W, H);

        var dData = dCtx.getImageData(0, 0, W, H).data;
        var nData = nCtx.getImageData(0, 0, W, H).data;
        var cData = cCtx.getImageData(0, 0, W, H).data;

        var outCanvas = document.createElement('canvas');
        outCanvas.width = W; outCanvas.height = H;
        var outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
        var outImg = outCtx.createImageData(W, H);
        var out = outImg.data;

        // Compute realistic solar subsolar longitude from current UTC time
        var now = new Date();
        var utcHours = now.getUTCHours() + now.getUTCMinutes() / 60;
        var sunLngDeg = (12 - utcHours) * 15;
        // Seasonal declination approximation
        var dayOfYear = Math.floor((now - new Date(now.getUTCFullYear(), 0, 0)) / 86400000);
        var sunLatRad = (23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81))) * Math.PI / 180;
        var sunLngRad = sunLngDeg * Math.PI / 180;
        var cosSunLat = Math.cos(sunLatRad);
        var sinSunLat = Math.sin(sunLatRad);

        for (var y = 0; y < H; y++) {
          var latRad = (0.5 - y / H) * Math.PI;
          var sinLat = Math.sin(latRad);
          var cosLat = Math.cos(latRad);

          for (var x = 0; x < W; x++) {
            var idx = (y * W + x) * 4;
            var lngRad = (x / W - 0.5) * 2 * Math.PI;

            // Cosine of solar zenith angle
            var cosZ = sinLat * sinSunLat + cosLat * cosSunLat * Math.cos(lngRad - sunLngRad);
            // Smooth day-to-twilight factor (keep night side readable with deep blue oceans + glowing city lights)
            var dayFactor = Math.max(0.24, Math.min(1.0, (cosZ + 0.35) / 0.72));
            var nightGlow = Math.max(0.22, Math.min(1.0, (0.28 - cosZ) / 0.65));

            var dr = dData[idx];
            var dg = dData[idx + 1];
            var db = dData[idx + 2];

            // Deepen ocean tones to match premium realistic satellite Blue Marble aesthetic
            var isOcean = (dr < 26 && dg < 34 && db < 52);
            if (isOcean) {
              dr = Math.min(255, dr * 0.75 + 7);
              dg = Math.min(255, dg * 1.25 + 22);
              db = Math.min(255, db * 1.65 + 48);
            } else {
              // Slight crispness boost on continents
              dr = Math.min(255, dr * 1.12);
              dg = Math.min(255, dg * 1.10);
              db = Math.min(255, db * 1.05);
            }

            // Apply solar day/night shading
            var r = dr * dayFactor;
            var g = dg * dayFactor;
            var b = db * (dayFactor * 0.88 + 0.14);

            // Add warm golden city lights from NASA Black Marble
            var city = nData[idx] / 255;
            if (city > 0.08) {
              var glow = Math.pow(city, 0.85) * nightGlow * 1.45;
              r = Math.min(255, r + glow * 255);
              g = Math.min(255, g + glow * 198);
              b = Math.min(255, b + glow * 105);
            }

            // Composite soft realistic clouds
            var cloud = cData[idx] / 255;
            if (cloud > 0.14) {
              var ca = Math.min(0.62, (cloud - 0.14) * 0.78) * (0.48 + 0.52 * dayFactor);
              var cr = 228 * (0.55 + 0.45 * dayFactor);
              var cg = 238 * (0.58 + 0.42 * dayFactor);
              var cb = 252 * (0.65 + 0.35 * dayFactor);
              r = r * (1 - ca) + cr * ca;
              g = g * (1 - ca) + cg * ca;
              b = b * (1 - ca) + cb * ca;
            }

            out[idx] = r;
            out[idx + 1] = g;
            out[idx + 2] = b;
            out[idx + 3] = 255;
          }
        }

        outCtx.putImageData(outImg, 0, 0);
        return { canvas: outCanvas, data: out, width: W, height: H };
      }

      /**
       * Renders a 256x256 Web Mercator tile (z, x, y) by exact inverse-Mercator sampling
       * of the equirectangular NASA Earth composite canvas.
       */
      function renderMercatorTile(earth, z, x, y) {
        var TILE = 256;
        var tileCanvas = document.createElement('canvas');
        tileCanvas.width = TILE;
        tileCanvas.height = TILE;
        var ctx = tileCanvas.getContext('2d');
        var img = ctx.createImageData(TILE, TILE);
        var dst = img.data;
        var src = earth.data;
        var W = earth.width;
        var H = earth.height;
        var n = Math.pow(2, z);

        // Precompute source X indices for this tile
        var srcXs = new Int32Array(TILE);
        for (var px = 0; px < TILE; px++) {
          var u = (x + (px + 0.5) / TILE) / n;
          var sx = Math.floor(u * W);
          if (sx < 0) sx = 0;
          if (sx >= W) sx = W - 1;
          srcXs[px] = sx;
        }

        for (var py = 0; py < TILE; py++) {
          var v = (y + (py + 0.5) / TILE) / n;
          var mercY = Math.PI * (1 - 2 * v);
          var latRad = Math.atan(Math.sinh(mercY));
          var sy = Math.floor((0.5 - latRad / Math.PI) * H);
          if (sy < 0) sy = 0;
          if (sy >= H) sy = H - 1;

          var srcRowOffset = sy * W;
          var dstRowOffset = py * TILE;
          for (var px2 = 0; px2 < TILE; px2++) {
            var sIdx = (srcRowOffset + srcXs[px2]) * 4;
            var dIdx = (dstRowOffset + px2) * 4;
            dst[dIdx] = src[sIdx];
            dst[dIdx + 1] = src[sIdx + 1];
            dst[dIdx + 2] = src[sIdx + 2];
            dst[dIdx + 3] = 255;
          }
        }

        ctx.putImageData(img, 0, 0);
        return new Promise(function (resolve) {
          tileCanvas.toBlob(function (blob) {
            if (!blob) {
              resolve(new ArrayBuffer(0));
              return;
            }
            if (typeof blob.arrayBuffer === 'function') {
              blob.arrayBuffer().then(resolve).catch(function () { resolve(new ArrayBuffer(0)); });
            } else {
              var reader = new FileReader();
              reader.onloadend = function () {
                resolve(reader.result instanceof ArrayBuffer ? reader.result : new ArrayBuffer(0));
              };
              reader.onerror = function () { resolve(new ArrayBuffer(0)); };
              reader.readAsArrayBuffer(blob);
            }
          }, 'image/jpeg', 0.88);
        });
      }

      // Build quick lookup from GeoJSON features by ISO-2 code
      var featureByIso = {};
      if (COUNTRIES_DATA && COUNTRIES_DATA.features) {
        for (var i = 0; i < COUNTRIES_DATA.features.length; i++) {
          var f = COUNTRIES_DATA.features[i];
          if (f && f.properties && f.properties.iso2) {
            featureByIso[f.properties.iso2.toUpperCase()] = f.properties;
          }
        }
      }

      Promise.all([loadImg(DAY_SRC), loadImg(NIGHT_SRC), loadImg(CLOUDS_SRC)])
        .then(function (imgs) {
          var earth = buildCompositeEarthCanvas(imgs[0], imgs[1], imgs[2]);
          var tileCache = {};

          maplibregl.addProtocol('localearth', function (params) {
            var parts = params.url.replace('localearth://', '').split('/');
            var z = parseInt(parts[0], 10);
            var x = parseInt(parts[1], 10);
            var y = parseInt(parts[2], 10);
            var key = z + '/' + x + '/' + y;
            if (tileCache[key]) {
              return Promise.resolve({ data: tileCache[key] });
            }
            return renderMercatorTile(earth, z, x, y).then(function (buf) {
              tileCache[key] = buf;
              return { data: buf };
            });
          });

          var selectedCode = (INITIAL_CODE || 'DE').toUpperCase();
          var map = new maplibregl.Map({
            container: 'map',
            attributionControl: false,
            dragRotate: false,
            pitchWithRotate: false,
            touchPitch: false,
            minZoom: 0.75,
            maxZoom: 5.5,
            center: [INITIAL_LNG, INITIAL_LAT],
            zoom: INITIAL_ZOOM,
            style: {
              version: 8,
              projection: { type: 'globe' },
              sky: {
                'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.92, 4.5, 0.15],
                'sky-color': '#050914',
                'horizon-color': '#27C8FF',
                'sky-horizon-blend': 0.55
              },
              sources: {
                'earth-satellite': {
                  type: 'raster',
                  tiles: ['localearth://{z}/{x}/{y}'],
                  tileSize: 256,
                  minzoom: 0,
                  maxzoom: 4
                },
                'countries': {
                  type: 'geojson',
                  data: COUNTRIES_DATA
                }
              },
              layers: [
                {
                  id: 'earth-layer',
                  type: 'raster',
                  source: 'earth-satellite',
                  paint: {
                    'raster-resampling': 'linear',
                    'raster-fade-duration': 0
                  }
                },
                {
                  id: 'countries-fill',
                  type: 'fill',
                  source: 'countries',
                  paint: {
                    'fill-color': [
                      'case',
                      ['==', ['get', 'iso2'], selectedCode],
                      '#27C8FF',
                      '#168BFF'
                    ],
                    'fill-opacity': [
                      'case',
                      ['==', ['get', 'iso2'], selectedCode],
                      0.26,
                      0.01
                    ]
                  }
                },
                {
                  id: 'countries-borders',
                  type: 'line',
                  source: 'countries',
                  paint: {
                    'line-color': [
                      'case',
                      ['==', ['get', 'iso2'], selectedCode],
                      '#27C8FF',
                      'rgba(180, 210, 245, 0.22)'
                    ],
                    'line-width': [
                      'case',
                      ['==', ['get', 'iso2'], selectedCode],
                      2.2,
                      0.65
                    ]
                  }
                }
              ]
            }
          });

          var activeMarker = null;

          function createMarkerElement(labelText) {
            var wrap = document.createElement('div');
            wrap.className = 'rj-marker-wrap';
            if (SHOW_MARKER_LABEL && labelText) {
              var lbl = document.createElement('div');
              lbl.className = 'rj-label';
              var dot = document.createElement('span');
              dot.className = 'rj-label-dot';
              var txt = document.createElement('span');
              txt.textContent = labelText;
              lbl.appendChild(dot);
              lbl.appendChild(txt);
              wrap.appendChild(lbl);
            }
            var pin = document.createElement('div');
            pin.className = 'rj-pin';
            wrap.appendChild(pin);
            return wrap;
          }

          function updateSelectionVisuals(code, lat, lng, nameFa) {
            selectedCode = (code || '').toUpperCase();
            if (map.getLayer('countries-fill')) {
              map.setPaintProperty('countries-fill', 'fill-color', [
                'case',
                ['==', ['get', 'iso2'], selectedCode],
                '#27C8FF',
                '#168BFF'
              ]);
              map.setPaintProperty('countries-fill', 'fill-opacity', [
                'case',
                ['==', ['get', 'iso2'], selectedCode],
                0.28,
                0.01
              ]);
            }
            if (map.getLayer('countries-borders')) {
              map.setPaintProperty('countries-borders', 'line-color', [
                'case',
                ['==', ['get', 'iso2'], selectedCode],
                '#27C8FF',
                'rgba(180, 210, 245, 0.22)'
              ]);
              map.setPaintProperty('countries-borders', 'line-width', [
                'case',
                ['==', ['get', 'iso2'], selectedCode],
                2.2,
                0.65
              ]);
            }

            var props = featureByIso[selectedCode];
            var mLat = typeof lat === 'number' ? lat : (props ? props.lat : null);
            var mLng = typeof lng === 'number' ? lng : (props ? props.lng : null);
            var mName = nameFa || (props ? props.nameFa : '');

            if (activeMarker) {
              activeMarker.remove();
              activeMarker = null;
            }
            if (mLat !== null && mLng !== null && !isNaN(mLat) && !isNaN(mLng)) {
              activeMarker = new maplibregl.Marker({
                element: createMarkerElement(mName),
                anchor: 'bottom'
              })
                .setLngLat([mLng, mLat])
                .addTo(map);
            }
          }

          map.on('load', function () {
            try {
              map.setProjection({ type: 'globe' });
            } catch (e) {}
            updateSelectionVisuals(selectedCode, INITIAL_LAT, INITIAL_LNG, INITIAL_NAME_FA);
            postToRN('GLOBE_READY');
          });

          map.on('click', function (e) {
            var features = map.queryRenderedFeatures(e.point, { layers: ['countries-fill'] });
            if (!features || features.length === 0) return;
            var props = features[0].properties;
            if (!props || !props.iso2) return;

            var code = String(props.iso2).toUpperCase();
            var lat = Number(props.lat);
            var lng = Number(props.lng);
            var nameFa = String(props.nameFa || props.nameEn || code);
            var nameEn = String(props.nameEn || code);

            updateSelectionVisuals(code, lat, lng, nameFa);
            map.flyTo({
              center: [lng, lat],
              zoom: Math.max(map.getZoom(), 2.0),
              duration: 900,
              essential: true
            });

            postToRN('COUNTRY_SELECTED', {
              code: code,
              nameFa: nameFa,
              nameEn: nameEn,
              lat: lat,
              lng: lng
            });
          });

          // Notify RN when user interacts with the globe so parent ScrollViews don't steal vertical drag gestures
          var mapEl = document.getElementById('map');
          if (mapEl) {
            var notifyTouchStart = function () { postToRN('GLOBE_TOUCH_START'); };
            var notifyTouchEnd = function () { postToRN('GLOBE_TOUCH_END'); };
            mapEl.addEventListener('touchstart', notifyTouchStart, { passive: true });
            mapEl.addEventListener('touchend', notifyTouchEnd, { passive: true });
            mapEl.addEventListener('touchcancel', notifyTouchEnd, { passive: true });
            mapEl.addEventListener('mousedown', notifyTouchStart);
            window.addEventListener('mouseup', notifyTouchEnd);
          }

          map.on('error', function (err) {
            // Only treat fatal WebGL / initialization failures as unrecoverable globe errors
            var msg = err && err.error && err.error.message ? String(err.error.message) : '';
            if (msg && /webgl|context|initialize/i.test(msg)) {
              postToRN('GLOBE_ERROR', { message: msg });
            }
          });

          // Handle incoming messages from React Native
          window.__radioGlobeReceive = function (msg) {
            if (!msg || !msg.type) return;
            if (msg.type === 'RESET_GLOBE') {
              map.flyTo({
                center: [20, 26],
                zoom: INITIAL_ZOOM,
                duration: 950,
                essential: true
              });
            } else if (msg.type === 'SELECT_COUNTRY' && msg.payload) {
              var c = String(msg.payload.code || '').toUpperCase();
              updateSelectionVisuals(c, msg.payload.lat, msg.payload.lng, msg.payload.nameFa);
            } else if (msg.type === 'FLY_TO_COUNTRY' && msg.payload) {
              var fc = String(msg.payload.code || '').toUpperCase();
              var props = featureByIso[fc];
              var fLat = typeof msg.payload.lat === 'number' ? msg.payload.lat : (props ? props.lat : 25);
              var fLng = typeof msg.payload.lng === 'number' ? msg.payload.lng : (props ? props.lng : 20);
              var fZoom = typeof msg.payload.zoom === 'number' ? msg.payload.zoom : Math.max(map.getZoom(), 2.1);
              updateSelectionVisuals(fc, fLat, fLng, msg.payload.nameFa);
              map.flyTo({
                center: [fLng, fLat],
                zoom: fZoom,
                duration: 1000,
                essential: true
              });
            } else if (msg.type === 'ZOOM_IN') {
              map.zoomTo(Math.min(5.2, map.getZoom() + 0.75), { duration: 400 });
            } else if (msg.type === 'ZOOM_OUT') {
              map.zoomTo(Math.max(0.85, map.getZoom() - 0.75), { duration: 400 });
            }
          };
        })
        .catch(function (err) {
          postToRN('GLOBE_ERROR', { message: err && err.message ? err.message : 'Globe initialization failed' });
        });
    })();
  </script>
</body>
</html>`;
}
