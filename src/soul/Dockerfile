FROM node:22-alpine AS runtime
RUN npm pack babylonjs@9.38.1 --ignore-scripts --silent --pack-destination /tmp && mkdir -p /vendor/babylon && tar -xzf /tmp/babylonjs-9.38.1.tgz -C /vendor/babylon --strip-components=1 package/babylon.js package/license.md package/package.json && node -e "const p=require('/vendor/babylon/package.json');if(p.version!=='9.38.1'||p.license!=='Apache-2.0')process.exit(1)"
FROM python:3.12-slim
WORKDIR /web
COPY src/soul/index.html src/soul/style.css src/soul/main.js src/soul/logic.js src/soul/rider.js src/soul/audio.js src/soul/presentation.js src/soul/coast.js src/soul/grove.js src/soul/
COPY src/soul/grove-assets/ src/soul/grove-assets/
COPY src/native-rig.js src/native-sculpt.js src/native-garage-art.js src/native-race-matrix.js src/native-motion-data.js src/vehiclefx.js src/drive-feel.js src/terrain.js src/roadshape.js src/routes.js src/online-race.js src/racecraft.js src/
COPY assets/audio/shift.wav assets/audio/impact.wav assets/audio/pickup.wav assets/audio/
COPY --from=runtime /vendor/ vendor/
RUN useradd -r -u 10001 soul
USER soul
EXPOSE 8000
HEALTHCHECK --interval=20s --timeout=4s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/src/soul/index.html',timeout=3).read()"
CMD ["python","-m","http.server","8000","--bind","0.0.0.0"]
