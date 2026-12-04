# ROAD FURY XI — AI 接手入口（现行 · V4.4）

## 读取顺序
1. 确认本轮用户授权、Frica01/road-fury-xi、目标分支与实际安装 Game Dev Studio。V4.4 分层上下文规范替代旧历史全量读取顺序；无插件时以本入口与项目Skill保守处理，不假定新能力。
2. 读 [CONTEXT.md](CONTEXT.md) 当前快照及 [项目 Skill](.agents/skills/game-development-workflow/SKILL.md) 实际技术/CI合同；核对真实 main/候选 HEAD、PR、checkout tree、CI attempt/jobs、累计差异及相关源码。快照过期、冲突、未知必须核实，不能代替授权或实时证据。
3. 按任务展开 [开发档案](开发文档.md)、[TEST_REPORT](TEST_REPORT.md)、[CHANGELOG](CHANGELOG.md)、[README](README.md)、[上线验收清单](上线验收清单.md)、[DEPLOYMENT](DEPLOYMENT.md)。原 AGENTS 全文见 [历史档案](docs/history/AGENTS-pre-memory-v4.4.md)；旧“当前/最高优先级”、旧版本及历史批准不能自动复活。无 CONTEXT 时恢复原全量入口。

## 长期项目合同
- 手机优先：从打开到比赛、暂停、结算、所有弹窗统一逻辑横屏；真实横屏优先、竖持坐标映射。固定键位/左右镜像、浮动摇杆、多指独立输入与释放，控件避让安全区而非压缩画布。浏览器仅显式全屏按钮才请求系统全屏，普通点击/开赛不自动申请，尊重拒绝/退出；PWA不重复申请，APK原生沉浸保留系统手势/IME。真实设备与软件渲染、回调模拟严格区分。
- 保持纯JS/Three.js 0.160.1、FastAPI、WebSocket protocol 6、单 Uvicorn worker（内存房间）、旧存档/ID/备份格式1；未经授权不改物理、数值、协议、签名、依赖或版本。单机/联机/QA/娱乐局奖励隔离；正式座驾所有权仅save.mounts，frica仅单机临时使用，NORMAL恢复合法装备，本局污点不可洗掉。AI不按排名/差距作弊；服务端裁决非权威物理/完整反作弊。原创骑手/座驾/音频，统一衣橱不按性别分类，公开发行前核查素材与依赖授权。
- Git：已授权路线滚动开发，不等待日常CI才开展下一已授权阶段；按依赖验收合并，默认合并main不等于发布。当前冻结/独立实验/禁止合并优先；精确HEAD证据、累计失败/取消不能跳过。FAST/SMART按实际路径并集，核心/未知/正式签名/原生/CI迁移等按本项目FULL，不擅用新窄门禁。纯Markdown无累计代码仅FAST；不强推、不自动skip CI、不改待验候选、不虚报。
- 生产固定干净SHA独立FULL（regression/container）及原真机/公网/权利/回滚/用户批准；运行 node .github/ci/release-gate.cjs，不用SMART或旧SHA替代。ChatGPT开发、GitHub验收打包、Codex+SSH独立批准部署；核对实际Compose/ECR override，不自动部署或重打APK。保留road-fury-saves、独立road-fury-local-saves及SQLite一致性备份/配置，禁止 down -v、提交.env/密钥/真实玩家数据或未经授权覆盖存档。
- 每轮实质变化增量刷新同分支CONTEXT并追加原档案；报告实际成果、证据、限制、交付状态；仅有已授权下一阶段才给具体预告、轻量预演与一键继续。FINAL冻结后不主动新增玩法/阶段。无实质变化不制造提交；未完成CI、未知SHA、未测事项明确标注。

## V4.6 精准放行候选（独立CI迁移）
迁移完整FULL（保留regression/container，新增真实Android及HTTPS）通过并合并前，原发布规则继续有效。迁移后日常发布使用精确main SMART的schema4 attempt收据及可证明FULL祖先；同树PR证据可复用，必须逐级核验真实run、attempt、job、Git树及累计diff。原生源码专项android+https，正式APK三件套apk+docker+https，未知/核心/构建依赖/CI变更FULL；正式签名及原生/签名产物变更自最近独立FULL基线以来未覆盖时，仍要求精确SHA独立FULL（--formal）；不允许纯文档掩盖。人工发布批准/设备/安全回滚不变。

## V4.7 精准制导候选
原V4.6约定保持直到V4.7真实迁移验收完成。试点仅Balance可证明闭包：四个原测试、五个读取/执行的src、package.json、CI/锁输入、固定Node/action与真实runner环境；通过独立临时目录实际执行。其他组仍执行原必要专项，不因哈希猜测隔离。新真实FULL含独立balance；schema4扩展scoped来源/环境，累计失败范围、实际run/attempt/job和Git输入SHA256复算，失败/过期/新attempt/不明环境拒绝。首次迁移FULL、主线和正反例仍需实际验收；不得声称全面生效。正式签名/重大版本独立FULL原样。PR69/GPU不动。

V4.7各司其职候选：以scope-contracts.json为输入合同，Balance/PWA静态独立原测试，其他组观察收据不允许跨SHA；原生Java/Manifest/XML信任边界保持FULL。首次真实迁移未完成前不启用。

- CI REVOLUTION V（V4.8.1迁移候选，未启用）：签名前独立FULL与日常已签APK归档专项分离；普通三件套变更仅在真实源及归档/累计证据充分且迁移验收后可精准放行。原正式--formal、未知/CI迁移FULL、设备/部署门禁不变。参见CONTEXT及项目Skill。
