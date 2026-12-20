# BTC & ETH ETF Flow Tracker

独立的 BTC / ETH 美国现货 ETF 每日资金流监控页面。静态网站托管于 GitHub Pages，数据由 GitHub Actions 定时抓取 Farside Investors 并写入 `data/flows.json`。

## 当前功能
- BTC 与 ETH ETF 每日净流入 / 净流出
- Farside 表格中的基金逐只明细
- 10 / 30 / 90 日和全部历史记录
- 近 5 / 10 / 30 / 90 个交易日滚动合计
- 空白值不当作 0；抓取失败时保留上次成功数据
- 页面手动刷新；Actions 工作日定时检查

## 部署
1. 在 GitHub 创建一个独立的 **Public** 仓库，建议命名 `btc-eth-etf-flow-tracker`。
2. 将本项目所有文件（包括 `.github` 隐藏目录）上传到仓库根目录并提交。
3. 打开仓库 `Settings → Pages`，在 `Build and deployment` 中选择 `Deploy from a branch`，分支选 `main`，目录选 `/ (root)`，保存。
4. 打开 `Settings → Actions → General`，确认允许 GitHub Actions 写入仓库内容（Workflow permissions: Read and write permissions）。
5. 打开 `Actions → Update ETF flows → Run workflow` 手动运行一次。之后工作日按计划自动检查。

网站地址通常为：
`https://你的GitHub用户名.github.io/btc-eth-etf-flow-tracker/`

## 数据更新说明
- ETF 资金流是按美国交易日发布的日度数据，不是逐笔实时行情。
- 工作流每个工作日 UTC 12:15 至 23:45 每半小时检查一次。美国夏令时/冬令时切换时，实际对应的纽约时间会变化。
- Farside 可能出现 Cloudflare 验证或表格结构变化。抓取失败时工作流会报错，并保留 `data/flows.json` 中上次成功的数据。
- Farside 数值单位为 US$ millions。空白单只基金表示尚未公布，不等于零。
- 数据可能被来源修订。请以 Farside 原始页面为准。

## 来源
- https://farside.co.uk/btc/
- https://farside.co.uk/eth/