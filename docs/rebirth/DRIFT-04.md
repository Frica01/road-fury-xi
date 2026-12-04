# REBIRTH 04 · DRIFT III · 驭风之道

2026-12-04 UTC，父PR61 03cfe065bf415c589fac71d11f511fa776020e00 tree 6292c820060b37ad9073c739699dc7d18b889301；main 310667944dcbb9960c284cc9a08a71530cbe4988 未改。实际V4.4、engine-three/genre-racing/craft-feel/craft-world-ai/craft-balance/craft-playtest（跨专项读取，主实现仅现有JS）。前序PR57/58 container More失败，58/59两源码合同失败；PR60 CI47269758539 FAST/container success，regression查询时仍running。PR61 CI47270794362 FAST success，regression144832673474 failure：routes_test.mjs直接执行运动片段缺raceTerrain；roadshape_test.mjs 缺原curve.drift*dt调用合同。新处理移到原运动片段之前，实验输入及路面限速按原后置参数预测，调整curve.drift，原片段不再读取实验状态；原断言不改，不声称远端已通过。PR61 container仍running，未见新漂移双指产物。原候选均保留。

## 实际截图/性能
PR60 artifact15811815006 165 PNG ZIP SHA256 af973e7fe0bdcb2817fe9b85276ceafcb4bc5cf5fa62b0dad8fd3a20333ad84a CRC正常；目视三张实验布局 road/jungle/cyber、旧844×390双指、旧AI困难、坡顶飞跃、穿越共7图，地图/车手/道路可见，无明显黑屏，低画质场景空、当前视角弯道体感仍需实际驾驶，旧双指不是新漂移双指。PR60 artifact15810553445 SHA256 726cd0b527638c58160b53aac0edca1f046354f013f52c783052756eaea34803 CRC正常，24/24软件SwiftShader冒烟、3–6帧间隔、GPU无有效计时，不当真机性能。新音频/动态障碍/新双指真实证据待PR61及新候选；旧画面不能替代。

## 实验设计与实际执行
选择独立、无收益、无渲染副作用的QA比较器，而非把旧AI正式速度模型替换。?qa=1&rebirth=1 + free + 三图已开赛后 roadQA.driftCompare(opts)；非实验/联机/有reward/ghost/finish拒绝。使用相同玩家driveVelocity/steerRate、steeringStep/steeringGain、driftStep、mountNitroStep、真实地图曲率/坡度/路面/断桥、固定60Hz。输入可记录并原样重放；同核不是完整真实竞速同规则：障碍为固定seed纵向缓慢移动/横摆矩形代理、碰撞损速/桥失败恢复为测试代理；不含实际车群相互碰撞、站点/道具/正式奖惩、玩家真人轨迹。三控制策略和三难度仅改目标速度/前瞻/油门转向氮气决策，输入范围一致，不读排名或其他赛车进度、不作追赶作弊。无新增按钮、存档/经济/联机/旧ghost不动。实际 V8 从固定父源码提取原 motor、真实ESM函数注入，运行108组=3图×2seed×3策略×3难度×干湿，另3个6km及4座驾；同seed及同输入轨迹精确重放检查。原始JSON保留失败场次，不强行调参或篡改门禁。

| 策略 | 完成/样本 | 平均模拟秒（含超时） | 障碍触碰 | 断桥失败 | 平均侧滑秒 | 平均氮气秒 |
|---|---:|---:|---:|---:|---:|---:|
| steady | 36/36 | 65.76 | 0 | 0 | 7.09 | 0 |
| technical | 36/36 | 59.55 | 0 | 0 | 19.14 | 0.01 |
| aggressive | 36/36 | 54.29 | 0 | 0 | 29.14 | 4.38 |

同输入重放3311 tick结果完全一致；4座驾和6km数据详JSON。旧道路测试片段实际静态复查：不包含raceTerrain/driftRun/driftStep，仍有curve.drift*dt；完整Node/真实浏览器/FULL待验。本轮没有将比较器接入可见的真实AI赛车；无实际真人胜率，不能称全部驾驶平衡完成。真实音色、动态障碍净空、双指漂移、实体设备与完整FULL仍须最终验收。

## 接力
原FULL因game.js及tests/run.cjs累计核心保留。下一轮DRIFT FINAL · 炉火纯青优先复查PR60/61和本候选实际HEAD/tree/CI/截图/音频/碰撞；仅修确认失败，不新增玩法；若真实AI与真人同规则尚需批准试车，再明确隔离设计与限制，禁止提前合并main。随后GPU阶段仍待批准，不升级、不重打APK、不部署。候选自身SHA/PR/CI待回读。


## 实验迭代：难度倒挂与负向样本
首轮108组全完程但难度0/1/2平均59.48/59.88/60.25秒，高难略慢；保留首轮原始数据于drift-04.json的beforePolicy。仅调整实验控制器弯道目标速度的容忍系数 .80/1.00/1.20（不是物理抓地力、速度上限或隐藏追赶），重新执行同108组；平均63.34/59.88/57.07秒，三档由慢到快、全部完程。最终策略组：

| 策略 | 完成/样本 | 平均秒 | 平均侧滑秒 | 平均氮气秒 |
|---|---:|---:|---:|---:|
| steady | 36/36 | 65.98 | 7.26 | 0 |
| technical | 36/36 | 59.78 | 18.4 | 0.03 |
| aggressive | 36/36 | 54.54 | 28.72 | 4.48 |

实际负向回放：road/jungle全油门直行分别触发1/1次断桥失败及同次数测试恢复；cyber seed71触碰1次移动障碍代理；空输入180秒不移动不完程，非有限输入拒绝。莽冲仍更快（road 47.7833s、jungle 50.8s、cyber 46.7833s），说明不能以此简化代理断言技术必胜，需真实碰撞/风险与真人对照，不人为添加惩罚或放宽原规则。3km、6km及座驾组合完成，重放精确。旧运动片段与冻结main逐字节（JS字符串1507字符）相同。新增浏览器QA调用/重放/现场与localStorage不变断言，仍待实际CI。原报告首轮值是历史，不是最终候选值。
