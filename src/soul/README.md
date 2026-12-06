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
