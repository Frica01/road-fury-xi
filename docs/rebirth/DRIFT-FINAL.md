# DRIFT FINAL · 炉火纯青（候选，未验收）
实际安装 Game Dev Studio V4.5，短指令参考、engine-three/genre-racing/craft-world-ai/craft-playtest。父PR62 HEAD cb91f56e1b0ae38c4942522e62619841c0051c86 tree d7714012e58d9d61cbe831cef14235c1a106e401。main 310667944dcbb9960c284cc9a08a71530cbe4988 不动。57/58 More失败；58/59旧源码合同失败；59 container通过；60 FAST/container通过、regression取消；61 regression失败、container成功；62 CI47272433035 FAST/regression通过（旧routes/roadshape及四REBIRTH、原20座驾PCM），container查询时运行。未取消旧候选或降低门禁。
## 真实证据与阻塞
61 CI47270794362 job144832673475 日志实际PASS三图/旧计时、移动双指/氮气/释放/飞跃/断桥/复位。artifact15812820209 ZIP SHA256 a7180ce45515b93dc08ff0ee7844725b361ba3971fdac6f5568d8370f7de0b77，CRC正常、166PNG，目视6张重点：三实验地图480×270及旧flight-added-crest/flight-portal-after正常，rebirth-dual-drift-844x390 HUD清晰但中央几乎全黑，视觉阻塞根因未知。新增同帧display/raw渲染、颜色/lit/相机位置、不推进状态证据；保留原页截图，新增真实三场驾驶、两图飞跃/桥/复位图片与非黑断言。尚未运行；未猜测性修改镜头或渲染。
## 真实场景驾驶入口
隔离QA ?qa=1&rebirth=1 + free三图，roadQA.liveDriftStart({style:'technical'|'steady'|'aggressive'|'straight'|'human',seed:17,distance:100,withTraffic:true,realtime:false})，可realtime观看、liveDriftTakeover接管。同一可见player实体、真实driveVelocity/转向/漂移/氮气/坡/桥/交通碰撞；控制器仅替换输入，不读排名、不给额外速度或氮气；目标或180秒结束暂停不正式结算，reset/menu清理。固定真实交通车于起点+36+(seed%7)m、12m/s、中心线，其余车移远；分次同车，不是同场AI对手。实际1440组V8命令测试范围、排名字段无影响、危险氮气限制、down/NaN、固定遭遇通过。新增三场真实固定75步（straight/human W/technical）接触、进度、接管、无收益、退出及画面断言，尚未执行。04代理莽冲更快风险保留，不篡改物理或成绩。
## 音频
当地Chromium OfflineAudioContext执行从源码核对抄取的driftVisual/driftTireMix/tireMix及原bandpass Q=.9、gain tau=.10/freq tau=.12；固定seed17噪声22050Hz、1s、后半秒RMS。干地grip/slide/paused .008307/.026603/0（peak .027667/.088608/0），湿地 .022271/.037531/0（peak .074525/.126868/0）。六组有限无削波、非活动起始静音。非实际游戏全混音/暂停过渡/真人听感。已新增原audio_browser_test.py实际源码抽取专项待CI。
## 接力
候选自身SHA/PR/CI待回读。下一步仅DRIFT FINAL复查精确候选、累计FULL、黑屏与三图/双指/飞跃/桥/复位、真实同车碰撞、音频，修确认失败。全部通过并明确剩余同场多车/实体风险后才授权GPU I · 极致轻盈：固定相同场景/画质/输入/软硬件，查GPU Timer/P95/P99/draw/triangles/LOD/区块/资源生命周期，针对实测瓶颈优化，不凭历史3–6帧承诺手机FPS。独立实验、不提前合并main、不升级、不改存档/协议、不重打APK、不自动部署。
