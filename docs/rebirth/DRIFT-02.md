# REBIRTH 02 · DRIFT I · 蜿蜒世界

父候选 PR57 HEAD 003aa69776e01a0c8a3a7d88e0be7e4ec1459fd8 tree 41b874568a7a2129a20503266e5fda0a16af7ffe，CI47268565906 FAST success，查询时FULL regression/container running；不修改父候选，不合并main。V4.4及engine-three/genre-racing/craft-feel/craft-world-ai实际读取。

## 纠正 REBIRTH 01 判断
重新检查完整game.js L24/52–58/188：curveFeedbackRaw是import别名，现有curveFeedback包装已经传入raceTerrain.id和trackDistance(d)，并处理ford湿地；三个调用点并非直接调用默认参数。前轮JSON中default为人为省略id的反事实对照，不是实际旧运行时；保留历史原件，撤销RISK-05的漏id判断，不据此修改旧物理。原几何测量和转向测量仍有效。

## 实际实验
roadshape可选平滑解析双谐波布局：road [19.6,111,10.08,54.02]、jungle [15.36,96.6,8.16,40.6]、cyber [11.44,115.2,6.24,46.8]。选择更高弯频、低横向斜率而非单纯尖锐弯；不支持180°发夹。仅当 ?qa=1&rebirth=1 + free + 单机 + 三标杆地图启用，布局布尔锁入raceTerrain；退菜单清除。现有QA禁止联机、自由驾驶无奖励/ghost/终点/对手，QA存档持久化本来禁用。正常玩家及其他15图、纯竞速、计时、联机、旧ghost和穿越规则不变；因此本轮真实AI赛跑实验尚未开启。roadCenter/roadTurn/bank/lateralLift/curveFeedback及AI预读共用raceTerrain.id/实验布尔，不使用视觉mode。未改现有预警、碰撞/断桥、坡道、障碍生成、速度、抓地或存档协议。实验仅隔离测试，不正式上线；缓存版本保持p95，测试service worker blocked，禁止部署同缓存版本混合资源。

## 实际数值测试
V8执行从父SHA获取的真实源码与候选roadshape（去除ESM语法并显式注入真实branchAt），同测量函数纳入Node npm test。前一次V8试跑因未注入branchAt失败，修正执行环境后通过；非游戏运行时故障。阈值沿用01，3/6km 1m采样。结果：

| map | d | before | after | increase | peak k×1000 | max slope | mesh center error m |
|---|---:|---:|---:|---:|---:|---:|---:|
| road | 3000 | 12 | 15 | 25% | 5.03 | 0.363 | 0.0038 |
| road | 6000 | 22 | 30 | 36.4% | 5.044 | 0.363 | 0.0038 |
| jungle | 3000 | 17 | 24 | 41.2% | 6.589 | 0.36 | 0.0049 |
| jungle | 6000 | 33 | 47 | 42.4% | 6.596 | 0.36 | 0.0049 |
| cyber | 3000 | 13 | 18 | 38.5% | 3.71 | 0.233 | 0.0028 |
| cyber | 6000 | 26 | 36 | 38.5% | 3.71 | 0.233 | 0.0028 |

162864 activation/feedback组合断言（另有有限差分、边界和路径检查），6组长度均达25–50%目标；2.5m网格中心插值代理误差<2cm，峰值不超过原118%，横向斜率<=.55。四个断桥侧道5.5m、中心触碰/1m飞跃、80m/s前300m预警3.75s、岔路边界、12新增坡表、9地标、加减速带宽度通过逻辑代理；不是实际网格/障碍全量碰撞净空验收。12组固定速度/干湿/30/60/120FPS的5秒简化侧向轨迹，最大终点差0.02m；非完整驾驶物理/真实手机。后续DRIFT II可用该轨迹检查入弯、反打、回正连续性，未实现漂移状态机。

## 远端验收
保留原tests/run.cjs与全部FULL，添加实际三图浏览器渲染截图/旧计时/退菜单隔离测试，原断言不删除。实际动态障碍/预警可读性、所有实际截图与真机驾驶仍待验；无本地完整WebGL/硬件。独立实验分支叠加父候选；最终累计主线门禁不缩减，main保持310667944dcbb9960c284cc9a08a71530cbe4988。不升级版本、不改存档/协议、不重打APK、不自动部署。候选自身SHA/PR/CI待回读。下一阶段DRIFT II仅在本轮复查及用户批准后滚动，保持实验隔离。


## REBIRTH 02 追加前序失败修复（独立后继）
- PR57 CI47268565906 FAST/regression success，container 144825296465 failure，实际日志：release_browser_test.py L323 #resultRetry 可见可用却被 homeMoreDialog 拦截，20s超时；此前18图引擎/新增6图真实渲染通过，后续性能矩阵未运行。非曲率故障。旧UI只有特定click清pending，程序化QA reset可绕过；统一开赛生命周期road-race-start，取消pending并关闭已开More，保留子菜单返回逻辑与原Retry真实click。新增显示More后开赛断言，不force、不移除原门禁。实际修复是否通过待新CI。
- PR58 HEAD 99d218e836a5ac14d8c7cad9b9f1304f767605ea / tree 24627d77ae1ef0c8edc390f5bc9338f2806ef2db / CI47269399870 FAST success，FULL运行中，不改原候选、不取消。新后继分支rebirth/02-dialog-fix叠加全部差异，原FULL保持。main不变；不升级版本、不重打APK、不部署。


## REBIRTH 02 追加源码合同修复（独立后继）
- PR58 CI47269399870 regression failure，实际job144828087269日志明确：tests/ride_test.mjs L13 profile赋值次数3!==2；tests/landmarks_test.mjs L18 缺少原roadCenter(d,raceTerrain.id)调用字面。两个新增REBIRTH Node测试实际均PASS；其余container查询时运行。不是新数值断言失败。保留原测试不改：菜单退实验仅剥除rebirth属性并保留同一profile字段；正常bank/center调用显式保持原表达式，实验分支单独传true。实际源码静态复查原赋值次数2、9个landmark token均保留；完整Node待CI。
- PR59 HEAD 802f28913ad4e08de2d5cb4138c7e1f58e946bf5 tree 16882ea5487a8bf6c6a8d387d50d4fae429e1570 / CI47269596384运行中，保留原候选不修改/取消。新累积候选rebirth/02-contract-fix，不合并main，不改原CI/版本/存档/协议/APK、不部署。待实际候选FULL、三图截图及动态净空验收。
