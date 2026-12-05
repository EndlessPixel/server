# 更新日志页

`/changelog` 展示 EndlessPixel 服务器的历史更新记录，包括服务端核心升级、插件与模组增删、配置优化和问题修复。日志按月份折叠，默认展开最新月份，可用「全部展开 / 全部收起」切换。

## 数据来源

页面在服务端读取 `EndlessPixel-PCL2-Homepage` 仓库的 `Server_Update/Custom.xaml`，解析其中的日期卡片后按月份分组展示。源文件地址：

`https://raw.githubusercontent.com/EndlessPixel/EndlessPixel-PCL2-Homepage/main/Server_Update/Custom.xaml`

这样 PCL2 首页更新日志仍是一份数据源，官网只是多了一个查看入口。

## 缓存与降级

- 页面按小时重新验证（`revalidate = 3600`）。
- 上游请求失败时回退到 `data/changelog.xaml` 快照；PCL2HOME 更新日志变动后需要同步刷新该快照。
- 快照也读不到时才显示兜底提示与源文件直链，不影响构建。
