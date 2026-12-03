# ROAD FURY XI · Android 自用体验版

只封装现有在线网页：http://www.xueshanshenjiu.com/road-fury-xi/ 。不复制游戏、不新增玩法、不部署服务器。原生横屏、沉浸式全屏、前台常亮、Android 返回分流，开启 WebView JavaScript 与 DOM 存储。只允许固定站点和游戏路径作为顶层导航，明文流量仅允许指定 host；未开放原生 JS bridge、文件访问、任意域明文流量或忽略 TLS 证书。HTTP 不能防窃听篡改，个人内测不要输入敏感信息或云存档密钥，HTTPS 安全发布留待以后。没有离线包、APK 自更新或后台下载；现有页面更新后重开即可加载，受服务器缓存规则影响。WebView 本地进度和微信/浏览器独立。进度跨设备迁移、文件导入和 WebGL 设备性能需实际测试；未实现 blob 下载原生接管。

GitHub Actions → Android Preview APK → 对应 android-build/edition-i 的运行 → Artifacts → ROAD-FURY-XI-Android-Preview ZIP，解压安装 APK（Android 8.0+）。系统可能要求允许该来源安装；只安装自己构建的文件。CI 检查签名、包信息、SHA256。首次体验用 debug 签名，GitHub 临时 runner 的 debug key 不保证跨构建相同；不要卸载已有进度的 APK 来强行更新。后续若需要 APK 外壳覆盖升级，再建立固定安全签名，不将私钥写入仓库。游戏页面升级不需要重新安装外壳。

本地：JDK 17、Android SDK platform 35/build-tools 35.0.0、Gradle 8.11.1，运行 gradle -p android :app:assembleDebug。产物 android/app/build/outputs/apk/debug/app-debug.apk。独立构建分支不触发常规 main/PR CI；没有生产发布或部署。合并 main 及更新 CI 路由须在首次 APK 实际验收后另行安排。

网页下载入口通过 RoadFuryXIAndroid/1 UA 识别已安装外壳，避免在 APK 内重复下载。

## 全屏修复 Preview 02
API30+ ALWAYS 挖孔扩展、API28–29 SHORT_EDGES、旧设备沉浸兼容；原生根容器不加挖孔 padding，仅输入法临时避让。单向 numeric evaluateJavascript 将真实 cutout 与 mandatory gesture insets 换算为 CSS 像素，HUD/菜单/触控避让，WebGL 画布不缩小。旧 Preview 01 采用临时 debug 签名，无法恢复其私钥，本版使用独立 applicationId com.frica.roadfuryxi.edgepreview，可并存安装，绝不要求卸载旧版；新应用本地存档独立，不会自动迁移旧存档。原有游戏 URL、HTTP 限制、游戏版本保持；不承诺厂商强制留白已解除。模拟器验证 API35，荣耀 Android17 实机待用户确认。

## 原生更新（Shell 03）
游戏主页按 Android 返回键，在原生退出菜单选“检查 APK 更新”。仅请求固定同域 downloads/android-update.json 和 ROAD-FURY-XI.apk；无远程原生桥，拒绝重定向、包名错误、降级、超限、SHA256 不符、证书不一致。Android 系统安装器负责最终签名验证，需用户同意安装来源及安装确认，不静默。HTTP 元数据不可信，不能保证更新可用性/新鲜度，不能用其替代签名。正式自用包固定 com.frica.roadfuryxi.android，debug 测试包 .test 独立；旧 preview/edgepreview 仍可并存，不自动迁移。保留旧包，不卸载。必须先配置自己的稳定密钥再生成首个可更新 APK；见下方独立签名构建流程。硬件加速原本已经启用；实际 WebGL 使用手机 GPU，现有动态分辨率/帧率控制保留，不凭封装宣称性能改善。

### 首次固定签名（仅一次，Windows）
安装 JDK17 与 GitHub CLI，gh auth login 后运行 powershell -ExecutionPolicy Bypass -File android/tools/setup-signing.ps1。密钥保留在本机 LOCALAPPDATA 目录，备份密钥和密码；脚本拒绝覆盖已有 Secret，若部分配置失败须用原密钥手动补齐，不另造密钥。Secrets 为 RF_ANDROID_KEYSTORE（base64 PKCS12）、RF_ANDROID_KEY_PASSWORD、RF_ANDROID_CERT_SHA256（公开证书指纹）。不提交任何私钥；绝不使用临时 debug key 作为稳定更新签名。
手动 Actions → Android Stable Personal APK → Run workflow，version_code 首次 3，后续递增。工作流仅输出签名验证通过的三个文件，不推 main、不部署。下载 artifact 后使用 python android/tools/import-signed-apk.py <解压目录> --apksigner <SDK路径> --aapt <SDK路径> --signer-sha256 <本地公钥指纹>，审核并将 downloads 三文件一起提交。服务器只在元数据存在时提供更新信息；旧包未被替换时返回404，正式包不得使用 .test。Android 原生 UI 检查更新后用户确认覆盖安装，不静默。旧 Preview01/02 不与固定签名包共享存档；禁止卸载旧版来升级。
