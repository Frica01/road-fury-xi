# REBIRTH 03 · DRIFT II · 人车合一

父PR60 HEAD 9b16bccfec8e40925244273380a9c1b1a5cf89a3 tree 17734c0faa87870fcadf88ed0ab9d310b6103ea3，main 310667944dcbb9960c284cc9a08a71530cbe4988未改。实际安装V4.4及engine-three/genre-racing/craft-feel/craft-effects/craft-audio/craft-playtest。PR57/58容器都失败于More遮挡Retry；PR58/59 regression均原ride/landmarks源码合同失败，PR60已实现原断言兼容但查询时FULL仍运行。PR58 artifact15810940553 ZIP SHA256 aa926973457838ead1e2f30d6a233257fba9286faf5f660aa3dcbded4054f4bc CRC正常，15 PNG，目视六旧布局新增图（道路/车手/主题可辨，但低画质场景较空）；无三标杆实验图，不能称实验实机通过。PR60仅有收据15810970384，性能产物未生成。未取消原候选、不降低门禁。

## 实现及隔离
只在既有?qa=1&rebirth=1+free+单机+三图路径更新漂移状态：grip/entry/slide/counter/recover；32m/s及曲率侧滑需求、有效转向才入弯，滑移横向速度上限1.45m/s，精确指数响应0.18s、反打0.10s、释放0.23s；速度<12或阻塞/飞跃/摔车/接触/断桥/暂停/清输入/菜单/复位立即清理。座驾grip调节与氮气轻量系数仅实验，原加速/速度/氮气成本/碰撞/存档/协议/幽灵均不改。正常旧模式继续原curve.drift。复用96粒子池与既有轮胎噪声滤波，烟尘24/s上限新增需求、低动态8/s、既有画质预算，轮胎总gain<=.13、滤波增量<=520Hz、车身附加lean<=.12rad、镜头<=.025rad且低动态关。无新声源/按钮/资产/依赖。QA审计与浏览器真实键盘固定步长入弯反打暂停断言；原真实渲染、旧计时及原FULL保留。音频审计是目标参数，不是实际PCM或真机听感。

## 实际测试
V8直接执行候选drive-feel与父源码roadshape/routes/performance/landmarks/groundfx函数（ESM语法剥离，真实branchAt注入；groundEffect不需Three）。144组=3地图×4速度×干湿×氮气×30/60/120FPS；34560帧反馈边界断言，固定曲率3秒轨迹，反打后滑移低于入弯5%，释放归零，跨步长积分差<4cm；低速/低需求不触发、阻塞/零速立即清、三grip档、反馈幅度与低动态通过。固定曲率/固定输入是状态机测试，不是全物理驾驶/真实设备。原有断桥、坡、触屏测试仍纳入FULL；新真实浏览器三图按键测试及原截图待CI。未执行本地完整浏览器/实际双指漂移/真机音频、真GPU；不能报完整通过。下一阶段DRIFT III对照AI与玩家、实际双手、坡/断桥与布局净空、平衡和恢复；当前AI不在free实验中。保留全部累计风险。
