# hi-harness-marketplace

[English](README.md) · **简体中文** · [投稿与评审](CONTRIBUTING.md#投稿与评审)

这里保存 [Hi Harness](https://github.com/hi-harness/hi-harness) 官方市场审核通过的内容。每个条目只有一个当前版本，历史版本由 Git 保留。桌面和 Runtime 目前不会自动读取本仓库，合并不会自动注册点子、发布 npm 包或安装桌宠。

| 市场                               | 每个 `<id>/` 下的文件                                  | 对接方式                                            |
| ---------------------------------- | ------------------------------------------------------ | --------------------------------------------------- |
| [点子](ideas/README.md#点子规范)   | `listing.json`、`idea.json`，草稿类另有双语 `prompts/` | Runtime 注册定义和准备函数，桌面按入口展示          |
| [插件](plugins/README.md#插件规范) | `listing.json`、`plugin.json`                          | 使用明确的公共 npm 包名和版本，安装时由用户确认权限 |
| [桌宠](pets/README.md#桌宠规范)    | `listing.json`、`pet.json`、`assets/`                  | 只把清单和声明的素材打入 ZIP，交由宿主预览和导入    |

`listing.json` 统一存署名、授权和标签。宿主清单和桌宠 ZIP 都不携带市场专用字段。字段限制见 [JSON Schema](schemas/)，修改、下架和验收要求见[投稿与评审](CONTRIBUTING.md#投稿与评审)。

## 检查内容

使用 Node.js 22.13 以上版本和 pnpm 10.32.1，在本仓根目录执行。

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
pnpm test
```

`pnpm check` 可独立离线检查目录、双语、版本、权限、模板变量和素材引用。三个市场都允许为空。测试仅在临时目录生成输入。

如需与宿主联检，在可信的 `../hi-harness` 中先构建 `@hi-harness/contracts` 和 `@hi-harness/plugin-sdk`，然后回到本仓运行 `pnpm check:host`。可通过 `HI_HARNESS_DIR` 指定其他公版路径。联检额外调用公版契约、插件 API 兼容性检查和内存 ZIP 预检，不会下载或执行市场里的 npm 插件。评审时另附宿主提交号和实际桌面验收结果。
