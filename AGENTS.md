# ROAD FURY XI — AI 开发入口

先读 [游戏开发 Skill](.agents/skills/game-development-workflow/SKILL.md)、README.md、开发文档.md、TEST_REPORT.md、上线验收清单.md 和 CHANGELOG.md。以源码和实际测试为准。

- 当前运行时基线 V13.6-RC1，RC2 工程化进行中；不新增玩法或重构物理。
- Three.js 0.160.1、纯 JS、FastAPI、WebSocket protocol 6；联机房间在内存中，仅允许一个 worker。
- SQLite 云存档卷 road-fury-saves 必须保留；本地测试使用独立卷。禁止提交 .env、密钥、真实存档。
- 生产部署显式选择 compose 文件；默认 override 为 ECR 方案，不可误用。
- Node: npm test；额外运行联机客户端/PWA 测试。Python: tests/launch_test.py、tests/guest_save_test.py 等；Docker: 构建、健康检查、tools/smoke.py。
- 真实 WebGL、手机及公网验收不能被 mock 测试替代。
- 发布前更新文档与版本标识，保留提交历史；不使用 force push，不直接部署生产环境。

- 部署由 Codex + SSH 手动触发：先核对 DEPLOYMENT.md 与真实 Compose 配置，采用脚本接管、备份、固定版本升级、健康检查及回滚；不启用 push 自动生产发布。配置不匹配立即停止。

- GitHub 交付（用户授权 2026-12-02）：本项目经同意的迭代由 AI 完成 Git 提交及合并，无需用户手动合并。优先在 CI 通过后自动合并自己负责的变更；若按约定直接更新 main，必须非强制更新、核对基线、明确报告 CI 状态，不把未验收提交作为生产发布。此授权不涵盖无关 PR 或未经批准的生产部署。

- 手机界面约定（用户确认）：从打开游戏起全程横屏，真实横屏优先，竖持使用逻辑横屏旋转；方向策略不依赖键盘/触控输入选择。新 UI 必须验证横屏菜单、比赛、原生 dialog、坐标转换、安全区与返回菜单；不得重新引入竖屏主菜单。浏览器系统锁定仅在允许时申请。

- RELEASE 01 功能冻结：仅接受上线阻塞修复、回归、资源/授权清查、部署与验收。发布候选固定 SHA；完整 CI、真实设备、公网、回滚及素材授权门槛均通过才创建正式 tag。现存第三方角色名称与形象授权未核实，禁止以“程序化建模”视为获得发行权。

- 骑手规范（用户确认）：中文梗、男女、修仙、机甲、搞怪均可，但只用一个骑手衣橱入口，不按性别分类；程序化原创造型与肖像对应，避免仿第三方角色，保留既有存档ID与角色公平性。
