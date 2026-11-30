# 个人作品集网站 Demo

这是一个使用 React + Vite 搭建的个人作品集网站。

## Windows 11 启动

项目开发服务器固定使用 `5173` 端口，网页地址为：

`http://127.0.0.1:5173/`

### 双击离线预览

在项目根目录双击 `index.html`，它会跳转到 `dist/index.html`，使用最近一次构建的网页。修改源码后，先在 VS Code 终端执行 `npm.cmd run build` 更新预览文件。不要双击 `dist/assets` 中的 `index-*.js`，那是网页程序代码，不是网页入口。

### 在 Codex 内查看

Codex 内置浏览器使用 `http://127.0.0.1:5173/`。双击 `index.html` 的离线预览与这个本地服务是两个入口；离线文件能打开，并不代表 `5173` 服务正在运行。

项目已使用当前用户的 Windows 任务 `QiuWenhao-Portfolio-5173` 管理本地服务：登录 Windows 后自动启动、隐藏运行，不需要保留终端窗口。Vite 意外退出后约 2 秒重启；管理进程退出后也会重新启动。端口固定为 `5173`，遇到其他程序占用时记录冲突，不会结束未知进程或改用其他端口。

日常登录后，直接在 Codex 内打开上面的固定网址即可。如果服务被手动停止，可双击项目根目录的 `open-portfolio.bat` 恢复服务并打开网页。

重新安装或更新自动启动配置，在项目根目录执行一次：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\enable-portfolio-autostart.ps1
```

停止后台任务并取消登录自动启动：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\disable-portfolio-autostart.ps1
```

运行日志保存在 `.portfolio-logs/service.log`，进程状态保存在 `.portfolio-logs/service-state.json`。后台任务使用 `scripts/portfolio-service.vbs` 隐藏启动 Node，再由 `scripts/portfolio-service.mjs` 管理 Vite。任务没有运行时长限制，也不会因为切换为电池供电而停止。

源码继续使用 VS Code 编辑。后台服务会自动更新源码变化；`npm.cmd run dev` 仍可用于临时手动开发，但同一端口只能由一个服务监听。

## 端口冲突处理

项目启用了 Vite `strictPort`。如果 `5173` 已被占用，启动会直接报错，不会偷偷切换到其他端口，避免昨天保存的网址失效。

在 PowerShell 中查看占用进程：

```powershell
netstat -ano | findstr ":5173 .*LISTENING"
Get-Process -Id <PID>
```

如果监听进程是本项目的后台服务，表示网址已启动，直接打开即可。如果属于其他程序，先确认其用途，再选择关闭对应程序或调整那个程序的端口。不要直接结束不认识的系统进程。处理冲突后，后台管理进程会重试原来的固定端口。

## VS Code 一键启动

按 `Ctrl+Shift+P`，执行 `Tasks: Run Task`，选择 `启动本地网页`。该任务调用 `start-portfolio.ps1 -NoBrowser`，确认后台服务启动完成；已启动时会直接复用，不会重复占用端口。随后访问固定网址。

## 可替换内容

- `src/App.jsx`：个人介绍、联系方式、项目文字、能力卡片
- `src/styles.css`：整体视觉系统、卡片样式、首屏动效
- Hero 视频地址：`src/App.jsx` 中的 `.heroVideo` 的 `src`
