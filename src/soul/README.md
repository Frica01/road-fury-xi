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


## PROJECT WORLD · 万物生辉 I
PROJECT WORLD · 万物生辉 I：实体手机SOUL f65e885436ad8ae6b02efa62b712ffb9c2ae9720 85分、多巴胺50且重影卡帧消失，CI47624383211全部12项成功；LIFE II 0753416caae5cf5a64b4c586532abb7eb19e294e CI47631666759十二项成功、21张/180RAF/接触已验，用户仍85分（不计玩法）且未评价生命感，故保留LIFE冻结不继续骨骼。WORLD独立由SOUL精确候选分支，原main/PR107/PR108不动。最小场景：300/450/600/750m四对树（8棵）原扁球叶→原创7片折脊连续曲面叶、每树231点280三角面、按原区块启停并轻微摆动；三个固定远景合并云模型（非体积云）；海面原-7.2m不动，256²一次生成周期水纹UV偏移，128²一次生成低对比路面粗糙纹理（非PBR法线/真实反射），原色板基调、灯光、相机、骑手、物理、AI、地图和音效不变。全图共用两低成本贴图，局部树云，非新地图。无实时纹理上传/后处理/动态阴影/外部素材，减少动效模式冻结风水云。A/B/A仅loopback测试，基线原树叶独立批次（不是原冻结二进制，批次数有差别），3个固定驾驶镜头×2时刻×3组18截图、180 RAF、实际PNG像素差AB>1% AA<.5% B动效>.1%、P95≤两A较差值*1.30+12ms、资源稳定与原SOUL全部门禁。若视觉收益不足/预算不符止损，不扩图/玩法、不合main、不升级、不重打APK、不用Codex/付费API、不部署。当前仅源码与数学验证，实际浏览器/手机及艺术仍待验。


# PROJECT GROVE I · 山海飞驰（独立候选）
基线 WORLD II 5a00e9d0b580781b8c188263f45e63bf5241e7dd / CI47640348405 12实际成功；SOUL f65e885（实体手机85分）、LIFE0753416、WORLD及main不动。GAME FORGE V1.2、Game Dev Studio V5.0.1、3D ART STUDIO V1.0、ASSET VAULT V1.6。仅300–430m视觉森林，12树/12灌木/12蕨共36实例，四种CC0真实模型及五个贴图派生批次；70892三角面，不扩展地图/玩法。位置使用真实center/height。原GLTF拓扑/UV/法线保留，贴图派生256px，原MASK cutoff .2，五张透明覆盖率记录，法线贴图原库存保留但本Shader未采样，非完整PBR。五分块压缩585466B，SHA256 c3beffc4010b60b68f2ce660f7d9dcdf0a917896e6d77d98cd73b9a9676b93e7；源包/模型/依赖见src/soul/grove-assets/source.json。用户库原件不改，无重复资产下载。仅现有Babylon9.38.1原生Mesh/ShaderMaterial，按材质合批、区段启停，根部固定、高度平方风权重、低动态冻结；旧WORLD树木可逆恢复，载入失败回原样。旧地图、道路、物理、驾驶公式、相机、音效、控制、AI、原版本/协议/签名/APK不改。几何测试按真实源顶点和道路曲率上界预留风动与三角形内部净空，初次布局松树/蕨类不足已外移，静态数学候选约.346m保守余量（.32m预留），非实机验收。独立push专项目的是真实正常驾驶、固定镜头A/B/A、180未截断RAF、像素、净空、5批次释放；旧WORLD门禁与工作流不变，专项不替代正式FULL/真机。当前真实运行与目视仍待专项证据。无Codex/采购/付费API/升级/合并/正式APK/部署。
