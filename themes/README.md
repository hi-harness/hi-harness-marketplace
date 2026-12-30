# Themes

[简体中文](#主题规范) · [Listing rules](../CONTRIBUTING.md) · [Theme schema](../schemas/theme.schema.json) · [Host contract](https://github.com/hi-harness/hi-harness/blob/main/packages/contracts/src/theme.ts)

Keep `listing.json` and `theme.json` in `themes/<id>/`. Use `kind = theme`, `contractVersion = 1`, a stable version and a localized name in both languages. Put the English and Simplified Chinese summaries in `listing.descriptions`. Keep the built-in ID `official-default` reserved.

Supply light and dark palettes with at least one color each. Use six or eight hexadecimal digits after `#`. The marketplace subset supports a preview and a bottom-right chat decoration. Both can reference the same PNG. Keep exactly the declared files in `assets/`. Each image must fit within 8,192 pixels per side and 16,777,216 pixels in total.

Import [Sea glass](sea-glass/theme.json) directly as JSON. For [Sprout sky](demo-theme/theme.json), zip only `theme.json` and the referenced files under `assets/` at the archive root. Keep the package within 16 MiB before and after compression. Run `pnpm check:host` to import into a disposable profile. Check both languages, both palettes, preview and decoration in the target app.

## 主题规范

每个 `themes/<id>/` 包含 `listing.json` 和 `theme.json`。填写 `kind = theme`、`contractVersion = 1`、稳定版本和双语名称。中英文简介放在 `listing.descriptions`。保留内置 ID `official-default`。

浅色和深色各提供至少一个颜色值，格式为 `#` 后跟六位或八位十六进制数。预览图和聊天区右下角装饰可以共用一张 PNG。`assets/` 只放声明过的图片，每张图单边最多 8,192 像素，总计最多 16,777,216 像素。

[海玻璃](sea-glass/theme.json) 可直接导入 JSON。[新芽晴空](demo-theme/theme.json) 的 ZIP 根目录只放 `theme.json` 和 `assets/` 下声明的图片。压缩前后均不超过 16 MiB。运行 `pnpm check:host` 在临时配置中试导入，再用目标应用核对双语名称、深浅配色、预览和装饰。
