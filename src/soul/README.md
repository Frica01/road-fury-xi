# PROJECT SOUL · 速度之魂
独立实验基于 main 024f83357344b4ec4a2ca73b9e27e5e1ce748740，不合并 FUN。真实玩家 PROJECT FUN 65分（多巴胺50、人物15、玩法0），确认色彩与立体感值得继承，慢速专属门玩法与木偶人物否决。FUN PR105 / 50753b9 原样保留；其 CI47563989836 查询时 container 尚未结束，其余八必要任务成功，不冒充已验。采用 Game Forge V1.2 MICRO LAB + 3D ART STUDIO V1.0。
## 唯一切片
3000m 原滨海主路曲率与高程，基础 sport 无升级；原 driveVelocity / steerRate 逐字迁移（有源码等价测试），直接复用 steeringStep、steeringGain、curveFeedback、airborneStep、mountNitroStep、strikeReach/windupStep。单车单骑手资产（两名AI复用低档换色，AI同速度和氮气规则）。仅主路，取消分支路、养成、联机、旧存档、FUN彩门摆锤。攻击仅为短距真实命中减速实验，不声称完整原格斗、AI或碰撞等价。自动油门、方向、刹车、氮气、飞跃、攻击；键盘 AD / 方向 / S / Shift / Space / F。坡顶落地不摔车。
美术：FUN风格青海、粉/黄护肩、紫色路面、绿色岛岸。复用已有连续曲面运动摩托；独立骑手曲线扫掠（连续衣袖和裤腿、贴身骑行姿态、完整头盔），明确不是完整骨骼蒙皮；闭合几何、近景、背视、手部接触和动态穿模需要真实检查。相机平滑+原速度反馈，轻量分段合批和固定数量速度线，首局/重赛采样；软件 WebGL 不是真机。
## 隔离部署（候选，未实测前不宣布就绪）
```sh
docker build -f src/soul/Dockerfile -t road-fury-soul:prototype .
docker run -d --name road-fury-soul --restart unless-stopped -p 127.0.0.1:18082:8000 road-fury-soul:prototype
```
http://127.0.0.1:18082/src/soul/index.html；独立 HTTPS 反向代理，不能用正式 deploy.sh，不能覆盖生产或FUN。镜像只提供静态页和固定 Babylon 9.38.1，无Three/旧服务/存档/APK/SW。停止 docker stop road-fury-soul；移除 docker rm road-fury-soul。不要删除其他容器/镜像。不得把尚未执行的独立 Docker、真实画面或手机性能称通过。
## 验收
node tests/soul_logic_test.mjs；原 tests/run.cjs 与 release_browser_test.py 保留并追加专项；实际浏览器启动、加速、飞跃、重赛资源、独立镜像真实加载截图。自动化不能判断真实爽快感，目标为原版速度感及玩家主动重玩。不得扩范围，必要门禁通过且目视后交用户真机。

实际本轮 V8 原模块执行（不是 Node/npm 或真实WebGL）：{"done":true,"time":41.61666666666559,"maxKmh":340.58396224032793,"air":6.9987539383668524,"natural":1,"hit":1,"meshes":[{"part":"racing-suit","triangles":1488},{"part":"helmet-shell","triangles":1248},{"part":"visor","triangles":768},{"part":"back-panel","triangles":1008},{"part":"helmet-stripe","triangles":768},{"part":"sleeve-L","triangles":1008},{"part":"glove-L","triangles":528},{"part":"trouser-L","triangles":1008},{"part":"boot-L","triangles":768},{"part":"sleeve-R","triangles":1008},{"part":"glove-R","triangles":528},{"part":"trouser-R","triangles":1008},{"part":"boot-R","triangles":768}],"syntax":true}

## 首次真实验收
PR107 fc2ee39ef57899af1bc64df5c3edadaa75769dc1/tree 86825e47ada14c74bd2301550b2ee8220aaf3722 CI47566241162 attempt1 8/9；container145818647258在30分钟job预算内取消，实际已通过SOUL公开/独立Docker、旧六飞行座驾正式入口，旧十机械正式入口及后续Mobile/Performance/rollback未完成。ZIP UI15953377632 SHA256 14978484a914903d3ddfed772e1373b48a86faab087178d7c8605cc4130c908a 656条；receipt15951843573 e0fc813143cdd060fe1bff2c9dac8978f2a0a0cae2084b3280c010a20ef55715 同树/full=true。目视全部四张844×390 SOUL：首页与独立镜像一致、168km/h驾驶、281km/h主动腾空；草地深蓝、骑手暗且小。实际Regression PASS原公式/腾空/攻击/完赛/闭合曲面；未证明自然坡顶及攻击实际渲染。软件WebGL2 ready1023ms/独立907.4ms，首局/重赛56.3/85.4ms，90+90帧P95 230/176.6ms P99 337/186.8ms，549网格50材质不增长，不是真机。
补修候选待真实图和CI；独立部署仍18082。

## 第二次实际验收
PR107 HEAD 371d7d8a5c005750c9f02aa4df1e16b535392d74/tree ab62705ed78c500248aebc9f002612bd0f014808，CI47617608963 attempt1：9项成功（含SOUL专项），legacy browser 145981322452在30分钟预算取消，container依赖未满足跳过。SOUL job145981322488成功；实际下载UI15974420444 SHA256 fc1a4b99518de15df2b9e9d172e5902939dce2a65fb6d7fc102fd08d1747d703 与checkout15973744081 SHA256 2b0e8a857c37632d1eefad6faa171589be6227186ccacabc26d6f40ce8421ae7，均与GitHub相符，checkout tree同树。目视六张844×390实际截图：地面提亮、青海紫路仍简化，骑手连贯但非成熟潮玩；165km/h驾驶、295km/h主动飞跃、297km/h自然坡顶（夹具）、122km/h攻击重击（夹具，hits=1），独立Docker真实构建加载成功。软件WebGL2 ready958.3ms/独立880.4ms；首局/重赛首次渲染108.1/81.4ms；90+90帧P95 204.2/179.4ms、P99 335.8/195ms；549网格50材质不增长，31段中启用6段。首局P95较旧230ms下降11.2%，重赛略退步，不证明整体性能显著提升或真机流畅。旧browser日志在06:47:12完成十款A/B/A，06:49:23完成公开引擎入口，06:51:58完成六飞行座驾，06:53:23因预算取消；不是SOUL失败。
本轮只修已确认的重复CI超时：把旧release_browser_test.py末尾从Public opt-in开始的独立公开入口/全部18座驾公开样板及PWA更新夹具原样移到release_public_browser.py，默认旧命令仍运行两部分；CI使用--core-only与独立browser-public并行，每项30分钟不延长，container必须依赖browser、browser-public、soul均成功。原assert语句顺序与内容逐行等价，新增本地地址限制；尚待实际CI。游戏源码、地图、画质、玩法、APK、运行时、main与FUN均不改。正式发布门禁与原测试保留，未交付真机前不声称累计通过。


## 浑然天成
真实用户实体手机认可81c0d22 SOUL 80分：多巴胺50、3D30、音效0，反馈穿模与帧间重影。前序CI47621603965查询时11项通过、container145998532434运行中，不等待独立补修。源码核查：旧音效仅单锯齿波/短beep；固定60Hz物理直接渲染，确定存在高刷新率阶梯而非已证明手机屏幕残影；实际运动摩托mid网格射线顶点包含V8测量，躯干油箱124→35、尾壳78→34、座椅112→10；每腿车壳20→0、油箱68→0、尾壳27→6、座椅29→2；靴子0，预留接触非零穿模证书。仅局部曲面站点调整，不改色板/手握目标/物理/模型面数。新增原engineMix/mountAudioMix、原WAV shift/impact/pickup（pickup仅加载，未增加补给玩法）、风/轮胎/氮气/落地攻击层，限幅、静音、释放；非实录发动机。新增纯表现插值，原物理不动，明确画布清理，QA同一固定状态A/B/A真实渲染及9帧截图，原测试及Docker保留，新增音频实际解码/触发/生命周期与网格顶点包含门禁。A/B/A、动态手臂穿模及真实听感、手机残影根因待CI/真机；不能宣称已解决全部。无扩地图座驾玩法、无main/升级/APK/Codex/部署。


## 目视验收补修
PR107 baeb5e2018136a5459a294338b306d8b1c9f54bf/tree f2e1bcd3d0ea8ed95909f65a803820e75d3aa3ee CI47623782703 attempt1 SOUL job146000699956成功，实下载UI15976668033 SHA256 d831c30bd0eea83165f2bc1ffba4ebe64e5aa145dd16f3926b34d285b1720fde、receipt15976701610 SHA256 91823f6ca44e73202c8c048997a7340dddd755b9633a0783cd9f68332276acd7，均一致且同树。目视15张：6张正常，9张A/B/A全被海面遮挡（旧海面-3，500m实高-5.400665815886725，中央地形最低约-6）；虽数值498.6667/499.3333/500通过，画面证据无效，不宣布重影修复。实际音频三WAV解码，首局shift5/nitro1/flight1/impact1，重赛shift累计10，fixture swing1/impact2/hits1，6循环源不增长，独立镜像成功；非录音听感。90+90软件帧P95 244.4/178.6、P99 322.6/183.5ms；上一轮204.2/179.4和335.8/195，首局P95退步、重赛近似，ready1045.2/独立886.1ms，549网格50材质。前序47621603965十一项成功，container末项在新候选启动附近取消，不能判定超时。新CI其余作业运行中，未取消。仅修目视确认的海面遮挡：基于原地形解析下界-6-.63-.02=-6.65将海面由-3降为-7.2，保留原海色与赛道物理、形体、地图和玩法。原A/B/A数值断言保留（像素数仅作为新独立门禁不参与数值相等），增加实际PNG中央紫色路面像素>3000、地形净空>0.5、暂停静音与瞬态释放及采样地形下界；待新CI真实画面验收。无main、升级、APK、Codex或部署。


## PROJECT LIFE · 万物有灵 I
PROJECT LIFE · 万物有灵 I，实体手机确认SOUL f65e885436ad8ae6b02efa62b712ffb9c2ae9720 85分（不含玩法）、多巴胺50、卡帧重影消失，仍生硬/3D不足；CI47624383211 attempt1十二项成功。独立experiment/project-life-babylon，保护SOUL PR107及main。首个微实验只重塑玩家表现：原13闭合曲面/色板/三角数，15节点Babylon Skeleton/Bone两权重线性蒙皮、姿态位移驱动胸/髋/肘/膝、握把脚部非攻击固定局部目标、攻击单手释放、车身小幅相对车轮悬挂表现；原物理、赛道、AI、音效、插值和海面保持。非完整人体旋转IK/Blender/真实机械悬挂，暂不扩世界或高成本光照。精确绑定、有限边长变形、实际骨矩阵与CPU预测误差、七动作A/B/A真实截图、每组60 RAF（相同场景同次软件WebGL；P95不超过两A较差值*1.30+12ms）及原SOUL全门禁；接触净空动态三角形、真实GPU、目视/手机仍待验证。原基线不改、不合并main、不升级、不重打APK、不用Codex/付费API、不部署。


## LIFE II
LIFE II：PR108 6bec71d41f81270aadb520f07c6d4dbed9cccb76/tree 2fd5e318e4c20d826070d3227a5bf49ebfb2a5d8 CI47629215435查询11/12成功，container146023508063运行中。实下载soul-ui15979221795 SHA256 7326aa8ed2658ac91fec99252b24c9e68c54bb04e41e745b9ec34bbc3286ec2c及receipt15978971628 SHA256 a34b72664d660604ed9e02e88a14c38d845b13f05264409ba5bd03f5bb6b4f4f，均一致同树。目视21帧：压弯/攻击可感知，其余姿势变化小、形体仍生硬。180条RAF P95 A83.4/B83.4/A-return100.1ms，门禁通过；首局235.4/重赛168.4ms软件WebGL，不证明真机不退步。实际15骨5978点矩阵最大误差2.135e-7m、最大动作位移.3667m；原几何边长比.4309–2.5834。独立Docker成功，549网格50材质。V8真实原车壳四网格、八状态（双向转弯）逐顶点包含测得旧LIFE最大躯干油箱53/尾壳45/座椅14，单腿尾壳11/座椅8，超SOUL静态基线；实际车模无脚踏。仅修局部连续曲面下腰4.5cm最大、腿外展2.5cm最大，八状态同算法最大躯干油箱33/尾壳17/座椅0，腿四体0；不宣称完整三角面零穿模，抬高可能造成座椅间隙待目视。新增两实际脚踏与原碳材质复用，足底与实际脚踏世界坐标、骨骼握点与真实握把世界坐标在原七姿势CI验证（非攻击手、双足<12mm），不是仅零偏移宣称接触；仅B启用，原A不变。原骨骼/三角拓扑、驾驶/地图/AI/音频/色板/插值不变，不提高光照成本；保留原门禁，增动态顶点包含。真实运行及目视待验。SOUL f65e885及main冻结不动，不合并、不升级、不重打APK、不用Codex/付费API、不部署。
