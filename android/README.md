# 当前 Android V4 · HTTPS（候选，正式签名待验收）
入口 https://www.frica01.cn/road/；仅 HTTPS、固定 www.frica01.cn 与 /road 路径、443端口。原生全屏与同签名更新器保留，下载固定新入口 downloads/。versionCode 4，包名 com.frica.roadfuryxi.android 不变，禁用全部明文流量。用户明确旧服务已删除且不迁移旧存档：V3 原生更新不可达，需通过新网页下载V4后覆盖安装，不要卸载；新Origin独立存档，仍支持现有导入/云备份。正式签名及三件套待独立FULL和Android验收，不在此时替换已签名V3产物。

以下为历史开发档案（旧入口与旧版本命令不可作为当前发布指令）。

# ROAD FURY XI · Android 自用体验版

只封装现有在线网页：http://www.xueshanshenjiu.com/road-fury-xi/ 。不复制游戏、不新增玩法、不部署服务器。原生横屏、沉浸式全屏、前台常亮、Android 返回分流，开启 WebView JavaScript 与 DOM 存储。只允许固定站点和游戏路径作为顶层导航，明文流量仅允许指定 host；未开放原生 JS bridge、文件访问、任意域明文流量或忽略 TLS 证书。HTTP 不能防窃听篡改，个人内测不要输入敏感信息或云存档密钥，HTTPS 安全发布留待以后。没有离线包、APK 自更新或后台下载；现有页面更新后重开即可加载，受服务器缓存规则影响。WebView 本地进度和微信/浏览器独立。进度跨设备迁移、文件导入和 WebGL 设备性能需实际测试；未实现 blob 下载原生接管。

GitHub Actions → Android Preview APK → 对应 android-build/edition-i 的运行 → Artifacts → ROAD-FURY-XI-Android-Preview ZIP，解压安装 APK（Android 8.0+）。系统可能要求允许该来源安装；只安装自己构建的文件。CI 检查签名、包信息、SHA256。首次体验用 debug 签名，GitHub 临时 runner 的 debug key 不保证跨构建相同；不要卸载已有进度的 APK 来强行更新。后续若需要 APK 外壳覆盖升级，再建立固定安全签名，不将私钥写入仓库。游戏页面升级不需要重新安装外壳。

预览包由 GitHub Actions 构建。稳定包的构建、签名与验证也全在 Actions 执行，Windows 本机只需 Git、GitHub CLI 和 JDK 17 或以上。

网页下载入口通过 RoadFuryXIAndroid/1 UA 识别已安装外壳，避免在 APK 内重复下载。

## 全屏修复 Preview 02
API30+ ALWAYS 挖孔扩展、API28–29 SHORT_EDGES、旧设备沉浸兼容；原生根容器不加挖孔 padding，仅输入法临时避让。单向 numeric evaluateJavascript 将真实 cutout 与 mandatory gesture insets 换算为 CSS 像素，HUD/菜单/触控避让，WebGL 画布不缩小。旧 Preview 01 采用临时 debug 签名，无法恢复其私钥，本版使用独立 applicationId com.frica.roadfuryxi.edgepreview，可并存安装，绝不要求卸载旧版；新应用本地存档独立，不会自动迁移旧存档。原有游戏 URL、HTTP 限制、游戏版本保持；不承诺厂商强制留白已解除。模拟器验证 API35，荣耀 Android17 实机待用户确认。

## 原生更新（Shell 03）
游戏主页按 Android 返回键，在原生退出菜单选“检查 APK 更新”。仅请求固定同域 downloads/android-update.json 和 ROAD-FURY-XI.apk；无远程原生桥，拒绝重定向、包名错误、降级、超限、SHA256 不符、证书不一致。Android 系统安装器负责最终签名验证，需用户同意安装来源及安装确认，不静默。HTTP 元数据不可信，不能保证更新可用性/新鲜度，不能用其替代签名。正式自用包固定 com.frica.roadfuryxi.android，debug 测试包 .test 独立；旧 preview/edgepreview 仍可并存，不自动迁移。保留旧包，不卸载。必须先配置自己的稳定密钥再生成首个可更新 APK；见下方独立签名构建流程。硬件加速原本已经启用；实际 WebGL 使用手机 GPU，现有动态分辨率/帧率控制保留，不凭封装宣称性能改善。

### Frica 统一签名（Windows）

用有目标仓库管理员权限的账号登录 `gh`。从本仓库根目录运行以下命令，其他项目把仓库参数换成自己的 `OWNER/REPO`。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\android\tools\setup-signing.ps1 -Repository Frica01/road-fury-xi
```

`-Initialize` 只用于首次建立 Frica 密钥。脚本复用 `%LOCALAPPDATA%\Frica\AndroidSigning\frica-android.p12`，将 PKCS#12（Base64）和密码写入 `FRICA_ANDROID_KEYSTORE`、`FRICA_ANDROID_KEY_PASSWORD` 两个 Actions Secrets，公开证书指纹写入 `FRICA_ANDROID_CERT_SHA256` Actions 变量。部分写入失败后可运行同一命令补齐，已有 Secrets 会保留。仓库如已分发稳定版，先确认它使用同一证书。

镜像备份在 `%LOCALAPPDATA%\Frica\AndroidSigning\backup\`。其中 `password.dpapi` 由当前 Windows 用户和机器保护。跨机器恢复需要另外保管 PKCS#12 的密码和一份离机密钥副本，恢复后用新 Windows 用户的 DPAPI 重新保护密码。私钥、密码与本地备份目录始终留在 Git 仓库之外。

### 构建和更新网页下载

```powershell
gh workflow run android-stable.yml -R Frica01/road-fury-xi -f version_code=3
gh run download RUN_ID -R Frica01/road-fury-xi -n ROAD-FURY-XI-Android-Stable -D signed
```

Shell 03 的 `versionCode` 为 3，后续稳定版须递增。Actions 比对已发布 APK 的签名和版本，使用 Frica 密钥签名，再检查包名、版本、签名方案和文件校验值。仅当运行成功时，从同一次运行取出 `ROAD-FURY-XI.apk`、`ROAD-FURY-XI-SHA256.txt` 和 `android-update.json`，一起替换 `downloads/` 中的对应文件。合并 `main` 后 GitHub Pages 发布下载。其他项目可参考 [签名工作流](../.github/workflows/android-stable.yml)，按各自 APK 路径、包名和版本配置。

当前正式签名命令（精确候选独立FULL和Android验收通过后）：`gh workflow run android-stable.yml -R Frica01/road-fury-xi --ref android-build/v4-https-road -f version_code=4`。签名后核对同一证书与APK/摘要/metadata三件套，再提交下载文件并复验；不自动部署。

### Actions 统一归档（V4.8.1）
手动运行 Android Stable Personal APK：选择 android-build/ 发布候选，填写 version_code；已有签名产物时填写 archive_run_id（V4: 47338544951），不重打包。自动验证精确源FULL、原签名、真实文件后同提交更新downloads并请求归档SHA独立FULL。通过后按原门禁合并；不自动部署。普通Web更新不执行此workflow。

CI REVOLUTION V 候选：归档成功后将请求精确SHA的SMART验收（无可信基线仍FULL）；正式签名前及重大正式发布独立FULL保持，旧版V4.8.1归档合同不降级。请以实际运行/发布门禁为准。
