# V13.6-RC1 · POLISH 测试报告

基线：用户上一版 V13.5-A 完整 ZIP。测试在本地 Linux、Node 22、Python/FastAPI、真实 localhost WebSocket、Chromium DOM 环境执行。实际日志位于 `tests/v136rc1_results/`，`.exit` 文件为对应命令退出码。旧结果目录仅为历史记录。新增专项无真实 GPU 或公网测量。

| 项目 | 实际结果 |
|---|---|
| 完整 Node 回归 `node tests/run.cjs` | exit 0（含原三张美术、生涯、驾驶、物理等） |
| 服务端上线专项 `python tests/launch_test.py` | 26/26；真实 HTTP/WS、备份、非法包、慢队列与小规模负载 |
| 客户端稳定性 `node tests/online_resilience_test.cjs` | 13/13（VM/实际客户端源码和 socket/clock doubles） |
| 弱网+逃亡界面 `python tests/online_resilience_ui_test.py` | 5/5 Chromium viewport；高 RTT 提示与 HUD、摇杆不重叠 |
| 原 WS、AI、格斗、道具、逃亡 | 38/38、26/26、36/36、39/39、35/35 |
| 联机赛道与可见性 | 10/10 |
| 客户端格斗、道具、逃亡 | 10/10、11/11、10/10 |
| 两圈三圈 | 两种均通过 |
| 云存档 | 20/20，真实 SQLite 与 HTTP TestClient |
| 角色、PWA | 43/43、14项，84本地+12引擎路径 |
| 旧房间、逃亡、菜单 HUD、存档、生涯界面 | 各 5/5，真实 Chromium DOM + engine/WS doubles |

新增脚本细节：备份 CLI 输出 SQLite 二进制、quick_check、保留 digest、拒绝覆盖、无效数据库路径拒绝启动；Origin 异常、超大整数、非法 JSON 和非文本帧；可靠事件保留、跳过慢连接周期快照；真实 smoke 两客户端临时房间；客户端高 RTT、状态发送背压、心跳超时保留房号、旧回调隔离。UI 测试用实际 HTML/CSS 和脚本、模拟引擎和 WS，不等于实战。

真实本机短时压力样本：8 个 WebSocket 客户端、13 AI、21 总车手，道具模式，5.29 秒活跃状态上报，每个客户端收到 54 份比赛快照、最终 seq=50，未压缩 JSON 应用层出站合计约 4.495 Mbps；退出后房间回收。没有测 TLS/代理开销、WAN 丢包、CPU/内存上限、多房间、长时间容量，不得将此结果作为并发保证。默认仍12车手。

版本 13.6-RC1、protocol 6、PWA v136rc1、镜像13.6-rc1，旧存档 schema/卷不变。上线 smoke 实测使用源代码开发服务 `--source --rooms`，未实际构建同域 Three.js 镜像，生产 smoke 必须不带 `--source`。

## 尚未验收 / 发布阻塞

- 本环境无 Docker CLI/Windows CMD，未实际构建镜像或运行 deploy.bat；未进行真实 WebGL 画面、游戏手感、双设备3D、移动端 FPS/长局内存、PWA实际断网测试。
- 未部署腾讯云、未核对生产实际配置、证书和带宽。未做公网长时多房间负载、安全渗透或实际升级回滚演练。
- 服务器仍是单进程内存房间、客户端位置上报，AI非权威刚体；断线取消比赛，房号保留但不是续赛。没有完整防作弊或延迟补偿。启动存档检测不保证运行中持续可写；定期备份和监控仍必要。
- 先执行 `上线验收清单.md`，再决定公开上线；当前可交给 Codex 进行隔离部署与小范围内测，不是已生产验收版本。


## RC2 体验打磨增量验证（开发中）
- 本地 Node 首轮：新增氮气专项通过，PWA mock 缓存测试通过；完整 npm test 首轮因四处旧固定字符串断言失败，已修正对应代码结构和缓存版本断言。修正后完整重跑超时，不能判定全量通过。
- 仍待 GitHub Actions、真实 Chromium 交互及手机、双设备联网、Docker 部署验证；未上线。

- 新增 `tests/playability_ui_test.py`：本地真实 Chromium DOM + 引擎状态 doubles，3/3 视口（390×844、844×390、1440×900）通过世界分类、地图箭头循环、暂停/继续、联机不暂停、取消/确认退出。初始测试夹具缺少 viewport 初始化，修正后通过。CI 已加入该测试；真实触屏手势、WebGL、实际联机尚未验收。

- 横屏暂停面板增量：已增加原生横屏、竖屏及模拟横屏的边界、列数、纵向溢出断言；本次未执行 Chromium 或全量回归，待 CI 及手机实测。此前 p1 的测试结果不代表 p2 已通过。


## RC2 工程化增量
- 已核实 GitHub Actions run 46804724675，提交 3de0621 的 regression/container 均成功，包括 Chromium playability、Node 回归与 Docker smoke。
- 新部署/回滚脚本及隔离 CI 演练已加入；本次尚未执行新脚本，不能沿用上次 CI 结果。生产服务器的实际 Compose 配置、备份恢复和公网验收仍待核实。

- 已核实 81571ac 的 Actions run 46805724871 regression/container 均成功，含部署及回滚隔离演练；未验证生产环境。
- SPEED 第一轮：增加 6 个纯函数测试（点火、帧率一致性、释放、reduced-motion、暂停、巡航）；本次未执行 Node/Chromium 或真实 3D，待新提交 CI。PWA 缓存更新 p3。

- 12894f7：Actions 46806150951 container 成功；regression 的 npm test 失败（landmarks_test.mjs 固定字符串 cruiseFov*(1-rush) 已废弃）。本轮修正测试检查新 speedFeedback 集成，新增 HUD/结算/设置 DOM 检查。未在当前聊天运行 Chromium/Node；新 CI 待验证。

- 12894f7：Game CI 46806150951 的 npm test 失败于旧镜头断言，容器成功。fa52e7c：Game CI 46807073729 的 npm test 已通过，容器成功，但 online_visibility_test.cjs 的4个测试因 DOM 替身缺少 classList.toggle 失败。当前已补齐替身，增加横屏设置和 GLORY 冠军/未完赛断言；尚未运行新 CI 或真实手机。GitHub Pages 自动构建与 Game CI 分开，不等于回归验收。

- 6d35da5：Game CI 46807542410 regression/container 全部成功，包括上一轮修复及横屏设置/GLORY DOM。
- GLORY II 新增3项 CPU/集成检查与3视口纪录反馈检查，本次未本地运行 Node/Chromium；等待该提交 CI。无实机帧率或音效验证，未部署腾讯云。

- c47c694：Game CI 46808123202 全部成功。WORLDS I 新增宽手机横屏、窄竖屏轮播布局、滚动选择同步、世界挑战状态测试；本次未本地执行 Chromium/Node，最新 CI 待确认。滚动测试为 Chromium 真实 DOM + 程序化滚动，不等于真实手机触屏验收。

- 643c232：46808708641 容器成功，npm test 因3个旧 VM 夹具缺少 worldChallengeResult 失败。本次补充夹具，新增3组自由驾驶补能区域检查及菜单 DOM 检查，未本地运行 Node/Chromium 或 3D；待新 CI。旧轮播 DOM 在该次 CI 未执行。

- 02eef31：Game CI 46809410043 container 成功，regression npm test 因 returnToMenu 的固定前缀断言失败，现恢复原前缀且保留清理；前一版3个 VM 夹具缺失修复未在本轮日志再现。WORLDS III 增加确定性/画质预算/几何/生命周期测试及菜单简介检查。本次未本地执行新测试、未测真实 WebGL 或手机；待最新 CI。上一轮轮播 Chromium 尚未得到完整通过证据。

- 7b06056：Game CI 46810182933 container 成功，regression npm test 因 roadshape_test.mjs reset 连续字符串失败。本轮恢复旧清理顺序且保留新环境清理。新增奇观距离、确定性、三维几何、预算与 reduced-motion 测试，新增菜单简介检查；本次未本地运行 Node/Chromium 或实际 WebGL，最新 CI 待核实。未部署生产。

- COLLECTION I：新增世界勋章、限定尾焰解锁、旧存档兼容及备份往返测试；DOM 检查收藏容器存在（未模拟完整真实比赛解锁和装备）。本轮未在本地执行完整 Node/Chromium 或真实设备，最新 CI 需核实。未部署生产。

- b0b2e3a Game CI 46811161049 完整成功。
- COLLECTION II：新增主菜单导航、车库标签与原始控件唯一性 DOM 检查；未实际运行本轮本地 Node/Chromium 或真实 WebGL，整车预览、触摸旋转及手机开赛栏需要验收。最新 CI 待确认，未生产部署。

- 3541350：Game CI 46811736225 完整成功。
- LANDSCAPE / ACCESSIBILITY I：新增真实 DOM 三视口逻辑横屏与菜单布局检查、帮助和触控配置检查、旋转坐标下的轮播选择，更新原暂停/设置/结算断言；新增触控偏好备份 CPU 检查。未在本轮实际运行新测试；无真实 WebGL、真实手势、输入法、iOS 或微信验证。自由练习阶段推进需要真实驾驶验收。未部署生产。

- 8564b83：Game CI 46812691518 regression/container 全成功。
- ACCESSIBILITY II：修改复位 CPU/VM 断言并覆盖安全通行空间、联机兼容、资源和冷却；新增装备权限/持久化及自由练习临时模式 DOM 检查。本轮新测试尚未实际运行，最新 CI 待核实，真实 WebGL 避障和手机触控待验收。未部署腾讯云。

- 0e638be：Game CI 46813385743 regression/container 成功。
- ACCESSIBILITY III：新增触控转向三档单调、对称、满幅及旧标准映射测试；事件振动优先级、冷却和暂停/禁用测试；新增设置备份及DOM快捷油门同步测试。当前会话未本地运行新测试，最新CI待确认；振动设备、手机实际驾驶和横屏顶部布局仍需实机验证，未部署生产。

- be921e6：Game CI 46814065294 regression/container 成功。
- PERFECTION I：新增小地图绘制 VM 检查（断桥及通行带、可见范围、单机事件/补能、原有联机标记），风噪数值边界测试、分享接口模拟（原生分享、取消、剪贴板回退）。本轮未本地运行新测试，最新 CI 待核实；真实 Canvas 辨识度、音效、手机分享和 GPU/发热尚未验证，未部署腾讯云。

- 3dec8e2：Game CI 46814691966 regression/container 全成功。
- PERFECTION II：新增装饰缓存、刷新节流/降级、减少动态效果及镜头恢复CPU测试；本轮未本地执行新测试，最新CI待核实。无真实WebGL/手机帧率、温度或公网验证。发布清单保留未验收项，未生产部署。

- RELEASE 01 基线 a526781：Game CI 46815656991 regression/container 成功，Pages 46815655110 成功。新增发布门禁尚未在本会话执行，需核实对应 SHA CI。新增浏览器测试是真实引擎+软件 WebGL 的启动/短步/返回抽样，不代表真实设备、60组合完赛或公网容量。授权与生产验收未完成。

- 601caef：Game CI 46816204232 regression/container 全成功，包括新增服务端专项、静态检查、真实软件WebGL 12世界/5模式抽样。
- RELEASE 02：新增九个重制角色的名称与肖像断言、重新启用17角色存档与模型生命周期回归、统一衣橱DOM、真实软件WebGL逐角色几何检查。新CI尚未确认；未做手机、人工美术/IP审查或生产部署。

- 86badf8：Game CI 46817029387 regression/container 全部成功，包含 RELEASE 02 新增的17角色真实软件WebGL几何与统一衣橱回归。
- RELEASE 03：新增全屏浏览器门禁（真实 Chromium 及模拟拒绝/退出/PWA 等边界），本轮尚未执行完成。真机、手机温度/性能、实际美术人工审核和公网联机均无实测结果。未部署生产。

- 65b9764：Game CI 46817577239 完整成功，Pages成功。
- MOTION I / MOUNTS I：新增距离驱动步态、接近速度边界、阶段顺序、五座驾配置和旧档兼容、软件WebGL强制摔车和切换座驾测试。新提交CI待确认，未运行真实手机或人工动作验收；未部署生产。

- 18582b9：Game CI 46820566792 regression/container 成功，Pages成功。
- MOUNTS II：新增三款独立座驾profile、运动边界、备份往返、真实WebGL几何/车壳隐藏/骑姿/翼/摔车重新登乘/恢复旧车测试；新CI待核实。无实机、截图或人工美术验收，不声称已经上线。


- MOUNTS III：扩展 tests/vehicle_test.mjs（12款唯一ID、七个独立模型配置、尾部动画确定性/幅度/减动效与摔车复位）、tests/quality_test.mjs（四款JSON往返）、tests/release_browser_test.py（四款实际Three.js模型、有限几何、轮廓隐藏、翼/尾与摔车登乘、单款<18000三角面）。本次通过GitHub连接器编辑源码，当前容器无法解析GitHub域名，未执行本地Node/Chromium；新提交CI待核实。未实测真实手机/GPU或公网，未部署生产。

- 基线 3f66872：Game CI 46822220609 的 container（含真实软件WebGL）成功，regression 因 immersion_test.mjs 旧座舱固定字符串断言失败；本版对齐实际创意座驾隐藏传统仪表的逻辑，不修改该行为。修复尚待新CI确认。

- a69410c：Game CI 46823267425 两项失败，日志显示 smoke 与三项历史美术测试仍固定 p21；本轮同步这四处断言至 p22，未降低测试要求。等待新提交CI。


- p22 基线 f43dda1：Game CI 46823520815 completed/success，以对应运行日志为准。
- MOUNTS IV：扩展 vehicle_test.mjs 的7种主题、确定性有限采样、低/中/高与减动效预算、拟声单次/冷却/静音和猫头鹰滑翔；扩展 release_browser_test.py 的七款实际Three.js实例池检查（启停氮气、暂停、减少动态、摔车、换回sport）。p23与smoke/三项历史美术断言同步。当前容器 git ls-remote 无法解析 GitHub 域名，未本地运行完整Node/Chromium；新CI待核实。真实手机、音效主观听感及生产未验收。


- p23 基线 315e77b：Game CI 46824466797 completed/success，以对应运行日志为准。
- MOUNTS V：新增 vehicle_test.mjs 七款待机数值的确定性/差异/边界/减动效、幼龙打盹和咸鱼扑腾、拖动时办公椅自动转角禁用；扩展 release_browser_test.py 七款实际WebGL车库副本检查（动画推进、比赛头/尾不变、减动效复位、骑手页和关闭清理、恢复sport）。p24与smoke/三项历史美术断言同步。本轮通过GitHub连接器修改，未执行本地完整Node/Chromium；新CI待核实。真实手机、主观美术和生产均未验收。


- p24 基线 19ffe93：Game CI 46825175838 completed/success，容器任务（软件WebGL）已确认成功，以运行日志为准。
- MOUNTS VI：新增七种互动纯函数的动作边界、平滑首尾、1.8秒冷却、减动效、拖动抑制、轻点判定；扩展实际浏览器测试，七款分别执行鼠标回拖、真实点击、动作结束、键盘及减少动态效果，并核对比赛头部/尾部未变。p25同步静态缓存与历史美术断言。本轮未执行本地完整Node/Chromium，最新CI待确认；手机真实触控/多指、美术和生产未验收。


- p25 基线 dbfdc98：Game CI 46825821098 completed/success，容器任务（软件WebGL）已确认成功，以运行日志为准。
- MOUNTS FINAL：新增纯函数抓握目标、12款镜头范围、车库包络/像素倍率、原手臂适配器与指定目标误差测试；扩展 release_browser_test.py 五款实际Three.js手部坐标误差和低画质车库DPR检查，保留12款、摔车、专属粒子、待机、点击、键盘、减动效等门禁。p26与历史断言同步。本轮通过GitHub连接器编辑源码，未执行本地完整Node/Chromium，最新CI待核实。实际GPU帧率、主观美术、服装穿插、音效、公网及生产仍待验收。


- p26 基线 4a8c08d：Game CI 46826711751 completed/success，Pages完成；真实设备结果未提供。
- PERFORMANCE I：扩展 performance_n_test.mjs（固定环形窗口、百分位/1% Low、无样本空值、GPU查询双桩验证未ready不读取、单在途、ns→ms、disjoint丢弃、取消、无扩展及上下文丢失），release_browser_test.py 增加实际rAF的采样/关闭检查和GPU支持状态验证，不设软件WebGL FPS性能门槛。p27同步缓存断言。当前仅通过GitHub连接器修改，未执行本地完整Node/Chromium；新CI待核实。没有真实硬件GPU耗时/性能增益实测，未部署生产。


- p27 基线 61f76c3：Game CI 46828175706 regression 失败、container（含软件WebGL）通过，日志显示 startup_test.mjs 与 immersion_test.mjs 两处固定字符串断言没有同步PERFORMANCE I的finally及回放暂停；p28修正对应断言并保留语义。
- UI REFINEMENT：更新 playability_ui_test.py 的390×844逻辑横屏、844×390实体横屏及1440×900桌面检查；四图网格、分类不改变选择、显式点击改变赛道、无轮播控件、原设置ID唯一、三个分类切换、8个静态/动态设置弹窗边界、暂停设置和结算回归。p28同步缓存断言。通过GitHub连接器编辑，未执行本地完整Node/Chromium；新CI待确认。真机触控、安全区、系统键盘及生产未验收。


- p28基线080bce7：Game CI 46829488967 completed/success（regression与container均通过），Pages完成。真实设备未验收。
- PERFORMANCE II：扩展performance_n_test.mjs（30/60/90/120/144Hz回调与五档限帧组合、模拟累计距离、切换/隐藏/恢复/异常长帧不补绘、30FPS及显示受限高刷不误降画质、持续压力、自适应预算和实际loop门控顺序）；quality_test.mjs（设置与旧格式备份往返）；playability_ui_test.py（图形分类与帧率独立）；release_browser_test.py（真实软件WebGL 30FPS上限与采样）。同步回放生命周期断言与p29缓存。当前通过GitHub连接器编辑，未执行本地完整Node/Chromium；新提交CI待核实；未测真实GPU、手机帧率、功耗、发热、公网和生产。


- p29基线654fa49：Game CI 46830556577 container成功，regression失败；日志确认jump_performance_test旧adaptFrame(drawMs及release_test旧returnToMenu固定字符串未同步。本轮修复对应断言，保持实际运行行为。
- PERFORMANCE III：扩展performance_n_test.mjs（高清优先阶梯、固定/流畅策略、设备像素与尺寸上限、后处理开关和低画质直出）、quality_test.mjs（四项设置及备份）、playability_ui_test.py（横屏图形配置控件）、release_browser_test.py（实际ShaderPass、125%绘图缓冲及texel、恢复低画质直出、着色器错误监听）。p30缓存同步。通过GitHub连接器编辑，未本地执行完整Node/Chromium，新CI待核实。真实GPU帧率、画质主观对比、手机发热及生产未验收。


- p30基线90ac393：Game CI 46831569092 container成功、regression失败，日志确认terrain_test.mjs仍检查旧renderSettings.bloom分支，本轮同步实际visualBudget.post分支。
- PERFORMANCE IV：扩展performance_n_test.mjs（距离滞回、动作强制细节、非索引合批与实例排除、实际渲染门控顺序），release_browser_test.py（真实Three.js的20对手、60实例网格、560原零件、2个实例几何与4种共享基础几何、LOD可见性与骑手/根节点不受影响），保留原12图/17骑手/12座驾/碰撞回归。p31同步缓存断言。通过GitHub连接器修改，未在本地执行完整Node/Chromium；新CI待核实。没有真实GPU对比、手机性能与生产验收。

- 新增对手同屏的真实rAF绘制及Shader错误检查；软件WebGL仍仅功能检查。


- p31基线19407b4：Game CI 46832904897 completed/success（regression与container均通过），Pages完成。
- PERFORMANCE V：扩展performance_n_test.mjs（Bloom独立尺寸、光影预算边界、阴影时间/位移触发、点光优先级及容量）；release_browser_test.py（真实Three.js高画质Bloom首层实际尺寸与主画面尺寸、阴影范围、低画质直接渲染/光源容量）。同步p32缓存与历史断言。通过GitHub连接器编辑，未本地执行完整Node/Chromium；新CI待确认，未测真实GPU帧率、实际泛光与阴影观感、手机热量或生产环境。


- p32基线1c619a1：Game CI 46833970572 completed/success，Pages完成。
- PERFORMANCE VI：源代码纯函数抽查已通过（CPU重负载预算、预热0/1/2顺序与失败回退、粒子复用输出一致、天气雨量收敛）；扩展performance_n_test.mjs、climate_test.mjs、startup_test.mjs、release_test.mjs（同步实际build预算fixture和准备帧断言），release_browser_test.py增加实际软件WebGL预热及诊断验收。p33缓存同步。通过GitHub连接器修改；未执行本地完整Node/Chromium，新CI待核实。真实1%Low/GC/CPU/GPU、长局手机发热、生产未验收。


- p33基线cc9875d：Game CI 46834873432 regression及container均completed/success，Pages成功。
- PERFORMANCE VII：源代码能力/配置抽查8项通过（合成adapter，不是硬件）；performance_n_test.mjs新增配置边界、HTTPS、无API、无adapter、失败、能力、取消与惰性加载隔离；release_browser_test.py新增独立WebGL2实际离屏绘制/像素读回、WebGPU能力结果及主渲染器保持验收。tests/run.cjs检查新模块语法；p34同步缓存。当前经GitHub连接器修改，未本地完整Node/Chromium；新CI待核实。WebGPU真实设备绘制和性能对照尚未验证，不能用软件WebGL或模拟adapter替代。未部署生产。


- p34基线2fe002d：Game CI 46835749406 regression及container completed/success，Pages成功。
- PERFORMANCE FINAL：源代码资源趋势抽查通过（5点进入3容量、保留首点/峰值/差值、重置）；performance_n_test.mjs扩展无效值和快照隔离，release_browser_test.py扩展schema 2和资源趋势；新增实际rAF benchmark smoke/full/soak及CI报告artifact。p35缓存同步。经GitHub连接器修改，未在本地执行完整Node/Chromium、full及soak；本轮新CI待核实。真实GPU FPS、温度、长局内存、手机及生产验收仍待完成。软件渲染不设最低FPS门槛，不能宣称实际性能提升百分比。


- p35基线668dcd0：Game CI 46836597066 regression/container及18组合软件WebGL矩阵均通过，Pages成功。仍非真机硬件性能验收。
- p36 MOBILE POLISH：playability_ui_test.py覆盖实体/逻辑横屏、单开赛入口、攻击/氮气位置、车库双列与自定义装备选择、全部静态弹窗含GPU实验室、图形设置及节能配置；同步guest_ui_test/v13a_ui_test的选择方式与历史性能门控断言。通过GitHub连接器修改，未执行本地完整Node/Chromium、iOS Safari/PWA实机或热量测量；新CI待核实。


- p36基线06750a0：Game CI 46839848911 regression/container completed/success。
- ONLINE I：新增 tests/online_reconnect_test.py，覆盖私发凭证、错误race/token、禁止在线接管、旧连接失效、ID/lane/seq/位置与结果保持、位移窗口重置、过期与清理、rematch撤销、legacy/混合/非纯竞速/永久退出，以及ASGI WebSocket关闭后重连。加入CI联机回归。通过GitHub连接器修改，未本地执行完整测试，新CI待确认；浏览器UI未接入、公网与生产未验收。


- ONLINE II：扩展tests/online_reconnect_test.py，覆盖保守巡航、位置和速度渐变、序列保留、时间步上限、倒计时与倒地恢复、代驾完赛只结算一次、席位超时后比赛延续、房主移交、重连停止代驾及ASGI WebSocket实际移动快照。ONLINE I CI在本轮开始检查时仍运行中；本轮通过GitHub连接器修改，未执行本地Python完整回归，新CI待确认；前端、真实设备及公网未验收。

- ONLINE I最终CI 46841277679：container成功，regression失败；原纯函数重连测试全部通过，TestClient退出时concurrent.futures.CancelledError。ONLINE II补丁改用真实本地Uvicorn + websockets客户端，接收设置12秒超时，不吞掉测试异常；待新CI验证。


- ONLINE II 最终提交5fc1ff5：Game CI 46842056703 regression/container均completed/success（含本地真实WebSocket代驾与重连）。
- ONLINE III：新增浏览器mock传输/引擎5视口重连流程（暂离、凭证、可重试拒绝、恢复序号、重复快照、断线和结果），服务端认证放弃与过期规则；UI脚本语法抽查通过，p37缓存同步。未本地执行完整Python/Node/Chromium，新CI待确认；刷新实际存储与双浏览器真实引擎恢复、手机公网待验收。


### ONLINE FINAL · 永不掉队（开发候选）
- 纯竞速结算时自动移交离线房主权限；重连不夺回新房主权限。比赛中仍保留原房主席位，彻底退出或超时按现有规则移交。
- 纯竞速结算冻结结果名单 `resultPlayers`，席位退出/过期不再改变已结算名次；重赛清空归档。比赛截止后拒绝迟到冲线。PWA p38，协议 6、存档不变。
- 新增三真实 WebSocket 客户端连续三次重连、TCP 异常断开、重复凭证拒绝及房主彻底离场测试；增加辅助结算、房主移交、过期名次稳定、比赛时限回归。格斗、道具、逃亡仍使用旧退出规则。

本次提交前未执行本地全量测试：开发容器无法解析 GitHub 域名，源码通过 GitHub 连接器修改。新增脚本随现有 CI 门禁运行；新增结果未验证前不得标记通过。公网、真实手机及多设备 3D 体验仍未验收。

- CI 46843872541：container 成功，regression 在 npm test 中因三份历史美术测试仍硬编码 p37 而失败；本次修正三处版本断言到 p38，未跳过测试。后续 CI 待确认，联机专项未由该次失败的 regression 执行。


### PLAYABILITY I · 速度狂热（开发候选）
- 单机高速超车采用移动双方的相对位移、速度、横向净空及实际碰撞/高度校验，每名对手单局最多记一次；车流擦身沿用原连续接触区判定，纯竞速新增仅表现反馈。4.5秒连续超车/擦身合并计数，碰撞、摔车、复位清连击，暂停冻结比赛时钟；本局结算展示超车/擦身/最高连击，不写存档、不新增奖励。原道具/经典赛擦身氮气最多+12、2秒冷却保留，显示实际增量。
- 复用原速度HUD NITRO位置、原2D速度线、原FOV/音频节点，连击显示2.2秒，短脉冲0.65秒，声音提示至少间隔0.28秒；增强单机巡航边缘速度感、发动机滤波、氮气声浪，仍限制65/40/24条速度线、强度1、附加FOV15.6度；减少动态效果关闭速度线/FOV，静音及后台保持原规则。无新3D模型/灯光/纹理，联机不启用新增表现，物理/氮气消耗恢复/奖励/协议6不变。
- 接力：src/drive-feel.js cleanOvertake/speedRun/syncSpeedRun/recordSpeedRun/speedMoment/speedFeedback；src/game.js speedEvent、rival/traffic substep、drawRush、finishSession、audioFrame；src/immersion.js windMix。PWA p39。新增专项覆盖正反向、净空/碰撞/低速/腾空拒绝、连击超时/中断、视觉上限与静音。

基线 ff3d203 的 Game CI 46845247237 已通过。当前工作环境 GitHub DNS 不可解析，未本地 clone/npm test；通过 GitHub 提交触发实际仓库 CI，结果以 Actions 为准。真实设备视觉、音频、帧时间及发热未验证。

- 本轮额外在 JS 隔离运行环境从已提交源码执行 drive_feel_test.mjs（替代 Node assert 的等值断言适配器）28/28；实际 windMix 专项 5/5；game.js 去除模块 import 后语法编译通过，缓存入口/worker/PWA/smoke 版本一致 p39。这不替代完整 npm test、真实浏览器和真机验收。完整 CI 仍在运行。


### PLAYABILITY II · 暴力美学（开发候选）
- 棍棒暖色重击、铁链冷色多段弧光及金属短音；独立确认命中/反击/击倒/格挡/闪避/挥空/受击的有界反馈。单机武器手臂动作视觉峰值前移，联机保持服务器蓄力时序；只消费真实结算事件，挥空与闪避不显示命中粒子。保留原0.025秒单机命中停顿、攻击距离、伤害、冷却、氮气奖励、击倒和联机裁决，不新增攻击方式。
- 复用combatFX画布与已有音频节点，最多14/10/6个命中粒子，高/中/低画质弧光按档收敛，不新增常驻3D资源、灯光或纹理；减少动态效果仅显示短文字，不绘制弧光与粒子。暂停、结束、回菜单、重赛清理提示；联机不新增命中停顿或协议字段。
- 接力：src/drive-feel.js combatStyle/combatMotion/combatMoment；src/game.js combatDraw/resolveStrike/onlineCombatEvent/pose。PWA p40。新增武器曲线、七类事件、粒子预算和实际攻防路径断言；修复p39四份结算VM夹具缺失speedStats的问题，保留原断言并补充统计展示验证。

基线 bee0f0f 的 CI 46846673624：container 成功，regression 在 npm test 因 session/release/v131b_gameplay/career 独立结算夹具未注入 speedStats 而失败。本轮修复夹具并增加结果统计断言，不跳过原测试。当前环境 git ls-remote 因 DNS 失败；通过连接器交付，新增 CI 待核实，真实 GPU、设备音画体验未测。

- 隔离 JS 执行已提交纯函数及现有 drive_feel_test.mjs（断言适配）31/31；提取真实 resolveStrike 验证命中/反击/击倒/挥空/格挡 5/5，原氮气及命中停顿断言通过；canvas mock 低画质/减动效/暂停清理/挥空 4/4；game.js 去除 import 后语法编译通过。非完整 Node/浏览器/真机运行。


### PLAYABILITY III · 瞬息万变（开发候选）
- 11个实际世界主题共23个地图专属事件模板；时空裂隙按当前世界选择。单机经典/道具赛沿用原事件系统，随机选取且同主题不连续重复，落石、散落货物、临时封道、巨兽、能量屏障、碎冰和沙尘路障复用低多边形资源。恐龙/巨兽类为局部障碍表现，沙尘为局部路障而非整屏天气模拟。
- 事件提前至少420米（或当前车速×4秒），仅在终点前220米之外、允许绕行的路段生成；红色危险带、绿色绕行标记、HUD方向及剩余距离，筛选主路候选安全侧和已知断桥、时空门；不能找到合适位置则延期。普通事件与现有巨兽互斥，穿越世界清理旧事件。安全侧是几何与道路检查，不保证没有动态交通。
- 保留原成功避险150金币奖励，不新增经济机制；只在实际前进、从入口接近、无命中且完整通过时结算一次，拒绝逆向及大跨度跳变。保留原碰撞、飞跃/能量冲刺规则的基本机制，事件尺寸与生成位置按新模板调整。纯竞速/计时/自由驾驶、联机、存档和协议6不变。PWA p41。
- 复用一次活动事件、原事件物体和材质释放流程；不新增常驻灯光、纹理、渲染循环；事件模型关闭阴影，危险带不闪烁。实际GPU与手机观感仍需验证。
- 接力：src/drive-feel.js roadEventOptions/planRoadEvent/roadEventWarning/roadEventDue；src/game.js spawnEvent/chaosStep/clearEvent/extraStep/worldUpdate。回归修复 p40 CI 的 v131b_gameplay_test.mjs 敌方攻击片段重复 const rivalContacts、闪避 beep mock，并更新旧 hazard 测试夹具，保持原断言。

基线 73d6c48 的 CI 46848051123：Docker container 成功，regression 在 npm test 因 v131b_gameplay_test.mjs 抽取片段重复声明 rivalContacts 失败。本轮修复测试片段边界，保留原AI攻击逻辑测试。本环境此前无法直接克隆 GitHub，连接器交付；新 CI 待核实。真实浏览器与设备未验收。

- 本轮隔离JS环境执行实际已提交 drive_feel_test.mjs（等值断言适配器）34/34；game.js 去除模块 import 后语法编译通过；实际 AI windup 片段测试 6/6（命中、距离、侧向、腾空、护盾、倒地）；实际 chaosStep + sweptContact 逻辑隔离测试 6/6（干净通过、重复奖励、碰撞、跳变、巨兽互斥、无安全位置延期），非完整浏览器或真实设备测试。完整CI待确认。


### PLAYABILITY IV · 宿敌降临（开发候选）
- 单机20名对手分配5类固定驾驶性格（每类4名）：狂暴、技术、稳健、冲刺、机会。性格统一控制观察距离、安全间距、换道倾向、弯道速度、攻击概率、氮气时机与持续时间；附近对手姓名标签追加短性格名，沿用原显示数量/距离限制。
- 新增对手独立氮气池（100初始、每秒消耗16/恢复8，使用原 nitroStep），有起步阈值、有限冲刺时间和间隔；危险、弯道、坡度、路段锁定、减速或腾空时不启动/继续主动氮气。最后500米只提高使用意愿，不额外免费提速；道具赛既有道具冲刺不叠加主动氮气。取消原按玩家差距的战斗追赶和免费末段速度加成，保留出场档位和难度基础速度，目标速度上限91m/s，非立即硬截断已有速度。
- 普通随机事件及巨兽纳入现有AI障碍快照，保留断桥/分支强制走线优先、已有攻击前摇/伤害/冷却；不改玩家动力、奖励、联机协议6及服务器AI。不新增3D资源/光源/纹理，不提高原避障规划频率；真实帧时间仍待测。
- 接力：src/racecraft.js tactics/rivalIntent/resetRivalBoost/rivalBoostStep/planRival/rivalTarget；src/game.js assignRivals、updateRivalLabels及单机rival substep。PWA p42。更新旧追赶/末段加速测试以匹配用户批准的公平策略，新增五类差异、氮气预算、障碍净空、风险中断、非格斗行为隔离测试。

基线 6d5d8f6 的 Game CI 46849286681：regression 与 container 均成功，PLAYABILITY III 的完整 CI 已确认通过。p42 的完整CI及真实浏览器/手机验收待确认。

- p42 隔离 JS 执行实际提交的 racecraft_test.mjs（Node assert/文件读取适配）30/30；game.js 移除模块 import 后语法编译通过。相同60秒模拟路况（周期性安全窗口、末10秒冲刺意愿）下狂暴/技术/稳健/冲刺/机会的主动氮气累计分别19.4/14.6/9.8/18.3/17.0秒，启动次数21/11/11/7/11，体现决策差异；不代表真实比赛耗时或难度。完整CI与真机验证仍待核实。


### PLAYABILITY V · 绝地逆袭（开发候选）
- 单机有排名的3/6公里比赛加入真实赛况节奏：开局600米、中段、最后1公里、最后500米；阶段仅向前推进，后退/复位不重复触发。右侧HUD复用既有网格，显示简短阶段与最近前车/后车纵向距离，无额外遮屏、动画、音频节点或GPU资源。
- 开局记录真实发车排名，每0.2秒取样实际距离排名与前后车间距，里程碑及冲线强制取样。末段净升至少2位时尝试保存一次“末段超越”精彩回放，沿用原回放容量及冲线优先逻辑；结算展示全程/末段净升降与冲线近距离情况（距离不是正式时间差）。不新增持久存档字段，不改变排名、金币、成就、玩家/AI物理、难度或联机协议6；不引入任何追赶加成。计时/自由驾驶、联机不启用。
- 接力：src/racecraft.js raceSnapshot/racePhase/resetRacePulse/racePulseStep/racePulseText/racePulseSummary；src/game.js reset/returnToMenu/loop HUD与原finishSession调用之后的结算显示。PWA p43。新增阶段边界、取样/退回、真实排名、末段回放、结果冻结与落败不虚报逆袭的测试；实际3D、手机横屏布局和玩法张力仍待实机验收。

基线 70c9136 的 CI 46850236800 状态：container=in_progress、regression=success。p43完整CI与实机验证待确认。

- 上一轮 p42 主分支 Game CI 46850236800 的 regression/container 均已确认成功。
- p43 隔离 JS 执行实际提交 racecraft_test.mjs（Node assert/文件读取适配）36/36；game.js 去除模块 import 后语法编译通过；实际主循环结算片段模拟 3/3（有排名单机触发一次末段回放与净升结算，计时保留原结果，联机不采样或生成单机回放）。以上不是完整 Node/浏览器/真实设备运行，p43 完整 CI 待确认。


### PLAYABILITY VI · 荣耀征途（开发候选）
- 复用骑手成就弹窗：新增每日挑战、累计驾驶数据及7个永久驾驶称号。每日从6个模板确定性轮换3项，UTC 00:00（北京时间08:00）按完赛日期结算；同日每任务只计一次荣誉，日期回拨不重复领取，错过日期无惩罚、不补签、不发金币或性能奖励。称号为永久收藏展示，暂不支持装备到骑手名牌；旧生涯星级、地图勋章、限定尾焰不变。
- 仅3/6km单机正式完赛（含计时）累计场次、完赛里程、零碰撞/零复位场次、前三与完成挑战数；自由驾驶、未完赛、QA和联机不计；计时不计前三。新增统计从p44开始，不推算历史里程；原有地图探索记录可直接解锁对应称号。结果页追加新称号和完成挑战提示。
- 荣誉数据使用可选 progress.glory；cleanProgress 清洗有界计数、日期及每日进度，旧存档无字段时保持原形状，现有 JSON v1/手动云备份可携带；不变更服务端数据库/协议6。旧版本客户端可能丢弃新字段，回滚前导出备份。纯本地荣誉依赖设备时间与存档，不属于服务器权威排名，手工恢复旧备份不保证防重复。
- 接力：src/session.js cleanGlory/gloryDay/dailyChallenges/glorySummary/completeGlory/completeProgress；src/game.js renderGlory/finishSession；index.html achievementDialog。PWA p44。修复p43 CI 的同距离后车间距负零（-0）；新增荣誉轮换、日期回拨、无效模式、旧存档与备份回归。

基线 cbef6bf 的 CI 46850997855：regression 在 racecraft snapshot 严格断言因 -0 与 0 不同失败；本轮修复实际函数而非放宽断言。p44 完整CI与真实设备、云备份实机操作待确认。

- p44 隔离 JS 运行实际 session_test.mjs（严格 Object.is 深比较及小型 VM/文件读取适配）30/30、racecraft_test.mjs 36/36（含负零修复），新增 quality_test.mjs 备份往返专项通过；game.js 去除模块 import 后语法编译通过。将 session 统计/退出状态移动至全部测试之后，避免末尾测试失败被掩盖。上述不是完整 Node、浏览器、云服务器或真实设备验收。


### PLAYABILITY VII · 兄弟并肩（开发候选）
- 好友房间新增连续友谊赛：纯竞速、公路格斗、道具格斗独立积分榜，至少两席仍在房间时结算有效回合；按无AI辅助的真人完赛时间排名，积分10/8/6/5/4/3/2/1，同毫秒并列共享名次积分；未完赛、AI辅助与补位机器人不计分，取消比赛不计回合。最快骑手、格斗命中最多的公路斗士、拾取最多的道具达人以服务器已确认数据产生，正数并列均获称号。
- 服务器按 race ID 及房间阶段防重复结算，保留现有重连身份、结果归档与房主移交。累计积分、胜场及完赛次数仅房间内有效；每模式最多32个历史身份，达到容量按插入顺序淘汰已离房身份，保留在房席位；重新加入是新身份，同名不继承；房间关闭、进程重启后清空。房主可在准备阶段确认重置当前模式积分。合作逃亡沿用团队结果，无个人积分；不改变现有物理、协议6、奖励或存档。
- 原联机弹窗增加可滚动积分榜、最近一局荣誉及重置入口，单场结算追加积分与称号；下一场按钮回到准备阶段，仍需至少两人全员准备。旧协议6客户端忽略新增可选series字段；新客户端面对旧服务端自动隐藏榜单。仅大厅/结算发送榜单，不增加比赛高频快照或3D渲染资源。PWA p45。
- 接力：server/online_series.py settle/snapshot，server/app.py Room.settle/snapshot/series_reset；src/online.js render，src/game.js result。原联机仍为服务器接收时间及合理性检查的状态同步，不是权威物理或防作弊竞技排名，积分仅供好友娱乐。

基线 61f1a54 的 Game CI 46851962598：regression 与 container 全部通过。p45 新增服务器连续回合、代驾排除、重连身份、同分并列、模式隔离、房主权限、取消/逃亡以及客户端兼容测试。真实公网多设备比赛仍未验收。

- p45 开发容器 DNS 无法直接 clone GitHub；从提交 f84946a 复制实际 server/online_series.py 并校验 Git blob 0090cfd9f43b3bf4b74b9310747255fedaa1eddc 一致，在本机 Python 执行隔离模块9/9（完赛/DNF/机器人、重复结算、并列/代驾、离房/同名、模式/称号、阶段隔离、单人不计、历史容量、保留席位状态）；实际 online.js 在 JS 隔离环境的 DOM/Socket doubles 验证7/7（榜单显示、积分行、房主重置、非房主/榜单刷新、本局称号、代驾、旧协议兼容）。JS语法编译通过（game.js移除模块import）。新增 Room/handle 集成用例已接入现有 CI，尚未执行完整回归或公网多设备实战。

- p45 首次 CI 46852684684：Node 测试阶段已通过，源码与容器 smoke 因 index.html 遗留 p44 缓存引用失败；本次同步全部 HTML 缓存引用至 p45，保持 smoke 断言不变。修复后完整 CI 待确认。


### PLAYABILITY FINAL · 意犹未尽（开发收官候选）
- 玩家流程审查：技术/机会型AI的超车氮气意愿改为真实较慢移动前车与可用换道路线，不把普通换道、静止事件、异层车辆当成超车；保持原速度、氮气消耗、规划频率、伤害与难度，未实测真实玩家胜率，不擅调数值。
- 纯竞速（包括旧客户端）、公路格斗、道具赛均冻结深拷贝结算名单，离房不再改变已结算名次；重赛清理旧名单。房间累计积分按积分、胜场、完赛数相同并列排名；旧服务端缺rank时客户端仍可显示。合作逃亡团队结算与协议6保持。
- 房间准备/开赛/下一场按钮放到累计积分榜之前，避免小屏滚动寻找入口；联机返回按钮文案统一；无精彩片段时禁用结算回放按钮，有真实片段才启用，重赛清理旧状态；荣誉提示不在结算高光中重复展示，长文字可换行。
- 回归门禁追加真实 Three.js + 软件 WebGL 的四种单机完赛、暂停、重赛与返回菜单路径（QA预置位置缩短比赛，非完整真人比赛）；原12地图、座驾、恢复、渲染、云存档和真实WebSocket测试保留。新增真实超车意愿、并列、结算冻结/离房/重赛断言。PWA p46；不增加3D常驻资源、协议、金币或新系统。
- PLAYABILITY 八阶段功能冻结。代码收官不等于正式发行：必须保留真实手机实体/逻辑横屏、GPU/温度、多局人类玩法体验、2–8人公网/WSS与断网重连、存档备份/回滚及素材权利等验收门禁。不得以软件WebGL或模拟测试冒充真人游玩。正式发布固定完整CI成功SHA并单独确认，不自动部署。

基线 1a3760d 的 Game CI 46853102979 / 46853104886 均已成功。p46新增专项与浏览器流程待验证；当前容器 git ls-remote 无法解析 GitHub，不能本地完整 checkout 或真实设备游玩。以实际专项、Actions与最终实机记录为准。

- p46 专项：实际提交 racecraft_test.mjs 在隔离JS运行环境（严格断言/文件读取适配）37/37；online_resilience_test.cjs 使用同一环境与DOM/Socket doubles 20/20（真实榜单两个第一名文本）；game/online/ui JS语法通过（game移除模块import），七个PWA引用均为p46，按钮位于榜单前。复制实际 server/online_series.py 至本机并确认 Git blob 87d32ca4540ae9ab85e70a784b928b827702eefa，在Python执行6组断言通过：并列与代驾、幂等、离房保留、重赛、模式隔离、赛中不发榜单。完整Room/WebSocket与软件WebGL新增四模式流程由CI执行，真实设备与真人多局仍未验收。


### MOBILE FINAL · 横屏确认与首页全屏（p47）
- 用户反馈暂停→返回主菜单触发系统竖屏 confirm。退出单机、退出联机、重开比赛统一使用原 racePause 内的游戏确认视图；取消/ESC 返回暂停菜单，不提前恢复操作，确认后执行原退出/重开路径。保持逻辑横屏和实体横屏，不新增原生对话框或新的独立渲染层。
- 手机首次有效可信点击从首页 overlay 扩展到整个游戏页面（非比赛阶段），包括其他可用入口；不依赖开始比赛、不增加确认页，不劫持输入、系统选择器或分享/安装/显式全屏等操作。浏览器需要 transient user activation；不支持、拒绝、主动退出后不循环强制，PWA独立模式无需重复请求。直接打开网址不能保证系统全屏；iPhone建议主屏幕Web App，横屏布局始终保留。
- 接力：src/game.js raceMenuConfirm/openRaceMenu；src/viewport.js firstMenuGesture；styles/refined.css。更新真实Chromium DOM布局、取消/ESC/确认、手机非overlay首次触摸和桌面保持原策略测试，PWA p47。协议6、物理、存档不变；不自动部署。

基线 be97ea7 的 Game CI 46854766754 / 46854764852 已全部通过；p47 新增测试与真实iPhone/Android验收待确认。

- p47 实际提交 JS 语法编译通过（game.js 去除 import）；实际 raceMenuConfirm/openRaceMenu 函数 DOM doubles 9/9（暂停、退出确认、取消、ESC、重开、完赛防迟到确认、联机不暂停、联机文案、退出）；viewport.js 可信交互策略 doubles 5/5（手机/桌面/独立PWA/不支持/拒绝，均核对无加载请求与不重复申请）；7处缓存版本一致。git ls-remote DNS 失败，完整真实 Chromium DOM 测试已更新并交由CI执行，未实测iOS/Android系统全屏。


### DANGER ALERT · 危机预判（漫画警告 p48）
- 原 dangerHUD 改成漫画式黑色粗描边、黄色/红色卡片、倾斜警告标题与行动条，顶部居中、pointer-events:none，无暂停/遮屏/新3D资源，减少动态效果支持。文字按10Hz刷新；同一危险每级短音提示、全局冷却，遵守原静音/后台策略。
- 以当前正向速度和前方障碍相对速度估算接触时间；提前5秒黄色提示，2秒且风险在当前路径上升级红色；避开中心断桥/随机事件时提示保持侧向，不强制转向。巨兽移动路线不承诺固定安全侧。按紧迫程度显示一个风险。覆盖固定断桥（查询范围随速度扩大，原碰撞不变）、已生成随机事件/巨兽、警察路障、同路径快速接近车流（不依赖渲染距离，至少12m/s相对速度）、接近路侧恐龙及联机固定路障。不提醒所有路边装饰或远程玩家。事件/巨兽生成尽量提前5秒（考虑终点及可用路线），加速、突变、网络延迟等可能缩短实际预警时间。
- 退出、重赛、暂停、完赛清理；不改车辆动力、碰撞、奖励、存档或协议6。修复p47快速关闭再打开暂停菜单时过期close事件可能改变当前暂停状态；增加实际Chromium漫画HUD布局回归与纯函数预警测试。真实驾驶识别、音量与手机GPU体验待验收。

基线 p47 CI 46856381592：container成功，regression在 playability_ui_test.py 的 paused断言失败；本轮修复旧close事件抢占新菜单，未删除原断言。p48完整CI及真机待确认。

- p48 实际源码 drive_feel_test.mjs 隔离 JS 严格断言适配 37/37；真实 updateDanger 函数 DOM doubles 7/7（440米断桥提前预警、紧急升级、保持安全侧、不可见卡车、暂停清理、联机路障、重置）；game.js 去除模块 import 后语法通过；原250米查询默认值及扩大查询通过；7处PWA版本一致。完整 Chromium DOM/Node/容器CI及真实手机仍待核实。


### MOUNT AUDIO · 万物有声（p49）
- 12款座驾独立持续音色：复用两路引擎和两路喷射振荡器，按座驾选择波形、音高、滤波、振幅节奏；机械类保留换挡/收油，非机械类以速度连续变音；全部座驾独立氮气起始提示，单机及联机本地玩家通用，1.6秒冷却。保留原 mountVoiceCue API，新增 mountAudioMix/mountBoostVoice。
- 座驾持续声基础增益约1.35–1.65倍，氮气约1.30–1.55倍，原7款专属短音增益1.75倍且限制单音.12，风噪约0.75–0.83倍；主音量、碰撞、预警、对手声音不整体提高，保留压缩器、静音、暂停、后台、回放、倒地与原音频启动规则。参数倍率不等于实测响度；实际音色为原创合成，不声称真实动物录音。无新增音频文件、常驻音频节点或GPU资源。
- 接力：src/vehiclefx.js mountAudioProfile/mountAudioMix/mountBoostVoice；src/game.js audioFrame。PWA p49，物理、存档、协议6不变。修复p48 CI release_test 的 returnToMenu 新增 resetDanger 调用导致的源码断言失配；真实手机扬声器/耳机响度和预警可辨识度待验收。

基线 p48 CI 46858623654 regression 在 release_test.mjs 的 returnToMenu 字符串断言失败；本轮更新精确调用链断言。p49完整CI与真实听感待确认。

- p49 隔离JS执行实际提交新增两组座驾音频测试通过：12种音色/12种氮气提示、144组速度与氮气组合、静音/倒地/冷却及参数边界；实际 audioFrame 片段 AudioParam doubles 6/6（鸭子、持续氮气不重复、切换龙、暂停、联机专属声、静音）。game.js 去除模块import后语法通过，PWA七处p49一致。后台事件立即衰减主音量以免停止渲染帧时残留音频。完整 Node/浏览器/容器CI与真实声音验收未确认。


### SOUNDTRACK · 热血律动（p50）
- 原创14个短曲：11个世界主题（时空裂隙按当前世界切换）、菜单主题、胜利与完赛短曲。每世界独立速度、音阶、和声、动机、波形、节奏组合；属于合成街机循环配乐，不声称真实乐器或录音。使用 OfflineAudioContext 以22050Hz双声道分别离线渲染基础层/节奏层，按需渲染，复用缓冲，最多保留2份曲目缓存、1个正在渲染任务及1个活动/1个淡出播放源。不使用第三方歌曲、额外二进制下载或每帧实时合成。离线渲染首次仍有CPU/内存开销；真实听感和发热待验证。
- 首次有效用户点击尝试音频启动；菜单、倒计时、正常比赛、氮气、最后1km、等待结算、危险提示、完赛均由真实游戏状态驱动。氮气/末段改变节奏层音量，黄色/红色危险降低BGM，暂停/后台/回放/静音停止；曲目切换淡出再淡入，短曲一次性播放。浏览器拒绝或不支持OfflineAudioContext时静默降级，现有座驾及警报不受影响。
- 高级设置新增声音分类：音乐40、座驾85、特效80为推荐默认值；座驾/特效默认与p49增益一致，0可独立关闭，设置使用既有rf11settings/JSON备份字段清洗，不迁移数据库。音乐保持主静音和压缩器；危险警报仍属特效，若主动关闭特效则无警报音但视觉预警保留。
- 接力：src/soundtrack.js soundtrackScore/renderSoundtrack/soundtrackState/createSoundtrack；src/game.js soundtrackFrame/audioFrame；src/ui.js 音频设置分类。p50 PWA新模块缓存。修复p49 CI中手机红色危险提示被高特异性黄色默认样式覆盖；不降低原测试标准。不改变物理、联机协议6、奖励，不自动发布。

基线 p49 Game CI 46859585480：Node回归通过，playability_ui_test.py 红色危险提示背景色断言失败；本轮修正CSS优先级。p50完整CI及真实音频体验待核实。

- p50 实际 soundtrack_test.mjs 隔离JS执行4/4（14个原创分轨谱、200–264个循环音符事件、状态与压低音乐、缓存/一次结算、失败降级）；新增 quality_test 音量设置及JSON往返通过；game/ui/quality JS语法编译通过。首轮CI 46860715797 的测试音符上限误设240（实际最大264，仍小于288预算）；第二轮 46860985745 的 performance_n 源码断言未纳入GPU诊断停止音乐调用，已更新精确断言；原性能早退不变。真实Chromium离线PCM检查、横屏音量UI及完整CI待确认，未试听真机。


### MAINTENANCE · 轻装上阵（缓存修订 p51）
- 基线 b01e7bb，main Game CI 46863716719 成功；不增加玩法、不更改运行时版本/存档/协议6、不自动生产部署。
- Service Worker 安装仅预缓存本地代码/HTML/CSS/manifest；49 个素材从自动安装下载移出，仍保留完整 ALLOW 清单、按需缓存及 RF_PREPARE 全量离线准备，缓存隔离与旧页关闭更新策略不变。源码资产合计 3,067,036 字节（未压缩文件大小，非首屏实测流量），贴图 2,877,517 字节；主引擎仍按现有逻辑读取必要材质，不声称免下载全部贴图。离线未准备完整时不得宣称可离线启动。未来替换同名媒体时需保持版本化缓存兼容。
- 29 张地图/骑手列表图及衣柜展示图使用原生 lazy/async；首屏主图和当前骑手保留直接加载。车库第二 WebGL 上下文仅实际打开车库才创建，失败降级且不重复尝试，后续复用；不降画质、不删除现有预览/实验入口。历史测试结果保留作为文档引用证据，未进行无证据的大范围死代码删除。
- 回归：tests/pwa_test.cjs 增加安装请求计数、可选资源失败不阻塞、按需缓存与全量离线；tests/release_browser_test.py 增加首屏不创建车库 canvas、17张衣柜图懒加载、打开与重复打开复用验证。完整 CI、新旧冷/热缓存网络实际测量及 iOS/Android 首次车库打开延迟仍需核实，不能以文件大小估算真实加速比例。


### MAINTENANCE II · 极速启动（缓存 p52）
- 基线 PR #14 p51：CI 46866003218 容器/真实软件 WebGL 成功，regression 因三份历史美术测试固定 p50 失败；改为检查 SW、PWA、HTML 缓存版本一致性，保留原美术资源断言。
- 地图专用 6 张 PNG 改为一次性惰性 getter，初始默认裂隙模式贴图请求由 15 降至 9；原始文件总计延后 916619 字节（非实际网络传输）。现代公路/赛博/侏罗纪在选图时预取，裂隙开赛准备侏罗纪，随机门预告时提前加载目标，地形材质保留原像素/色域/凹凸参数；QA 查询不再意外触发加载。p51 衣柜延迟初始化保留，不进一步延迟与比赛强耦合的核心对象。
- FastAPI src/styles/vendor 采用 GZipMiddleware 级别5、阈值1024；不压缩图片/存档API/WS；不对未版本化模块设置 immutable。Docker smoke 验证 gzip 解压字节完全相同、Vary、体积缩减。Chromium 记录冷启动时间/请求/transferSize，检查专用贴图仅选图触发。新增 fast_start_test.mjs 真实 surfacePack 逻辑+加载器替身测试，并统计源码字节数。
- 新增 tools/assess_textures.py（开发机可选 Pillow）：逐张评估无损 WebP 体积、RGBA 每通道像素校验，不改动源文件。当前无法获取二进制素材到本地执行，未声称实测压缩率，保持 PNG 原画质。未盲删未证实无引用代码，清理三处重复固定版本断言；后续可专项审查 CSS/历史分支。无运行时版本或协议变更，无生产部署；完整 CI 及真机冷/热启动、首赛、听感、发热仍以实际结果为准。


### MAINTENANCE III · 极致精简（缓存 p53）
- 基线 ee5944c，p52 PR CI 46866963671 完整通过；真实软件 Chromium 冷启动观测 4243.1 ms、68 条资源记录、2,581,408 字节资源传输（不含导航）；同源 gzip：game.js 256436→88734 B，Three.js 1272972→263040 B。并非手机或与 p50 同环境的对照数据。
- 赛道 reset、随机传送与返回菜单共用 releaseMenuChunks，清理几何、碰撞锁和待生成队列，消除两份重复释放逻辑；删除 outlet/fish 两个无用局部变量但保留建模调用；移除一处同级完全重复的横屏暂停框宽度 CSS，不合并不同媒体条件的规则。未改物理、存档、联网协议、材质像素、音效和玩法。
- 换装先清理共享资源的预览克隆引用；车库关闭后清除预览渲染列表缓存、保留复用渲染器与共享材质，旧 close 事件不误清重新打开的车库。无强制释放活跃主渲染器上下文。
- 增加引擎就绪 Performance mark 和真实 Chromium 冷启动/三次同 context 热启动记录，区分 ready 时间、观察时间、资源/导航字节和缓存命中；QA 禁用 SW，不代替 PWA/手机测试。新增六次同地图实渲染—退出生命周期验收，记录 renderer.info 几何/纹理数量，检查遗留区块及待生成队列为零、无 context loss/错误；资源计数不是实际 GPU 显存或长期堆泄漏证明。
- CI 回归加入 Pillow 无损 WebP 逐张评估（RGBA 全通道像素一致，记录字节变化、不写素材）；暂不更换 PNG，以免引入色彩管理或跨浏览器兼容变化。版本一致性与离线清单保留；完整 CI、真机启动、连续长时间内存和真实视觉/声音体验需按实测确认。默认 AI 合并 main，不自动部署生产。


### MAINTENANCE FINAL · 返璞归真（功能冻结，保留 p53）
- 2026-12-02，运行时基线 a40bc8785c5920126fc8d9b287dc7a7cfa5e0507。PR #15 的 push CI [46868007264](https://github.com/Frica01/road-fury-xi/actions/runs/46868007264) 与 pull_request CI [46868039034](https://github.com/Frica01/road-fury-xi/actions/runs/46868039034) 两项 job 均成功；main [46868221071](https://github.com/Frica01/road-fury-xi/actions/runs/46868221071) 截至收官检查尚运行，无已知失败。上一轮 p52 main 完整成功。现有证据无需修改运行时代码；本轮只归档证据、冻结范围、明确验收边界，不提升版本或缓存键，不自动部署/打 tag。
- CI 软件 Chromium（QA，禁用 SW）冷启动引擎 ready 687.6 ms，观察 3600.9 ms；三次热启动 ready 437.6/196.2/290.2 ms，均值 308.0 ms，较单次冷样本低 55.2%；观察时间 3145.1/973.6/3037.4 ms。各 68 条 resource 记录，传输字节 2581380/20400/0/20400，导航各 31727 B。cacheHits 指标四次均为 0，不能用该计数推断缓存命中率；传输量仅按 Resource Timing 原始记录解释，不等同真实完整页面流量。p52 的 4243.1 ms 是观察时间，不能与 ready mark 混比。不宣称手机或公网速度。
- 实际软件 WebGL 六次进入/退出：比赛中 geometry 1724/1693/1708/1724/1724/1708，菜单均 1486；纹理始终 11；每轮 chunks/pending 为 0，无 context loss、页面/资源错误。12 世界、5 模式覆盖及车库互动回归通过。该短周期计数不能替代长时间 JavaScript heap/GPU 显存实测。Gzip 解压字节一致：game.js 256283→88711 B，Three.js 1272972→263040 B。
- Pillow 无损 WebP 评估 15/15 RGBA 像素完全一致，原始 PNG 2877517 B→1991512 B，减少 886005 B（30.8%）；fabric-height 反增 1183 B。收益仅是编码实验，不是已部署优化；由于未实测 Safari/Android 浏览器解码、色彩管理及 PWA 完整离线兼容，本轮保留 PNG 与原贴图清单，不改变画质/材质/音效/玩法/协议/存档。若未来独立批准，优先收益大的颜色贴图，数据/高度图保守保留。
- 冻结新玩法、版本号追逐及无证据重构。后续仅响应实际缺陷、设备兼容及上线阻塞；腾讯云真实 HTTPS/WSS、手机实体/逻辑横屏、音频听感、至少 30 分钟发热/内存、冷/热启动与首赛、PWA 断网、真实多人和备份回滚、素材权利仍按原验收清单，未完成不得宣称正式发布。AI 默认交付 main，无需用户手动合并。


### MAINTENANCE · 默认混音微调（用户实玩反馈，2026-12-02）
- p53 收官 main 30b468c 完整 CI 46868847346 已成功。仅调整未设置音量时的默认值：背景音乐 40→65，座驾 85→65，特效 80 不变；HTML 与 soundtrack.js 同步。既有 rf11settings 音量（包括 0/静音和旧默认值的显式保存）保持，不迁移/覆盖。动态配乐、警告压低、音源、主总线、分母校准、玩法、协议及存档格式不变。
- 运行时仍 13.6-RC1；仅 PWA 缓存键 p53→p54，避免旧 HTML 与 JS 混用/缓存新配置不生效。同步 smoke、音频单测、界面和实际软件浏览器默认/显式保存值回归。真实扬声器听感仍待用户试听，非响度实测。遵循功能冻结、自动交付 main、禁止自动生产部署。


### MAINTENANCE · 公路碰撞公平性（用户实玩反馈）
- 基线 p54 main c1405a7 完整 CI 46870604303 成功。单机玩家/AI 摩托车物理接触不再复用重型汽车摔车阈值：普通擦碰/追尾双方按相对闭合速度与前后角色减速并摇晃，持续接触只约束追赶方速度；极严重碰撞（纵向闭合 ≥40 m/s 或横向 ≥22 m/s）双方摔车，护盾/恢复保护各自生效，已倒地对手不重复击倒。无击倒奖励、无新增道具，不改飞跃撞击/拳脚、汽车/卡车/护栏/固定障碍及联机服务器裁决。阈值为首次工程调参，真实手感待玩家体验；不宣称 AI-AI 或公网碰撞改动。
- 实际提取函数回归覆盖普通/高速/双向追尾/侧碰/保护/持续接触/倒地/飞跃，保留全部重型交通测试。运行时 13.6-RC1 不变，缓存 p55；按默认 main 交付规则，无生产部署。

- p55 首次完整 CI 46871788099 发现三个历史源函数提取夹具未包含 bikeFollow/bikeImpact；已补齐，原相对高度重入测试从旧单方摔车计数调整为双方普通接触计数，保留其他原测试。27 项隔离实际函数检查通过；完整新 CI 仍需按实际状态核实。


### HOTFIX · 指尖无界（iPhone 实玩截图反馈）
- p55 main CI 46872096529 容器通过，Node 回归有两条历史 handling O 断言仍按旧 26 m/s 摔车/护盾≤16 判定；改为验证 30 m/s 双方减速、40 m/s 双方摔车、独立护盾，保留原车障标准。
- iPhone Safari 攻击连点后逻辑横屏裁切：截图及源码支持原生手势缩放与视口切换冲突的假设，未真机复现。比赛有效且无弹窗时，限定 handheld scope，阻止 gesture*/dblclick/多指原生缩放；仅 Pointer Events 连续控制 touchend 取消兼容点击，保留单击菜单和设置操作。根/触控区样式加强防缩放和长按选择。视口非 1 倍时用可见 CSS 像素矩形及 offset 校准，不声称程序化重置 Safari zoom；事件按帧合并。菜单/弹窗/桌面缩放不全局禁用，不修改 user-scalable meta。
- 长按攻击复用已有 held j/k + smartAttack/服务器冷却，增加可长按提示、同键多指不重复起击、释放/cancel/lost capture/窗口兜底，弹窗不连击。无新投掷玩法，无战斗数值、协议或运行时版本变化。PWA p56 同步缓存并给变更的 base.css/viewport.js 添加查询版本。Chromium DOM 模拟 zoom/offset、手势作用域及恢复；真实 iOS Safari/PWA 及 Android 多指、地址栏、后台、横竖旋转仍待验收。无腾讯云生产部署。


### SOUND PERSONALITY · 万物皆有声（用户实玩反馈）
- 基线 p56 main 25d144c，完整 Game CI 46875458940 成功，无已知遗留失败。本轮仅声音表现层。12 种座驾独立原创 24kHz mono PCM 短片：鸭双段鼻腔谐波共振/嘎叫拟声、猫头鹰双段低鸣、龙低频咆哮、鱼拍水泡声、剑金属破空、椅子吱呀、云铃音、悬浮/飞船推进及三类机械轰鸣。均为程序合成，不是实录，不承诺真实听感。无外部文件/歌曲/网络资源，按需生成一次，4 个短片 LRU、单同时声源、源结束/停止断开节点，无新增持续振荡器。
- 七场景：车库可信手势（点模型/键盘）、起步、偶尔巡航、氮气上升沿、实际接触计数、摔车状态边缘、排名冠军；音高/速度/增益变体。普通触发间隔 1.8 秒，巡航 8–12 秒，摔车/胜利 0.65 秒优先级，危险出现立即停止且不排队补播，背景/暂停/静音/离线等待/回放等抑制。使用原座驾音量总线及 master；动物类常驻音/氮气音相对减至 .68/.72 以凸显拟声，默认 65/65/80 不动，所有已保存音量与 0 保留。旧 boost 合成仅作为无控制器降级；不改变碰撞、攻击、道具、服务器裁决、存档/协议6。
- Node 回归检查全 12 种 PCM 可复现、非零、有限、差异、峰值、7 事件与冷却、危险中止、缓存上限和节点生命周期；真实 Chromium OfflineAudioContext 检查输出 RMS/峰值/时长。不等同真人试听。运行时 13.6-RC1 不变、PWA p57 增加模块缓存；遵循默认 main 交付，不自动生产部署。真机各座驾拟声辨识度、混音、iOS 音频解锁及发热待验收。

- 首次 p57 CI 46887421133 Node 失败：4 条历史源码字符串契约不包含新增音频停止/重置调用（GPU lab、回放、返回菜单、车库关闭）。已同步断言保留原渲染生命周期要求；12 种 PCM/事件/缓存隔离执行通过（总 660492 B，原始片段 485–695 ms，峰值 0.78），四个缓存最多约 267 KB；真实 OfflineAudioContext 与完整 CI 仍以最终日志为准。


### SECRET MODE · 解除限制（用户批准的单机彩蛋）
- 基线 p57 main fec3c05 完整 CI 46887884097 成功。高级设置底部折叠「秘密指令」：NITRO999 开启，NORMAL 关闭（忽略大小写及前后空格），刷新恢复正常；仅内存状态，不进入设置、进度、JSON/云存档或协议。HUD 显示 ∞ 与娱乐局，内部仍保持有限数值 100；氮气不消耗，飞跃/解笼成本免除，原冷却、速度上限、物理、摔车及操控不变。
- 单机启用后本局 tainted 永久锁存；关闭仅恢复氮气消耗，不恢复本局正式结算。现有金币实时入账，为保留合法历史奖励且不回滚存档，已经获得即时金币的正常比赛拒绝中途启用，提示下次开赛前激活；尚未获奖可中途启用。娱乐局 bonus、完赛奖金/场次、历史记录、幽灵最佳、成就/世界勋章/荣耀/生涯奖励均隔离；正常局保持原奖励逻辑。返回菜单清局标记，启用状态在同一页面保留，下一局重新判定；加入联机房间立即清启用，联机开赛再次强制清除，房间内拒绝指令，无服务器协议改变。娱乐成绩仅临时显示，保留回放，不保存正式纪录。
- Node 实际函数覆盖四种完赛模式、正常关闭后污点、已获金币阻断、联机复位、数值有限；真实软件 Chromium 验证高级设置、氮气、关闭与重赛，真机 iOS 键盘/横屏、实际单机及公网体验待验收。运行时 13.6-RC1 不变，PWA p58 新模块进入缓存；按约定合并 main，不主动部署腾讯云。


### HOTFIX · 联机触控与连续比赛（安卓实玩反馈）
- p59 main 2526d47 完整 CI 46892692023 成功。联机格斗攻击按钮 flex 恢复列布局、水平垂直居中，改内联矢量剑图标而非系统字体符号，适配三种触控尺寸；保留 data-key=j、长按冷却、单机/联机模式显示条件，不改战斗裁决。
- 房间 dialog 改为固定头部/固定下一场与准备操作区/单一可滚动详情主体，21 名车手名单与累计积分不再嵌套滚动；逻辑横屏下物理横向手势映射到纵向 scrollTop，实体横屏走原生滚动。退出按钮明确为退出房间，房主始终可点下一场，非房主显示等待提示。服务端 rematch 回到 lobby 时主动清理仍停在上局结算的本地引擎，保留 WebSocket/房间/积分，下一轮正常开始；不改变服务器协议/房主权限。
- 增加实际 Chromium DOM + WebSocket/引擎替身的三视口测试（21 名名单、滚动、固定操作、同房间两轮），客户端状态回归。真实安卓/iOS 多指滚动及公网两台设备验收待完成。运行时 13.6-RC1、协议6不变，缓存 p60；无生产部署。


### DOPAMINE MOUNTS I · 天马行空（用户批准）
- p60 main e657699 完整 Game CI 46898258278 成功。原 12 座驾全部保留，新增 horse 快乐小马·马上出发（橘桃/紫鬃、四腿独立奔跑、尾巴、嘶鸣拟声）、broom 魔女扫把·不扫地号（魔法星、彩色刷尾、悬浮、魔法音）、carpet 波斯魔毯·随心飞（弧面几何织纹、金色流苏、飘动、铃音）。使用原有驾驶、骑手坐姿/站姿、恢复流程和视觉 LOD；真实飞行/碰撞高度、联机协议不变，联机继续统一标准摩托。独立模型仅选择后创建，无外部模型或音频文件，既有实例粒子和 4 PCM 缓存限制继续生效；动物拟声为原创合成非实录。仅本轮骑乘姿态调整，不重绘全部17名骑手。
- 车库默认全部15款，四类：机械竞速5、萌宠伙伴4、奇幻飞行4、搞怪脑洞2。切换分类不改变座驾；按钮点击使用原 select change、保存、模型预览；原 select 保留 optgroup，旧ID/JSON备份兼容。新增 ID 由现有 mountProfiles 白名单自动认可。运行时13.6-RC1不变，缓存p61。
- 新增分类、音频、奔跑运动/减弱动态、旧新存档测试，软件 Chromium 实际模型与摔车恢复、车库分类和互动；实际真机观感、帧率/热量、扬声器待验收。无自动生产部署。


### DOPAMINE MOUNTS II · 离谱狂欢（用户批准的五款概念）
- 保留原15座驾，新增 toilet 思考者号（完整陶瓷马桶、水箱、冲水拟声与一手托腮姿态）、banana 香蕉单车（双轮与曲柄旋转、独立蹬踏循环、香蕉筐、低速偶尔举香蕉到嘴边；攻击/氮气/减弱动态时中止）、eagle 猛鹰快递（原创老鹰双爪抓肩带、翼拍/尾羽、鹰鸣拟声；不复刻商业游戏人物或真实人物肖像）、cart 超市逃亡号（骑手站在开口车筐内抓扶手，商品置于后部，四轮滚动与喷射器）、bath 泡泡浴缸号（穿原服装乘坐，金色浴缸脚、泡沫、橡皮鸭与泡泡音）。同一角色衣装池通用；表现层原创轻量几何，非概念海报逐像素复刻。
- 四类座驾共20：机械竞速5、萌宠伙伴5、奇幻飞行4、搞怪脑洞6；旧ID及备份格式不变，新ID使用现有白名单。每个座驾有专属车库互动、拟声、氮气粒子，沿用已有冷却/危险优先/有界缓存和恢复机制。视觉飞行不提高真实离地高度，联机仍统一标准摩托，不改驾驶参数、战斗、服务端协议6。无外部模型音频下载。
- 隔离执行新5种 PCM 峰值0.78、RMS约0.145–0.228，20种氮气提示独立；新增20款分类/存档/PCM/蹬踏与动画边界测试、软件 Chromium 几何、接触、恢复、减弱动态、车库测试。p61 容器浏览器已通过，完整基线 CI 以最终日志为准；p62 完整测试状态以对应 Actions 为准。实际手机帧率、画面、拟声试听待验收。运行时13.6-RC1不变，缓存p62，无主动生产部署。


### DOPAMINE MOUNTS III · 人物有戏
- p62 main 5e61c41 完整 Game CI 46902629606 成功。保持20款座驾、17个原角色和所有ID、名字、配色与存档，玩家模型头部从原静态材质合批中按部位独立分组，头宽/深+14%、高+12%，女性角色眼睛宽+16%、高+34%、虹膜和瞳孔同步，嘴角柔化；不新增纹理、贴图或三角形（沿用原几何，头部材质分组会增加少量 draw calls），AI与远端角色原模型不变。
- 新增有界 riderShowPose，仅本地表现：巡航/氮气/攻击/飞跃/摔车头部动作；马桶沉思歪头、单车随踏频摇头、老鹰张望、购物车前倾、浴缸放松；车库克隆独立微动，不污染比赛实体；减弱动态恢复中性。单机完赛0.65秒镜头内冠军挥手、所有完赛轻点头/侧望；联机结算不改变，回到菜单/恢复时清除头部状态。无全量重绘、无新角色或座驾，保持原战斗、驾驶、握点、音效和进度机制。
- 20款×100组姿态隔离数值检查通过，Node真实逻辑及Three.js构造替身覆盖17款头部，Chromium真实模型和车库隔离/减弱动态回归。实机观感、动作穿模、draw calls与发热仍需验证，不把概念图当成真实截图。13.6-RC1不变，缓存p63；不主动生产部署。


### DOPAMINE MOUNTS IV · 快乐传染
- 单机有AI的比赛开局随机分配五种座驾（马桶、鸭子、扫把、魔毯、购物车），五个起跑区间各一名，其余15名标准摩托；同局ID固定，重赛重新随机。不修改速度、碰撞、AI策略、奖励、存档和联机协议；联机及无AI模式继续原样。
- 每种座驾复用一个完整模型和一个独立低多边形轮廓，最多5对；近景 high 24m/最多2个、mid 19m/最多1个、low 14m/最多1个，退出阈值增加6m，优先近者。远处轮廓仍可辨认，沿用原AI可见距离；无AI粒子、灯光、音源和额外投影。仅渲染姿势与握点适配，实际碰撞仍按标准摩托。返回菜单和重赛解绑，模型池复用，物理与服务器不接触。
- 运行时13.6-RC1不变，PWA p64。新增随机分布/LOD单元与真实Three.js浏览器回归；本次提交时CI未确认，实体手机帧率、发热、画面与摔车穿模仍需验收。无主动腾讯云部署或发布tag。

- 实战验收修复（PR #26 初次 CI 46906745589 / 46906714196）：Node 旧主循环断言失败；将趣味 LOD 归入视觉耗时区且只在单机有AI时执行，保留原模拟/联机约束。源码检查发现标准摩托 LOD 可重新显示隐藏散热片，复用完整模型借用上局骑手 paint、远近切换可能保留旧动画，以及购物车轮子按总时间×瞬时速度跳变；修复隐藏/恢复、独立材质、切换/复用中性姿态和按dt积分。摔车登乘目标补上趣味座驾视觉高度，原六阶段和物理不变。新增真实 Three.js 五种摔车恢复/站姿与三轮模型 UUID 复用回归；PWA p64 HTML/worker/注册/静态烟测一致性测试。新 CI 尚未确认；不宣称真机性能或截图视觉验收通过。

- FINAL 自动化验收（2026-12-02）：上一阶段 main CI 46905253648 成功；PR #26 修复提交 3cd3b9f 的完整 Game CI 46907445594（regression 143553398720 / container 143553398155）全部成功，已下载核对实际日志。250组随机分配、距离滞回/最近优先/完整模型预算、五款真实 Three.js 六阶段摔车恢复及站姿、3轮同模型UUID复用、菜单/计时模式隔离、PWA p64一致性及模拟离线、Docker烟测、软件Chromium性能矩阵及隔离部署回滚全部通过。另6轮真实渲染生命周期（free模式）菜单 geometry 恒1606，比赛1801–1828，纹理均11，退出 chunks/pending=0，无context loss；此计数不是长期JS heap/GPU显存或手机发热测试。PR 已合并 main 72018af，合并提交 Game CI 46908939261 已触发，记录时尚未完成。无新玩法、无运行时版本/缓存/协议变化、无主动生产部署或正式tag；仓库既有GitHub Pages自动工作流随main触发，与腾讯云生产部署区分。实体手机观感、长期发热/帧率及公网体验仍待实际验收；冻结本阶段，仅修复有证据的缺陷。
