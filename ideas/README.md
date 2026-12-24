# Ideas

[简体中文](#点子规范) · [Listing rules](../CONTRIBUTING.md) · [Idea schema](../schemas/idea.schema.json)

Keep `ideas/<id>/listing.json` (including `version`) next to `idea.json`. The latter is an [IdeaDefinition](https://github.com/hi-harness/hi-harness/blob/main/packages/contracts/src/ideas.ts). The host supplies `pluginId` and `activationId`. The [Runtime](https://github.com/hi-harness/hi-harness/blob/main/apps/runtime-service/src/plugins/ideas.ts) owns registration, user input validation and draft preparation. A JSON file alone cannot create a new form or selector.

- Set `placements` to a nonempty subset of `ideas`, `inspiration`, `starters` and `create`. Choose an `icon` from the schema and an integer `order`. Optional `group` values are `getting-started`, `projects` and `daily`. Reserve `suggested` for personal recommendations.
- Put `title` and `description` in `copy` for `defaultLocale`. Supply the other locale under `translations` with matching fields. Include `starterTitle` for `starters`. Optional `how` and `includes` describe what happens. Use at most ten title/description pairs. Preserve `{agent}` in localized titles and descriptions.
- A navigation idea uses `action.kind = navigate` and `action.target = connections`. Omit `form` and the prompts folder. Other ideas require both `prompts/zh-CN.md` and `prompts/en.md`. Keep each draft between 1 and 64,000 characters after trimming. Use exactly the variable set below, written as `{{variable}}`.

| `form`             | Variables in each prompt                                                                  |
| ------------------ | ----------------------------------------------------------------------------------------- |
| omitted            | none                                                                                      |
| `goal`             | `title`, `description`                                                                    |
| `github-pr-review` | `repository`, `timezoneInstruction`, `schedule`, `reviewLanguage`, `notificationLanguage` |

Preview every declared placement. Compare the two languages and verify that navigation, user confirmation and any scheduled or external actions match the copy. Never include actual user memory, tokens or organization data.

## 点子规范

在 `ideas/<id>/` 放含 `version` 的 `listing.json` 和符合公版 `IdeaDefinition` 的 `idea.json`。宿主生成 `pluginId` 与 `activationId`。Runtime 负责注册、校验输入和准备草稿，自定义表单或选择器需另行实现。

- `placements` 从 `ideas`、`inspiration`、`starters`、`create` 里至少选一项。`icon` 取自上方 Schema，`order` 用整数。`group` 可选 `getting-started`、`projects` 或 `daily`，`suggested` 留给个性化推荐。
- `copy` 放 `defaultLocale` 下的 `title` 和 `description`，另一种语言在 `translations` 补齐同名字段。选用 `starters` 时填写 `starterTitle`。可选 `how` 描述使用方式，`includes` 最多 10 对标题和说明。两种语言保留对应的 `{agent}`。
- 导航类仅支持 `action.kind = navigate`、`action.target = connections`，不放 `form` 和模板目录。草稿类放 `prompts/zh-CN.md` 和 `prompts/en.md`，去掉首尾空白后每份 1 至 64,000 个字符。按上表使用 `{{变量名}}`，无表单时不带变量。

逐个检查所声明的入口，核对两种语言的预览、实际跳转、用户确认、定时行为和外部操作是否符合说明。不得写入真实用户记忆、凭据或组织数据。
