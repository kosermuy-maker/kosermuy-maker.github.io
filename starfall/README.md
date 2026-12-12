# 鲸落星海 · Starfall

[进入星海](https://kosermuy-maker.github.io/starfall/)

在月光下环绕一头星斑巨鲸。拖动环视，滚轮或双指缩放，双击画面复位。首次点击「唤醒巨鲸」会开启环境音，右上角可以静音。需要支持 WebGL 2 的浏览器。

## 本地体验

在本目录执行 `python -m http.server 3000`，浏览器访问 http://localhost:3000/ 。

## 修改场景

交互、模型和着色器在 `main.js`，页面和控件在 `index.html`。修改场景后运行 `npm ci` 和 `npm run build` 生成 `app.js`，提交时保留构建产物，供 GitHub Pages 直接加载。

天空和噪声纹理已随项目提供。可选的生成脚本 `sky.py` 使用 Python、NumPy、SciPy 和 Pillow。

Three.js 采用 MIT 许可，详见 [THREE-LICENSE.txt](THREE-LICENSE.txt)。
