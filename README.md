# 沐光配音库 · Mulight Voice Library

**[在线听样音](https://heymulight.com/mulight-voice-library/)　·　[下载离线版](https://github.com/HeyMulight/mulight-voice-library/archive/refs/heads/main.zip)　·　[沐光剪辑台](https://github.com/HeyMulight/mulight-editor)**

同一句「本来只想试个镜头，结果一抬头，天都亮了」，换个人读，听起来差别有多大？

打开试听台，点「年度四声」，在 C、原版、A、B 之间切换。挑中喜欢的读法，粘贴文案，复制指令发给 Codex。想先听听效果也可以直接下载 MP3。

![沐光配音库，左侧可搜索收藏，右侧试听、查看台词和复制指令](preview.png)

## 这里有什么

- 40 个角色，共 18 种语言和方言。普通话、粤语、四川话、台湾普通话、上海话、东北话、英语、日语、韩语、法语、西班牙语、德语、意大利语、葡萄牙语、阿拉伯语、泰语、俄语和印地语。
- 39 条可直接播放的 AI 样音。日语女声暂缺录音，保留选角和配音指令。原版 O 与普通话科技解说用的是同一条声线，两种读法。
- 搜索、男女声筛选、收藏、波形拖动、MP3 下载。收藏存在当前浏览器。文案在本页处理，点击复制后由你决定是否发给 Codex。
- 提供独立 Codex Skill，也能生成带试听台的本地剪辑台副本。可按 SRT 把旁白切到 A1 音轨。

### 四种普通话读法

| 试听 | 适合什么 |
| --- | --- |
| [C · 轻松带笑](https://heymulight.com/mulight-voice-library/#C) | 随手分享一件好玩的事 |
| [O · 自然沉稳](https://heymulight.com/mulight-voice-library/#O) | 作品回顾、个人记录 |
| [A · 明亮有劲](https://heymulight.com/mulight-voice-library/#A) | 新功能演示、快节奏口播 |
| [B · 低沉有力](https://heymulight.com/mulight-voice-library/#B) | 故事、预告、悬念揭晓 |

<a id="install"></a>
## 安装 Skill

复制以下内容发给 Codex。

```text
请从 https://github.com/HeyMulight/mulight-voice-library 安装
skills/mulight-voice-library 到我的个人技能目录。
先检查代码和样音，保留已有声线绑定和工程。安装好后打开本地试听页。
```

安装后新开一个 Codex 对话，输入 `$mulight-voice-library 打开配音库`。看到 40 个角色、点击 C 有声音，就装好了。只试听无需安装 Skill，离线包完整解压后双击根目录的 index.html 即可。

### 让它读自己的稿子

```text
用 $mulight-voice-library 的 C 给下面这句话配音。
先检查我有没有绑定这条声线。只读引号内的文字。
「我原本只想给这段视频配个音，后来给它做了个配音库。」
```

```text
用 $mulight-voice-library 找粤语女声和普通话女声，先播放已有样音。
我选好后再读稿，交付干声、SRT 和能在沐光剪辑台里分句调整的 A1 工程。
```

公开内容包含试听文件、选角说明和代码。样音用 OpenAI Sound 生成，英文使用 VoiceCaster 选角。角色名表示创作目标，方言口音、外语读音和演绎听感请按实际成品复核。新稿生成需要自己的 Sound 账号、可用声线和额度，无法凭样音取得原作者私人声线或保证同声。保存新声线前请确认授权。

## 接入沐光剪辑台

把自己的原版 `studio.html` 交给 Codex，然后说「用 $mulight-voice-library 给这个剪辑台做一个带多语种试听台的副本，保留原文件」。成功后，打开副本能从「我的配音」选角色、带入时间线字幕、试放样音或导入真正的旁白到 A1。

脚本需要 Python 3.10 或以上，无需额外安装 Python 包。可在仓库根目录执行以下命令。

```sh
python skills/mulight-voice-library/scripts/voice.py list
python skills/mulight-voice-library/scripts/voice.py show yue-f
python skills/mulight-voice-library/scripts/voice.py project narration.wav narration.mulight --srt narration.srt
python skills/mulight-voice-library/scripts/editor.py studio.html studio-voices.html
```

工程脚本读取 16 位 PCM WAV。SRT 用来确定旁白分句点，字幕文件独立交付。集成脚本适用于含原配音库的 [剪辑台源文件](https://github.com/HeyMulight/mulight-editor/blob/6672d36/studio.html)，其他版本如结构不同会停止，不会覆盖原文件。

## 常见问题

- **打开页面没有声音**　先用 Chrome 或 Edge 点 C。离线版请完整解压，保留目录结构。检查网页标签是否静音。
- **找不到 Skill**　新开 Codex 对话，确认个人技能目录下有 `mulight-voice-library/SKILL.md`。
- **提示未绑定**　让 Codex 在自己的 Sound 库中选声并试听。确认后再绑定。网页中的收藏不会自动授权生成。私人编号不要提交到 GitHub。
- **不能加入 A1**　先检查轨道是否锁定。网页版可以下载 MP3 后手动导入，直接试放按钮在集成后的剪辑台中。
- **看不到想要的声音**　清空搜索词，退出收藏筛选，切回「全部」和「全部声音」。

## 开源范围

代码与文档使用 [MIT](LICENSE)。AI 样音随库提供试听、下载和本地试剪，品牌标志和样音不纳入代码许可。没有附带私人声线编号、生成凭证、原片或用户工程。
