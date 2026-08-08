/*
 * hap-debug.js —— 仅用于 HAP（ArkWeb）调试，对本地浏览器零影响。
 *
 * 工作原理：
 *   HAP 内的 app.html 在整页跳转到本前端前，会设置 window.__HAP_DEBUG__ = true。
 *   本地浏览器永远不会设置这个标记，因此下方所有逻辑都不会执行，页面表现与原来完全一致。
 *
 * 作用：
 *   把前端运行时错误、接口请求失败、路由跳转异常，以页面顶部红色浮层实时显示出来，
 *   帮助定位“HAP 里登录/注册后无法跳转主界面”的根因。
 */
(function () {
  // 环境隔离：只有 HAP 注入了 __HAP_DEBUG__ 才启用诊断
  if (!window.__HAP_DEBUG__) return;

  function ensurePanel() {
    let panel = document.getElementById('__hap_debug_panel__');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = '__hap_debug_panel__';
      panel.style.cssText = [
        'position:fixed', 'top:0', 'left:0', 'right:0', 'z-index:2147483647',
        'max-height:45%', 'overflow:auto', 'background:rgba(20,0,0,0.92)',
        'color:#ff6b6b', 'font:12px/1.5 monospace', 'padding:8px 10px',
        'border-bottom:2px solid #ff6b6b', 'white-space:pre-wrap',
        'word-break:break-all', 'pointer-events:auto'
      ].join(';');
      const close = document.createElement('div');
      close.textContent = '✕ 关闭诊断';
      close.style.cssText = 'float:right;color:#fff;cursor:pointer;font-weight:bold;';
      close.onclick = function () { panel.style.display = 'none'; };
      panel.appendChild(close);
      const log = document.createElement('div');
      log.id = '__hap_debug_log__';
      panel.appendChild(log);
      document.body.appendChild(panel);
    }
    return panel;
  }

  function log(msg) {
    const panel = ensurePanel();
    const logEl = document.getElementById('__hap_debug_log__');
    const time = new Date().toLocaleTimeString();
    logEl.textContent += '[' + time + '] ' + msg + '\n';
    console.log('[HAP-DEBUG] ' + msg);
  }

  // 捕获未处理的前端运行时错误（含 Vue 渲染崩溃）
  window.onerror = function (message, source, lineno, colno, error) {
    log('JS错误: ' + message + ' @ ' + (source || '') + ':' + lineno + ':' + colno +
      (error && error.stack ? '\n' + error.stack : ''));
  };
  window.addEventListener('unhandledrejection', function (e) {
    const r = e.reason;
    log('Promise异常: ' + (r && r.message ? r.message : String(r)) +
      (r && r.stack ? '\n' + r.stack : ''));
  });

  log('HAP 调试模式已启用（此浮层仅 ArkWeb 可见，本地浏览器无此提示）');

  // 监听路由变化，确认登录后是否真的跳转了
  if (window.Vue && window.Vue.watch) {
    // 路由对象在 main.js 中创建，这里通过轮询挂载
  }
  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      if (window.location && window.location.hash) {
        log('当前路由 hash: ' + window.location.hash);
      }
    }, 300);
  });

  // 包装 fetch，记录登录/注册等关键接口的结果
  const origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (input, init) {
      const url = (typeof input === 'string') ? input : (input && input.url) || '';
      const p = origFetch.apply(this, arguments);
      if (/\/api\/auth\//.test(url)) {
        log('请求 ' + url + ' ...');
        p.then(function (resp) {
          log('响应 ' + url + ' -> HTTP ' + resp.status);
        }).catch(function (err) {
          log('请求失败 ' + url + ' -> ' + (err && err.message ? err.message : err));
        });
      }
      return p;
    };
  }
})();
