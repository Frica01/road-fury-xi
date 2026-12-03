# RC2 部署操作规范（脚本已实现，生产待验收）

采用 Codex + SSH 手动批准部署，不从每次 GitHub push 自动重启服务。

## 已运行的标准 Compose 服务：一次性接管

在原版本 checkout、原 .env 与实际 Compose 配置下执行：

    RF_COMPOSE_MODE=standard bash deploy.sh adopt

如果实际使用 compose.yaml + compose.override.yaml（ECR），将 standard 换成 ecr。脚本要求运行中的 road-fury-server 由 Compose 管理，项目名、服务、配置 hash、唯一可写挂载 road-fury-saves:/app/data 符合标准拓扑；不符即停止。若旧 checkout 没有脚本，可以先在旁边独立 checkout 取得工具，核对旧配置后由 Codex 手动处理，不能冒充已接管。新服务器首次启动按上线验收清单手动完成，再接管。自定义 Compose 拓扑不由本脚本自动迁移。

状态默认在 ~/.local/state/road-fury-xi（可通过 RF_STATE_DIR 指定，必须在仓库外）；使用同一 SSH 用户和状态目录。配置快照可能包含秘密，权限 0700/0600，不得上传。adopt 记录当前镜像、配置及当前 checkout SHA（需部署者确认该 SHA 确为已部署源码，脚本不能从旧镜像证明 Git SHA）。

## 常规升级

1. 通知玩家维护窗口，结束正在进行的比赛；先确认目标提交已验收。
2. git fetch origin --tags；git checkout --detach <批准的 SHA 或 tag>；保留原 .env，不修改 Nginx。
3. bash deploy.sh <批准的 SHA 或 tag>
4. bash deploy.sh status；bash deploy.sh logs
5. 使用已安装依赖的环境执行 python tools/smoke.py https://实际游戏域名 --rooms；真实手机与联机验收。

脚本要求干净 checkout 与目标 SHA 相同，检查现有镜像和固定卷，执行 SQLite 一致性备份及 SHA256，先构建唯一镜像标签，再记录 pending 后更新容器，等待健康检查并验证镜像 ID。失败尝试使用保留镜像和冻结配置恢复；中断后可手工执行 rollback。构建失败不会替换正在运行的容器。恢复失败保留 pending 供排查。不会自动覆盖数据库、删除卷或修改 Git 历史。

## 回滚

    bash rollback.sh

回滚到保留的上一镜像与配置；正常手动回滚前再次备份，pending 恢复使用升级前备份保护，不自动还原数据库。仅支持当前 schema 兼容的代码回滚。不要删除旧镜像标签、状态文件或备份。定期将备份复制到受保护的异地位置；保留策略由部署者管理。禁止 docker compose down -v 或 volume prune。

首次上生产前必须在隔离环境演练。脚本不验证公网证书、玩家手感或是否所有玩家已经离开；这些仍由 Codex 和部署者验收。


## CI REVOLUTION · 极速交付（2026-12-03，当前有效）

- FAST 检查语法/分类自测，SMART 根据 Git Diff 选择专项组；仅监听 main push 与目标 main 的 PR，同 ref 过时 SMART 自动取消。main 从最近成功 SMART 的可证明祖先累计 diff，覆盖失败/取消轮次；无可靠基线、未知路径、核心/依赖/CI 改动保守回退 FULL。纯文档且无累计待验代码只做工程自测。仅可证明同一完整树、全部原 FULL 作业通过时复用 PR 证据，不算新 SHA 正式发布凭证。
- 低风险且已授权的文档/UI/局部表现改动，先执行可执行的 FAST 基础与必要专项检查、审查 diff 后直接提交/合并 main，不等待远端 CI；下一轮只查询一次前序证据并精准修复失败。未执行不报通过，不绕过已知失败。高风险存档/经济/联机/核心/部署/CI 改动保留必要专项或 FULL 门禁，待合并 HEAD 与证据对应才合并。明确冻结、独立实验、禁止合并优先，不擅自新增阶段。禁止强推与自动部署。
- FULL 保留原全部作业/步骤/测试/产物；手动 Actions → FULL CI → Run workflow（候选分支/tag）或 v*/release-*/candidate-* 候选 tag 触发；不自动发布。正式生产固定干净 SHA，必须该 SHA 独立手动/标签 FULL 成功、原真机/授权/回滚门禁满足且用户批准。SMART 或旧 SHA 不代替发布凭证。
- 生产前登录 gh CLI，在固定干净提交工作树运行 node .github/ci/release-gate.cjs，检查精确 SHA 和 FULL 全部作业；可在 -- 后接明确部署命令，通过才执行。原 deploy 脚本保留供本地/CI，不自动部署，生产不绕过门禁。远端不可读、失败/未完成或不干净一律阻止。保留数据卷、配置、备份及回滚。
- 本节替代历史每次完整 CI 才能合并、main 再全量、反复验收规则；不解除既有冻结、独立实验或正式发布约束。报告已执行、失败和未执行项，不为例行排队要求用户反复点击。

SMART 分组：logic、audio、pwa、ui、visual、server、docker。规则 .github/ci/policy.json，命令 smart.sh。原 FULL jobs 原样保留。首次无成功 SMART 基线保守回退一次 FULL。本轮工程/测试工具，不改运行时、版本、缓存、玩法。原 main 24805f5 CI 47083513678 成功；新工作流首次运行待核验。
生产门禁示例：`node .github/ci/release-gate.cjs -- bash deploy.sh $(git rev-parse HEAD)`（手动批准及原部署约束仍有效）。
