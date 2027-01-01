# 雾屿 · 毛玻璃起始页 0.18.1

## 在 Chrome 中使用

将扩展包解压到固定文件夹，在 `chrome://extensions` 打开「开发者模式」，点击「加载已解压的扩展程序」，选择含 manifest.json 的目录。打开新标签页即可使用，无需构建。

如果已经从相同路径加载了旧版，更新该目录后在扩展管理页点击「重新加载」。切换目录前可以在「设置 → 通用 → 数据与备份」导出设置。自定义背景、最近搜索和便签只保存在本机，导出文件不含这些内容。

## 新版首页和画廊

- 居中的长搜索框会随窗口宽度变化，快捷入口紧贴搜索框。底部展示诗句与出处，点击诗句即可换一句，也可以聚焦诗句后按 Enter 或空格键。在「设置 → 外观」可以隐藏诗句。
- 点击右上角的风景名称切换背景。打开「设置 → 壁纸」可浏览全部壁纸或只看收藏，也可以上传图片和视频。点击星标调整收藏，自动轮换默认关闭。
- 九款壁纸均可离线使用。玉兰庭会随风飘落花瓣，蝶影夜在原有视频上叠加飞蝶和光尘。晴海、千灯渡、雨町和三款 4K 新壁纸采用本地插画和 Canvas 动画。在「设置 → 外观」可关闭背景动效。
- 更换内置壁纸时，单独保留旧背景画面，待新图解码后再渐隐。时钟、搜索框和快捷入口保持在原位。

## 搜索与本地数据

- 在页面内按 `/` 聚焦搜索框，按 `?` 查看快捷键。可用 `g 天气`、`b 天气` 或 `d 天气` 临时切换到 Google、百度或 DuckDuckGo。按上下键选择建议，回车打开，按 Esc 收起建议。
- 默认使用 Bing。搜索建议在本地生成，提交搜索时才会向所选搜索引擎发送查询。最近搜索可在「设置 → 搜索」中逐条删除或清空。
- 扩展仅申请 `storage` 权限。偏好设置通过 Chrome 同步，是否跨设备同步取决于浏览器配置。图片、视频、便签和最近搜索保存在本机。

## 素材与商标

雪湖、玉兰庭、蝶影夜的素材沿用项目提供的背景。晴海、千灯渡和雨町使用本项目生成的插画。下方的 CC0 许可适用于本次新增的三张 4K 原图。

默认快捷入口和搜索引擎标志来自 [Simple Icons](https://simpleicons.org/) 和 [Material Design Icons](https://pictogrammers.com/library/mdi/)（Bing 图形经 Iconify 获取）。标志随扩展本地打包，相关商标归各自权利人所有。

## 4K 壁纸来源

三幅背景来自 Ant Games 通过 [OpenVFX](https://openvfx.ai/assets/makoto-style-luminous-anime-summer-clouds/) 发布的 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 素材包。原图以 3840 × 2160 像素转存为 WebP，画廊另用 640 × 360 缩略图。扩展运行时无需向素材站发送请求。

| 壁纸 | 原图 | 本版新增动效 |
| --- | --- | --- |
| 夏日站台 | [Rural Platform & Cumulus](https://openvfx.ai/assets/files/wave23-bg-style-anime-summer-vistas/w23-sas-rural-train-platform-clouds-4k.png) | 飞燕、风吹稻穗与水渠反光 |
| 晚霞湖 | [Lakeside Torii Sunset](https://openvfx.ai/assets/files/wave23-bg-style-anime-summer-vistas/w23-sas-crimson-torii-lake-sunset-4k.png) | 檐灯、余晖与柱脚涟漪 |
| 星野 | [Starry Hilltop Observatory](https://openvfx.ai/assets/files/wave23-bg-style-anime-summer-vistas/w23-sas-starry-observatory-hill-night-4k.png) | 星光、流星与草丛萤火 |

## 开发与测试

运行时只需根目录的 manifest.json、newtab.html、newtab.css、newtab.js 和 assets、lib 两个目录。

在源码目录中使用 Node.js 运行单元测试。浏览器测试另需本机安装 Chrome 与 playwright-core，运行时会创建临时 Chrome 配置。

~~~powershell
node --test tests/core.test.js
npm install --no-save --package-lock=false playwright-core@1.66.1
node tests/browser-smoke.cjs
~~~

浏览器测试也接受已解压的扩展目录作为参数。它会检查切换视频时前景的不透明度和位置、八款动漫壁纸的动画帧、三款新壁纸的 4K 分辨率、收藏和轮换、跨标签页状态、视频回退、搜索记录与窄屏布局。
