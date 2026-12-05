FROM node:22-alpine AS three
ARG NPM_REGISTRY=https://registry.npmjs.org
WORKDIR /deps
RUN npm pack three@0.160.1 --registry="$NPM_REGISTRY" --silent && tar -xzf three-0.160.1.tgz && mkdir -p /vendor/three/examples && cp -r package/build /vendor/three/ && cp -r package/examples/jsm /vendor/three/examples/ && cp package/LICENSE /vendor/three/
RUN npm pack babylonjs@9.38.1 --ignore-scripts --registry="$NPM_REGISTRY" --silent --pack-destination /tmp && mkdir -p /vendor/babylon && tar -xzf /tmp/babylonjs-9.38.1.tgz -C /vendor/babylon --strip-components=1 package/babylon.js package/license.md package/package.json && node -e "const p=require('/vendor/babylon/package.json');if(p.version!=='9.38.1'||p.license!=='Apache-2.0')process.exit(1)"

FROM python:3.12-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 ROAD_FURY_WEB=/app/web ROAD_FURY_DATA=/app/data
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt && groupadd -r game && useradd -r -g game game && mkdir -p /app/data && chown game:game /app/data
COPY server/ server/
COPY index.html manifest.webmanifest sw.js web/
COPY src/ web/src/
COPY styles/ web/styles/
COPY assets/ web/assets/
COPY downloads/ web/downloads/
COPY --from=three /vendor/three/ web/vendor/three/
COPY --from=three /vendor/babylon/ web/vendor/babylon/
COPY tools/vendorize.py tools/vendorize.py
RUN python tools/vendorize.py /app/web
USER game
EXPOSE 8000
HEALTHCHECK --interval=20s --timeout=4s --start-period=10s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/healthz',timeout=3).read()" || exit 1
CMD ["uvicorn", "server.app:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "1", "--ws", "websockets", "--ws-max-size", "4096"]
