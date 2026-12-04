# GPU II · 高清丝滑（实验候选，未验收）

实际 Game Dev Studio V4.5，engine-three/craft-performance/craft-playtest、short-handoff/权限预检，读项目AGENTS/CONTEXT/Skill。父PR65 7764574c38de0a333f182397ef14b029e5d0c3df tree 2f6d7d592a558f46540f007fd8c21d86fb50d871 CI47279646917 FAST成功，regression144861894577失败，container144861894470运行；仅收据15815042814，无六组A/B/A新截图，不能目视或量化合批真实收益。保留原候选/原FULL/历史失败，不合并main。PR64 04883067baa926120e41e873fa554c9e7819bb39 完整FAST/FULL成功、DRIFT闭环已归档。

## 两处真实失败修复
roadshape_test.mjs按import {renderProfile前缀提取relativeAltitude，GPU I改了前缀导致VM包含import；恢复原前缀，新增导入移到末尾，实际提取片段与PR64逐字符一致。crossings_test.mjs提取addCrossingChunk至build(d)，GPU I在其间初始化manager导致VM缺createSectorBatches；移到build定义之后，原测试未改，实际原断言在V8等价VM上下文复现父失败 ReferenceError: createSectorBatches is not defined、候选通过。非远端完整Node。原运动片段不改。

## 基线与本轮取舍
实际PR64 artifact15814445363 24场短软件WebGL报告（上一轮CRC/SHA已验），road/jungle/cyber eco CPU submit均值5.28/4.25/5.15ms，road hd60 pure CPU submit239.78ms、chunk5.72ms、simulation11.22ms、shadowUpdates均值.75、bloomPixels50700；仅3帧间隔/4个提交样本，场景/模式不同，不能定量归因阴影或后处理，更不能当GPU时间。实际新合批六组A/B/A未取得，暂不修改LOD距离、阴影刷新、bloom/AA、分辨率或素材。先消除实验manager稳定拓扑重复扫描，并加入同帧实际渲染分项计量。

## 稳定拓扑快速路径
原每次sync即使相同区块也重新构造/排序key和每sector成员数组；优化为已收敛拓扑的Map对象引用核对，不分配排序数组，未完成队列仍遵守每次预算，等大小同key替换也立即释放旧合批，即使预算0；显式invalidate/clear清缓存，保留原恢复与销毁。V8执行实际父/候选函数，每轮100固定区块、先预热5000次、30000次稳定sync、交替顺序3轮，wall-clock毫秒（非游戏帧/真实GPU）：[{"repeat":1,"iterations":30000,"beforeMs":1998,"afterMs":789},{"repeat":2,"iterations":30000,"beforeMs":2018,"afterMs":819},{"repeat":3,"iterations":30000,"beforeMs":2528,"afterMs":806}]。实际新10000次稳定调用fastHits+10000、完整扫描+0；同key替换budget0释放、budget1重建，创建/释放34/34。原GPU I 300滚动/恢复测试重跑通过，119/119。纯V8微基准，设备负载会影响，不外推FPS。

## 渲染分项与帧时间测量
新QA gpuPassEvidence仅三图实验manual，临时包装真实composer各pass和shadowMap.render，normal scene/bloom/output/clarity与nested shadow分别记录draw、triangles、inclusive CPU wall；shadow属scene内部不重复相加，非GPU timer，finally恢复方法/渲染计数设置，不修改画质、物理或实际正式渲染循环。记录实际GPU renderer/version/软件标识（未知不判硬件）、LOD现状及活动rivals（free无同场AI，不能据此验证21车LOD）。V8固定fixture验证嵌套计数及抛错恢复 [{"name":"scene","nested":false,"invocations":1,"calls":7,"triangles":88,"cpuMs":10},{"name":"shadow","nested":true,"invocations":1,"calls":2,"triangles":18,"cpuMs":3},{"name":"post","nested":false,"invocations":1,"calls":1,"triangles":2,"cpuMs":1}]。新增原FULL六组A/B/A后实际legacy/batch profile、JSON增量归档；全部原阈值/截图/cleanup仍保留。真实分项数据待CI。
长样本工具新增--fixed-view（静止real rAF，仅rebirth-gpu）、设备识别、测量开始距离与实际wall时间；默认移动负载保留，3×20s且>=120有效间隔标记足样本；不称长样本已执行。无真实硬件/手机温度证据。

## 下一阶段
GPU FINAL · 流光如电：仅复查PR65及本候选累计FULL、六组实际PNG/JSON及分项CPU/提交/三角数据、资源回收、固定视图及移动负载长样本；仅修确认失败，实测支持才继续优化LOD/阴影/后处理，若样本不足不改画质，不称真实GPU通过。完成后再依据既定路线授权DOPAMINE I，不提前合并main、不升级、不重打APK、不部署。候选自身SHA/PR/CI待回读。
