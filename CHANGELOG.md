# CHANGELOG

## V13.6-RC2 · ENGINEERING（开发中）
- IMMERSION：比赛 HUD 隐藏普通路况、无通缉/击倒、晴昼和骑手装饰信息，保留危险、网络、状态及关键操作反馈；结算双栏、设置和回放横屏适配。修正 SPEED 的旧镜头集成断言。PWA v136rc1p4。
- SPEED 第一轮：氮气点火脉冲、渐进速度线、有限镜头扩展、风声/尾焰反馈；低中画质限制速度线数量，遵循 reduced-motion；物理与协议不变。PWA 缓存 v136rc1p3。
- 新增 deploy.sh、rollback.sh 与 tools/deploy.py；标准 Compose 接管、SQLite 备份校验、固定镜像、部署日志状态、失败回滚。CI 增加隔离部署演练。
- 比赛菜单横屏双栏适配、2×2 操作网格，兼容模拟横屏；PWA 缓存 v136rc1p2。
- 比赛暂停菜单、退出/重开确认、世界地图轮播、氮气平衡（16/s 消耗、8/s 恢复、擦身 +12）。
- 独立 PWA 缓存 v136rc1p1，运行时 RC1 / protocol 6 不变。
- 建立可复用游戏开发 Skill 与 AGENTS.md。
- 增加 CI 测试和部署/回滚操作规范。
- 本次不修改游戏运行时版本、联机协议、缓存键或存档结构；仍为 RC1。
- RC2 发布待 CI、Docker、部署脚本及真实环境验收；不创建正式 RC2 标签。

## V13.6-RC1 · POLISH
- 弱网提示、网络背压、异常退出、输入校验。
- SQLite 一致性备份与上线 smoke。
- 保留四种联机玩法、职业生涯和单机模式。
- 真实生产验收未完成，详见 TEST_REPORT.md。
