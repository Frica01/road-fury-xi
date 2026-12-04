# RC2 部署操作规范（脚本已实现，生产待验收）

采用 Codex + SSH 手动批准部署，不从每次 GitHub push 自动重启服务。

## 已运行的标准 Compose 服务：一次性接管

在原版本 checkout、原 .env 与实际 Compose 配置下执行：

    RF_COMPOSE_MODE=standard bash deploy.sh adopt

如果实际使用 compose.yaml + compose.override.yaml（ECR），将 standard 换成 ecr。脚本要求运行中的 road-fury-server 由 Compose 管理，项目名、服务、配置 hash、唯一可写挂载 road-fury-saves:/app/data 符合标准拓扑；不符即停止。若旧 checkout 没有脚本，可以先在旁边独立 checkout 取得工具，核对旧配置后由 Codex 手动处理，不能冒充已接管。新服务器首次启动按上线验收清单手动完成，再接管。自定义 Compose 拓扑不由本脚本自动迁移。

状态默认在 ~/.local/state/road-fury-xi（可通过 RF_STATE_DIR 指定，必须在仓库外）；使用同一 SSH 用户和状态目录。配置快照可能包含秘密，权限 0700/0600，不得上传。adopt 记录当前镜像、配置及当前 checkout SHA（需部署者确认该 SHA 确为已部署源码，脚本不能从旧镜像证明 Git SHA）。

## 常规升级

1. 通知玩家维护窗口，结束正在进行的比赛；先确认目标提交已验收。
2. git fetch origin --tags；git checkout --detach <批准的 SHA 或 tag>；保留原 .env，不修改 Caddy / Nginx 配置或证书。
3. RF_PUBLIC_HEALTH_URL=https://road.frica01.cn/healthz bash deploy.sh <批准的 SHA 或 tag>（生产须经下方 release-gate；隔离 CI 不设该变量）
4. bash deploy.sh status；bash deploy.sh logs
5. 使用已安装依赖的环境执行 python tools/smoke.py https://road.frica01.cn --rooms；真实手机与联机验收。

脚本要求干净 checkout 与目标 SHA 相同，检查现有镜像和固定卷，执行 SQLite 一致性备份及 SHA256，先构建临时候选，固定旧镜像并持久化 pending，再将 road-fury:latest 切换至新镜像，更新容器、核验镜像 ID、本地 healthz，生产按上面的环境变量追加真实 HTTPS healthz。成功写入 journal 后精准删除本项目已知旧标签（历史 git-/retained-/临时候选/回滚及原13.6-rc1）；保护其他容器引用的镜像，拒绝全局 prune、强制删除、按ID删除。失败立即恢复旧镜像和冻结配置，不清理；中断后 rollback 恢复 pending。清理失败只告警、不回滚已健康服务。构建缓存另行人工检查，不自动清理。不会删除卷、备份或其他应用镜像。

## 回滚

    bash rollback.sh

pending 时使用保留的旧镜像立即恢复；成功部署后旧镜像已清理，正常回滚从 journal 的上一 Git SHA 与已记录构建配置在独立临时 worktree 重建，再按相同事务切换；基镜像/依赖可能更新，不保证字节完全一致。回滚前再次备份、不自动还原数据库。旧版 journal 未记录 build 时若历史镜像已清理，须在独立批准的历史 SHA checkout 中按原发布门禁重新部署，不能猜测旧构建参数。仅支持当前 schema 兼容代码回滚。不要删除状态文件或备份。定期将备份复制到受保护的异地位置；保留策略由部署者管理。禁止 docker compose down -v 或 volume prune。

首次上生产前必须在隔离环境演练。配置 RF_PUBLIC_HEALTH_URL 后脚本使用系统信任库校验证书并读取 HTTPS healthz；不配置仅为本地/CI。HTTPS域名为用户报告，真实生产拓扑及线上验收仍由 Codex 核查。脚本不验证玩家手感或是否所有玩家已经离开；这些仍由 Codex 和部署者验收。


## CI REVOLUTION · 极速交付（2026-12-03，当前有效）

- FAST 检查语法/分类自测，SMART 根据 Git Diff 选择专项组；仅监听 main push 与目标 main 的 PR，同 ref 过时 SMART 自动取消。main 从最近成功 SMART 的可证明祖先累计 diff，覆盖失败/取消轮次；无可靠基线、未知路径、核心/依赖/CI 改动保守回退 FULL。纯文档且无累计待验代码只做工程自测。仅可证明同一完整树、全部原 FULL 作业通过时复用 PR 证据，不算新 SHA 正式发布凭证。
- 低风险且已授权的文档/UI/局部表现改动，先执行可执行的 FAST 基础与必要专项检查、审查 diff 后直接提交/合并 main，不等待远端 CI；下一轮只查询一次前序证据并精准修复失败。未执行不报通过，不绕过已知失败。高风险存档/经济/联机/核心/部署/CI 改动保留必要专项或 FULL 门禁，待合并 HEAD 与证据对应才合并。明确冻结、独立实验、禁止合并优先，不擅自新增阶段。禁止强推与自动部署。
- FULL 保留原全部作业/步骤/测试/产物；手动 Actions → FULL CI → Run workflow（候选分支/tag）或 v*/release-*/candidate-* 候选 tag 触发；不自动发布。正式生产固定干净 SHA，必须该 SHA 独立手动/标签 FULL 成功、原真机/授权/回滚门禁满足且用户批准。SMART 或旧 SHA 不代替发布凭证。
- 生产前登录 gh CLI，在固定干净提交工作树运行 node .github/ci/release-gate.cjs，检查精确 SHA 和 FULL 全部作业；可在 -- 后接明确部署命令，通过才执行。原 deploy 脚本保留供本地/CI，不自动部署，生产不绕过门禁。远端不可读、失败/未完成或不干净一律阻止。保留数据卷、配置、备份及回滚。
- 本节替代历史每次完整 CI 才能合并、main 再全量、反复验收规则；不解除既有冻结、独立实验或正式发布约束。报告已执行、失败和未执行项，不为例行排队要求用户反复点击。

SMART 分组：logic、audio、pwa、ui、visual、server、docker。规则 .github/ci/policy.json，命令 smart.sh。原 FULL jobs 原样保留。首次无成功 SMART 基线保守回退一次 FULL。本轮工程/测试工具，不改运行时、版本、缓存、玩法。原 main 24805f5 CI 47083513678 成功；新工作流首次运行待核验。
生产门禁示例：`RF_PUBLIC_HEALTH_URL=https://road.frica01.cn/healthz node .github/ci/release-gate.cjs -- bash deploy.sh $(git rev-parse HEAD)`（手动批准及原部署约束仍有效）。

## DEPLOY SLIM · 极致精简（候选）
`.dockerignore` 默认拒绝，标准 Dockerfile 与 ECR 共用生产 COPY 白名单；仅运行源码/素材/下载三件套/入口/requirements/vendorize，排除开发文档、测试、Android工程、Git、CI以及允许目录中的密钥/数据库/本地缓存。`.gitignore` 扩展本地密钥、存档、构建输出；不删除已跟踪文件或历史，保留 `.env.example`、正式 APK、开发档案及服务器 checkout 的 `.git`（历史SHA回滚依赖）。图标SVG源稿移到 docs/art，实际ICO仍在assets并由PWA缓存。Docker context不等于服务器源码或镜像占用；不全局prune，不删除数据卷。CI 新增实际 BuildKit context export、标准/ECR容器HTTP、固定历史候选SHA重建及真实云存档/SQLite备份验证；只在GitHub-hosted runner执行，生产不自动运行。

历史重建的 Git worktree 位于权限0700的私有状态目录中；仅检出源码时临时使用umask022，以匹配镜像非root进程读取源码所需模式。检出结束恢复077，备份、journal保持私有。不要用 `docker compose down --rmi all` 先删旧服务/镜像再构建，失败时将失去即时回退能力。

## V4.6 日常精准放行（迁移候选）
首次迁移FULL通过并合并前仍执行原规则。之后固定干净当前main，`node .github/ci/release-gate.cjs` 真实核验累计SMART/同树PR及FULL基线证据，普通变更不重复独立FULL；正式签名/重大发布用 `node .github/ci/release-gate.cjs --formal`，原生或签名产物变化未被独立FULL覆盖时默认也阻止窄放行。不能由绿色总状态、旧/过期收据、缺失作业或手工声明放行。通过后人工授权仍必要。保留原部署/备份/回滚；不修改现有生产域名，本分支与APK V4独立。

V4.7候选：日常Balance跨SHA仅在真实源job、最新attempt、完整累计范围、输入/环境指纹可复算且首次迁移与真实场景验收通过后可复用；其他组保守执行。正式签名/重大版本仍独立FULL。未完成迁移前保持已生效门禁。
