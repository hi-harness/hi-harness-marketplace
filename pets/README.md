# Pets

[简体中文](#桌宠规范) · [Listing rules](../CONTRIBUTING.md) · [Pet schema](../schemas/pet.schema.json) · [Host contract](https://github.com/hi-harness/hi-harness/blob/main/packages/contracts/src/pet.ts)

Store `listing.json`, `pet.json` and `assets/` in `pets/<id>/`. The import ZIP contains only `pet.json` at its root and the declared images inside `assets/`. Exclude `listing.json`, outer folders, directory entries, links, code and hidden files. The ZIP must fit within 20 MiB. The uncompressed images together must also fit within 20 MiB. Record the final ZIP size and SHA-256 when distributing it. A gallery service assigns its own pet and release identifiers.

- Use `kind = pet`, `contractVersion = 1`, `implementation = implemented` and a stable `version`. Include `name`, `description` and `localization` with the default locale and the other language's translation. Keep the same ID across releases and avoid built-in IDs.
- `pet.renderer` is `sprite-sheet`. V1 uses one PNG atlas. V2 requires `sheets`, possibly empty, and supports PNG, single-row GIF sheets and restricted static SVG. Use flat filenames matching `assets/[A-Za-z0-9_-]+` with a lowercase extension. A separate `lookForward` file may be PNG or GIF.
- Each grid has at most 256 cells. The total pixel budget is 16,000,000 including a separate forward pose. Frame indices start at zero. Provide `idle`, `working`, `waiting`, `failed`, `review`, `greet`, `dragLeft` and `dragRight`. `sleeping` is optional. Pair each of 1–64 frames with one duration of 16–2,000 ms. Keep each sequence within 5,000 ms.

Run `pnpm check:host` for media and ZIP inspection. Use the [host packing guide](https://github.com/hi-harness/hi-harness/blob/main/packages/prompts/skills/hh-pet-builder-v2/references/package.md) for delivery. Import the exact release ZIP in the target app. Check both locales, preview, all actions, pointer tracking, switching and replacement.

## 桌宠规范

`pets/<id>/` 包含 `listing.json`、`pet.json` 和 `assets/`。导入 ZIP 的根层只放 `pet.json` 和 `assets/` 下声明的图片，排除 `listing.json`、外层目录、独立目录项、符号链接、代码和隐藏文件。压缩包及解压后的图片总量各限 20 MiB。分发时记录最终 ZIP 字节数及 SHA-256。远端市场的宠物和发布记录 ID 由服务分配。

- 固定 `kind = pet`、`contractVersion = 1`、`implementation = implemented`，填写稳定 `version`。`name`、`description` 和 `localization` 包含默认语言和另一种语言的翻译。更新沿用原 ID，避开宿主内置 ID。
- `pet.renderer` 为 `sprite-sheet`。V1 单张 PNG 主图，V2 必填 `sheets`，可为空数组，支持 PNG、单行 GIF 图集和受限静态 SVG。素材放在 `assets/` 直属目录，文件名只用英文字母、数字、下划线和短横线，扩展名小写。独立正视图 `lookForward` 支持 PNG 或 GIF。
- 每张图集最多 256 格，含独立正视图共计最多 1,600 万像素。帧号从 0 起。上文列出的八个动作必填，`sleeping` 可选。每段含 1 至 64 帧，时长与帧一一对应，单帧 16 至 2,000 毫秒，整段不超过 5,000 毫秒。

执行 `pnpm check:host` 做素材及 ZIP 预检。按[宿主打包说明](https://github.com/hi-harness/hi-harness/blob/main/packages/prompts/skills/hh-pet-builder-v2/references/package.md)生成交付包，在目标版本导入最终 ZIP，检查双语预览、所有动作、指针跟随、切换和覆盖升级。
