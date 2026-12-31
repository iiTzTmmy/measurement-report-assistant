# 测量报告助手 · 网页版

在浏览器中手动填写测量需求、选择设备和工装照片，粘贴 Excel 数据或使用截图，选择 MP4 并填写结论。网页在本地生成 PPTX，空白测试章节自动跳过，沿用公司模板的封面、产品介绍和封底。

[打开在线版](https://iitztmmy.github.io/measurement-report-assistant/) · [下载离线包](https://github.com/iiTzTmmy/measurement-report-assistant/archive/refs/heads/main.zip)

## 运行

下载仓库 ZIP 并解压，双击 index.html 即可离线运行。请保留同目录的三个 JS 文件。也可以用 Python 3 在目录中运行 `python serve.py`，然后访问 http://127.0.0.1:8765/ 。关闭进程即停止服务。本地服务仅监听本机。请勿将草稿、客户照片或测试数据提交到公开仓库。

## 使用

- 推荐新版 Edge 或 Chrome。每组结果最多 15 行、16 列，首行表头，插入 PPT 为图片。项目名可修改。
- 草稿包含图片和视频，使用“保存草稿”下载到本地。网页版草稿与 Windows 旧版不通用。刷新或关闭前请保存。
- 图片请用 PNG、JPEG、BMP 或 WebP。视频使用 MP4，过大的文件可能超出浏览器可用内存。
- app.js 负责录入与导出。template.js 内嵌专用 PPTX 资源，依赖固定的形状顺序。jszip.min.js 为 JSZip 3.10.1，许可见 JSZip-LICENSE.md。

