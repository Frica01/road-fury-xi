# Standalone experimental build; no Three.js, old backend, APK, volume or service worker.
FROM node:22-alpine AS runtime
RUN npm pack babylonjs@9.38.1 --ignore-scripts --silent --pack-destination /tmp && mkdir -p /vendor/babylon && tar -xzf /tmp/babylonjs-9.38.1.tgz -C /vendor/babylon --strip-components=1 package/babylon.js package/license.md package/package.json && node -e "const p=require('/vendor/babylon/package.json');if(p.version!=='9.38.1'||p.license!=='Apache-2.0')process.exit(1)"
FROM python:3.12-slim
WORKDIR /web
COPY src/fun/index.html src/fun/style.css src/fun/main.js src/fun/logic.js src/fun/
COPY src/native-rig.js src/native-sculpt.js src/native-garage-art.js src/native-race-matrix.js src/native-motion-data.js src/vehiclefx.js src/
COPY --from=runtime /vendor/ vendor/
RUN useradd -r -u 10001 fun
USER fun
EXPOSE 8000
HEALTHCHECK --interval=20s --timeout=4s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/src/fun/index.html',timeout=3).read()"
CMD ["python","-m","http.server","8000","--bind","0.0.0.0"]
