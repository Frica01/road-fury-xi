# RC2 部署操作规范（待实机验收）

仅在获得发布批准后执行。需要 Linux、Docker Compose v2、已配置的 GitHub 访问权限。生产机器使用专用 checkout，不覆盖已有 .env 或 Nginx 配置。当前运行时仍为 RC1。

1. git fetch origin --tags；确认工作区干净，选定已测试的完整提交 SHA 或 tag。
2. 记录当前运行容器镜像 ID：docker inspect road-fury-server --format '{{.Image}}'；给该镜像增加唯一 rollback 标签并保存当前配置。
3. 已有生产容器时，先执行一致性备份：umask 077；mkdir -p backups；docker compose -f compose.yaml exec -T game python -m server.backup > backups/guest-saves-$(date -u +%Y%m%dT%H%M%SZ).sqlite3。确认命令成功、文件非空、保存校验和并复制到受保护位置；失败则停止发布。
4. git checkout --detach <已验收提交>；docker compose -f compose.yaml config -q；docker compose -f compose.yaml build game。构建失败不切换运行容器。
5. 通知玩家维护窗口（内存房间会丢失）；docker compose -f compose.yaml up -d --no-build --wait。
6. curl -fsS http://127.0.0.1:18080/healthz（按实际端口调整）；在安装依赖的独立环境运行 python tools/smoke.py <站点 origin> --rooms。验证 HTTPS/WSS、存档与真实设备。
7. 若失败，回到旧提交及旧配置，把保留的旧镜像标记为旧 compose 所要求的镜像名，再执行 docker compose -f compose.yaml up -d --no-build --wait；重新健康检查。不要自动还原数据库或删除卷；有不兼容迁移时停止并人工处理。
8. 保留部署与回滚记录。不要在生产机使用 compose.local.yaml；ECR 模式必须单独核对配置。

本文件是操作规范，不是已实测自动化脚本。禁止 docker compose down -v。
