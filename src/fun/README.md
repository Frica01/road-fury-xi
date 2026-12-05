# PROJECT FUN · 彩虹岛大乱斗
独立可玩实验，非现有游戏正式升级。Babylon.js 9.38.1 唯一引擎，复用原生雕塑与动作，不加载 Three、旧游戏逻辑、联机、养成、下载器或 SW。不读取/写入旧存档。不提供网络排行榜。现有 main 原样。
## 体验
选择鸭力山大（水路左）、波斯魔毯（空路右）、超市逃亡号（地面中），自动油门，左右方向/AD，空格或右侧技能，七组专属门；靠近门前主动释放技能，规避移动摆锤，四人单机竞速，90秒模拟时限。帧率极低时模拟时间可能慢于墙钟。暂停/重赛/换座驾，触控多指、竖持旋转布局、显式全屏。原生产玩法、协议、存档不变。
## 独立测试部署（手动，不覆盖生产）
从独立分支的精确提交建立 worktree；在其目录：
    docker build -f src/fun/Dockerfile -t road-fury-fun:prototype .
    docker run -d --name road-fury-fun --restart unless-stopped -p 127.0.0.1:18081:8000 road-fury-fun:prototype
访问 http://127.0.0.1:18081/src/fun/index.html；服务器可另设独立 HTTPS 测试子域转发到 18081，保留生产端口和路由。此镜像只含 Babylon、原生雕塑模块与实验页面，无旧服务、存档卷、Three、APK、SW。禁止用生产 deploy.sh、生产 compose 或删除旧镜像/容器。停止测试：docker stop road-fury-fun；删除测试容器：docker rm road-fury-fun（不涉及生产）。Dockerfile 已写但尚待实际独立构建验证。
常规仓库 Docker 也可通过 /src/fun/index.html 访问该实验，但建议独立镜像/域名；常规旧游戏入口不变。
## 验收
node tests/fun_logic_test.mjs；实际既有 release_browser_test.py 中 fun_browser.exercise_fun，先运行实验专项，保留其余所有原断言。浏览器软件渲染不能证明真机帧率。目标：首次 ready、开赛首帧、重复重赛、全场景无新增资源、实际色彩、三种技能及路线区别；人工评价是否愿意再来一局。真机60 FPS目标/16.7ms，P95/P99分别记录、低于30FPS定位；不是已通过门禁。优先真实测量首局长帧，不为固定阈值降低画质。当前为原创轻量卡通原型，非成熟商业品质。无永久养成、联机或18地图迁移。

补验：PR105 原样板 9/9；独立镜像与真实首局/重赛自然 RAF 的证据由新版 tests/fun_browser.py 生成，未见新报告前不宣称独立构建或真机性能通过。
