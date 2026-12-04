# GPU I · 极致轻盈（实验候选）

实际安装 Game Dev Studio V4.5，engine-three/craft-performance/craft-playtest、short-handoff与权限预检，读AGENTS/CONTEXT/项目Skill。父PR64 04883067baa926120e41e873fa554c9e7819bb39 tree 67f6dfb126a6494a0d7a85e4c19728c422f6d91e CI47275878352完整通过，main 310667944dcbb9960c284cc9a08a71530cbe4988不动。

## DRIFT FINAL 验收闭环（GPU I 接手时同步，2026-12-04）
PR64 HEAD 04883067baa926120e41e873fa554c9e7819bb39 tree 67f6dfb126a6494a0d7a85e4c19728c422f6d91e CI47275878352 attempt1 FAST/regression/container全成功，实际checkout ffe64f872ca8b020493c8872e7d4eb52896a695f 同tree；PR63 CI47275104890 container成功、三旧源码合同失败已由64完整回归覆盖，保留历史。63/64真实同车75步/1.25秒结果一致：AI straight/人工W各碰撞1、摔车、前进46.285365m、0m/s；technical零碰撞、前进57.141367m、47.87276m/s，局部行进+23.45%，金币/阶段不变。非完整赛程/非同场多车，04代理莽冲优势风险仍保留。63/64 UI artifact15814001221/15813423085 各180 PNG CRC/SHA验证及重点实际目视（上一轮），双指同帧display/raw lit=.99956597、slip=.814289467、状态不变，均低画质post=false；旧页面近黑因QA manual loop不提交渲染/缓冲时机，实际同帧图正常，不称实体手机通过。飞跃/桥/复位/接管均通过；64远端独立轮胎PCM干 .008307/.026603/0、湿 .022271/.037531/0，原20座驾通过。DRIFT累计实验自动化收官，未合并main。保留旧候选及硬件/全赛程风险。

## 实际性能基线
PR64 artifact15814445363 ZIP SHA256 1323e45994777dc7a2553cfb9046fcbf6476b16877a62a5e49dd7a6e047944d3，CRC正常，rf-performance.json完整24/24。Chromium159.0.8154.6 SwiftShader 640×360 DPR1，smoke 0秒，原布局非新漂移；每场仅3–5有效间隔且GPU计时null，不能作为硬件或稳定P95/P99依据。以下仅短样本真实渲染提交计数：
| 场景 | draw mean/max | triangles mean | geometries mean |
|---|---:|---:|---:|
| road eco | 461/469 | 46165.5 | 1929.5 |
| jungle eco | 216.5/222 | 40008 | 1614.25 |
| cyber eco | 461.75/475 | 39989 | 2002.75 |
| road hd60 pure | 435.25/463 | 67376.75 | 1906.75 |
所有清理chunks/pending/contextLost=0，非内存泄漏证据。当前已具备单chunk合批、rival LOD、固定池、区块CPU预算；不改现有LOD阈值或削画质，因为暂无同场实测支持。首个优化变量为相邻10m区块的groundStrip重复提交。

## 实现
仅?qa=1&rebirth=1&gpu=1+三图free单机启用（QA可临时显式gpuSectorSet切换，默认原行为），固定不重叠30m/3区块sector，完整才合批，单次stream drain最多新建1个sector。仅地面、非visualDetail、opaque、depthWrite、默认renderOrder、无morph/group、无castShadow、相同材质/属性/索引/receiveShadow/layers。保留各原顶点/索引/UV/正常变换，合并成功后原mesh隐藏并释放其已上传GPU buffer（保留CPU attributes供恢复）；原collision cache、gap、路面/物理不变，sector另挂world，不进chunks。evict先同步还原原mesh后销毁合批geometry，再走原chunk销毁；menu/reset/portal clear，失败回退不反复尝试。扩大30m裁剪包围盒可能多画三角、重复CPU buffers可能增加堆内存，故实验性，需要实际A/B验证，未承诺加速。保留所有原LOD、粒子、画质/贴图、设置、协议/存档/奖励/版本/APK。

## 实际测试与新证据入口
V8执行候选createSectorBatches实际源码：60个10m区块、4种合批材质抽象fixture（非真实WebGL），19完整sector，228个source ->76合批mesh、理论减少152提交；300次逐chunk滚动，始终<=20 sector，evict前恢复、零重复建、失败只尝试一次、退出built==released且所有source恢复。实际结果 {"first":{"sectors":19,"attempted":19,"built":19,"released":0,"failed":0,"sources":228,"meshes":76,"avoided":152},"steady":{"sectors":19,"attempted":19,"built":119,"released":100,"failed":0,"sources":228,"meshes":76,"avoided":152},"end":{"sectors":0,"attempted":0,"built":119,"released":119,"failed":0,"sources":0,"meshes":0,"avoided":0},"events":238}。原game.js运动片段逐字符相同，剥离ESM import/替换import.meta.url解析通过。新Node专项加入原FULL，未修改原断言。
真实浏览器固定三图×low/high，640×360 DPR1，d240、v0、day、固定画质、相同相机/状态/资源窗口A/B/A；同帧正常pipeline含post，info.autoReset=false记录累计draw/triangles，PNG与64×36 RGB差异、旧恢复；要求draw严格减少、三角不超过原120%、像素MAE<=2、旧恢复draw一致、无状态变化、退出零sector/区块。新增原容器FULL测试，真实渲染及数值尚待CI，不称达标。记录JSON及18原始截图，供下一轮目视。
工具新增独立rebirth-gpu suite，原smoke/full/soak/rebirth矩阵默认不改；--sector legacy/batch、--repeats 3、固定场景free、先10帧且pendingChunks=0预热，20s+>=120间隔才标记足样本，保留真实GPU timer/分位与资源趋势；现未执行长样本，SwiftShader与hardware-requested-unverified分开。例：python tools/performance_benchmark.py http://127.0.0.1:18080 --suite rebirth-gpu --sector legacy --repeats 3 --seconds 20 --output baseline.json；同设备再batch。需用相同环境验证真实GPU/硬件与P95/P99，不能用固定帧截图CPU耗时冒充GPU时间或rAF。

## 下一阶段
GPU II · 高清丝滑：复查本候选累计FULL及实际6组A/B/A、视觉与清理；仅按真实失败修复，检查放大裁剪和CPU/GPU资源代价。若证据支持，再针对LOD、阴影/后处理与区块生命周期热点做同配置固定负载对照，三次重复20s且每场>=120帧；目标参照BASELINE-01，不降低视觉/门禁，不把软件帧率当手机FPS。若证据不足优先测量，不凭猜测调画质。main冻结，不升级、不重打APK、不部署；本候选HEAD/CI待回读。


追加本地兼容验证：旧release_test.mjs的100km ownership-double实际提取build/releaseMenuChunks，不含GPU manager；在仅GPU可用时调用其生命周期，保持旧独立函数合同，不改原测试。实际V8按原100km正向/反向/跳转/10次菜单清理重放，三档60:10591/10591、80:10611/10611、100:10631/10631创建/释放完全一致、critical窗口及队列清零；真实GPU sector则由其独立300滚动测试覆盖。补齐浏览器JSON import。未声称真实渲染或Node FULL通过。
